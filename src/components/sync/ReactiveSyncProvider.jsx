import React, { createContext, useContext, useEffect, useState } from 'react';
import { SyncSuggestion, Breakdown, Scene, ShotList, ShotListItem, Storyboard, StoryboardShot, CatalogItem } from '@/api/entities';
import { toast } from 'sonner';

const SyncContext = createContext();

export const useSync = () => useContext(SyncContext);

export const ReactiveSyncProvider = ({ projectId, children }) => {
  const [syncNeeded, setSyncNeeded] = useState(false);
  const [suggestions, setSuggestions] = useState([]);

  useEffect(() => {
    if (!projectId) return;

    const subscriptions = [
      Breakdown.subscribe({ project_id: projectId }, () => {
        toast.info("Breakdown updated. Re-sync suggested.");
        setSyncNeeded(true);
      }),
      Scene.subscribe({ project_id: projectId }, () => {}),
      ShotList.subscribe({ project_id: projectId }, () => {}),
      ShotListItem.subscribe({}, (data) => {
        // You might check if the parent shot list belongs to the project
      }),
      Storyboard.subscribe({ project_id: projectId }, () => {}),
      StoryboardShot.subscribe({}, (data) => {
        // You might check if the parent storyboard belongs to the project
      }),
      CatalogItem.subscribe({ project_id: projectId }, () => {})
    ];

    return () => {
      subscriptions.forEach(unsubscribe => unsubscribe());
    };
  }, [projectId]);

  const value = {
    syncNeeded,
    suggestions
  };

  return (
    <SyncContext.Provider value={value}>
      {children}
    </SyncContext.Provider>
  );
};