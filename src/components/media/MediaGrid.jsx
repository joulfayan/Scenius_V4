import React, { useState, useEffect, useCallback } from 'react';
import { MediaAsset } from '@/api/entities';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import {
  Image as ImageIcon, Video, Music, FileText, MoreHorizontal,
  Search, Filter, Upload, Cloud, HardDrive, Link as LinkIcon,
  Trash2, Copy, Paperclip, Eye
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

const KIND_ICONS = {
  image: ImageIcon,
  video: Video,
  audio: Music,
  document: FileText
};

const SOURCE_ICONS = {
  upload: HardDrive,
  ai: Cloud,
  import: Cloud
};

const SOURCE_COLORS = {
  upload: 'text-green-600 bg-green-50',
  ai: 'text-purple-600 bg-purple-50',
  import: 'text-blue-600 bg-blue-50'
};

export default function MediaGrid({ projectId, onAssetSelect, selectedAssets = [], selectionMode = false }) {
  const [assets, setAssets] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [kindFilter, setKindFilter] = useState('all');
  const [sourceFilter, setSourceFilter] = useState('all');

  const loadAssets = useCallback(async () => {
    setIsLoading(true);
    try {
      const fetchedAssets = await MediaAsset.filter({ project_id: projectId }, '-created_date');
      setAssets(fetchedAssets);
    } catch (error) {
      console.error('Error loading media assets:', error);
      toast.error('Failed to load media assets');
    }
    setIsLoading(false);
  }, [projectId]);

  useEffect(() => {
    loadAssets();
  }, [loadAssets]);

  const filteredAssets = assets.filter(asset => {
    const matchesSearch = !searchQuery || 
      asset.file_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      asset.description?.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesKind = kindFilter === 'all' || asset.kind === kindFilter;
    const matchesSource = sourceFilter === 'all' || asset.source === sourceFilter;
    
    return matchesSearch && matchesKind && matchesSource;
  });

  const handleAssetClick = (asset) => {
    if (selectionMode) {
      onAssetSelect?.(asset);
    } else {
      // Preview asset
      window.open(asset.file_url, '_blank');
    }
  };

  const copyAssetLink = async (asset) => {
    try {
      await navigator.clipboard.writeText(asset.file_url);
      toast.success('Link copied to clipboard');
    } catch (error) {
      toast.error('Failed to copy link');
    }
  };

  const deleteAsset = async (asset) => {
    if (window.confirm(`Delete "${asset.file_name}"? This cannot be undone.`)) {
      try {
        await MediaAsset.delete(asset.id);
        setAssets(prev => prev.filter(a => a.id !== asset.id));
        toast.success('Asset deleted');
      } catch (error) {
        console.error('Error deleting asset:', error);
        toast.error('Failed to delete asset');
      }
    }
  };

  const AssetCard = ({ asset }) => {
    const KindIcon = KIND_ICONS[asset.kind] || FileText;
    const SourceIcon = SOURCE_ICONS[asset.source] || HardDrive;
    const isSelected = selectedAssets.some(selected => selected.id === asset.id);

    return (
      <Card 
        className={cn(
          "group cursor-pointer transition-all hover:shadow-lg bg-[var(--surface-1)] border-[var(--line)]",
          isSelected && "ring-2 ring-[var(--accent)]",
          selectionMode && "hover:ring-2 hover:ring-[var(--accent)]/50"
        )}
        onClick={() => handleAssetClick(asset)}
      >
        <CardContent className="p-0">
          {/* Preview */}
          <div className="aspect-video bg-[var(--surface-2)] relative overflow-hidden rounded-t-lg">
            {asset.kind === 'image' && asset.thumb_url ? (
              <img 
                src={asset.thumb_url} 
                alt={asset.file_name}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="flex items-center justify-center h-full">
                <KindIcon className="w-12 h-12 text-[var(--fg-muted)]" />
              </div>
            )}
            
            {/* Overlay actions */}
            <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
              {!selectionMode && (
                <Button
                  variant="secondary" 
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    window.open(asset.file_url, '_blank');
                  }}
                >
                  <Eye className="w-4 h-4 mr-1" />
                  Preview
                </Button>
              )}
            </div>

            {/* Source badge */}
            <div className="absolute top-2 left-2">
              <Badge className={cn("text-xs", SOURCE_COLORS[asset.source])}>
                <SourceIcon className="w-3 h-3 mr-1" />
                {asset.source}
              </Badge>
            </div>

            {/* Actions menu */}
            {!selectionMode && (
              <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="secondary"
                      size="icon"
                      className="h-8 w-8"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent className="bg-[var(--surface-1)] border-[var(--line)]">
                    <DropdownMenuItem 
                      onClick={(e) => {
                        e.stopPropagation();
                        copyAssetLink(asset);
                      }}
                      className="text-[var(--fg)] hover:bg-[var(--surface-2)]"
                    >
                      <Copy className="w-4 h-4 mr-2" />
                      Copy Link
                    </DropdownMenuItem>
                    <DropdownMenuItem 
                      onClick={(e) => {
                        e.stopPropagation();
                        onAssetSelect?.(asset);
                      }}
                      className="text-[var(--fg)] hover:bg-[var(--surface-2)]"
                    >
                      <Paperclip className="w-4 h-4 mr-2" />
                      Attach to...
                    </DropdownMenuItem>
                    <DropdownMenuItem 
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteAsset(asset);
                      }}
                      className="text-[var(--error)] hover:bg-[var(--surface-2)]"
                    >
                      <Trash2 className="w-4 h-4 mr-2" />
                      Delete
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            )}
          </div>

          {/* Asset info */}
          <div className="p-3">
            <h4 className="font-medium text-sm text-[var(--fg)] truncate mb-1">
              {asset.file_name}
            </h4>
            <div className="flex items-center justify-between text-xs text-[var(--fg-muted)]">
              <span className="capitalize">{asset.kind}</span>
              {asset.file_size && (
                <span>{(asset.file_size / (1024 * 1024)).toFixed(1)}MB</span>
              )}
            </div>
            {asset.tags && asset.tags.length > 0 && (
              <div className="flex flex-wrap gap-1 mt-2">
                {asset.tags.slice(0, 2).map(tag => (
                  <Badge key={tag} variant="secondary" className="text-xs">
                    {tag}
                  </Badge>
                ))}
                {asset.tags.length > 2 && (
                  <Badge variant="secondary" className="text-xs">
                    +{asset.tags.length - 2}
                  </Badge>
                )}
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-[var(--fg-muted)]" />
          <Input
            placeholder="Search media..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 bg-[var(--surface-2)] border-[var(--line)]"
          />
        </div>
        
        <div className="flex gap-2">
          <Select value={kindFilter} onValueChange={setKindFilter}>
            <SelectTrigger className="w-32 bg-[var(--surface-2)] border-[var(--line)]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              <SelectItem value="image">Images</SelectItem>
              <SelectItem value="video">Videos</SelectItem>
              <SelectItem value="audio">Audio</SelectItem>
              <SelectItem value="document">Documents</SelectItem>
            </SelectContent>
          </Select>

          <Select value={sourceFilter} onValueChange={setSourceFilter}>
            <SelectTrigger className="w-32 bg-[var(--surface-2)] border-[var(--line)]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Sources</SelectItem>
              <SelectItem value="upload">Uploaded</SelectItem>
              <SelectItem value="ai">AI Generated</SelectItem>
              <SelectItem value="import">Imported</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Assets Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="aspect-video bg-[var(--surface-2)] rounded-lg animate-pulse" />
          ))}
        </div>
      ) : filteredAssets.length === 0 ? (
        <div className="text-center py-12">
          <Upload className="w-16 h-16 text-[var(--fg-muted)] mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-[var(--fg)] mb-2">No media assets</h3>
          <p className="text-[var(--fg-muted)] mb-4">
            {searchQuery || kindFilter !== 'all' || sourceFilter !== 'all'
              ? 'No assets match your filters'
              : 'Upload your first media file to get started'
            }
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {filteredAssets.map(asset => (
            <AssetCard key={asset.id} asset={asset} />
          ))}
        </div>
      )}
    </div>
  );
}