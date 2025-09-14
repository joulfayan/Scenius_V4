import React from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { MoreVertical, Copy, Trash2, Upload, Sparkles, Image as ImageIcon } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';

function SourcePill({ source }) {
  const config = {
    media: { label: 'Media', color: 'bg-blue-100 text-blue-800' },
    upload: { label: 'Upload', color: 'bg-green-100 text-green-800' },
    ai: { label: 'AI', color: 'bg-purple-100 text-purple-800' },
    url: { label: 'URL', color: 'bg-gray-100 text-gray-800' }
  };
  
  const { label, color } = config[source] || config.url;
  
  return (
    <span className={cn("px-2 py-0.5 text-xs rounded-full font-medium", color)}>
      {label}
    </span>
  );
}

export default function ShotCard({ 
  sequenceIndex, 
  shotIndex, 
  aspectRatio = '16:9',
  show = {},
  frame,
  onUpdate,
  onDuplicate,
  onDelete,
  onImportFromMedia,
  onUploadLocal,
  onGenerateAI
}) {
  const aspectClasses = {
    '16:9': 'aspect-video',
    '9:16': 'aspect-[9/16]',
    '4:3': 'aspect-[4/3]',
    '1:1': 'aspect-square',
    '2.39:1': 'aspect-[2.39/1]'
  };

  const handleFieldUpdate = (field, value) => {
    if (onUpdate) {
      onUpdate({ [field]: value });
    }
  };

  const handleDuplicate = () => {
    if (onDuplicate) {
      onDuplicate();
    }
  };

  const handleDelete = () => {
    if (onDelete) {
      onDelete();
    }
  };

  return (
    <div className="bg-[var(--surface-1)] rounded-xl border border-[var(--line)] shadow-[var(--shadow-card)] overflow-hidden">
      {/* Frame Image Area */}
      <div className={cn("relative bg-[var(--surface-2)] border-b border-[var(--line)]", aspectClasses[aspectRatio] || 'aspect-video')}>
        {frame?.image_url ? (
          <div className="relative h-full">
            <img 
              src={frame.image_url} 
              alt="Storyboard frame"
              className="w-full h-full object-cover"
            />
            {frame.source && (
              <div className="absolute top-2 right-2">
                <SourcePill source={frame.source} />
              </div>
            )}
            {show.numbering && (
              <div className="absolute top-2 left-2 bg-black/70 text-white px-2 py-1 rounded text-xs font-mono">
                S{sequenceIndex + 1}-{shotIndex + 1}
              </div>
            )}
          </div>
        ) : (
          <div className="h-full flex flex-col items-center justify-center gap-3 p-4">
            <ImageIcon className="w-8 h-8 text-[var(--fg-muted)]" />
            <div className="grid grid-cols-1 gap-2 w-full max-w-xs">
              <Button 
                size="sm" 
                variant="outline" 
                onClick={onImportFromMedia}
                className="text-xs bg-[var(--surface-1)] hover:bg-[var(--surface-2)]"
              >
                <ImageIcon className="w-3 h-3 mr-1" />
                Import from Media
              </Button>
              <Button 
                size="sm" 
                variant="outline" 
                onClick={onUploadLocal}
                className="text-xs bg-[var(--surface-1)] hover:bg-[var(--surface-2)]"
              >
                <Upload className="w-3 h-3 mr-1" />
                Upload
              </Button>
              <Button 
                size="sm" 
                variant="outline" 
                onClick={onGenerateAI}
                className="text-xs bg-[var(--surface-1)] hover:bg-[var(--surface-2)]"
              >
                <Sparkles className="w-3 h-3 mr-1" />
                Generate with AI
              </Button>
            </div>
            {show.numbering && (
              <div className="absolute top-2 left-2 bg-black/20 text-[var(--fg-muted)] px-2 py-1 rounded text-xs font-mono">
                S{sequenceIndex + 1}-{shotIndex + 1}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Frame Details */}
      <div className="p-3 space-y-3">
        {show.notes && (
          <div>
            <label className="text-xs text-[var(--fg-muted)] mb-1 block">Notes</label>
            <Textarea
              value={frame?.notes || ''}
              onChange={(e) => handleFieldUpdate('notes', e.target.value)}
              placeholder="Shot description..."
              className="text-sm bg-[var(--surface-2)] border-[var(--line)] resize-none"
              rows={2}
            />
          </div>
        )}

        {show.dialogue && (
          <div>
            <label className="text-xs text-[var(--fg-muted)] mb-1 block">Dialogue</label>
            <Textarea
              value={frame?.dialogue || ''}
              onChange={(e) => handleFieldUpdate('dialogue', e.target.value)}
              placeholder="Character dialogue..."
              className="text-sm bg-[var(--surface-2)] border-[var(--line)] resize-none"
              rows={2}
            />
          </div>
        )}

        {show.camera && (
          <div>
            <label className="text-xs text-[var(--fg-muted)] mb-1 block">Camera</label>
            <Input
              value={frame?.camera || ''}
              onChange={(e) => handleFieldUpdate('camera', e.target.value)}
              placeholder="Wide shot, dolly in..."
              className="text-sm bg-[var(--surface-2)] border-[var(--line)]"
            />
          </div>
        )}

        {show.timecodes && (
          <div className="flex gap-2">
            <div className="flex-1">
              <label className="text-xs text-[var(--fg-muted)] mb-1 block">Timecode In</label>
              <Input
                value={frame?.timecodeIn || ''}
                onChange={(e) => handleFieldUpdate('timecodeIn', e.target.value)}
                placeholder="00:00:00:00"
                className="text-sm bg-[var(--surface-2)] border-[var(--line)] font-mono"
              />
            </div>
            <div className="flex-1">
              <label className="text-xs text-[var(--fg-muted)] mb-1 block">Duration (sec)</label>
              <Input
                type="number"
                value={frame?.durationSec || ''}
                onChange={(e) => handleFieldUpdate('durationSec', parseFloat(e.target.value) || 0)}
                placeholder="3.0"
                className="text-sm bg-[var(--surface-2)] border-[var(--line)]"
                min="0"
                step="0.1"
              />
            </div>
          </div>
        )}

        {/* Card Actions */}
        <div className="flex items-center justify-between pt-2 border-t border-[var(--line)]">
          <div className="flex items-center gap-2">
            <Button size="sm" variant="ghost" onClick={handleDuplicate}>
              <Copy className="w-3 h-3 mr-1" />
              Duplicate
            </Button>
          </div>
          
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="sm" variant="ghost">
                <MoreVertical className="w-4 h-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="bg-[var(--surface-1)] border-[var(--line)]" align="end">
              <DropdownMenuItem onClick={handleDuplicate} className="text-[var(--fg)] hover:bg-[var(--surface-2)]">
                <Copy className="w-4 h-4 mr-2" />
                Duplicate Shot
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleDelete} className="text-[var(--error)] hover:bg-[var(--surface-2)]">
                <Trash2 className="w-4 h-4 mr-2" />
                Delete Shot
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </div>
  );
}