
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Project, BreakdownElement, ScriptRevision } from '@/api/entities';
import { InvokeLLM } from '@/api/integrations';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  Plus, Tag, Sparkles, Loader2, X, Save, Users, MapPin,
  Package, Shirt, Car, Camera, Palette, Music, Zap, RefreshCw, Edit
} from 'lucide-react';
import { toast } from "sonner";
import { useLanguage } from "@/components/language/LanguageProvider";
import { cn } from "@/lib/utils";
import { useTheme } from '@/components/theme/ThemeProvider';
import { CatalogItem } from "@/api/entities";
import { Shot } from "@/api/entities";

const breakdownCategories = {
  cast_members: { label: 'Cast Members', icon: Users, color: 'bg-blue-100 text-blue-800 border-blue-200' },
  locations: { label: 'Locations', icon: MapPin, color: 'bg-green-100 text-green-800 border-green-200' },
  props: { label: 'Props', icon: Package, color: 'bg-purple-100 text-purple-800 border-purple-200' },
  costumes: { label: 'Costumes', icon: Shirt, color: 'bg-pink-100 text-pink-800 border-pink-200' },
  vehicles: { label: 'Vehicles', icon: Car, color: 'bg-yellow-100 text-yellow-800 border-yellow-200' },
  special_effects: { label: 'Special Effects', icon: Zap, color: 'bg-red-100 text-red-800 border-red-200' },
  makeup: { label: 'Makeup', icon: Palette, color: 'bg-orange-100 text-orange-800 border-orange-200' },
  sound: { label: 'Sound', icon: Music, color: 'bg-indigo-100 text-indigo-800 border-indigo-200' }
};

