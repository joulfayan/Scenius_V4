import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { X, Save } from 'lucide-react';

export default function PropForm({ prop, onSave, onCancel }) {
  const [formData, setFormData] = useState({
    name: prop?.name || '',
    description: prop?.description || '',
    quantity: prop?.quantity || 1,
    id: prop?.id || null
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
            {prop ? 'Edit Prop' : 'Add New Prop'}
          </h3>
          <button onClick={onCancel}>
            <X className="w-5 h-5 text-[var(--fg-muted)]" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="name" className="text-[var(--fg)]">Prop Name *</Label>
            <Input
              id="name"
              value={formData.name}
              onChange={(e) => setFormData({...formData, name: e.target.value})}
              placeholder="Coffee cup, Leather jacket, etc."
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
              placeholder="Detailed description of the prop..."
              rows={3}
              className="bg-[var(--surface-2)] border-[var(--line)] text-[var(--fg)]"
            />
          </div>

          <div>
            <Label htmlFor="quantity" className="text-[var(--fg)]">Quantity</Label>
            <Input
              id="quantity"
              type="number"
              min="1"
              value={formData.quantity}
              onChange={(e) => setFormData({...formData, quantity: parseInt(e.target.value) || 1})}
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
              {prop ? 'Update Prop' : 'Add Prop'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}