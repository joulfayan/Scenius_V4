import React from 'react';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import { Grid, Check } from 'lucide-react';
import { cn } from '@/lib/utils';

const ASPECT_RATIOS = [
  { label: '16:9', value: '16:9' },
  { label: '9:16', value: '9:16' },
  { label: '4:3', value: '4:3' },
  { label: '1:1', value: '1:1' },
  { label: '2.39:1', value: '2.39:1' }
];

export default function ViewMenu({ viewType, aspectRatio, onSetViewType, onSetAspect }) {
  const handleViewTypeChange = (newType) => {
    if (onSetViewType && newType !== viewType) {
      onSetViewType(newType);
    }
  };

  const handleAspectChange = (newAspect) => {
    if (onSetAspect && newAspect !== aspectRatio) {
      onSetAspect(newAspect);
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" className="bg-[var(--surface-2)] border-[var(--line)]">
          <Grid className="w-4 h-4 mr-2" />
          {viewType} Column{viewType > 1 ? 's' : ''}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="bg-[var(--surface-1)] border-[var(--line)]" align="end">
        <div className="px-2 py-1.5 text-xs font-medium text-[var(--fg-muted)]">View Type</div>
        {[1, 2, 3, 4, 5].map((cols) => (
          <DropdownMenuItem
            key={cols}
            onClick={() => handleViewTypeChange(cols)}
            className="text-[var(--fg)] hover:bg-[var(--surface-2)]"
          >
            <Check className={cn("w-4 h-4 mr-2", viewType === cols ? "opacity-100" : "opacity-0")} />
            {cols} Column{cols > 1 ? 's' : ''}
          </DropdownMenuItem>
        ))}
        
        <DropdownMenuSeparator className="bg-[var(--line)]" />
        
        <div className="px-2 py-1.5 text-xs font-medium text-[var(--fg-muted)]">Aspect Ratio</div>
        {ASPECT_RATIOS.map((ratio) => (
          <DropdownMenuItem
            key={ratio.value}
            onClick={() => handleAspectChange(ratio.value)}
            className="text-[var(--fg)] hover:bg-[var(--surface-2)]"
          >
            <Check className={cn("w-4 h-4 mr-2", aspectRatio === ratio.value ? "opacity-100" : "opacity-0")} />
            {ratio.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}