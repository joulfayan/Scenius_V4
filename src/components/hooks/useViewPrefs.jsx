import { useState, useEffect, useCallback, useRef } from 'react';

const DEFAULT_PREFS = {
  viewType: 3,
  aspectRatio: '16:9',
  show: {
    notes: true,
    dialogue: true,
    camera: false,
    timecodes: false,
    numbering: true
  },
  zoom: 1.0
};

export function useViewPrefs(storyboardId, { save, load } = {}) {
  const [prefs, setPrefs] = useState(DEFAULT_PREFS);
  const [isLoading, setIsLoading] = useState(false);
  const loadRef = useRef(load);
  const saveRef = useRef(save);

  // Update refs when functions change
  useEffect(() => {
    loadRef.current = load;
    saveRef.current = save;
  }, [load, save]);

  // Load preferences on mount or when storyboardId changes
  useEffect(() => {
    const loadPrefs = async () => {
      if (!loadRef.current || !storyboardId) return;
      
      try {
        setIsLoading(true);
        const loaded = await loadRef.current();
        if (loaded) {
          setPrefs(prev => ({ ...prev, ...loaded }));
        }
      } catch (error) {
        console.error('Failed to load view preferences:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadPrefs();
  }, [storyboardId]); // Only depend on storyboardId

  // Save preferences with debouncing
  const savePrefs = useCallback(async (newPrefs) => {
    if (!saveRef.current || !storyboardId) return;
    
    try {
      await saveRef.current(newPrefs);
    } catch (error) {
      console.error('Failed to save view preferences:', error);
    }
  }, [storyboardId]);

  const setViewType = useCallback((viewType) => {
    const newPrefs = { ...prefs, viewType };
    setPrefs(newPrefs);
    savePrefs(newPrefs);
  }, [prefs, savePrefs]);

  const setAspectRatio = useCallback((aspectRatio) => {
    const newPrefs = { ...prefs, aspectRatio };
    setPrefs(newPrefs);
    savePrefs(newPrefs);
  }, [prefs, savePrefs]);

  const toggle = useCallback((key) => {
    const newShow = { ...prefs.show, [key]: !prefs.show[key] };
    const newPrefs = { ...prefs, show: newShow };
    setPrefs(newPrefs);
    savePrefs(newPrefs);
  }, [prefs, savePrefs]);

  const setZoom = useCallback((zoom) => {
    const newPrefs = { ...prefs, zoom };
    setPrefs(newPrefs);
    savePrefs(newPrefs);
  }, [prefs, savePrefs]);

  return {
    prefs,
    isLoading,
    setViewType,
    setAspectRatio,
    toggle,
    setZoom
  };
}