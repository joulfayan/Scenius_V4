
import React, { useState, useEffect, useCallback } from 'react';
import { BreakdownElement } from '@/api/entities';
import { Loader2, Scissors, Plus, Edit, Trash2 } from 'lucide-react';
import { useTheme } from '@/components/theme/ThemeProvider';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import PropForm from './PropForm';

export default function PropsManager({ projectId }) {
  const [props, setProps] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const { getCategoryClassNames } = useTheme();
  const [showForm, setShowForm] = useState(false);
  const [editingProp, setEditingProp] = useState(null);

  const loadProps = useCallback(async () => {
    setIsLoading(true);
    try {
      const elements = await BreakdownElement.filter({ 
        project_id: projectId,
        element_type: 'props' 
      });
      
      const propMap = elements.reduce((acc, el) => {
        if (!acc[el.name]) {
          acc[el.name] = { 
            id: el.id, // ID of the first encountered element for this name
            name: el.name, 
            scenes: new Set(), 
            description: el.description,
            quantity: el.quantity || 1,
            source: el.source || 'script' // Initial source
          };
        }
        if (el.source !== 'manual' && el.scene_number) {
          acc[el.name].scenes.add(el.scene_number);
        }
        // If we encounter a manual entry, ensure its ID and source are prioritized.
        if (el.source === 'manual') {
          acc[el.name].id = el.id; // The ID of the aggregated prop is now the manual entry's ID
          acc[el.name].source = 'manual';
          acc[el.name].description = el.description || acc[el.name].description;
          acc[el.name].quantity = el.quantity || acc[el.name].quantity;
        }
        return acc;
      }, {});

      const propList = Object.values(propMap).map(p => ({...p, scenes: [...p.scenes]}));
      setProps(propList);
    } catch (error) {
      console.error("Error loading props:", error);
      toast.error("Failed to load props.");
    }
    setIsLoading(false);
  }, [projectId]);

  useEffect(() => {
    loadProps();
  }, [loadProps]);

  const handleOpenForm = (prop = null) => {
    setEditingProp(prop);
    setShowForm(true);
  };

  const handleSaveProp = async (propData) => {
    try {
      if (editingProp) { // Means we are editing an existing conceptual prop
        let breakdownElementIdToUpdate = null;

        // Check if there's an existing 'manual' breakdown element for this prop name
        const existingManualEntries = await BreakdownElement.filter({
          project_id: projectId,
          name: propData.name, // Use the name from the form (might have changed)
          element_type: 'props',
          source: 'manual'
        });

        if (existingManualEntries.length > 0) {
          // If a manual entry already exists, use its ID for update
          breakdownElementIdToUpdate = existingManualEntries[0].id;
        }

        if (breakdownElementIdToUpdate) {
          // Update the existing manual breakdown element
          await BreakdownElement.update(breakdownElementIdToUpdate, {
            name: propData.name,
            description: propData.description,
            quantity: propData.quantity,
          });
          toast.success("Prop updated successfully.");
        } else {
          // No manual entry exists, so create one to override script entries
          await BreakdownElement.create({
            project_id: projectId,
            element_type: 'props',
            name: propData.name,
            description: propData.description,
            quantity: propData.quantity,
            source: 'manual',
            scene_number: 'N/A' // Manual entries don't have a specific scene
          });
          toast.success("Prop updated (manual override created).");
        }
      } else { // Adding a brand new prop
        await BreakdownElement.create({
          project_id: projectId,
          element_type: 'props',
          name: propData.name,
          description: propData.description,
          quantity: propData.quantity,
          source: 'manual',
          scene_number: 'N/A'
        });
        toast.success("Prop added successfully.");
      }
      setShowForm(false);
      setEditingProp(null);
      await loadProps();
    } catch (error) {
      console.error("Error saving prop:", error);
      toast.error("Failed to save prop.");
    }
  };

  const handleDeleteProp = async (propToDelete) => { // Takes the full prop object
    if (window.confirm(`Are you sure you want to delete the prop "${propToDelete.name}" and all its occurrences? This cannot be undone.`)) {
      try {
        // Find all breakdown elements for this prop name and project
        const elementsToDelete = await BreakdownElement.filter({
          project_id: projectId,
          name: propToDelete.name,
          element_type: 'props'
        });

        // Delete each found element
        for (const el of elementsToDelete) {
          await BreakdownElement.delete(el.id);
        }
        
        toast.success(`Prop "${propToDelete.name}" and all its occurrences deleted.`);
        await loadProps();
      } catch (error) {
        console.error("Error deleting prop:", error);
        toast.error("Failed to delete prop.");
      }
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-[var(--accent)]" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
       <div className="flex items-center justify-between">
         <h2 className="text-2xl font-semibold text-[var(--fg)]">Props</h2>
         <Button onClick={() => handleOpenForm()} className="bg-[var(--accent)] text-[var(--surface-1)] hover:opacity-90">
            <Plus className="w-4 h-4 mr-2" />
            Add Prop
         </Button>
       </div>

       {props.length === 0 && !isLoading ? (
        <div className="text-center py-16 rounded-[var(--radii-card)] bg-[var(--surface-1)] border border-[var(--line)]">
          <Scissors className="w-16 h-16 text-[var(--fg-muted)] mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-[var(--fg)] mb-2">No Props Found</h3>
          <p className="text-[var(--fg-muted)]">Add your first prop manually or run a script breakdown to get started.</p>
        </div>
       ) : (
        <div className="bg-[var(--surface-1)] border border-[var(--line)] rounded-[var(--radii-card)] overflow-hidden">
          <div className="grid grid-cols-4 p-4 font-semibold text-[var(--fg-muted)] border-b border-[var(--line)]">
              <span>Prop Name</span>
              <span>Description</span>
              <span className="text-center">Quantity</span>
              <span className="text-center">Scene Count</span>
          </div>
          {props.map((prop, index) => (
            <div key={prop.id} className="group grid grid-cols-4 p-4 items-center border-t border-[var(--line)] hover:bg-[var(--surface-2)] transition-colors relative">
                <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${getCategoryClassNames('props')}`}>
                        <Scissors className="w-5 h-5" />
                    </div>
                    <span className="font-medium text-[var(--fg)]">{prop.name}</span>
                </div>
                <p className="text-sm text-[var(--fg-muted)] truncate">{prop.description || 'N/A'}</p>
                <div className="text-center">
                  <Badge variant="outline" className="border-[var(--line)] text-[var(--fg-muted)]">{prop.quantity}</Badge>
                </div>
                <p className="text-center font-medium text-[var(--fg)]">
                  <Badge variant="outline" className="border-[var(--line)] text-[var(--fg-muted)]">{prop.scenes.length}</Badge>
                </p>
                
                {/* Removed prop.source === 'manual' condition to allow editing/deleting all props */}
                <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Button size="icon" variant="ghost" className="h-8 w-8 hover:bg-[var(--surface-1)]" onClick={() => handleOpenForm(prop)}>
                    <Edit className="w-4 h-4 text-[var(--fg-muted)]" />
                  </Button>
                  <Button size="icon" variant="ghost" className="h-8 w-8 hover:bg-[var(--surface-1)]" onClick={() => handleDeleteProp(prop)}>
                    <Trash2 className="w-4 h-4 text-[var(--error)]" />
                  </Button>
                </div>
            </div>
          ))}
        </div>
       )}

       {showForm && (
         <PropForm 
           prop={editingProp}
           onSave={handleSaveProp}
           onCancel={() => {
             setShowForm(false);
             setEditingProp(null);
           }}
         />
       )}
    </div>
  );
}
