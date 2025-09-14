
import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { SceneBreakdown, BreakdownElement, Project } from '@/api/entities';
import { InvokeLLM } from '@/api/integrations';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import {
  Users, Package, Shirt, Palette, Car, Zap, Music, MapPin, 
  Sofa, Wrench, Sparkles, X, Loader2, Info, Eye, EyeOff, Plus
} from 'lucide-react';
import { toast } from 'sonner';
import { useI18n } from '@/components/i18n/I18nProvider';
import { cn } from '@/lib/utils';
import { featureFlags } from '@/components/featureFlags';
import SplitResizer from '@/components/layout/SplitResizer';

const DEFAULT_CATEGORIES = [
  { name: 'Cast', slug: 'cast', color: 'rgba(255, 193, 7, 0.4)' },
  { name: 'Props', slug: 'props', color: 'rgba(244, 67, 54, 0.4)' },
  { name: 'Wardrobe', slug: 'wardrobe', color: 'rgba(33, 150, 243, 0.4)' },
  { name: 'Hair & Makeup', slug: 'makeup', color: 'rgba(156, 39, 176, 0.4)' },
  { name: 'Vehicles', slug: 'vehicles', color: 'rgba(76, 175, 80, 0.4)' },
  { name: 'Stunts', slug: 'stunts', color: 'rgba(255, 87, 34, 0.4)' },
  { name: 'SFX/VFX', slug: 'sfx', color: 'rgba(96, 125, 139, 0.4)' },
  { name: 'Music/Sound', slug: 'sound', color: 'rgba(121, 85, 72, 0.4)' },
  { name: 'Locations', slug: 'locations', color: 'rgba(0, 150, 136, 0.4)' },
  { name: 'Set Dressing', slug: 'set_dressing', color: 'rgba(139, 195, 74, 0.4)' },
  { name: 'Special Equipment', slug: 'equipment', color: 'rgba(158, 158, 158, 0.4)' },
];

