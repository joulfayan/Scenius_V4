import React from 'react';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import { MoreHorizontal, FileDown, Printer, Download, Eye, EyeOff, Hash } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function MoreMenu({ 
  show = {}, 
  onToggle, 
  onGeneratePDF, 
  onExportCSV, 
  onPrint 
}) {
  const handleToggle = (key) => {
    if (onToggle) {
      onToggle(key);
    }
  };

  const handleGeneratePDF = () => {
    if (onGeneratePDF) {
      onGeneratePDF();
    }
  };

  const handleExportCSV = () => {
    if (onExportCSV) {
      onExportCSV();
    }
  };

  const handlePrint = () => {
    if (onPrint) {
      onPrint();
    } else {
      window.print();
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" className="bg-[var(--surface-2)] border-[var(--line)]">
          <MoreHorizontal className="w-4 h-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="bg-[var(--surface-1)] border-[var(--line)]" align="end">
        <div className="px-2 py-1.5 text-xs font-medium text-[var(--fg-muted)]">Export</div>
        <DropdownMenuItem onClick={handleGeneratePDF} className="text-[var(--fg)] hover:bg-[var(--surface-2)]">
          <FileDown className="w-4 h-4 mr-2" />
          Generate PDF
        </DropdownMenuItem>
        <DropdownMenuItem onClick={handleExportCSV} className="text-[var(--fg)] hover:bg-[var(--surface-2)]">
          <Download className="w-4 h-4 mr-2" />
          Export CSV
        </DropdownMenuItem>
        <DropdownMenuItem onClick={handlePrint} className="text-[var(--fg)] hover:bg-[var(--surface-2)]">
          <Printer className="w-4 h-4 mr-2" />
          Print
        </DropdownMenuItem>
        
        <DropdownMenuSeparator className="bg-[var(--line)]" />
        
        <div className="px-2 py-1.5 text-xs font-medium text-[var(--fg-muted)]">Show/Hide</div>
        <DropdownMenuItem onClick={() => handleToggle('notes')} className="text-[var(--fg)] hover:bg-[var(--surface-2)]">
          {show.notes ? <Eye className="w-4 h-4 mr-2" /> : <EyeOff className="w-4 h-4 mr-2" />}
          Notes
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => handleToggle('dialogue')} className="text-[var(--fg)] hover:bg-[var(--surface-2)]">
          {show.dialogue ? <Eye className="w-4 h-4 mr-2" /> : <EyeOff className="w-4 h-4 mr-2" />}
          Dialogue
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => handleToggle('camera')} className="text-[var(--fg)] hover:bg-[var(--surface-2)]">
          {show.camera ? <Eye className="w-4 h-4 mr-2" /> : <EyeOff className="w-4 h-4 mr-2" />}
          Camera Notes
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => handleToggle('timecodes')} className="text-[var(--fg)] hover:bg-[var(--surface-2)]">
          {show.timecodes ? <Eye className="w-4 h-4 mr-2" /> : <EyeOff className="w-4 h-4 mr-2" />}
          Timecodes
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => handleToggle('numbering')} className="text-[var(--fg)] hover:bg-[var(--surface-2)]">
          {show.numbering ? <Hash className="w-4 h-4 mr-2" /> : <Hash className="w-4 h-4 mr-2 opacity-50" />}
          Frame Numbers
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}