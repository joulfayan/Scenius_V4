import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Library, Upload, Settings, Filter, Grid3X3, List } from 'lucide-react';
import UploadButton from './UploadButton';
import MediaGrid from './MediaGrid';
import { useI18n } from '@/components/i18n/I18nProvider';

export default function MediaLibrary({ projectId }) {
  const [viewMode, setViewMode] = useState('grid');
  const [selectedAssets, setSelectedAssets] = useState([]);
  const [selectionMode, setSelectionMode] = useState(false);
  const { t, tTitle } = useI18n();

  const handleAssetSelect = (asset) => {
    if (selectionMode) {
      setSelectedAssets(prev => {
        const isSelected = prev.some(a => a.id === asset.id);
        if (isSelected) {
          return prev.filter(a => a.id !== asset.id);
        } else {
          return [...prev, asset];
        }
      });
    }
  };

  const handleUploadComplete = (mediaAsset) => {
    // Refresh the grid by triggering a re-render
    // The MediaGrid component will automatically reload
  };

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="p-6 border-b border-[var(--line)] bg-[var(--surface-1)]">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-[var(--surface-2)]">
              <Library className="w-6 h-6 text-[var(--accent)]" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-[var(--fg)]">Media Library</h1>
              <p className="text-sm text-[var(--fg-muted)]">
                Manage project assets and uploads
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            {/* View Mode Toggle */}
            <div className="flex items-center border border-[var(--line)] rounded-lg">
              <Button
                variant={viewMode === 'grid' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setViewMode('grid')}
                className="rounded-r-none"
              >
                <Grid3X3 className="w-4 h-4" />
              </Button>
              <Button
                variant={viewMode === 'list' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setViewMode('list')}
                className="rounded-l-none border-l border-[var(--line)]"
              >
                <List className="w-4 h-4" />
              </Button>
            </div>

            {/* Selection Mode Toggle */}
            <Button
              variant={selectionMode ? 'default' : 'outline'}
              size="sm"
              onClick={() => {
                setSelectionMode(!selectionMode);
                if (!selectionMode) {
                  setSelectedAssets([]);
                }
              }}
            >
              {selectionMode ? 'Exit Selection' : 'Select Multiple'}
            </Button>

            <UploadButton 
              projectId={projectId}
              onUploadComplete={handleUploadComplete}
            />
          </div>
        </div>

        {/* Selection Summary */}
        {selectionMode && selectedAssets.length > 0 && (
          <div className="mt-4 p-3 bg-[var(--surface-2)] rounded-lg">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Badge variant="secondary">{selectedAssets.length} selected</Badge>
                <span className="text-sm text-[var(--fg-muted)]">
                  {selectedAssets.map(a => a.file_name).join(', ')}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setSelectedAssets([])}
                >
                  Clear Selection
                </Button>
                <Button
                  size="sm"
                  onClick={() => {
                    // Handle bulk actions
                    console.log('Bulk action with:', selectedAssets);
                  }}
                >
                  Attach to Breakdown
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 p-6 overflow-y-auto">
        <Tabs value="all" className="h-full">
          <TabsList className="grid w-full grid-cols-5 max-w-md">
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="images">Images</TabsTrigger>
            <TabsTrigger value="videos">Videos</TabsTrigger>
            <TabsTrigger value="audio">Audio</TabsTrigger>
            <TabsTrigger value="documents">Docs</TabsTrigger>
          </TabsList>
          
          <TabsContent value="all" className="mt-6 h-full">
            <MediaGrid
              projectId={projectId}
              onAssetSelect={handleAssetSelect}
              selectedAssets={selectedAssets}
              selectionMode={selectionMode}
            />
          </TabsContent>
          
          <TabsContent value="images" className="mt-6 h-full">
            <MediaGrid
              projectId={projectId}
              onAssetSelect={handleAssetSelect}
              selectedAssets={selectedAssets}
              selectionMode={selectionMode}
              kindFilter="image"
            />
          </TabsContent>
          
          <TabsContent value="videos" className="mt-6 h-full">
            <MediaGrid
              projectId={projectId}
              onAssetSelect={handleAssetSelect}
              selectedAssets={selectedAssets}
              selectionMode={selectionMode}
              kindFilter="video"
            />
          </TabsContent>
          
          <TabsContent value="audio" className="mt-6 h-full">
            <MediaGrid
              projectId={projectId}
              onAssetSelect={handleAssetSelect}
              selectedAssets={selectedAssets}
              selectionMode={selectionMode}
              kindFilter="audio"
            />
          </TabsContent>
          
          <TabsContent value="documents" className="mt-6 h-full">
            <MediaGrid
              projectId={projectId}
              onAssetSelect={handleAssetSelect}
              selectedAssets={selectedAssets}
              selectionMode={selectionMode}
              kindFilter="document"
            />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}