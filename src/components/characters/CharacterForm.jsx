import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { X, Save } from 'lucide-react';

export default function CharacterForm({ character, onSave, onCancel }) {
  const [formData, setFormData] = useState({
    name: character?.name || '',
    description: character?.description || '',
    id: character?.id || null
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.name.trim()) return;
    onSave(formData);
  };

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
      <div className="bg-[var(--surface-1)] p-6 rounded-2xl w-96 max-h-[80vh] overflow-y-auto border border-[var(--line)] shadow-[var(--shadow-2)]">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-[var(--fg)]">
            {character ? 'Edit Character' : 'Add New Character'}
          </h3>
          <button onClick={onCancel}>
            <X className="w-5 h-5 text-[var(--fg-muted)]" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="name" className="text-[var(--fg)]">Character Name *</Label>
            <Input
              id="name"
              value={formData.name}
              onChange={(e) => setFormData({...formData, name: e.target.value})}
              placeholder="John Smith, The Detective, etc."
              required
              className="bg-[var(--surface-2)] border-[var(--line)] text-[var(--fg)]"
            />
          </div>
          
          <div>
            <Label htmlFor="description" className="text-[var(--fg)]">Description</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData({...formData, description: e.target.value})}
              placeholder="Character background, personality, role in story..."
              rows={4}
              className="bg-[var(--surface-2)] border-[var(--line)] text-[var(--fg)]"
            />
          </div>

          <div className="flex gap-3 pt-4">
            <Button 
              type="button" 
              variant="outline" 
              onClick={onCancel}
              className="flex-1 bg-[var(--surface-2)] text-[var(--fg)] border-[var(--line)] hover:bg-[var(--surface-1)]"
            >
              Cancel
            </Button>
            <Button 
              type="submit" 
              className="flex-1 bg-[var(--accent)] text-[var(--surface-1)]"
            >
              <Save className="w-4 h-4 mr-2" />
              {character ? 'Update Character' : 'Add Character'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}