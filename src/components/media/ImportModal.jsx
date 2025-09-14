import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { X, Loader2, Image as ImageIcon } from 'lucide-react';
import { MediaAsset } from '@/api/entities';

export default function ImportModal({ open, projectId, onClose, onSelect, fetchAssets }) {
  const [q, setQ] = useState('');
  const [source, setSource] = useState('all');
  const [type, setType] = useState('image');
  const [page, setPage] = useState(1);
  const [items, setItems] = useState([]);
  const [nextPage, setNextPage] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    let active = true;
    (async () => {
      setLoading(true);
      try {
        const loader = fetchAssets ?? (() => MediaAsset.filter({ project_id: projectId, kind: type === 'all' ? undefined : type }));
        const res = await loader({ projectId, type, source, q, page });
        if (!active) return;
        setItems(res || []);
        // setNextPage(res.nextPage ?? null); // Pagination not supported by SDK yet
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [open, projectId, q, source, type, page, fetchAssets]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
      <div className="w-[900px] max-w-[95vw] max-h-[85vh] bg-[var(--surface-1)] rounded-xl shadow-xl flex flex-col">
        <header className="p-3 border-b border-[var(--line)] flex items-center gap-2">
          <h3 className="font-semibold text-[var(--fg)]">Import from Media Library</h3>
          <div className="ml-auto flex items-center gap-2">
            <Select value={source} onValueChange={setSource}>
              <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Sources</SelectItem>
                <SelectItem value="upload">Uploads</SelectItem>
                <SelectItem value="ai">AI Generated</SelectItem>
              </SelectContent>
            </Select>
            <Select value={type} onValueChange={setType}>
              <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="image">Images</SelectItem>
                <SelectItem value="video">Videos</SelectItem>
                <SelectItem value="all">All Types</SelectItem>
              </SelectContent>
            </Select>
            <Input
              className="w-56"
              placeholder="Search…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
            <Button variant="ghost" size="icon" onClick={onClose}><X className="w-4 h-4" /></Button>
          </div>
        </header>

        <div className="p-3 overflow-auto flex-1">
          {loading ? (
            <div className="py-16 text-center text-sm text-[var(--fg-muted)] flex items-center justify-center"><Loader2 className="w-6 h-6 animate-spin" /></div>
          ) : items.length === 0 ? (
            <div className="py-16 text-center text-sm text-[var(--fg-muted)]">No assets found.</div>
          ) : (
            <ul className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {items.map(a => (
                <li key={a.id} className="group cursor-pointer" onClick={() => onSelect(a)}>
                  <div className="aspect-video bg-neutral-100 rounded-lg overflow-hidden ring-2 ring-transparent group-hover:ring-[var(--accent)] transition-all">
                    <img src={a.thumb_url ?? a.file_url} alt={a.file_name} className="w-full h-full object-cover" loading="lazy" />
                  </div>
                  <div className="mt-2 text-xs truncate text-[var(--fg)]">{a.file_name}</div>
                  <div className="text-[11px] text-[var(--fg-muted)] capitalize">{a.source}</div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}