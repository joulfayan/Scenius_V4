import React, { useRef, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { createPortal } from 'react-dom';

export default function LegendPanel({ categories, isVisible, onClose, scriptPaneRef }) {
  const panelRef = useRef(null);

  useEffect(() => {
    if (!isVisible) return;

    const handleClickOutside = (event) => {
      if (panelRef.current && !panelRef.current.contains(event.target)) {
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
  }, [isVisible, onClose]);

  if (!isVisible || !scriptPaneRef.current) return null;

  const panel = (
    <div
      ref={panelRef}
      data-testid="legend-panel"
      className="absolute top-4 right-4 z-20 w-72"
    >
      <Card className="bg-[var(--surface-1)] border-[var(--line)] shadow-lg">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Breakdown Categories</CardTitle>
        </CardHeader>
        <CardContent className="pt-0 max-h-80 overflow-auto">
          <div className="space-y-2">
            {categories.map(cat => {
              const Icon = cat.icon;
              return (
                <div key={cat.slug} className="flex items-center gap-2 text-sm">
                  <div 
                    className="w-4 h-4 rounded-full flex-shrink-0" 
                    style={{backgroundColor: cat.color}}
                  />
                  <Icon className="w-4 h-4 flex-shrink-0 text-[var(--fg-muted)]" />
                  <span className="text-[var(--fg)] truncate">{cat.name}</span>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );

  return createPortal(panel, scriptPaneRef.current);
}