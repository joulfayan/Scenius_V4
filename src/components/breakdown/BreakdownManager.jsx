import React, { useState, useEffect, useCallback } from 'react';
import { Breakdown, BreakdownElement, Scene } from '@/api/entities';
import { Button } from '@/components/ui/button';
import { Loader2, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { useLanguage } from '@/components/language/LanguageProvider';
import { syncFromBreakdown } from '@/api/functions';

export default function BreakdownManager({ projectId }) {
  const [scenes, setScenes] = useState([]);
  const [selectedScene, setSelectedScene] = useState(null);
  const [breakdown, setBreakdown] = useState(null);
  const [elements, setElements] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const { t } = useLanguage();

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const fetchedScenes = await Scene.filter({ project_id: projectId });
      setScenes(fetchedScenes);
      if (fetchedScenes.length > 0) {
        setSelectedScene(fetchedScenes[0].id);
      }
    } catch (error) {
      toast.error('Failed to load scenes for breakdown.');
      console.error(error);
    }
    setIsLoading(false);
  }, [projectId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (!selectedScene) return;

    const fetchBreakdown = async () => {
      setIsLoading(true);
      try {
        const breakdownData = await Breakdown.filter({ scene_id: selectedScene });
        if (breakdownData.length > 0) {
          setBreakdown(breakdownData[0]);
          const breakdownElements = await BreakdownElement.filter({ project_id: projectId, scene_number: selectedScene });
          setElements(breakdownElements);
        } else {
          setBreakdown(null);
          setElements([]);
        }
      } catch (error) {
        toast.error('Failed to load breakdown for this scene.');
      }
      setIsLoading(false);
    };

    fetchBreakdown();
  }, [selectedScene, projectId]);

  const handleSync = async () => {
    if (!breakdown) {
        toast.warning("No breakdown data to sync.");
        return;
    }
    toast.info("Starting breakdown sync...");
    try {
        await syncFromBreakdown({ breakdownId: breakdown.id, projectId });
        toast.success("Breakdown synced successfully!");
    } catch (error) {
        toast.error("Failed to sync breakdown.");
        console.error(error);
    }
  };

  if (isLoading) {
    return <div className="p-8 flex items-center justify-center h-full"><Loader2 className="w-8 h-8 animate-spin" /></div>;
  }
  
  return (
    <div className="p-4 space-y-4">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-xl font-bold">{t('breakdown')}</h2>
          <p className="text-sm text-gray-500">{t('manage_breakdown_elements_per_scene')}</p>
        </div>
        <Button onClick={handleSync} variant="outline" size="sm">
            <RefreshCw className="w-4 h-4 mr-2" />
            {t('sync_from_breakdown')}
        </Button>
      </div>

      <select
        value={selectedScene || ''}
        onChange={(e) => setSelectedScene(e.target.value)}
        className="p-2 border rounded-md w-full"
      >
        <option value="" disabled>{t('select_a_scene')}</option>
        {scenes.map(scene => (
          <option key={scene.id} value={scene.id}>{scene.number}: {scene.slug}</option>
        ))}
      </select>
      
      {elements.length > 0 ? (
        <div className="space-y-2">
          {elements.map(el => (
            <div key={el.id} className="p-2 border rounded flex justify-between">
              <span>{el.name}</span>
              <span className="text-gray-500 capitalize">{el.element_type.replace('_', ' ')}</span>
            </div>
          ))}
        </div>
      ) : (
        <p>{t('no_elements_for_this_scene')}</p>
      )}
    </div>
  );
}