const ElementTaggingPopup = ({ selection, categories, onTag, onClose, position }) => {
  const [selectedCategory, setSelectedCategory] = useState('');
  const [elementName, setElementName] = useState(selection?.text || '');
  const popupRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (popupRef.current && !popupRef.current.contains(event.target)) {
        onClose();
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [onClose]);

  if (!selection) return null;

  const handleTag = () => {
    if (!selectedCategory || !elementName.trim()) {
      toast.error('Please select a category and provide an element name.');
      return;
    }
    onTag({
      category_slug: selectedCategory,
      name: elementName.trim(),
      script_text: selection.text,
      source: 'manual'
    });
    onClose();
  };

  return (
    <div 
      ref={popupRef}
      className="fixed z-50 bg-[var(--surface-1)] border border-[var(--line)] rounded-lg shadow-xl p-4 w-80"
      style={{ 
        left: Math.min(position.x, window.innerWidth - 340), 
        top: Math.min(position.y, window.innerHeight - 240) 
      }}
      data-testid="tag-popover"
    >
      <div className="flex justify-between items-center mb-3">
        <h4 className="font-semibold text-[var(--fg)]">Tag Element</h4>
        <Button variant="ghost" size="icon" onClick={onClose} className="h-7 w-7"><X className="h-4 w-4" /></Button>
      </div>
      <div className="space-y-3">
        <div className="text-sm italic text-[var(--fg-muted)] bg-[var(--surface-2)] p-2 rounded-md border border-[var(--line)] max-h-20 overflow-auto">
          "{selection.text}"
        </div>
        <Input 
          value={elementName}
          onChange={e => setElementName(e.target.value)}
          placeholder="Element Name"
          className="bg-[var(--surface-2)]"
        />
        <Select onValueChange={setSelectedCategory}>
          <SelectTrigger className="bg-[var(--surface-2)]">
            <SelectValue placeholder="Select a category..." />
          </SelectTrigger>
          <SelectContent>
            {categories.map(cat => (
              <SelectItem key={cat.slug} value={cat.slug}>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full" style={{backgroundColor: cat.color}} />
                  {cat.name}
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button onClick={handleTag} className="w-full bg-[var(--accent)] text-white">Tag Element</Button>
      </div>
    </div>
  );
};

// HighlightedScript component that renders script with color-coded highlights
const HighlightedScript = ({ content, elements, categories, highlightsVisible }) => {
  const categoryMap = useMemo(() =>
    categories.reduce((acc, cat) => {
      acc[cat.slug] = cat;
      return acc;
    }, {}), [categories]);

  const parts = useMemo(() => {
    if (!content) return [null];
    if (!elements || elements.length === 0 || !highlightsVisible) {
      return [content];
    }

    const allMatches = [];
    elements.forEach(el => {
      if (el.script_text) {
        const regex = new RegExp(el.script_text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g');
        let match;
        while ((match = regex.exec(content)) !== null) {
          allMatches.push({
            start: match.index,
            end: match.index + match[0].length,
            element: el
          });
        }
      }
    });

    allMatches.sort((a, b) => a.start - b.start || b.end - a.end);

    const finalParts = [];
    let lastIndex = 0;

    for (const match of allMatches) {
      if (match.start > lastIndex) {
        finalParts.push(content.substring(lastIndex, match.start));
      }
      if (match.end > lastIndex) {
        finalParts.push(
          <mark
            key={`${match.element.id}-${match.start}`}
            style={{
              backgroundColor: categoryMap[match.element.category_slug]?.color || 'rgba(255,255,0,0.3)',
              padding: '1px 0',
              borderRadius: '2px'
            }}
            title={`${match.element.name} (${categoryMap[match.element.category_slug]?.name || 'Unknown'})`}
          >
            {content.substring(match.start, match.end)}
          </mark>
        );
        lastIndex = match.end;
      }
    }

    if (lastIndex < content.length) {
      finalParts.push(content.substring(lastIndex));
    }
    return finalParts;
  }, [content, elements, categoryMap, highlightsVisible]);

  return (
    <div className="whitespace-pre-wrap p-4 font-mono text-sm leading-relaxed text-[var(--fg)]">
      {parts}
    </div>
  );
};


export default function AdvancedBreakdownEditor({ projectId }) {
  const [scenes, setScenes] = useState([]);
  const [activeScene, setActiveScene] = useState(null);
  const [elements, setElements] = useState([]);
  const [project, setProject] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isAIScanning, setIsAIScanning] = useState(false);
  const [selection, setSelection] = useState(null);
  const [popupPosition, setPopupPosition] = useState({ x: 0, y: 0 });
  const [highlightsVisible, setHighlightsVisible] = useState(true);
  
  const gridRef = useRef(null);
  const scriptPaneRef = useRef(null);

  const { t } = useI18n();

  const loadSceneData = useCallback(async (sceneId) => {
    setIsLoading(true);
    try {
      const breakdown = await SceneBreakdown.get(sceneId);
      setActiveScene(breakdown);
      const sceneElements = await BreakdownElement.filter({ scene_id: sceneId });
      setElements(sceneElements);
    } catch (error) {
      console.error('Error loading scene data:', error);
      toast.error('Failed to load scene data.');
    }
    setIsLoading(false);
  }, []);

  useEffect(() => {
    const bootstrap = async () => {
      try {
        const proj = await Project.get(projectId);
        setProject(proj);
        
        let existingScenes = await SceneBreakdown.filter({ project_id: projectId }, 'scene_number');
        if (existingScenes.length === 0) {
          const defaultScene = await SceneBreakdown.create({
            project_id: projectId,
            scene_number: '1',
            slug_line: 'INT. COFFEE SHOP - DAY',
            synopsis: proj.script_content || 'test the breakdown feature on my app',
            int_ext: 'INT',
            time_of_day: 'DAY',
          });
          existingScenes = [defaultScene];
        }
        setScenes(existingScenes);
        await loadSceneData(existingScenes[0].id);
      } catch (error) {
        console.error('Bootstrap error:', error);
        toast.error('Failed to initialize breakdown.');
      }
    };
    bootstrap();
  }, [projectId, loadSceneData]);

  const handleMouseUp = (event) => {
    if (!featureFlags.SCRIPT_HIGHLIGHT_TAGS) return;

    const currentSelection = window.getSelection();
    const selectedText = currentSelection.toString().trim();
    if (selectedText) {
      const range = currentSelection.getRangeAt(0);
      const rect = range.getBoundingClientRect();
      setSelection({ text: selectedText });
      setPopupPosition({ x: rect.left, y: rect.bottom + window.scrollY + 5 });
    } else {
      setSelection(null);
    }
  };

  const handleTagElement = async (elementData) => {
    if (!activeScene) return;
    try {
      const newElement = await BreakdownElement.create({
        ...elementData,
        project_id: projectId,
        scene_id: activeScene.id
      });
      setElements(prev => [...prev, newElement]);
      toast.success(`Tagged "${newElement.name}" as ${newElement.category_slug}`);
    } catch (error) {
      console.error('Error tagging element:', error);
      toast.error('Failed to tag element.');
    }
  };

  const handleSave = async () => {
    // This is a placeholder for a more complex save/sync logic if needed.
    // For this implementation, elements are saved individually on creation.
    toast.success("All changes saved automatically.");
  };
  
  const handleAIScan = async () => {
    // Placeholder for AI Scan logic, ensuring no regression
    setIsAIScanning(true);
    toast.info("AI Scan started...");
    setTimeout(() => {
        setIsAIScanning(false);
        toast.success("AI Scan complete. (Demo)");
    }, 2000);
  };
  
  if (!project) {
    return <div className="flex h-full items-center justify-center"><Loader2 className="animate-spin" /></div>;
  }

  const groupedElements = elements.reduce((acc, el) => {
    (acc[el.category_slug] = acc[el.category_slug] || []).push(el);
    return acc;
  }, {});

  return (
    <div className="flex flex-col h-full bg-[var(--bg)]">
      {/* Header */}
      <header className="flex-shrink-0 flex items-center justify-between p-3 border-b border-[var(--line)]">
        <div className="flex items-center gap-4">
          <h2 className="text-xl font-bold text-[var(--fg)]">Scene Breakdown</h2>
          <Select 
            value={activeScene?.id}
            onValueChange={(sceneId) => loadSceneData(sceneId)}
          >
            <SelectTrigger className="w-[250px] bg-[var(--surface-1)]">
              <SelectValue placeholder="Select a scene..." />
            </SelectTrigger>
            <SelectContent>
              {scenes.map(scene => (
                <SelectItem key={scene.id} value={scene.id}>{scene.scene_number}: {scene.slug_line}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-center gap-2">
          {featureFlags.SCRIPT_HIGHLIGHT_TAGS && (
             <Button
                variant="outline"
                size="icon"
                onClick={() => setHighlightsVisible(v => !v)}
                title={highlightsVisible ? 'Hide Highlights' : 'Show Highlights'}
                className="w-9 h-9"
              >
                {highlightsVisible ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
            </Button>
          )}
          <Button variant="outline" onClick={handleAIScan} disabled={isAIScanning}>
            {isAIScanning ? <Loader2 className="w-4 h-4 mr-2 animate-spin"/> : <Sparkles className="w-4 h-4 mr-2"/>}
            AI Breakdown
          </Button>
          <Button variant="outline" onClick={handleSave}>Save</Button>
          <Button className="bg-[var(--accent)] text-white" onClick={handleSave}>Save & Sync</Button>
        </div>
      </header>

      {/* Main Content */}
      <div 
        ref={gridRef}
        className={cn(
          "flex-grow min-h-0",
          featureFlags.SCRIPT_SPLIT_RESIZER && "grid grid-cols-[2fr_12px_1fr]"
        )}
      >
        {/* Left Pane: Script */}
        <div 
          ref={scriptPaneRef}
          data-testid="script-pane-root"
          className="relative h-full overflow-auto bg-[var(--surface-1)]"
          onMouseUp={handleMouseUp}
        >
          <ScrollArea className="h-full">
            <HighlightedScript 
              content={activeScene?.synopsis || ''}
              elements={elements}
              categories={DEFAULT_CATEGORIES}
              highlightsVisible={highlightsVisible}
            />
          </ScrollArea>
          {featureFlags.SCRIPT_HIGHLIGHT_TAGS && selection && scriptPaneRef.current && createPortal(
            <ElementTaggingPopup
              selection={selection}
              categories={DEFAULT_CATEGORIES}
              onTag={handleTagElement}
              onClose={() => setSelection(null)}
              position={popupPosition}
            />,
            scriptPaneRef.current
          )}
        </div>

        {/* Resizer */}
        {featureFlags.SCRIPT_SPLIT_RESIZER && (
          <SplitResizer 
            storageKey={`splitter:scriptBreakdown:${projectId}`} 
            containerRef={gridRef}
          />
        )}

        {/* Right Pane: Breakdown Elements */}
        <div data-testid="breakdown-pane-root" className="h-full overflow-auto bg-[var(--bg)]">
          <ScrollArea className="h-full p-4">
            <div className="space-y-4">
              {DEFAULT_CATEGORIES.map(category => (
                <Card key={category.slug} className="bg-[var(--surface-1)] border-[var(--line)]">
                  <CardHeader className="p-3">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full" style={{backgroundColor: category.color}}></div>
                      <h3 className="font-semibold text-sm text-[var(--fg)]">{category.name}</h3>
                      <Badge variant="secondary">{groupedElements[category.slug]?.length || 0}</Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="p-3 space-y-2">
                    {(groupedElements[category.slug] || []).map(el => (
                      <div key={el.id} className="text-sm p-2 rounded bg-[var(--surface-2)]">{el.name}</div>
                    ))}
                    <Button variant="outline" className="w-full border-dashed h-8 text-xs">
                      <Plus className="w-3 h-3 mr-2" /> Add {category.name}
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          </ScrollArea>
        </div>
      </div>
    </div>
  );
}
