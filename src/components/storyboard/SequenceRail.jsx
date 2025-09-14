import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Plus, MoreVertical, Edit, Copy, Trash2 } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';

export default function SequenceRail({
  sequences,
  activeSequenceId,
  onSelect,
  onAddSequence,
  onRenameSequence,
  onDuplicateSequence,
  onDeleteSequence,
  onReorder,
  showAllToggle = true,
  showAll = false,
  onToggleShowAll,
  className = '',
}) {
  const [localOrder, setLocalOrder] = useState(sequences.map(s => s.id));

  useEffect(() => {
    setLocalOrder(sequences.map(s => s.id));
  }, [sequences]);

  return (
    <aside className={cn("w-64 border-r bg-[var(--surface-1)] flex flex-col", className)}>
      <div className="p-3 flex items-center justify-between border-b border-[var(--line)]">
        <h3 className="font-semibold text-[var(--fg)]">Sequences</h3>
        {onAddSequence && (
          <Button size="sm" variant="ghost" onClick={onAddSequence} className="text-[var(--accent)] hover:text-[var(--accent)]">
            <Plus className="w-4 h-4 mr-1" /> Add
          </Button>
        )}
      </div>

      {showAllToggle && onToggleShowAll && (
        <div className="p-3 border-b border-[var(--line)]">
          <label className="text-sm flex items-center gap-2 text-[var(--fg-muted)]">
            <input
              type="checkbox"
              checked={showAll}
              onChange={(e) => onToggleShowAll(e.target.checked)}
              className="rounded border-[var(--line)] bg-[var(--surface-2)]"
            />
            Show all sequences
          </label>
        </div>
      )}

      <ul className="px-2 py-2 space-y-1 overflow-y-auto flex-1">
        {localOrder.map((id) => {
          const s = sequences.find(x => x.id === id);
          if (!s) return null;
          const isActive = !showAll && s.id === activeSequenceId;
          return (
            <li key={s.id}>
              <div
                className={cn(
                  "group flex items-center justify-between rounded-lg px-2 py-2 cursor-pointer",
                  isActive ? 'bg-[var(--accent)]/10 text-[var(--accent)]' : 'hover:bg-[var(--surface-2)] text-[var(--fg)]'
                )}
              >
                <button
                  className="flex-1 text-left"
                  onClick={() => onSelect(s.id)}
                  aria-current={isActive ? 'true' : undefined}
                >
                  <div className="text-sm font-medium truncate">{s.title || `Sequence ${s.index + 1}`}</div>
                  <div className={cn(
                    "text-xs",
                    isActive ? 'text-[var(--accent)]/80' : 'text-[var(--fg-muted)]'
                  )}>
                    {s.shotCount} shot{s.shotCount === 1 ? '' : 's'}
                  </div>
                </button>

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-7 w-7 opacity-0 group-hover:opacity-100">
                      <MoreVertical className="w-4 h-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="bg-[var(--surface-1)] border-[var(--line)]">
                    {onRenameSequence && <DropdownMenuItem onClick={() => onRenameSequence(s.id)}><Edit className="w-3 h-3 mr-2" />Rename</DropdownMenuItem>}
                    {onDuplicateSequence && <DropdownMenuItem onClick={() => onDuplicateSequence(s.id)}><Copy className="w-3 h-3 mr-2" />Duplicate</DropdownMenuItem>}
                    {onDeleteSequence && <DropdownMenuItem onClick={() => onDeleteSequence(s.id)} className="text-[var(--error)]"><Trash2 className="w-3 h-3 mr-2" />Delete</DropdownMenuItem>}
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </li>
          );
        })}
      </ul>
    </aside>
  );
}