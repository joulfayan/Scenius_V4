import React, { useState, useEffect, useCallback } from 'react';
import { BreakdownElement } from '@/api/entities';
import { Loader2, MapPin, Plus, Edit, Trash2 } from 'lucide-react';
import { useTheme } from '@/components/theme/ThemeProvider';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import LocationForm from './LocationForm';

export default function LocationManager({ projectId }) {
  const [locations, setLocations] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const { getCategoryClassNames } = useTheme();
  const [showForm, setShowForm] = useState(false);
  const [editingLocation, setEditingLocation] = useState(null);

  const loadLocations = useCallback(async () => {
    setIsLoading(true);
    try {
      const elements = await BreakdownElement.filter({ 
        project_id: projectId,
        element_type: 'locations' 
      });
      
      const locMap = elements.reduce((acc, el) => {
        const key = `${el.name}`;
        if (!acc[key]) {
          acc[key] = { 
            id: el.id,
            name: el.name, 
            scenes: new Set(), 
            description: el.description,
            source: el.source || 'script'
          };
        }
        if (el.source !== 'manual' && el.scene_number) {
          acc[key].scenes.add(el.scene_number);
        }
        // If we encounter a manual entry, ensure its ID and source are prioritized.
        if (el.source === 'manual') {
          acc[key].id = el.id;
          acc[key].source = 'manual';
          acc[key].description = el.description || acc[key].description;
        }
        return acc;
      }, {});

      const locList = Object.values(locMap).map(l => ({...l, scenes: [...l.scenes]}));
      setLocations(locList);
    } catch (error) {
      console.error("Error loading locations:", error);
    }
    setIsLoading(false);
  }, [projectId]);

  useEffect(() => {
    loadLocations();
  }, [loadLocations]);

  const handleOpenForm = (location = null) => {
    setEditingLocation(location);
    setShowForm(true);
  };

  const handleSaveLocation = async (locationData) => {
    try {
      if (locationData.id && editingLocation) {
        await BreakdownElement.update(locationData.id, {
          name: locationData.name,
          description: locationData.description,
        });
        toast.success("Location updated successfully.");
      } else {
        await BreakdownElement.create({
          project_id: projectId,
          element_type: 'locations',
          name: locationData.name,
          description: locationData.description,
          source: 'manual',
          scene_number: 'N/A'
        });
        toast.success("Location added successfully.");
      }
      setShowForm(false);
      setEditingLocation(null);
      await loadLocations();
    } catch (error) {
      console.error("Error saving location:", error);
      toast.error("Failed to save location.");
    }
  };

  const handleDeleteLocation = async (locationId) => {
    if (window.confirm("Are you sure you want to delete this location? This cannot be undone.")) {
      try {
        await BreakdownElement.delete(locationId);
        toast.success("Location deleted.");
        await loadLocations();
      } catch (error) {
        console.error("Error deleting location:", error);
        toast.error("Failed to delete location.");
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
         <h2 className="text-2xl font-semibold text-[var(--fg)]">Locations</h2>
         <Button onClick={() => handleOpenForm()} className="bg-[var(--accent)] text-[var(--surface-1)] hover:opacity-90">
            <Plus className="w-4 h-4 mr-2" />
            Add Location
         </Button>
       </div>

       {locations.length === 0 && !isLoading ? (
        <div className="text-center py-16 rounded-[var(--radii-card)] bg-[var(--surface-1)] border border-[var(--line)]">
          <MapPin className="w-16 h-16 text-[var(--fg-muted)] mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-[var(--fg)] mb-2">No Locations Found</h3>
          <p className="text-[var(--fg-muted)]">Add your first location manually or run a script breakdown to get started.</p>
        </div>
       ) : (
        <div className="bg-[var(--surface-1)] border border-[var(--line)] rounded-[var(--radii-card)] overflow-hidden">
          <div className="grid grid-cols-3 p-4 font-semibold text-[var(--fg-muted)] border-b border-[var(--line)]">
              <span>Location</span>
              <span>Description</span>
              <span className="text-center">Scene Count</span>
          </div>
          {locations.map((loc, index) => (
            <div key={loc.id} className="group grid grid-cols-3 p-4 items-center border-t border-[var(--line)] hover:bg-[var(--surface-2)] transition-colors relative">
                <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${getCategoryClassNames('locations')}`}>
                        <MapPin className="w-5 h-5" />
                    </div>
                    <span className="font-medium text-[var(--fg)]">{loc.name}</span>
                </div>
                <p className="text-sm text-[var(--fg-muted)] truncate">{loc.description || 'N/A'}</p>
                <p className="text-center font-medium text-[var(--fg)]">{loc.scenes.length}</p>
                
                {loc.source === 'manual' && (
                  <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Button size="icon" variant="ghost" className="h-8 w-8 hover:bg-[var(--surface-1)]" onClick={() => handleOpenForm(loc)}>
                      <Edit className="w-4 h-4 text-[var(--fg-muted)]" />
                    </Button>
                    <Button size="icon" variant="ghost" className="h-8 w-8 hover:bg-[var(--surface-1)]" onClick={() => handleDeleteLocation(loc.id)}>
                      <Trash2 className="w-4 h-4 text-[var(--error)]" />
                    </Button>
                  </div>
                )}
            </div>
          ))}
        </div>
       )}

       {showForm && (
         <LocationForm 
           location={editingLocation}
           onSave={handleSaveLocation}
           onCancel={() => {
             setShowForm(false);
             setEditingLocation(null);
           }}
         />
       )}
    </div>
  );
}