export default function ScriptBreakdownEditor({ projectId }) {
  const [project, setProject] = useState(null);
  const [content, setContent] = useState('');
  const [elements, setElements] = useState([]);
  const [taggedElements, setTaggedElements] = useState([]);
  const [selectedText, setSelectedText] = useState('');
  const [selectionRange, setSelectionRange] = useState(null);
  const [showTagPopup, setShowTagPopup] = useState(false);
  const [popupPosition, setPopupPosition] = useState({ x: 0, y: 0 });
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newElementData, setNewElementData] = useState({});
  const [editingElement, setEditingElement] = useState(null);
  const textareaRef = useRef(null);
  const { translate, isRTL } = useLanguage();
  const { getCategoryClassNames } = useTheme();

  // Helper function to extract scene number
  const extractSceneNumber = useCallback((scriptContent, startIndex) => {
    // Find the closest scene heading before the selection
    const textBeforeSelection = scriptContent.substring(0, startIndex);
    const lines = textBeforeSelection.split('\n');
    let sceneNumber = null;

    // Search backwards for a common scene heading pattern (e.g., INT. HOUSE - DAY)
    for (let i = lines.length - 1; i >= 0; i--) {
      const line = lines[i].trim();
      // Simple regex to match scene headings like "INT. [LOCATION] - [TIME]" or just "SCENE 1"
      const sceneHeadingMatch = line.match(/^(INT\.|EXT\.|INT\/EXT\.)\s.+?(\s-\s.+)?$|^SCENE\s(\d+\w*)/i);
      if (sceneHeadingMatch) {
        // If it's a "SCENE N" type, extract N
        if (sceneHeadingMatch[3]) {
          sceneNumber = sceneHeadingMatch[3];
        } else {
          // For INT/EXT, extract the first part as a simple identifier or hash the line
          sceneNumber = line.split(/\s-\s/)[0].replace(/^(INT\.|EXT\.|INT\/EXT\.)\s/i, '').trim();
          // Or a more robust way might be to generate a unique ID based on the scene title
          // For simplicity, we'll just take a part of it.
        }
        break;
      }
    }

    // Fallback: If no explicit scene number is found, use a line-based identifier or a default.
    // For now, let's keep it null if not explicitly found.
    return sceneNumber;
  }, []);

  const clearSelection = useCallback(() => {
    setSelectionRange(null);
    setSelectedText('');
    setShowTagPopup(false);
  }, []);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const fetchedProject = await Project.get(projectId);
      setProject(fetchedProject);
      setContent(fetchedProject.script_content || '');

      const fetchedElements = await BreakdownElement.filter({ project_id: projectId }, 'scene_number');
      setElements(fetchedElements);
      setTaggedElements(fetchedElements.filter(el => el.script_start !== null));
    } catch (error) {
      console.error('Error loading data:', error);
      toast.error('Failed to load script and breakdown data.');
      // Ensure states are cleared even on error to prevent partial/stale data
      setProject(null);
      setContent('');
      setElements([]);
      setTaggedElements([]);
    }
    setIsLoading(false);
  }, [projectId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleTextSelection = useCallback(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;

    if (start !== end) {
      const selectedText = content.substring(start, end);
      setSelectedText(selectedText);
      setSelectionRange({ start, end });

      const rect = textarea.getBoundingClientRect();
      const textBeforeSelection = content.substring(0, start);
      const lines = textBeforeSelection.split('\n');
      const currentLine = lines.length - 1;
      const lineHeight = 24;

      setPopupPosition({
        x: rect.left + 10,
        y: rect.top + (currentLine * lineHeight) + 30
      });
      setShowTagPopup(true);
    } else {
      clearSelection();
    }
  }, [content, clearSelection]);

  const createTaggedElement = async (elementType, customData = {}) => {
    if (!selectionRange || !selectedText) {
      toast.error('Cannot tag element without active text selection.');
      return;
    }

    setIsSaving(true);
    const elementData = {
      project_id: projectId,
      element_type: elementType,
      name: customData.name || selectedText,
      description: customData.description || '',
      quantity: customData.quantity || 1,
      scene_number: customData.scene_number || extractSceneNumber(content, selectionRange.start),
      script_start: selectionRange.start,
      script_end: selectionRange.end,
      script_text: selectedText,
      source: 'script' // Indicate that this element came from script tagging
    };

    try {
      const newElement = await BreakdownElement.create(elementData);
      setElements(prev => [...prev, newElement]);
      setTaggedElements(prev => [...prev, newElement]);
      clearSelection();
      setShowCreateForm(false);
      setNewElementData({});
      toast.success(`"${selectedText}" tagged as ${breakdownCategories[elementType]?.label || elementType}`);
    } catch (error) {
      console.error('Error creating tagged element:', error);
      toast.error('Failed to create breakdown element.');
    }
    setIsSaving(false);
  };

  const handleSaveAndSync = async () => {
    setIsSaving(true);
    try {
      await Project.update(project.id, { script_content: content });

      const revisions = await ScriptRevision.filter({ project_id: projectId }, '-created_date');
      const newRevisionNumber = `v${revisions.length + 1}`;
      await ScriptRevision.create({
        project_id: projectId,
        revision_number: newRevisionNumber,
        content: content,
        notes: `Auto-saved on ${new Date().toLocaleString()}`,
        is_current: true
      });

      toast.success('Script saved successfully');

      if (elements.length > 0) {
        await handleSyncDownstream();
      }
    } catch (error) {
      console.error('Error saving script:', error);
      toast.error('Failed to save script');
    }
    setIsSaving(false);
  };

  const removeTag = async (elementId) => {
    if (!elementId) {
      console.warn('No element ID provided for removal');
      return;
    }

    // Check if element exists in our local state first
    const elementExists = elements.find(el => el.id === elementId) || taggedElements.find(el => el.id === elementId);

    if (!elementExists) {
      console.warn('Element not found in local state, removing from UI only:', elementId);
      // Just remove from UI state if it doesn't exist locally
      setElements(prev => prev.filter(el => el.id !== elementId));
      setTaggedElements(prev => prev.filter(el => el.id !== elementId));
      toast.info('Element was already removed or not found locally.');
      return;
    }

    try {
      // Try to delete from backend
      await BreakdownElement.delete(elementId);

      // Remove from local state
      setElements(prev => prev.filter(el => el.id !== elementId));
      setTaggedElements(prev => prev.filter(el => el.id !== elementId));

      toast.success('Element removed successfully');
    } catch (error) {
      console.error('Error removing element:', error);

      // If it's a 404 error, the element was already deleted, so just remove from UI
      if (error.response?.status === 404 || error.message?.includes('not found')) {
        console.log('Element already deleted on backend, removing from UI only');
        setElements(prev => prev.filter(el => el.id !== elementId));
        setTaggedElements(prev => prev.filter(el => el.id !== elementId));
        toast.info('Element was already removed from the server.');
      } else {
        // For other errors, show error message
        toast.error('Failed to remove element.');
      }
    }
  };

  const runAIBreakdown = async () => {
    setIsSaving(true);
    try {
      const prompt = isRTL
        ? `قم بتحليل النص التالي من السيناريو واستخرج جميع العناصر المطلوبة للإنتاج. قم بتصنيف العناصر إلى الفئات التالية: cast_members, locations, props, costumes, vehicles,visual_effects, special_effects, makeup, sound. النص:\n\n${content}`
        : `Analyze the following screenplay text and extract all production elements needed. Categorize elements into: cast_members, locations, props, costumes, vehicles, visual_effects, special_effects, makeup, sound. Text:\n\n${content}`;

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
                  element_type: { type: "string" },
                  description: { type: "string" },
                  quantity: { type: "number" }
                }
              }
            }
          }
        }
      });

      if (result && result.elements) {
        for (const elementData of result.elements) {
          const newElement = await BreakdownElement.create({
            ...elementData,
            project_id: projectId,
            source: 'ai' // Mark AI-generated elements
          });
          setElements(prev => [...prev, newElement]);
        }
        toast.success('AI breakdown completed');
      }
    } catch (error) {
      console.error('AI Breakdown Error:', error);
      toast.error('Failed to run AI breakdown');
    }
    setIsSaving(false);
  };

  const handleSyncDownstream = async () => {
    setIsSyncing(true);
    toast.info("Syncing breakdown to Catalog and Shot List...");

    try {
      const catalogPromises = [];
      const sceneNumbersWithElements = new Set();

      // 1. Sync Catalog Items with proper element IDs for budget connection
      for (const element of elements) {
        if (!element.name || !element.element_type) continue;

        if (element.scene_number) {
          sceneNumbersWithElements.add(element.scene_number);
        }

        const promise = (async () => {
          const existingItems = await CatalogItem.filter({
            project_id: projectId,
            name: element.name,
            category: element.element_type
          });

          if (existingItems.length === 0) {
            await CatalogItem.create({
              project_id: projectId,
              category: element.element_type,
              name: element.name,
              description: element.description || `Auto-generated from breakdown.`,
              quantity_needed: element.quantity || 1,
              source: 'build',
              status: 'needed',
              scenes_used: element.scene_number ? [element.scene_number] : [],
              // Store the breakdown element ID for budget connection
              breakdown_element_id: element.id
            });
          } else {
            // Update existing item to ensure breakdown connection
            const existing = existingItems[0];
            const updatedSceneIds = [...(existing.scenes_used || [])];
            if (element.scene_number && !updatedSceneIds.includes(element.scene_number)) {
              updatedSceneIds.push(element.scene_number);
            }

            await CatalogItem.update(existing.id, {
              scenes_used: updatedSceneIds,
              quantity_needed: Math.max(existing.quantity_needed || 0, element.quantity || 1),
              breakdown_element_id: element.id // Maintain connection
            });
          }
        })();
        catalogPromises.push(promise);
      }
      await Promise.all(catalogPromises);

      // 2. Sync Shot List
      const shotPromises = [];
      for (const sceneNum of sceneNumbersWithElements) {
        if (!sceneNum) continue;

        const promise = (async () => {
          const existingShots = await Shot.filter({ project_id: projectId, scene_number: sceneNum });

          if (existingShots.length === 0) {
            await Shot.create({
              project_id: projectId,
              scene_number: sceneNum,
              shot_number: "1",
              description: `Master shot for Scene ${sceneNum} (auto-generated)`,
              shot_type: 'wide',
              camera_movement: 'static',
              duration: 10,
              order: parseInt(sceneNum) || 0,
            });
          }
        })();
        shotPromises.push(promise);
      }
      await Promise.all(shotPromises);
      toast.success("Sync to downstream completed successfully.");

    } catch (error) {
      console.error("Downstream sync failed:", error);
      toast.error("An error occurred during the sync.");
    } finally {
      setIsSyncing(false);
    }
  };

  const editElement = (element) => {
    setNewElementData({
      element_type: element.element_type,
      name: element.name,
      description: element.description || '',
      quantity: element.quantity || 1,
      scene_number: element.scene_number || ''
    });
    setEditingElement(element);
    setShowCreateForm(true);
  };

  const updateElement = async (elementId, elementData) => {
    if (!elementId) {
      toast.error('Invalid element ID for update.');
      return;
    }

    setIsSaving(true);
    try {
      // Check if element exists before attempting to update
      const existingElement = elements.find(el => el.id === elementId) || taggedElements.find(el => el.id === elementId);

      if (!existingElement) {
        toast.error('Element not found in local state, cannot update.');
        setIsSaving(false);
        return;
      }

      await BreakdownElement.update(elementId, elementData);

      // Update local state
      setElements(prev => prev.map(el =>
        el.id === elementId ? { ...el, ...elementData } : el
      ));
      setTaggedElements(prev => prev.map(el =>
        el.id === elementId ? { ...el, ...elementData } : el
      ));

      setShowCreateForm(false);
      setEditingElement(null);
      setNewElementData({});
      toast.success('Element updated successfully');
    } catch (error) {
      console.error('Error updating element:', error);
      if (error.response?.status === 404 || error.message?.includes('not found')) {
        toast.error('Element no longer exists on the server and cannot be updated.');
        // Remove from local state if it doesn't exist on backend
        setElements(prev => prev.filter(el => el.id !== elementId));
        setTaggedElements(prev => prev.filter(el => el.id !== elementId));
        setShowCreateForm(false);
        setEditingElement(null);
      } else {
        toast.error('Failed to update element.');
      }
    }
    setIsSaving(false);
  };

  const handleElementFormSubmit = async () => {
    if (editingElement) {
      await updateElement(editingElement.id, newElementData);
    } else if (selectionRange) {
      await createTaggedElement(newElementData.element_type, newElementData);
    }
  };

  // Render script with highlighted tagged elements
  const renderScriptWithHighlights = () => {
    if (taggedElements.length === 0) {
      return content;
    }

    const sortedTags = [...taggedElements].sort((a, b) => a.script_start - b.script_start);
    let result = [];
    let lastIndex = 0;

    sortedTags.forEach((tag) => {
      // Add text before tag
      result.push(content.substring(lastIndex, tag.script_start));

      // Add highlighted tag
      const categoryStyle = getCategoryClassNames(tag.element_type);
      result.push(
        <span
          key={tag.id}
          className={cn(
            "px-1 rounded-sm border cursor-pointer transition-opacity hover:opacity-80",
            categoryStyle
          )}
          title={`${breakdownCategories[tag.element_type]?.label || tag.element_type}: ${tag.name} (Click to edit)`}
          onClick={() => editElement(tag)}
        >
          {content.substring(tag.script_start, tag.script_end)}
        </span>
      );

      lastIndex = tag.script_end;
    });

    // Add remaining text
    result.push(content.substring(lastIndex));

    return result;
  };

  // Tag Selection Popup Component
  const TagSelectionPopup = () => (
    <Popover open={showTagPopup} onOpenChange={setShowTagPopup}>
      <PopoverTrigger asChild>
        <div style={{ position: 'absolute', left: popupPosition.x, top: popupPosition.y, pointerEvents: 'none' }} />
      </PopoverTrigger>
      <PopoverContent className="w-80 p-4 bg-[var(--surface-1)] border-[var(--line)]">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-[var(--fg)]">Tag: "{selectedText}"</h3>
            <button onClick={() => setShowTagPopup(false)}>
              <X className="w-4 h-4 text-[var(--fg-muted)]" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {Object.entries(breakdownCategories).map(([key, category]) => (
              <button
                key={key}
                onClick={() => {
                  setNewElementData({ element_type: key, name: selectedText, scene_number: extractSceneNumber(content, selectionRange.start) });
                  setShowCreateForm(true);
                  setShowTagPopup(false); // Close tag popup when form opens
                }}
                className={cn(
                  "flex items-center gap-2 p-2 rounded-lg border text-sm font-medium transition-all hover:scale-105",
                  getCategoryClassNames(key)
                )}
              >
                <category.icon className="w-4 h-4" />
                {translate(key) || category.label}
              </button>
            ))}
          </div>

          <button
            onClick={() => createTaggedElement('props', { name: selectedText, scene_number: extractSceneNumber(content, selectionRange.start) })}
            className="w-full py-2 px-4 bg-[var(--accent)] text-[var(--surface-1)] rounded-lg hover:opacity-90 transition-opacity"
          >
            Quick Tag as Prop
          </button>
        </div>
      </PopoverContent>
    </Popover>
  );

  // Element Creation/Edit Form
  const ElementForm = () => (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
      <div className="bg-[var(--surface-1)] p-6 rounded-2xl w-96 max-h-[80vh] overflow-y-auto border border-[var(--line)] shadow-[var(--shadow-2)]">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-[var(--fg)]">
            {editingElement ? 'Edit Breakdown Element' : 'Create Breakdown Element'}
          </h3>
          <button onClick={() => {
            setShowCreateForm(false);
            setEditingElement(null);
            setNewElementData({});
            clearSelection(); // Clear selection when closing form
          }}>
            <X className="w-5 h-5 text-[var(--fg-muted)]" />
          </button>
        </div>

        <div className="space-y-4">
          {!editingElement && (
            <div>
              <Label className="text-[var(--fg-muted)]">Selected Text</Label>
              <Input value={selectedText} disabled className="bg-[var(--surface-2)] text-[var(--fg)] border-[var(--line)]" />
            </div>
          )}

          <div>
            <Label className="text-[var(--fg-muted)]">Element Type</Label>
            <Select
              value={newElementData.element_type || 'props'}
              onValueChange={(value) => setNewElementData({...newElementData, element_type: value})}
            >
              <SelectTrigger className="bg-[var(--surface-2)] text-[var(--fg)] border-[var(--line)]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-[var(--surface-1)] text-[var(--fg)] border-[var(--line)]">
                {Object.entries(breakdownCategories).map(([key, category]) => (
                  <SelectItem key={key} value={key}>
                    <div className="flex items-center gap-2">
                      <category.icon className="w-4 h-4" />
                      {category.label}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label className="text-[var(--fg-muted)]">Name</Label>
            <Input
              value={newElementData.name || ''}
              onChange={(e) => setNewElementData({...newElementData, name: e.target.value})}
              className={cn("text-left bg-[var(--surface-2)] text-[var(--fg)] border-[var(--line)]", isRTL ? "text-right" : "")}
              dir={isRTL ? "rtl" : "ltr"}
            />
          </div>

          <div>
            <Label className="text-[var(--fg-muted)]">Description</Label>
            <Textarea
              value={newElementData.description || ''}
              onChange={(e) => setNewElementData({...newElementData, description: e.target.value})}
              className={cn("text-left bg-[var(--surface-2)] text-[var(--fg)] border-[var(--line)]", isRTL ? "text-right" : "")}
              dir={isRTL ? "rtl" : "ltr"}
              rows={3}
            />
          </div>

          <div>
            <Label className="text-[var(--fg-muted)]">Quantity</Label>
            <Input
              type="number"
              value={newElementData.quantity || 1}
              onChange={(e) => setNewElementData({...newElementData, quantity: parseInt(e.target.value) || 1})}
              min="1"
              className="bg-[var(--surface-2)] text-[var(--fg)] border-[var(--line)]"
            />
          </div>

          <div>
            <Label className="text-[var(--fg-muted)]">Scene Number</Label>
            <Input
              value={newElementData.scene_number || ''}
              onChange={(e) => setNewElementData({...newElementData, scene_number: e.target.value})}
              placeholder="e.g., 1, 2A, etc."
              className="bg-[var(--surface-2)] text-[var(--fg)] border-[var(--line)]"
            />
          </div>
        </div>

        <div className="flex gap-3 mt-6">
          <Button variant="outline" onClick={() => {
            setShowCreateForm(false);
            setEditingElement(null);
            setNewElementData({});
            clearSelection();
          }} className="flex-1 bg-[var(--surface-2)] text-[var(--fg)] border-[var(--line)] hover:bg-[var(--surface-1)]">
            {translate('cancel')}
          </Button>
          <Button
            onClick={handleElementFormSubmit}
            className="flex-1 bg-[var(--accent)] text-[var(--surface-1)]"
            disabled={isSaving}
          >
            {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Tag className="w-4 h-4" />}
            {editingElement ? 'Update' : translate('create')}
          </Button>
        </div>
      </div>
    </div>
  );

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
          <p className="text-gray-600">Loading script breakdown...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full bg-[var(--bg)]">
      {/* Script Editor Section */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <div className="p-4 border-b border-[var(--line)] flex items-center justify-between bg-[var(--surface-1)]">
          <div>
            <h2 className="text-xl font-semibold text-[var(--fg)]">Script Breakdown</h2>
            <p className="text-sm text-[var(--fg-muted)]">Highlight text to tag breakdown elements</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={runAIBreakdown} disabled={isSaving || isSyncing} className="bg-[var(--surface-2)] text-[var(--fg)] hover:bg-[var(--surface-1)] border-[var(--line)]">
              <Sparkles className="w-4 h-4 mr-2" />
              AI Breakdown
            </Button>
            <Button onClick={handleSaveAndSync} disabled={isSaving || isSyncing} className="bg-[var(--accent)] text-[var(--surface-1)]">
              {isSaving || isSyncing ? (
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
              ) : (
                <Save className="w-4 h-4 mr-2" />
              )}
              {isSaving ? 'Saving...' : isSyncing ? 'Syncing...' : 'Save & Sync'}
            </Button>
          </div>
        </div>

        {/* Script Content */}
        <div className="flex-1 p-6 relative bg-[var(--surface-1)]">
          <Textarea
            ref={textareaRef}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            onMouseUp={handleTextSelection}
            onKeyUp={handleTextSelection}
            placeholder={isRTL
              ? "اكتب سيناريوك هنا... حدد النص لإضافة عناصر التفكيك"
              : "Write your script here... Select text to tag breakdown elements"
            }
            className={cn(
              "w-full h-full bg-transparent border-none focus-visible:ring-0 resize-none text-[var(--fg)] leading-loose font-mono",
              isRTL ? "text-right text-lg" : "text-left text-sm"
            )}
            dir={isRTL ? "rtl" : "ltr"}
            spellCheck="false"
          >
            {renderScriptWithHighlights()}
          </Textarea>
        </div>
      </div>

      {/* Breakdown Elements Sidebar */}
      <div className="w-80 border-l border-[var(--line)] flex flex-col bg-[var(--surface-2)]">
        <div className="p-4 border-b border-[var(--line)]">
          <h3 className="font-semibold text-[var(--fg)] mb-2">Breakdown Elements</h3>
          <p className="text-sm text-[var(--fg-muted)]">{elements.length} elements identified</p>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {Object.entries(
            elements.reduce((acc, element) => {
              const type = element.element_type;
              if (!acc[type]) acc[type] = [];
              acc[type].push(element);
              return acc;
            }, {})
          ).map(([type, typeElements]) => {
            const category = breakdownCategories[type];
            return (
              <div key={type} className="rounded-xl p-3 bg-[var(--surface-1)] border border-[var(--line)]">
                <div className="flex items-center gap-2 mb-3">
                  {category?.icon && <category.icon className="w-4 h-4 text-[var(--fg-muted)]" />}
                  <h4 className="font-medium text-[var(--fg)] text-sm">
                    {translate(type) || category?.label || type} ({typeElements.length})
                  </h4>
                </div>
                <div className="space-y-2">
                  {typeElements.map((element) => (
                    <div
                      key={element.id}
                      className={cn(
                        "group p-2 rounded-lg text-xs border transition-all hover:scale-105 cursor-pointer",
                        getCategoryClassNames(type),
                        "relative"
                      )}
                      title={element.script_start ? 'Click to edit or remove tag' : 'Manual element - click to edit'}
                      onClick={() => editElement(element)}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="font-medium">{element.name}</div>
                          {element.description && (
                            <div className="opacity-80 mt-1">{element.description}</div>
                          )}
                          <div className="opacity-70 mt-1">Qty: {element.quantity}</div>
                          {element.scene_number && (
                            <div className="opacity-70 text-xs">Scene: {element.scene_number}</div>
                          )}
                        </div>
                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              editElement(element);
                            }}
                            className="p-1 rounded hover:bg-white/20 transition-colors"
                            title="Edit element"
                          >
                            <Edit className="w-3 h-3" />
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              if (window.confirm('Are you sure you want to delete this element? This action cannot be undone.')) {
                                removeTag(element.id);
                              }
                            }}
                            className="p-1 rounded hover:bg-red-500/20 text-red-600 transition-colors"
                            title="Delete element"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}

          {elements.length === 0 && (
            <div className="text-center py-8 text-[var(--fg-muted)]">
              <Tag className="w-12 h-12 mx-auto mb-2 opacity-50" />
              <p>No breakdown elements yet</p>
              <p className="text-xs">Highlight script text to start tagging</p>
            </div>
          )}
        </div>
      </div>

      {/* Tag Selection Popup */}
      <TagSelectionPopup />

      {/* Element Creation Form */}
      {showCreateForm && <ElementForm />}
    </div>
  );
}
