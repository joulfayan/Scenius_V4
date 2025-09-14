
import React, { useState, useEffect, useCallback } from "react";
import { Shot } from "@/api/entities";
import { UploadFile, InvokeLLM } from "@/api/integrations";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  Plus, 
  Edit3, 
  Trash2, 
  Camera,
  CheckCircle2,
  Clock,
  AlertCircle,
  X,
  GripVertical,
  ImageIcon,
  Loader2,
  Sparkles,
  Upload,
  Library 
} from "lucide-react";
import { DragDropContext, Droppable, Draggable } from "@hello-pangea/dnd";
import { toast } from "sonner";
import { Project } from "@/api/entities"; 
import { BreakdownElement } from "@/api/entities"; 
import MediaSelector from "@/components/media/MediaSelector"; 
import AIImageGenerator from "@/components/ai/AIImageGenerator"; 
import ImagePreview from "@/components/media/ImagePreview"; 

export default function ShotlistEditor({ projectId }) {
  const [shots, setShots] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [editingShot, setEditingShot] = useState(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [isGeneratingAI, setIsGeneratingAI] = useState(false);
  const [previewAsset, setPreviewAsset] = useState(null); 

  const loadShots = useCallback(async () => {
    setIsLoading(true);
    try {
      const fetchedShots = await Shot.filter({ project_id: projectId }, 'order');
      setShots(fetchedShots);
    } catch (error) {
      console.error('Error loading shots:', error);
    }
    setIsLoading(false);
  }, [projectId]);

  useEffect(() => {
    loadShots();
  }, [loadShots]);

  const createShot = async (shotData) => {
    try {
      const maxOrder = shots.length > 0 ? Math.max(...shots.map(s => s.order)) : 0;
      const newShot = await Shot.create({
        ...shotData,
        project_id: projectId,
        order: maxOrder + 1
      });
      setShots(prev => [...prev, newShot]);
      setShowCreateForm(false);
      setEditingShot(null);
      toast.success("Shot created successfully!");
    } catch (error) {
      console.error('Error creating shot:', error);
      toast.error("Failed to create shot.");
    }
  };

  const updateShot = async (shotId, updates) => {
    try {
      await Shot.update(shotId, updates);
      setShots(prev => prev.map(s => s.id === shotId ? { ...s, ...updates } : s));
      setShowCreateForm(false);
      setEditingShot(null);
      toast.success("Shot updated successfully!");
    } catch (error) {
      console.error('Error updating shot:', error);
      toast.error("Failed to update shot.");
    }
  };

  const deleteShot = async (shotId) => {
    try {
      await Shot.delete(shotId);
      setShots(prev => prev.filter(s => s.id !== shotId));
      toast.success("Shot deleted successfully!");
    } catch (error) {
      console.error('Error deleting shot:', error);
      toast.error("Failed to delete shot.");
    }
  };

  const handleDragEnd = async (result) => {
    if (!result.destination) return;

    const items = Array.from(shots);
    const [reorderedItem] = items.splice(result.source.index, 1);
    items.splice(result.destination.index, 0, reorderedItem);

    const updatedItems = items.map((item, index) => ({ ...item, order: index + 1 }));
    setShots(updatedItems);

    try {
      for (let i = 0; i < updatedItems.length; i++) {
        await Shot.update(updatedItems[i].id, { order: i + 1 });
      }
      toast.success("Shot order updated successfully!");
    } catch (error) {
      console.error('Error updating shot order:', error);
      toast.error("Failed to update shot order.");
    }
  };

  const generateAIShotList = async () => {
    setIsGeneratingAI(true);
    try {
      const project = await Project.get(projectId);
      const scriptContent = project.script_content || '';
      
      const breakdownElements = await BreakdownElement.filter({ project_id: projectId });

      const prompt = `You are a professional cinematographer and shot designer. Based on the following script content and breakdown elements, generate a comprehensive shot list with diverse shot types and creative camera work.

SCRIPT CONTENT:
${scriptContent}

BREAKDOWN ELEMENTS:
${breakdownElements.map(el => `${el.element_type}: ${el.name} - ${el.description || ''}`).join('\n')}

Generate a shot list with the following criteria:
- Include a variety of shot types: wide shots, medium shots, close-ups, over-shoulder shots, insert shots, etc.
- Add creative camera movements where appropriate: pans, tilts, dollies, tracking shots, etc.
- Consider the emotional tone and pacing of each scene
- Include specific framing and composition notes
- Estimate realistic durations for each shot
- Reference relevant props, characters, and locations from the breakdown

For each shot, provide:
- Scene number (extract from script)
- Shot number (sequential)
- Shot type (wide, medium, close-up, extreme_close_up, over_shoulder, two_shot, insert, cutaway)
- Camera movement (static, pan, tilt, dolly, zoom, handheld, steadicam, crane)
- Description (detailed description of what happens in the shot)
- Duration in seconds
- Location (if specified in script)
- Equipment notes (any special requirements)
- Priority level (low, medium, high, critical)

IMPORTANT: Return only valid JSON array format. Do not include any markdown code fences, explanations, or additional formatting.

Return as JSON array of shot objects.`;

      const result = await InvokeLLM({
        prompt,
        response_json_schema: {
          type: "object",
          properties: {
            shots: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  scene_number: { type: "string" },
                  shot_number: { type: "string" },
                  shot_type: { 
                    type: "string", 
                    enum: ["wide", "medium", "close-up", "extreme_close_up", "over_shoulder", "two_shot", "insert", "cutaway"]
                  },
                  camera_movement: { 
                    type: "string", 
                    enum: ["static", "pan", "tilt", "dolly", "zoom", "handheld", "steadicam", "crane"]
                  },
                  description: { type: "string" },
                  duration: { type: "number" },
                  location: { type: "string" },
                  equipment_notes: { type: "string" },
                  priority: { 
                    type: "string", 
                    enum: ["low", "medium", "high", "critical"]
                  }
                },
                required: ["scene_number", "shot_number", "shot_type", "camera_movement", "description", "duration"]
              }
            }
          }
        }
      });

      if (result && result.shots && Array.isArray(result.shots)) {
        const newShots = [];
        const maxOrder = shots.length > 0 ? Math.max(...shots.map(s => s.order)) : 0;
        
        for (let i = 0; i < result.shots.length; i++) {
          const shotData = result.shots[i];
          const newShot = await Shot.create({
            project_id: projectId,
            scene_number: shotData.scene_number || "1",
            shot_number: shotData.shot_number || `AI-${i + 1}`,
            shot_type: shotData.shot_type || 'medium',
            camera_movement: shotData.camera_movement || 'static',
            description: shotData.description || 'AI-generated shot',
            location: shotData.location || '',
            equipment_notes: shotData.equipment_notes || '',
            duration: shotData.duration || 5,
            priority: shotData.priority || 'medium',
            status: 'planned',
            order: maxOrder + i + 1
          });
          newShots.push(newShot);
        }
        
        setShots(prev => [...prev, ...newShots]);
        toast.success(`Generated ${result.shots.length} AI shots successfully!`);
      } else {
        toast.error('AI generated an invalid shot list format. Please try again.');
      }
    } catch (error) {
      console.error('AI shot generation error:', error);
      toast.error('Failed to generate AI shot list. Please try again.');
    } finally {
      setIsGeneratingAI(false);
    }
  };

  const ShotForm = ({ shot, onSave, onCancel }) => {
    const [formData, setFormData] = useState({
      scene_number: shot?.scene_number || '',
      shot_number: shot?.shot_number || '',
      shot_type: shot?.shot_type || 'medium',
      camera_movement: shot?.camera_movement || 'static',
      description: shot?.description || '',
      dialogue: shot?.dialogue || '',
      location: shot?.location || '',
      time_of_day: shot?.time_of_day || 'day',
      equipment_notes: shot?.equipment_notes || '',
      duration: shot?.duration || 3,
      priority: shot?.priority || 'medium',
      status: shot?.status || 'planned',
      image_url: shot?.image_url || ''
    });
    const [imageFile, setImageFile] = useState(null);
    const [isUploading, setIsUploading] = useState(false);
    const [isMediaSelectorOpen, setIsMediaSelectorOpen] = useState(false);
    const [isAiGeneratorOpen, setIsAiGeneratorOpen] = useState(false);
    
    const handleFileChange = (e) => {
        const file = e.target.files[0];
        if (file) {
          setImageFile(file);
          const reader = new FileReader();
          reader.onloadend = () => {
            setFormData(prev => ({ ...prev, image_url: reader.result }));
          };
          reader.readAsDataURL(file);
        }
    };

    const handleMediaSelect = (asset) => {
      setFormData(prev => ({ ...prev, image_url: asset.file_url }));
      setImageFile(null); 
    };

    const handleSave = async () => {
      let finalData = { ...formData };
      if (imageFile) {
        setIsUploading(true);
        try {
          const { file_url } = await UploadFile({ file: imageFile });
          finalData.image_url = file_url;
        } catch (error) {
          console.error("Failed to upload image", error);
          toast.error("Image upload failed.");
          setIsUploading(false);
          return;
        }
        setIsUploading(false);
      }
      
      if (shot) {
        onSave(shot.id, finalData);
      } else {
        onSave(finalData);
      }
    };

    return (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
        <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 rounded-[var(--radii-card)] bg-[var(--surface-1)] border border-[var(--line)] shadow-[var(--shadow-card)]">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-semibold text-[var(--fg)]">
              {shot ? 'Edit Shot' : 'Create New Shot'}
            </h3>
            <button onClick={onCancel} className="p-2 rounded-lg text-[var(--fg-muted)] hover:text-[var(--fg)] hover:bg-[var(--surface-2)]">
              <X className="w-5 h-5" />
            </button>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            <div>
              <Label className="text-[var(--fg)]">Scene Number</Label>
              <Input
                value={formData.scene_number}
                onChange={(e) => setFormData({...formData, scene_number: e.target.value})}
                placeholder="Scene 1"
                className="bg-[var(--surface-2)] border-[var(--line)] text-[var(--fg)] placeholder:text-[var(--fg-muted)]"
              />
            </div>
            <div>
              <Label className="text-[var(--fg)]">Shot Number</Label>
              <Input
                value={formData.shot_number}
                onChange={(e) => setFormData({...formData, shot_number: e.target.value})}
                placeholder="1A"
                className="bg-[var(--surface-2)] border-[var(--line)] text-[var(--fg)] placeholder:text-[var(--fg-muted)]"
              />
            </div>
            <div>
              <Label className="text-[var(--fg)]">Shot Type</Label>
              <Select value={formData.shot_type} onValueChange={(value) => setFormData({...formData, shot_type: value})}>
                <SelectTrigger className="bg-[var(--surface-2)] border-[var(--line)] text-[var(--fg)]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="wide">Wide Shot</SelectItem>
                  <SelectItem value="medium">Medium Shot</SelectItem>
                  <SelectItem value="close-up">Close-up</SelectItem>
                  <SelectItem value="extreme_close_up">Extreme Close-up</SelectItem>
                  <SelectItem value="over_shoulder">Over Shoulder</SelectItem>
                  <SelectItem value="two_shot">Two Shot</SelectItem>
                  <SelectItem value="insert">Insert</SelectItem>
                  <SelectItem value="cutaway">Cutaway</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-[var(--fg)]">Camera Movement</Label>
              <Select value={formData.camera_movement} onValueChange={(value) => setFormData({...formData, camera_movement: value})}>
                <SelectTrigger className="bg-[var(--surface-2)] border-[var(--line)] text-[var(--fg)]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="static">Static</SelectItem>
                  <SelectItem value="pan">Pan</SelectItem>
                  <SelectItem value="tilt">Tilt</SelectItem>
                  <SelectItem value="dolly">Dolly</SelectItem>
                  <SelectItem value="zoom">Zoom</SelectItem>
                  <SelectItem value="handheld">Handheld</SelectItem>
                  <SelectItem value="steadicam">Steadicam</SelectItem>
                  <SelectItem value="crane">Crane</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-[var(--fg)]">Location</Label>
              <Input
                value={formData.location}
                onChange={(e) => setFormData({...formData, location: e.target.value})}
                placeholder="Coffee shop interior"
                className="bg-[var(--surface-2)] border-[var(--line)] text-[var(--fg)] placeholder:text-[var(--fg-muted)]"
              />
            </div>
            <div>
              <Label className="text-[var(--fg)]">Time of Day</Label>
              <Select value={formData.time_of_day} onValueChange={(value) => setFormData({...formData, time_of_day: value})}>
                <SelectTrigger className="bg-[var(--surface-2)] border-[var(--line)] text-[var(--fg)]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="morning">Morning</SelectItem>
                  <SelectItem value="day">Day</SelectItem>
                  <SelectItem value="evening">Evening</SelectItem>
                  <SelectItem value="night">Night</SelectItem>
                  <SelectItem value="magic_hour">Magic Hour</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-[var(--fg)]">Duration (seconds)</Label>
              <Input
                type="number"
                value={formData.duration}
                onChange={(e) => setFormData({...formData, duration: parseFloat(e.target.value)})}
                min="0.5"
                step="0.5"
                className="bg-[var(--surface-2)] border-[var(--line)] text-[var(--fg)]"
              />
            </div>
            <div>
              <Label className="text-[var(--fg)]">Priority</Label>
              <Select value={formData.priority} onValueChange={(value) => setFormData({...formData, priority: value})}>
                <SelectTrigger className="bg-[var(--surface-2)] border-[var(--line)] text-[var(--fg)]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="critical">Critical</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-4 mb-6">
            <div>
              <Label className="text-[var(--fg)]">Description</Label>
              <Textarea
                value={formData.description}
                onChange={(e) => setFormData({...formData, description: e.target.value})}
                placeholder="Describe what happens in this shot..."
                rows={3}
                className="bg-[var(--surface-2)] border-[var(--line)] text-[var(--fg)] placeholder:text-[var(--fg-muted)]"
              />
            </div>
            <div>
              <Label className="text-[var(--fg)]">Dialogue</Label>
              <Textarea
                value={formData.dialogue}
                onChange={(e) => setFormData({...formData, dialogue: e.target.value})}
                placeholder="Any dialogue in this shot..."
                rows={2}
                className="bg-[var(--surface-2)] border-[var(--line)] text-[var(--fg)] placeholder:text-[var(--fg-muted)]"
              />
            </div>
            <div>
              <Label className="text-[var(--fg)]">Equipment Notes</Label>
              <Textarea
                value={formData.equipment_notes}
                onChange={(e) => setFormData({...formData, equipment_notes: e.target.value})}
                placeholder="Special equipment needed..."
                rows={2}
                className="bg-[var(--surface-2)] border-[var(--line)] text-[var(--fg)] placeholder:text-[var(--fg-muted)]"
              />
            </div>
          </div>
          
           <div>
              <Label className="text-[var(--fg)] mb-2 block">Shot Thumbnail</Label>
              <div className="flex items-start gap-4">
                <div className="w-40 h-24 rounded-lg bg-[var(--surface-2)] border-[var(--line)] flex items-center justify-center overflow-hidden flex-shrink-0">
                    {formData.image_url ? (
                        <img src={formData.image_url} alt="preview" className="w-full h-full object-cover" />
                    ) : (
                        <ImageIcon className="w-8 h-8 text-[var(--fg-muted)]" />
                    )}
                </div>
                
                <div className="flex flex-col gap-2">
                  <Button 
                    variant="outline" 
                    onClick={() => setIsMediaSelectorOpen(true)}
                    className="bg-[var(--surface-2)] border-[var(--line)] text-[var(--fg)] hover:bg-[var(--surface-1)] justify-start"
                  >
                    <Library className="w-4 h-4 mr-2" />
                    Select from Library
                  </Button>

                  <Button 
                    variant="outline" 
                    onClick={() => setIsAiGeneratorOpen(true)}
                    className="bg-[var(--surface-2)] border-[var(--line)] text-[var(--fg)] hover:bg-[var(--surface-1)] justify-start"
                  >
                    <Sparkles className="w-4 h-4 mr-2" />
                    Generate with AI
                  </Button>

                  <div className="relative flex items-center my-1">
                    <div className="flex-grow border-t border-[var(--line)]"></div>
                    <span className="flex-shrink mx-2 text-xs text-[var(--fg-muted)]">or</span>
                    <div className="flex-grow border-t border-[var(--line)]"></div>
                  </div>

                  <Input id="shot-image-upload" type="file" onChange={handleFileChange} className="hidden" accept="image/*" />
                  <Button asChild variant="outline" size="sm" className="bg-[var(--surface-2)] border-[var(--line)] text-[var(--fg)] hover:bg-[var(--surface-1)] justify-start">
                    <label htmlFor="shot-image-upload" className="cursor-pointer flex items-center w-full">
                      <Upload className="w-4 h-4 mr-2" />
                      Upload New
                    </label>
                  </Button>
                </div>
              </div>
            </div>

          <div className="flex gap-3 mt-6">
            <Button variant="outline" onClick={onCancel} className="flex-1 bg-[var(--surface-2)] border-[var(--line)] text-[var(--fg)] hover:bg-[var(--surface-1)]">
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={isUploading} className="flex-1 bg-[var(--accent)] text-white hover:opacity-90">
              {isUploading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
              {shot ? 'Update Shot' : 'Create Shot'}
            </Button>
          </div>
        </div>

        {isMediaSelectorOpen && (
          <MediaSelector
            projectId={projectId}
            open={isMediaSelectorOpen}
            onOpenChange={setIsMediaSelectorOpen}
            onSelect={(asset) => {
              handleMediaSelect(asset);
              setIsMediaSelectorOpen(false);
            }}
            fileTypes={['image/*']}
            title="Select Shot Thumbnail"
          />
        )}

        {isAiGeneratorOpen && (
          <AIImageGenerator
            projectId={projectId}
            open={isAiGeneratorOpen}
            onOpenChange={setIsAiGeneratorOpen}
            onAssetCreated={(asset) => {
              handleMediaSelect(asset);
              setIsAiGeneratorOpen(false);
            }}
            initialPrompt={formData.description}
            context={{
              shot_id: shot?.id,
              scene_number: formData.scene_number,
              shot_number: formData.shot_number,
              link_field: "image_url" 
            }}
          />
        )}
      </div>
    );
  };

  const ShotCard = ({ shot, index }) => {
    const statusIcons = {
      planned: <Clock className="w-4 h-4 text-[var(--fg-muted)]" />,
      ready: <CheckCircle2 className="w-4 h-4 text-[var(--accent)]" />,
      in_progress: <Camera className="w-4 h-4 text-[var(--warn)]" />,
      completed: <CheckCircle2 className="w-4 h-4 text-[var(--ok)]" />,
      needs_pickup: <AlertCircle className="w-4 h-4 text-[var(--error)]" />
    };

    const priorityColors = {
      low: 'text-[var(--fg-muted)]',
      medium: 'text-[var(--accent)]',
      high: 'text-[var(--warn)]',
      critical: 'text-[var(--error)]'
    };

    return (
      <Draggable draggableId={shot.id} index={index}>
        {(provided, snapshot) => (
          <div
            ref={provided.innerRef}
            {...provided.draggableProps}
            className={`p-4 rounded-[var(--radii-card)] transition-all duration-200 bg-[var(--surface-1)] border border-[var(--line)] shadow-[var(--shadow-card)] flex gap-4 ${
              snapshot.isDragging ? 'scale-105 shadow-[var(--shadow-2)]' : ''
            }`}
            style={{
              ...provided.draggableProps.style,
            }}
          >
            <div 
              className="w-24 h-16 flex-shrink-0 bg-[var(--surface-2)] rounded-lg flex items-center justify-center overflow-hidden cursor-pointer"
              onClick={() => shot.image_url && setPreviewAsset({ file_url: shot.image_url, file_name: `Shot ${shot.scene_number}-${shot.shot_number}` })}
            >
                {shot.image_url ? (
                    <img src={shot.image_url} alt="Shot thumbnail" className="w-full h-full object-cover" />
                ) : (
                    <ImageIcon className="w-6 h-6 text-[var(--fg-muted)]" />
                )}
            </div>

            <div className="flex-1">
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <div {...provided.dragHandleProps} className="cursor-grab">
                      <GripVertical className="w-4 h-4 text-[var(--fg-muted)]" />
                    </div>
                    <div>
                      <p className="font-semibold text-[var(--fg)]">
                        {shot.scene_number} - Shot {shot.shot_number}
                      </p>
                      <div className="flex items-center gap-2 text-xs text-[var(--fg-muted)] mt-1">
                        <span className="capitalize">{shot.shot_type?.replace('_', ' ')}</span>
                        <span>•</span>
                        <span className="capitalize">{shot.camera_movement}</span>
                        <span>•</span>
                        <span>{shot.duration}s</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1">
                      {statusIcons[shot.status]}
                      <span className={`text-xs font-medium ${priorityColors[shot.priority]}`}>
                        {shot.priority?.toUpperCase()}
                      </span>
                    </div>
                    <button
                      onClick={() => setEditingShot(shot)}
                      className="p-1 rounded-lg transition-colors hover:bg-[var(--surface-2)]"
                    >
                      <Edit3 className="w-4 h-4 text-[var(--fg-muted)]" />
                    </button>
                    <button
                      onClick={() => deleteShot(shot.id)}
                      className="p-1 rounded-lg transition-colors hover:bg-[var(--surface-2)] text-[var(--error)]"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                
                <p className="text-sm text-[var(--fg)] mb-2">{shot.description}</p>
                
                {shot.dialogue && (
                  <p className="text-xs text-[var(--fg-muted)] italic bg-[var(--surface-2)] p-2 rounded mt-2">
                    "{shot.dialogue}"
                  </p>
                )}
            </div>
          </div>
        )}
      </Draggable>
    );
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[var(--accent)]"></div>
      </div>
    );
  }

  return (
    <>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-semibold text-[var(--fg)]">Shot List</h2>
            <p className="text-[var(--fg-muted)]">Plan and organize your shooting schedule</p>
          </div>
          <div className="flex gap-2">
            <Button 
              onClick={generateAIShotList} 
              disabled={isGeneratingAI}
              className="bg-[var(--accent-2)] text-white hover:opacity-90"
            >
              {isGeneratingAI ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4 mr-2" />
              )}
              AI Assisted Shot List
            </Button>
            <Button onClick={() => { setEditingShot(null); setShowCreateForm(true); }} className="bg-[var(--accent)] text-white hover:opacity-90">
              <Plus className="w-4 h-4 mr-2" />
              Add Shot
            </Button>
          </div>
        </div>

        {shots.length === 0 ? (
          <div className="text-center py-16 rounded-[var(--radii-card)] bg-[var(--surface-1)] border border-[var(--line)]">
            <Camera className="w-16 h-16 text-[var(--fg-muted)] mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-[var(--fg)] mb-2">No shots planned yet</h3>
            <p className="text-[var(--fg-muted)] mb-6">Start planning your shoot by adding your first shot or use AI to generate a complete shot list</p>
            <div className="flex gap-3 justify-center">
              <Button 
                onClick={generateAIShotList} 
                disabled={isGeneratingAI}
                className="bg-[var(--accent-2)] text-white hover:opacity-90"
              >
                {isGeneratingAI ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Sparkles className="w-5 h-5 mr-2" />
                )}
                Generate with AI
              </Button>
              <Button onClick={() => { setEditingShot(null); setShowCreateForm(true); }} className="bg-[var(--accent)] text-white hover:opacity-90">
                <Plus className="w-5 h-5 mr-2" />
                Add Manually
              </Button>
            </div>
          </div>
        ) : (
          <DragDropContext onDragEnd={handleDragEnd}>
            <Droppable droppableId="shotlist">
              {(provided) => (
                <div
                  {...provided.droppableProps}
                  ref={provided.innerRef}
                  className="space-y-4"
                >
                  {shots.map((shot, index) => (
                    <ShotCard key={shot.id} shot={shot} index={index} />
                  ))}
                  {provided.placeholder}
                </div>
              )}
            </Droppable>
          </DragDropContext>
        )}

        {(showCreateForm || editingShot) && (
          <ShotForm
            shot={editingShot}
            onSave={editingShot ? updateShot : createShot}
            onCancel={() => {
              setShowCreateForm(false);
              setEditingShot(null);
            }}
          />
        )}
      </div>

      <ImagePreview asset={previewAsset} onClose={() => setPreviewAsset(null)} />
    </>
  );
}
