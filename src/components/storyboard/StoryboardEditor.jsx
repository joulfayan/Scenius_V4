
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Storyboard, StoryboardShot, Sequence, MediaAsset } from '@/api/entities';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Loader2, Plus, Grid, MoreHorizontal, FileDown, Printer, Film } from 'lucide-react';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { useI18n } from '@/components/i18n/I18nProvider';
import { useViewPrefs } from '@/components/hooks/useViewPrefs';

import SequenceRail from './SequenceRail';
import ShotCard from './ShotCard';
import ViewMenu from './ViewMenu';
import MoreMenu from './MoreMenu';
import ImportModal from '@/components/media/ImportModal';
import AIImageGenerator from '@/components/ai/AIImageGenerator';
import { UploadFile } from '@/api/integrations';

// Feature flags
const featureFlags = {
  STORYBOARD_SEQUENCES: true,
  STORYBOARD_AI_IMPORT: true,
  STORYBOARD_MEDIA_IMPORT: true,
};

export default function StoryboardEditor({ projectId }) {
  const [storyboard, setStoryboard] = useState(null);
  const [sequences, setSequences] = useState([]);
  const [shotsBySequence, setShotsBySequence] = useState({});
  const [isLoading, setIsLoading] = useState(true);
  const [activeSequenceId, setActiveSequenceId] = useState(null);
  const [showAllSequences, setShowAllSequences] = useState(false);

  // Modal States
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [aiGeneratorOpen, setAiGeneratorOpen] = useState(false);
  const [shotForMedia, setShotForMedia] = useState(null);

  const { t } = useI18n();

  const { prefs, setViewType, setAspectRatio, toggle: toggleShow } = useViewPrefs(storyboard?.id || 'default', {
    save: async (newPrefs) => storyboard && Storyboard.update(storyboard.id, { view_prefs: newPrefs }),
    load: async () => storyboard?.view_prefs || null,
  });

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      let currentStoryboard = (await Storyboard.filter({ project_id: projectId }))[0];
      if (!currentStoryboard) {
        currentStoryboard = await Storyboard.create({ project_id: projectId, title: 'Main Storyboard' });
      }
      setStoryboard(currentStoryboard);

      let fetchedSequences = await Sequence.filter({ storyboard_id: currentStoryboard.id }, 'index');
      const allShots = await StoryboardShot.filter({ storyboard_id: currentStoryboard.id }, 'seq_order');

      // Client-side migration for older storyboards
      if (fetchedSequences.length === 0 && allShots.length > 0 && !allShots[0].sequence_id) {
        toast.info("Migrating storyboard to new sequence format...");
        const defaultSequence = await Sequence.create({
          storyboard_id: currentStoryboard.id,
          project_id: projectId,
          index: 0,
          title: 'Default Sequence'
        });
        fetchedSequences = [defaultSequence];
        
        for (const shot of allShots) {
          await StoryboardShot.update(shot.id, { sequence_id: defaultSequence.id });
        }
        // Reload all shots with the new sequence_id
        const migratedShots = await StoryboardShot.filter({ storyboard_id: currentStoryboard.id }, 'seq_order');
        setShotsBySequence({ [defaultSequence.id]: migratedShots });
        setActiveSequenceId(defaultSequence.id);
      } else {
        const groupedShots = allShots.reduce((acc, shot) => {
          const seqId = shot.sequence_id;
          if (!acc[seqId]) acc[seqId] = [];
          acc[seqId].push(shot);
          return acc;
        }, {});
        setShotsBySequence(groupedShots);
        
        if (fetchedSequences.length > 0 && !activeSequenceId) {
          setActiveSequenceId(fetchedSequences[0].id);
        }
      }
      
      setSequences(fetchedSequences);

    } catch (error) {
      console.error('Error loading storyboard:', error);
      toast.error('Failed to load storyboard data.');
    }
    setIsLoading(false);
  }, [projectId]); // Removed activeSequenceId from dependencies

  useEffect(() => {
    loadData();
  }, [loadData]);

  const sequenceNavItems = useMemo(() => sequences.map(s => ({
    id: s.id,
    title: s.title,
    index: s.index,
    shotCount: shotsBySequence[s.id]?.length || 0,
  })), [sequences, shotsBySequence]);

  const displayedShots = useMemo(() => {
    if (showAllSequences) {
      return sequences.flatMap(seq => shotsBySequence[seq.id] || []);
    }
    return shotsBySequence[activeSequenceId] || [];
  }, [sequences, shotsBySequence, activeSequenceId, showAllSequences]);

  // --- CRUD Handlers ---
  const handleAddSequence = useCallback(async () => {
    if (!storyboard) return;
    const newIndex = sequences.length;
    const newSequence = await Sequence.create({
      storyboard_id: storyboard.id,
      project_id: projectId,
      index: newIndex,
      title: `Sequence ${newIndex + 1}`
    });
    setSequences(prev => [...prev, newSequence]);
    setShotsBySequence(prev => ({...prev, [newSequence.id]: []}));
    setActiveSequenceId(newSequence.id);
  }, [storyboard, sequences.length, projectId]);
  
  const handleAddShot = useCallback(async (sequenceId) => {
    if (!storyboard) return;
    const targetSeqId = sequenceId || activeSequenceId;
    if (!targetSeqId) return;
    const shotsInSeq = shotsBySequence[targetSeqId] || [];
    const newOrder = shotsInSeq.length;

    const newShot = await StoryboardShot.create({
      storyboard_id: storyboard.id,
      project_id: projectId,
      sequence_id: targetSeqId,
      seq_order: newOrder,
      notes: ''
    });

    setShotsBySequence(prev => ({
      ...prev,
      [targetSeqId]: [...(prev[targetSeqId] || []), newShot]
    }));
  }, [storyboard, activeSequenceId, shotsBySequence, projectId]);

  const handleUpdateShot = useCallback(async (shotId, patch) => {
    // Optimistic update
    setShotsBySequence(prev => {
      const newShotsBySequence = {};
      Object.entries(prev).forEach(([seqId, shots]) => {
        newShotsBySequence[seqId] = shots.map(shot => {
          if (shot.id === shotId) {
            return { ...shot, ...patch };
          }
          return shot;
        });
      });
      return newShotsBySequence;
    });

    try {
      await StoryboardShot.update(shotId, patch);
    } catch (error) {
      toast.error('Failed to save shot.');
      // Reload data on error
      loadData();
    }
  }, [loadData]);

  // --- Media Handlers ---
  const openMediaModal = useCallback((shot) => {
    setShotForMedia(shot);
    setImportModalOpen(true);
  }, []);

  const openAIGenerator = useCallback((shot) => {
    setShotForMedia(shot);
    setAiGeneratorOpen(true);
  }, []);

  const handleLocalFileUpload = useCallback(async (shot) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      
      const toastId = toast.loading(`Uploading ${file.name}...`);
      try {
        const { file_url } = await UploadFile({ file });
        const mediaAsset = await MediaAsset.create({
            project_id: projectId,
            kind: 'image',
            file_name: file.name,
            file_url,
            source: 'upload',
            file_size: file.size,
            mime: file.type
        });
        await handleUpdateShot(shot.id, {
          image_media_id: mediaAsset.id,
          image_url: file_url,
          source: 'upload',
        });
        toast.success('Upload complete!', { id: toastId });
      } catch (err) {
        toast.error('Upload failed.', { id: toastId });
      }
    };
    input.click();
  }, [projectId, handleUpdateShot]);

  const gridColsClass = {
    1: 'grid-cols-1',
    2: 'grid-cols-2',
    3: 'grid-cols-3',
    4: 'grid-cols-4',
    5: 'grid-cols-5',
  }[prefs.viewType] || 'grid-cols-3';

  if (isLoading) {
    return <div className="flex items-center justify-center h-full"><Loader2 className="w-8 h-8 animate-spin text-[var(--accent)]" /></div>;
  }
  
  return (
    <div className="h-full flex bg-[var(--bg)]">
      <SequenceRail 
        sequences={sequenceNavItems}
        activeSequenceId={activeSequenceId}
        onSelect={setActiveSequenceId}
        onAddSequence={handleAddSequence}
        showAll={showAllSequences}
        onToggleShowAll={setShowAllSequences}
      />
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="p-3 border-b border-[var(--line)] bg-[var(--surface-1)] flex items-center justify-between gap-2 flex-shrink-0">
          <div className="flex items-center gap-2">
            <Film className="w-5 h-5 text-[var(--fg-muted)]" />
            <h2 className="font-semibold text-[var(--fg)]">{storyboard?.title}</h2>
          </div>
          <div className="flex items-center gap-2">
            <Button size="sm" onClick={() => handleAddShot()}>
              <Plus className="w-4 h-4 mr-2" />Add Shot
            </Button>
            <ViewMenu 
              viewType={prefs.viewType}
              aspectRatio={prefs.aspectRatio}
              onSetViewType={setViewType}
              onSetAspect={setAspectRatio}
            />
            <MoreMenu 
              show={prefs.show}
              onToggle={toggleShow}
              onGeneratePDF={() => toast.info("PDF export coming soon!")}
              onExportCSV={() => toast.info("CSV export coming soon!")}
            />
          </div>
        </header>

        {/* Main Grid */}
        <main className="flex-1 overflow-y-auto p-4">
          {displayedShots.length > 0 ? (
            <div className={cn('grid gap-6', gridColsClass)}>
              {displayedShots.map((shot) => (
                <ShotCard 
                  key={shot.id}
                  sequenceIndex={sequences.findIndex(s => s.id === shot.sequence_id)}
                  shotIndex={shot.seq_order}
                  aspectRatio={prefs.aspectRatio}
                  show={prefs.show}
                  frame={shot}
                  onUpdate={(patch) => handleUpdateShot(shot.id, patch)}
                  onImportFromMedia={() => openMediaModal(shot)}
                  onUploadLocal={() => handleLocalFileUpload(shot)}
                  onGenerateAI={() => openAIGenerator(shot)}
                />
              ))}
            </div>
          ) : (
             <div className="text-center py-24 text-[var(--fg-muted)]">
                <h3 className="text-lg font-semibold">Empty Sequence</h3>
                <p>Add your first shot to get started.</p>
             </div>
          )}
        </main>
      </div>

      {/* Modals */}
      <ImportModal
        open={importModalOpen}
        projectId={projectId}
        onClose={() => setImportModalOpen(false)}
        onSelect={(asset) => {
          if (shotForMedia) {
            handleUpdateShot(shotForMedia.id, {
              image_media_id: asset.id,
              image_url: asset.file_url,
              thumb_url: asset.thumb_url,
              source: 'media',
            });
          }
          setImportModalOpen(false);
        }}
      />
      
      {aiGeneratorOpen && shotForMedia && (
        <AIImageGenerator
          projectId={projectId}
          open={aiGeneratorOpen}
          onOpenChange={setAiGeneratorOpen}
          onAssetCreated={(asset) => {
            handleUpdateShot(shotForMedia.id, {
              image_media_id: asset.id,
              image_url: asset.file_url,
              source: 'ai',
            });
            setAiGeneratorOpen(false);
          }}
          initialPrompt={shotForMedia.notes || ''}
          context={{ storyboard_shot_id: shotForMedia.id, link_field: "image_media_id" }}
        />
      )}
    </div>
  );
}
