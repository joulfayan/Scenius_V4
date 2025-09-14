import React, { useState, useEffect, useCallback } from 'react';
import { SyncSuggestion } from '@/api/entities';
import { Button } from '@/components/ui/button';
import { Loader2, Check, X } from 'lucide-react';
import { toast } from 'sonner';
import { useLanguage } from '@/components/language/LanguageProvider';

export default function SyncSuggestionsPanel({ projectId }) {
  const [suggestions, setSuggestions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const { t } = useLanguage();

  const loadSuggestions = useCallback(async () => {
    setIsLoading(true);
    try {
      const fetchedSuggestions = await SyncSuggestion.filter({ project_id: projectId, status: 'pending' });
      setSuggestions(fetchedSuggestions);
    } catch (error) {
      toast.error('Failed to load sync suggestions.');
      console.error(error);
    }
    setIsLoading(false);
  }, [projectId]);

  useEffect(() => {
    loadSuggestions();
  }, [loadSuggestions]);

  const handleDecision = async (suggestionId, decision) => {
    try {
      await SyncSuggestion.update(suggestionId, { status: decision });
      toast.success(`Suggestion ${decision}.`);
      setSuggestions(prev => prev.filter(s => s.id !== suggestionId));
    } catch (error) {
      toast.error(`Failed to ${decision} suggestion.`);
    }
  };

  if (isLoading) {
    return <div className="p-4 text-center"><Loader2 className="w-6 h-6 animate-spin mx-auto" /></div>;
  }

  return (
    <div className="p-4 space-y-3">
      <h3 className="font-semibold">{t('sync_suggestions')}</h3>
      {suggestions.length > 0 ? (
        suggestions.map(s => (
          <div key={s.id} className="p-3 border rounded-lg flex items-center justify-between">
            <p className="text-sm">{s.message}</p>
            <div className="flex items-center gap-2">
              <Button size="icon" variant="ghost" onClick={() => handleDecision(s.id, 'applied')} className="text-green-500 hover:text-green-600">
                <Check className="w-4 h-4" />
              </Button>
              <Button size="icon" variant="ghost" onClick={() => handleDecision(s.id, 'rejected')} className="text-red-500 hover:text-red-600">
                <X className="w-4 h-4" />
              </Button>
            </div>
          </div>
        ))
      ) : (
        <p className="text-sm text-gray-500">{t('no_pending_suggestions')}</p>
      )}
    </div>
  );
}