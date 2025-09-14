import React, { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { X } from 'lucide-react';
import { createPortal } from 'react-dom';
import { toast } from 'sonner';

export default function TaggingPopover({ selection, categories, onSubmit, onClose, scriptPaneRef }) {
  const [selectedCategory, setSelectedCategory] = useState('');
  const [elementName, setElementName] = useState(selection?.text || '');
  const popoverRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (popoverRef.current && !popoverRef.current.contains(event.target)) {
        onClose();
      }
    };

    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [onClose]);

  if (!selection || !scriptPaneRef.current) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!selectedCategory || !elementName.trim()) {
      toast.error('Please select a category and provide an element name.');
      return;
    }
    
    onSubmit({
      category_slug: selectedCategory,
      name: elementName.trim(),
      script_text: selection.text,
      source: 'manual'
    });
    onClose();
  };

  const rect = selection.range.getBoundingClientRect();
  const scriptRect = scriptPaneRef.current.getBoundingClientRect();
  
  const left = rect.left - scriptRect.left;
  const top = rect.bottom - scriptRect.top + 10;

  const popover = (
    <div
      ref={popoverRef}
      data-testid="tag-popover"
      className="absolute z-30 bg-[var(--surface-1)] border border-[var(--line)] rounded-lg shadow-xl p-4 w-80"
      style={{
        left: Math.max(10, Math.min(left, scriptPaneRef.current.clientWidth - 330)),
        top: Math.max(10, Math.min(top, scriptPaneRef.current.clientHeight - 200))
      }}
    >
      <div className="flex justify-between items-center mb-3">
        <h4 className="font-semibold text-[var(--fg)]">Tag Element</h4>
        <Button variant="ghost" size="icon" onClick={onClose} className="h-7 w-7">
          <X className="h-4 w-4" />
        </Button>
      </div>
      
      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="text-sm italic text-[var(--fg-muted)] bg-[var(--surface-2)] p-2 rounded-md border border-[var(--line)] max-h-16 overflow-auto">
          "{selection.text}"
        </div>
        
        <Input 
          value={elementName}
          onChange={(e) => setElementName(e.target.value)}
          placeholder="Element Name"
          className="bg-[var(--surface-2)]"
          autoFocus
        />
        
        <Select onValueChange={setSelectedCategory}>
          <SelectTrigger className="bg-[var(--surface-2)]">
            <SelectValue placeholder="Select category..." />
          </SelectTrigger>
          <SelectContent>
            {categories.map(cat => (
              <SelectItem key={cat.slug} value={cat.slug}>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full" style={{backgroundColor: cat.color}} />
                  {cat.name}
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        
        <div className="flex gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose} className="flex-1">
            Cancel
          </Button>
          <Button type="submit" className="flex-1 bg-[var(--accent)] text-white">
            Add Element
          </Button>
        </div>
      </form>
    </div>
  );

  return createPortal(popover, scriptPaneRef.current);
}