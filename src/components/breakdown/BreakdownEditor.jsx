
import React, { useState, useEffect, useCallback } from 'react';
import { SceneBreakdown, Project, BreakdownElement } from '@/api/entities';
import { syncFromBreakdown } from '@/api/functions';
import { InvokeLLM } from '@/api/integrations';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, Save, RefreshCw, Plus, Trash2, ChevronDown, ChevronRight, X, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { ScrollArea } from "@/components/ui/scroll-area";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { cn } from "@/lib/utils";

const DEFAULT_CATEGORIES = [
  { name: 'Cast', slug: 'cast', color: '#ff6b6b' },
  { name: 'Props', slug: 'props', color: '#4ecdc4' },
  { name: 'Wardrobe', slug: 'wardrobe', color: '#45b7d1' },
  { name: 'Hair & Makeup', slug: 'makeup', color: '#96ceb4' },
  { name: 'Vehicles', slug: 'vehicles', color: '#ffeaa7' },
  { name: 'SFX/VFX', slug: 'sfx', color: '#dda0dd' },
  { name: 'Music/Sound', slug: 'sound', color: '#98d8c8' },
  { name: 'Locations', slug: 'locations', color: '#f7dc6f' },
  { name: 'Set Dressing', slug: 'set_dressing', color: '#bb8fce' },
  { name: 'Special Equipment', slug: 'equipment', color: '#85c1e9' },
];

const BreakdownItem = ({ item, onUpdate, onDelete }) => (
  <div className="flex items-center gap-2 p-2 bg-[var(--surface-2)] rounded-md border border-[var(--line)] hover:border-[var(--accent)]">
    <Input
      value={item.name || ''}
      onChange={e => onUpdate({ ...item, name: e.target.value })}
      placeholder="Item name"
      className="flex-grow bg-[var(--surface-1)] h-8"
    />
    <Input
      type="number"
      value={item.quantity || 1}
      onChange={e => onUpdate({ ...item, quantity: parseInt(e.target.value, 10) || 1 })}
      className="w-16 bg-[var(--surface-1)] h-8"
      min="1"
    />
    <Button variant="ghost" size="icon" onClick={onDelete} className="text-[var(--error)] hover:text-[var(--error)] hover:bg-[var(--error)]/10 w-8 h-8">
      <X className="w-4 h-4" />
    </Button>
  </div>
);

