import React, { useState, useEffect, useMemo } from 'react';
import { Project } from '@/api/entities';
import { Loader2, LayoutGrid, Sun, Moon, Edit, Save, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';

const parseScenes = (content) => {
  if (!content) return [];
  
  const sceneHeadings = content.match(/^(INT\.|EXT\.)[^\n]*/gm) || [];
  
  return sceneHeadings.map((heading, index) => {
    const parts = heading.replace(/^(INT\.|EXT\.)\s*/, '').split(' - ');
    const location = parts[0] || 'Unknown Location';
    const time = parts[1] || 'Unknown Time';
    const intExt = heading.startsWith('INT.') ? 'INT.' : 'EXT.';
    
    // Find content of the scene
    const startIndex = content.indexOf(heading);
    const nextHeadingIndex = index + 1 < sceneHeadings.length ? content.indexOf(sceneHeadings[index + 1], startIndex) : content.length;
    const sceneContent = content.substring(startIndex + heading.length, nextHeadingIndex).trim();
    const characters = [...new Set(sceneContent.match(/^[A-Z\s0-9()]+$/gm)?.map(c => c.trim()))];

    return {
      id: `${index + 1}-${location}`,
      number: index + 1,
      intExt,
      location,
      time,
      characters: characters.filter(c => c.length > 1 && !c.includes('\n')),
      summary: sceneContent.split('\n')[0] || 'No description.',
      heading: heading
    };
  });
};

const SceneEditForm = ({ scene, onSave, onCancel }) => {
  const [formData, setFormData] = useState({
    intExt: scene.intExt,
    location: scene.location,
    time: scene.time,
    summary: scene.summary
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(scene.id, formData);
  };

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
      <div className="bg-[var(--surface-1)] p-6 rounded-2xl w-96 max-h-[80vh] overflow-y-auto border border-[var(--line)] shadow-[var(--shadow-2)]">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-[var(--fg)]">Edit Scene {scene.number}</h3>
          <button onClick={onCancel}>
            <X className="w-5 h-5 text-[var(--fg-muted)]" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-[var(--fg-muted)] mb-2">Interior/Exterior</label>
            <Select value={formData.intExt} onValueChange={(value) => setFormData({...formData, intExt: value})}>
              <SelectTrigger className="bg-[var(--surface-2)] border-[var(--line)] text-[var(--fg)]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-[var(--surface-1)] border-[var(--line)]">
                <SelectItem value="INT.">Interior</SelectItem>
                <SelectItem value="EXT.">Exterior</SelectItem>
                <SelectItem value="INT./EXT.">Interior/Exterior</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <label className="block text-sm font-medium text-[var(--fg-muted)] mb-2">Location</label>
            <Input
              value={formData.location}
              onChange={(e) => setFormData({...formData, location: e.target.value})}
              className="bg-[var(--surface-2)] border-[var(--line)] text-[var(--fg)]"
              placeholder="Living room, Office building, etc."
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[var(--fg-muted)] mb-2">Time of Day</label>
            <Select value={formData.time} onValueChange={(value) => setFormData({...formData, time: value})}>
              <SelectTrigger className="bg-[var(--surface-2)] border-[var(--line)] text-[var(--fg)]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-[var(--surface-1)] border-[var(--line)]">
                <SelectItem value="DAY">Day</SelectItem>
                <SelectItem value="NIGHT">Night</SelectItem>
                <SelectItem value="MORNING">Morning</SelectItem>
                <SelectItem value="AFTERNOON">Afternoon</SelectItem>
                <SelectItem value="EVENING">Evening</SelectItem>
                <SelectItem value="DAWN">Dawn</SelectItem>
                <SelectItem value="DUSK">Dusk</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <label className="block text-sm font-medium text-[var(--fg-muted)] mb-2">Scene Summary</label>
            <Textarea
              value={formData.summary}
              onChange={(e) => setFormData({...formData, summary: e.target.value})}
              className="bg-[var(--surface-2)] border-[var(--line)] text-[var(--fg)]"
              placeholder="Brief description of what happens in this scene"
              rows={3}
            />
          </div>

          <div className="flex gap-3 pt-4">
            <Button type="button" variant="outline" onClick={onCancel} className="flex-1 bg-[var(--surface-2)] text-[var(--fg)] border-[var(--line)] hover:bg-[var(--surface-1)]">
              Cancel
            </Button>
            <Button type="submit" className="flex-1 bg-[var(--accent)] text-[var(--surface-1)]">
              <Save className="w-4 h-4 mr-2" />
              Save Changes
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default function SceneManager({ projectId }) {
  const [project, setProject] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [editingScene, setEditingScene] = useState(null);
  const [sceneEdits, setSceneEdits] = useState({});

  useEffect(() => {
    const loadProjectData = async () => {
      setIsLoading(true);
      try {
        const proj = await Project.get(projectId);
        setProject(proj);
      } catch (error) {
        console.error("Failed to load project", error);
      }
      setIsLoading(false);
    };
    loadProjectData();
  }, [projectId]);

  const scenes = useMemo(() => {
    const parsedScenes = parseScenes(project?.script_content);
    // Apply any manual edits
    return parsedScenes.map(scene => ({
      ...scene,
      ...sceneEdits[scene.id]
    }));
  }, [project?.script_content, sceneEdits]);

  const handleSaveSceneEdit = async (sceneId, editData) => {
    try {
      // Store edits in component state - in a real app you might want to persist these
      setSceneEdits(prev => ({
        ...prev,
        [sceneId]: editData
      }));
      
      setEditingScene(null);
      toast.success("Scene updated successfully");
    } catch (error) {
      console.error("Error updating scene:", error);
      toast.error("Failed to update scene");
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-[var(--accent)]" />
      </div>
    );
  }

  if (scenes.length === 0) {
    return (
      <div className="text-center py-16 rounded-[var(--radii-card)] bg-[var(--surface-1)] border border-[var(--line)]">
        <LayoutGrid className="w-16 h-16 text-[var(--fg-muted)] mx-auto mb-4" />
        <h3 className="text-xl font-semibold text-[var(--fg)] mb-2">No Scenes Found</h3>
        <p className="text-[var(--fg-muted)]">Write your script with standard scene headings (e.g., INT. LOCATION - DAY) to see them here.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-semibold text-[var(--fg)]">Scenes</h2>
      <div className="bg-[var(--surface-1)] border border-[var(--line)] rounded-[var(--radii-card)] overflow-hidden">
        {scenes.map((scene) => (
          <div key={scene.id} className="group p-4 border-b border-[var(--line)] last:border-b-0 hover:bg-[var(--surface-2)] transition-colors relative">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-[var(--surface-2)] rounded-lg flex items-center justify-center font-bold text-lg text-[var(--fg)]">
                  {scene.number}
                </div>
                <div>
                  <h3 className="font-semibold text-[var(--fg)]">{scene.location}</h3>
                  <div className="flex items-center gap-2 text-sm text-[var(--fg-muted)]">
                    <Badge variant="outline" className="border-[var(--line)]">{scene.intExt}</Badge>
                    <span>•</span>
                    <div className="flex items-center gap-1">
                      {scene.time.toLowerCase().includes('night') ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
                      <span>{scene.time}</span>
                    </div>
                  </div>
                </div>
              </div>
              
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setEditingScene(scene)}
                className="opacity-0 group-hover:opacity-100 transition-opacity text-[var(--fg-muted)] hover:text-[var(--fg)]"
              >
                <Edit className="w-4 h-4" />
              </Button>
            </div>
            
            <p className="mt-2 text-sm text-[var(--fg-muted)] pl-12">{scene.summary}</p>
            
            {scene.characters.length > 0 && (
                <div className="mt-2 pl-12 flex flex-wrap gap-2">
                    {scene.characters.map(char => (
                        <Badge key={char} variant="secondary" className="bg-[var(--surface-2)] text-[var(--fg-muted)]">{char}</Badge>
                    ))}
                </div>
            )}
          </div>
        ))}
      </div>

      {editingScene && (
        <SceneEditForm
          scene={editingScene}
          onSave={handleSaveSceneEdit}
          onCancel={() => setEditingScene(null)}
        />
      )}
    </div>
  );
}