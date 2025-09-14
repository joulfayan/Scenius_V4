import React, { useState, useEffect, useCallback } from 'react';
import { MediaAsset } from '@/api/entities';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { UploadFile } from '@/api/integrations';
import { Search, Upload, ImageIcon, X, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import AIImageGenerator from '@/components/ai/AIImageGenerator';

export default function MediaSelector({ 
  projectId, 
  open, 
  onOpenChange, 
  onSelect, 
  fileTypes = ['image/*'], 
  title = "Select Media",
  context = {}
}) {
  const [mediaAssets, setMediaAssets] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [selectedAsset, setSelectedAsset] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [activeTab, setActiveTab] = useState('library');
  const [showAIGenerator, setShowAIGenerator] = useState(false);

  const loadMediaAssets = useCallback(async () => {
    setIsLoading(true);
    try {
      const assets = await MediaAsset.filter({ project_id: projectId }, '-created_date');
      setMediaAssets(assets);
    } catch (error) {
      console.error('Error loading media assets:', error);
      toast.error('Failed to load media assets');
    }
    setIsLoading(false);
  }, [projectId]);

  useEffect(() => {
    if (open && projectId) {
      loadMediaAssets();
    }
  }, [open, projectId, loadMediaAssets]);

  const filteredAssets = mediaAssets.filter(asset =>
    asset.file_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    asset.description?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleFileUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    setIsUploading(true);
    try {
      const { file_url } = await UploadFile({ file });
      
      const newAsset = await MediaAsset.create({
        project_id: projectId,
        kind: file.type.startsWith('image/') ? 'image' : 'document',
        mime: file.type,
        file_name: file.name,
        file_url: file_url,
        source: 'upload',
        file_size: file.size,
        description: `Uploaded ${file.name}`
      });

      setMediaAssets(prev => [newAsset, ...prev]);
      toast.success('File uploaded successfully');
      
      // Auto-select the uploaded asset
      setSelectedAsset(newAsset);
      
    } catch (error) {
      console.error('Upload error:', error);
      toast.error('Failed to upload file');
    }
    setIsUploading(false);
  };

  const handleSelect = () => {
    if (selectedAsset) {
      onSelect(selectedAsset);
      setSelectedAsset(null);
      onOpenChange(false);
    }
  };

  const handleAIGenerate = () => {
    setShowAIGenerator(true);
  };

  const handleAIAssetCreated = (asset) => {
    setMediaAssets(prev => [asset, ...prev]);
    setShowAIGenerator(false);
    onSelect(asset);
    onOpenChange(false);
    toast.success('Image generated and saved to library!');
  };

  return (
    <>
      <Dialog open={open && !showAIGenerator} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-4xl h-[80vh] bg-[var(--surface-1)] border-[var(--line)]">
          <DialogHeader>
            <DialogTitle className="text-[var(--fg)]">{title}</DialogTitle>
          </DialogHeader>
          
          <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col">
            <TabsList className="grid w-full grid-cols-3 bg-[var(--surface-2)]">
              <TabsTrigger value="library" className="data-[state=active]:bg-[var(--surface-1)] text-[var(--fg)]">
                <ImageIcon className="w-4 h-4 mr-2" />
                Media Library
              </TabsTrigger>
              <TabsTrigger value="upload" className="data-[state=active]:bg-[var(--surface-1)] text-[var(--fg)]">
                <Upload className="w-4 h-4 mr-2" />
                Upload New
              </TabsTrigger>
              <TabsTrigger value="generate" className="data-[state=active]:bg-[var(--surface-1)] text-[var(--fg)]">
                <Sparkles className="w-4 h-4 mr-2" />
                AI Generate
              </TabsTrigger>
            </TabsList>

            <TabsContent value="library" className="flex-1 flex flex-col">
              <div className="mb-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-[var(--fg-muted)] w-4 h-4" />
                  <Input
                    placeholder="Search media files..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 bg-[var(--surface-2)] border-[var(--line)] text-[var(--fg)]"
                  />
                </div>
              </div>

              <div className="flex-1 overflow-y-auto">
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                  {filteredAssets.map((asset) => (
                    <div
                      key={asset.id}
                      onClick={() => setSelectedAsset(asset)}
                      className={`relative aspect-square rounded-lg overflow-hidden cursor-pointer transition-all border-2 ${
                        selectedAsset?.id === asset.id
                          ? 'border-[var(--accent)] ring-2 ring-[var(--accent)]/20'
                          : 'border-[var(--line)] hover:border-[var(--accent)]/50'
                      }`}
                    >
                      {asset.kind === 'image' ? (
                        <img
                          src={asset.file_url}
                          alt={asset.file_name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-[var(--surface-2)]">
                          <ImageIcon className="w-8 h-8 text-[var(--fg-muted)]" />
                        </div>
                      )}
                      <div className="absolute bottom-0 left-0 right-0 bg-black/60 text-white p-2">
                        <p className="text-xs truncate">{asset.file_name}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </TabsContent>

            <TabsContent value="upload" className="flex-1 flex flex-col items-center justify-center">
              <div className="text-center">
                <Upload className="w-16 h-16 text-[var(--fg-muted)] mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-[var(--fg)] mb-2">Upload New File</h3>
                <p className="text-[var(--fg-muted)] mb-6">Select a file from your computer</p>
                
                <label className="inline-block">
                  <input
                    type="file"
                    accept={fileTypes.join(',')}
                    onChange={handleFileUpload}
                    className="hidden"
                    disabled={isUploading}
                  />
                  <Button 
                    className="bg-[var(--accent)] text-white hover:opacity-90" 
                    disabled={isUploading}
                    asChild
                  >
                    <span>
                      {isUploading ? 'Uploading...' : 'Choose File'}
                    </span>
                  </Button>
                </label>
              </div>
            </TabsContent>

            <TabsContent value="generate" className="flex-1 flex flex-col items-center justify-center">
              <div className="text-center">
                <Sparkles className="w-16 h-16 text-[var(--accent-2)] mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-[var(--fg)] mb-2">Generate with AI</h3>
                <p className="text-[var(--fg-muted)] mb-6">Create a unique image using AI</p>
                
                <Button 
                  onClick={handleAIGenerate}
                  className="bg-[var(--accent-2)] text-white hover:opacity-90"
                >
                  <Sparkles className="w-4 h-4 mr-2" />
                  Start Generating
                </Button>
              </div>
            </TabsContent>
          </Tabs>

          <div className="flex justify-end gap-3 pt-4 border-t border-[var(--line)]">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleSelect} 
              disabled={!selectedAsset}
              className="bg-[var(--accent)] text-white hover:opacity-90"
            >
              Select
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {showAIGenerator && (
        <AIImageGenerator
          projectId={projectId}
          context={context}
          onClose={() => setShowAIGenerator(false)}
          onAssetCreated={handleAIAssetCreated}
        />
      )}
    </>
  );
}