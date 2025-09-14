import React, { useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Tag } from 'lucide-react';
import { createPortal } from 'react-dom';

export default function TaggingBubble({ selection, onTag, onClose, scriptPaneRef }) {
  const bubbleRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (bubbleRef.current && !bubbleRef.current.contains(event.target)) {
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

  const rect = selection.range.getBoundingClientRect();
  const scriptRect = scriptPaneRef.current.getBoundingClientRect();
  
  const left = rect.left - scriptRect.left + (rect.width / 2) - 50;
  const top = rect.top - scriptRect.top - 50;

  const bubble = (
    <div
      ref={bubbleRef}
      data-testid="tag-bubble"
      className="absolute z-20 bg-[var(--surface-1)] border border-[var(--line)] rounded-lg shadow-lg p-2"
      style={{
        left: Math.max(10, Math.min(left, scriptPaneRef.current.clientWidth - 110)),
        top: Math.max(10, top)
      }}
    >
      <Button
        size="sm"
        onClick={() => onTag()}
        className="bg-[var(--accent)] text-white hover:opacity-90 text-xs px-3 py-1"
      >
        <Tag className="w-3 h-3 mr-1" />
        Tag Element
      </Button>
    </div>
  );

  return createPortal(bubble, scriptPaneRef.current);
}