export default function BreakdownEditor({ projectId }) {
  const [project, setProject] = useState(null);
  const [sceneBreakdowns, setSceneBreakdowns] = useState([]);
  const [activeSceneId, setActiveSceneId] = useState(null);
  const [elements, setElements] = useState({});
  const [categories] = useState(DEFAULT_CATEGORIES);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [openCategories, setOpenCategories] = useState(DEFAULT_CATEGORIES.map(c => c.slug));

  const activeBreakdown = sceneBreakdowns.find(sb => sb.id === activeSceneId);

  const loadData = useCallback(async () => {
    if (!projectId) return;
    setIsLoading(true);
    try {
      const [proj, breakdowns, breakdownElements] = await Promise.all([
        Project.get(projectId),
        SceneBreakdown.filter({ project_id: projectId }, 'scene_number'),
        BreakdownElement.filter({ project_id: projectId })
      ]);
      setProject(proj);
      
      let currentBreakdowns = breakdowns;
      if (breakdowns.length === 0) {
        const newBreakdown = await SceneBreakdown.create({
          project_id: projectId, scene_number: "1", slug_line: "Default Scene",
        });
        currentBreakdowns = [newBreakdown];
      }
      setSceneBreakdowns(currentBreakdowns);
      
      const firstSceneId = currentBreakdowns[0]?.id;
      if (firstSceneId) {
        setActiveSceneId(firstSceneId);
      }
      
      const groupedElements = breakdownElements.reduce((acc, el) => {
        if (!acc[el.scene_id]) acc[el.scene_id] = [];
        acc[el.scene_id].push(el);
        return acc;
      }, {});
      setElements(groupedElements);

    } catch (error) {
      console.error('Error loading breakdown data:', error);
      toast.error('Failed to load breakdown data.');
    }
    setIsLoading(false);
  }, [projectId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const generateAIBreakdown = async () => {
    if (!activeSceneId || !project?.script_content) {
      toast.error("No active scene or script content to analyze.");
      return;
    }

    const scriptContent = project.script_content;

    setIsGenerating(true);
    try {
      const prompt = `You are a professional 1st Assistant Director. Analyze the following screenplay content. Identify all breakdown elements required for the scene with the slugline: "${activeBreakdown?.slug_line}". For each element, provide its name, quantity, and assign it to one of the following categories using its slug: ${categories.map(c => `${c.name} (${c.slug})`).join(', ')}.

SCRIPT CONTENT:
---
${scriptContent}
---

Return the elements as a JSON array. Each object in the array must have "name", "quantity", and "category_slug".`;

      const result = await InvokeLLM({
        prompt,
        response_json_schema: {
          type: "object",
          properties: {
            elements: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  name: { type: "string" },
                  quantity: { type: "number" },
                  category_slug: { type: "string", enum: categories.map(c => c.slug) },
                },
                required: ["name", "quantity", "category_slug"],
              },
            },
          },
        },
      });

      if (result && result.elements && result.elements.length > 0) {
        const newElements = result.elements.map(el => ({
          project_id: projectId,
          scene_id: activeSceneId,
          category_slug: el.category_slug,
          name: el.name,
          quantity: el.quantity || 1,
          status: 'identified',
          source: 'auto'
        }));

        await BreakdownElement.bulkCreate(newElements);
        
        toast.success(`AI identified ${newElements.length} new elements for this scene.`);
        await loadData(); // Reload all data to refresh UI
      } else {
        toast.info("AI did not find any new elements to add.");
      }

    } catch (error) {
      console.error("AI Breakdown Error:", error);
      toast.error("Failed to generate AI breakdown.");
    } finally {
      setIsGenerating(false);
    }
  };
  
  const getElementsByCategory = (sceneId) => {
    const sceneElements = elements[sceneId] || [];
    return categories.reduce((acc, category) => {
      acc[category.slug] = sceneElements.filter(el => el.category_slug === category.slug);
      return acc;
    }, {});
  };
  
  const handleItemChange = (sceneId, categorySlug, index, updatedItem) => {
    setElements(prev => {
      const sceneElements = prev[sceneId] || [];
      const categoryElements = sceneElements.filter(el => el.category_slug === categorySlug);
      const otherElements = sceneElements.filter(el => el.category_slug !== categorySlug);
      
      const elementToUpdate = categoryElements[index];
      const newSceneElements = [
        ...otherElements,
        ...categoryElements.map(el => el.id === elementToUpdate.id ? { ...el, ...updatedItem } : el)
      ];
      
      return { ...prev, [sceneId]: newSceneElements };
    });
  };

  const handleAddItem = (sceneId, categorySlug) => {
    const newItem = {
      id: `new-${Date.now()}`,
      project_id: projectId,
      scene_id: sceneId,
      category_slug: categorySlug,
      name: '',
      quantity: 1,
      isNew: true,
    };
    setElements(prev => ({
      ...prev,
      [sceneId]: [...(prev[sceneId] || []), newItem],
    }));
  };

  const handleDeleteItem = (sceneId, itemToDelete) => {
    setElements(prev => ({
      ...prev,
      [sceneId]: (prev[sceneId] || []).filter(item => item.id !== itemToDelete.id),
    }));
    if (!itemToDelete.isNew) {
      // If it's a saved item, we could add it to a "to-be-deleted" list
      // For now, it's just removed from state and will be gone on save.
    }
  };

  const handleSave = async () => {
    if (!activeSceneId) return null;
    setIsSaving(true);
    try {
      const sceneElements = elements[activeSceneId] || [];
      const ops = sceneElements.map(el => {
        const { isNew, ...data } = el;
        if (isNew) return BreakdownElement.create(data);
        return BreakdownElement.update(el.id, data);
      });
      await Promise.all(ops);
      await loadData(); // Reload to get clean data with new IDs
      toast.success('Breakdown saved successfully!');
      return activeSceneId;
    } catch (error) {
      console.error('Error saving breakdown:', error);
      toast.error('Failed to save breakdown.');
      return null;
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveAndSync = async () => {
    const sceneId = await handleSave();
    if (!sceneId) return;

    setIsSyncing(true);
    try {
      await syncFromBreakdown({ breakdownId: sceneId, projectId });
      toast.success('Project synced with breakdown changes!');
    } catch (error) {
      console.error('Error syncing breakdown:', error);
      toast.error('Project sync failed.');
    } finally {
      setIsSyncing(false);
    }
  };

  const toggleCategory = (slug) => {
    setOpenCategories(prev =>
      prev.includes(slug) ? prev.filter(s => s !== slug) : [...prev, slug]
    );
  };
  
  if (isLoading) {
    return <div className="flex justify-center items-center h-full"><Loader2 className="w-8 h-8 animate-spin text-[var(--accent)]" /></div>;
  }

  return (
    <div className="h-full flex flex-col bg-[var(--bg)]">
      {/* Header */}
      <div className="flex-shrink-0 flex items-center justify-between bg-[var(--surface-1)] p-3 border-b border-[var(--line)]">
        <div>
          <h2 className="text-lg font-bold">Scene Breakdown</h2>
          <Select value={activeSceneId || ''} onValueChange={setActiveSceneId}>
            <SelectTrigger className="w-64 h-8 mt-1 text-sm bg-[var(--surface-2)]">
              <SelectValue placeholder="Select a scene..." />
            </SelectTrigger>
            <SelectContent>
              {sceneBreakdowns.map(sb => (
                <SelectItem key={sb.id} value={sb.id}>
                  {sb.scene_number}: {sb.slug_line}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex gap-2">
          <Button 
            variant="outline" 
            onClick={generateAIBreakdown} 
            disabled={isSaving || isSyncing || isGenerating || !activeSceneId}
            className="bg-[var(--surface-2)]"
          >
              {isGenerating ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Sparkles className="w-4 h-4 mr-2" />}
              AI Breakdown
          </Button>
          <Button variant="outline" onClick={handleSave} disabled={isSaving || isSyncing || isGenerating} className="bg-[var(--surface-2)]">
            {isSaving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
            Save
          </Button>
          <Button onClick={handleSaveAndSync} disabled={isSaving || isSyncing || isGenerating} className="bg-[var(--accent)] text-white">
            {isSyncing ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <RefreshCw className="w-4 h-4 mr-2" />}
            Save & Sync
          </Button>
        </div>
      </div>

      <div className="flex-grow flex flex-row min-h-0">
        {/* Left Panel: Script */}
        <div className="w-2/3 border-r border-[var(--line)]">
          <ScrollArea className="h-full bg-[var(--surface-1)]">
            <div className="p-8 font-mono text-sm leading-loose">
              <pre>{project?.script_content || 'No script content available.'}</pre>
            </div>
          </ScrollArea>
        </div>
        
        {/* Right Panel: Breakdown Elements */}
        <div className="w-1/3">
          <ScrollArea className="h-full bg-[var(--bg)] p-4">
            <div className="space-y-3">
              {categories.map((category) => {
                const isOpened = openCategories.includes(category.slug);
                const items = activeSceneId ? getElementsByCategory(activeSceneId)[category.slug] : [];
                
                return (
                  <Collapsible key={category.slug} open={isOpened} onOpenChange={() => toggleCategory(category.slug)}>
                    <Card className="bg-[var(--surface-1)] border-[var(--line)] overflow-hidden">
                      <CollapsibleTrigger asChild>
                        <CardHeader className="p-3 flex flex-row items-center justify-between cursor-pointer hover:bg-[var(--surface-2)]">
                          <div className="flex items-center gap-3">
                             <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: category.color }}></div>
                             <CardTitle className="text-base font-semibold capitalize">{category.name}</CardTitle>
                             <span className="text-xs font-mono px-2 py-0.5 bg-[var(--surface-2)] rounded-full">{items.length}</span>
                          </div>
                          {isOpened ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                        </CardHeader>
                      </CollapsibleTrigger>
                      <CollapsibleContent>
                        <CardContent className="p-3 pt-0 space-y-2">
                          {items.map((item, index) => (
                            <BreakdownItem
                              key={item.id}
                              item={item}
                              onUpdate={(updated) => handleItemChange(activeSceneId, category.slug, index, updated)}
                              onDelete={() => handleDeleteItem(activeSceneId, item)}
                            />
                          ))}
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleAddItem(activeSceneId, category.slug)}
                            className="w-full border-dashed bg-transparent hover:bg-[var(--surface-2)]"
                          >
                            <Plus className="w-4 h-4 mr-2" />
                            Add {category.name}
                          </Button>
                        </CardContent>
                      </CollapsibleContent>
                    </Card>
                  </Collapsible>
                )
              })}
            </div>
          </ScrollArea>
        </div>
      </div>
    </div>
  );
}
