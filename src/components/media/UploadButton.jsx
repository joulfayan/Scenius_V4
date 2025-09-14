import React, { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Progress } from '@/components/ui/progress';
import { UploadFile } from '@/api/integrations';
import { MediaAsset } from '@/api/entities';
import { toast } from 'sonner';
import { ChevronDown, Upload, Cloud, HardDrive, Loader2, X } from 'lucide-react';
import { cn } from '@/lib/utils';

const CLOUD_PROVIDERS = [
  { id: 'drive', name: 'Google Drive', icon: Cloud, color: 'text-blue-600' },
  { id: 'dropbox', name: 'Dropbox', icon: Cloud, color: 'text-blue-500' },
  { id: 'onedrive', name: 'OneDrive', icon: Cloud, color: 'text-blue-700' }
];

export default function UploadButton({ projectId, onUploadComplete, disabled = false }) {
  const fileRef = useRef(null);
  const [uploads, setUploads] = useState([]);
  const [connectedProviders, setConnectedProviders] = useState({ drive: false, dropbox: false, onedrive: false });

  const createUploadProgress = (file) => ({
    id: Math.random().toString(36),
    file,
    progress: 0,
    status: 'uploading', // uploading, completed, error, cancelled
    error: null
  });

  const updateUpload = (id, updates) => {
    setUploads(prev => prev.map(upload => 
      upload.id === id ? { ...upload, ...updates } : upload
    ));
  };

  const removeUpload = (id) => {
    setUploads(prev => prev.filter(upload => upload.id !== id));
  };

  const handleLocalUpload = async (files) => {
    if (!files?.length) return;

    const fileArray = Array.from(files);
    const newUploads = fileArray.map(createUploadProgress);
    setUploads(prev => [...prev, ...newUploads]);

    for (const uploadItem of newUploads) {
      try {
        updateUpload(uploadItem.id, { progress: 10 });

        const { file_url } = await UploadFile({ file: uploadItem.file });
        
        updateUpload(uploadItem.id, { progress: 80 });

        const mediaAsset = await MediaAsset.create({
          project_id: projectId,
          kind: uploadItem.file.type.startsWith('image/') ? 'image' : 
                uploadItem.file.type.startsWith('video/') ? 'video' :
                uploadItem.file.type.startsWith('audio/') ? 'audio' : 'document',
          file_name: uploadItem.file.name,
          file_url: file_url,
          thumb_url: uploadItem.file.type.startsWith('image/') ? file_url : null,
          source: 'upload',
          file_size: uploadItem.file.size,
          mime: uploadItem.file.type,
          tags: [],
          description: ''
        });

        updateUpload(uploadItem.id, { 
          progress: 100, 
          status: 'completed',
          mediaAsset 
        });

        onUploadComplete?.(mediaAsset);
        toast.success(`${uploadItem.file.name} uploaded successfully`);

        // Remove completed upload after delay
        setTimeout(() => removeUpload(uploadItem.id), 3000);

      } catch (error) {
        console.error('Upload error:', error);
        updateUpload(uploadItem.id, { 
          status: 'error', 
          error: error.message || 'Upload failed' 
        });
        toast.error(`Failed to upload ${uploadItem.file.name}`);
      }
    }
  };

  const handleCloudImport = async (provider) => {
    if (!connectedProviders[provider]) {
      toast.error(`Please connect ${CLOUD_PROVIDERS.find(p => p.id === provider)?.name} in Settings first`);
      return;
    }

    toast.info(`${CLOUD_PROVIDERS.find(p => p.id === provider)?.name} integration coming soon`);
    // TODO: Implement cloud provider pickers
  };

  const cancelUpload = (id) => {
    updateUpload(id, { status: 'cancelled' });
    setTimeout(() => removeUpload(id), 1000);
  };

  return (
    <div className="space-y-4">
      {/* Upload Button */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button disabled={disabled} className="bg-[var(--accent)] text-white">
            <Upload className="w-4 h-4 mr-2" />
            Upload
            <ChevronDown className="w-4 h-4 ml-2" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="bg-[var(--surface-1)] border-[var(--line)]">
          <DropdownMenuItem 
            onClick={() => fileRef.current?.click()}
            className="flex items-center gap-2 text-[var(--fg)] hover:bg-[var(--surface-2)]"
          >
            <HardDrive className="w-4 h-4" />
            From Computer
          </DropdownMenuItem>
          
          <DropdownMenuSeparator className="bg-[var(--line)]" />
          
          {CLOUD_PROVIDERS.map(provider => (
            <DropdownMenuItem 
              key={provider.id}
              onClick={() => handleCloudImport(provider.id)}
              disabled={!connectedProviders[provider.id]}
              className={cn(
                "flex items-center gap-2 text-[var(--fg)] hover:bg-[var(--surface-2)]",
                !connectedProviders[provider.id] && "opacity-50 cursor-not-allowed"
              )}
            >
              <provider.icon className={cn("w-4 h-4", provider.color)} />
              From {provider.name}
              {!connectedProviders[provider.id] && (
                <span className="text-xs text-[var(--fg-muted)]">(Not connected)</span>
              )}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Hidden file input */}
      <input
        ref={fileRef}
        type="file"
        multiple
        hidden
        onChange={(e) => handleLocalUpload(e.target.files)}
        accept="image/*,video/*,audio/*,.pdf,.doc,.docx,.txt"
      />

      {/* Upload Progress */}
      {uploads.length > 0 && (
        <div className="space-y-2">
          {uploads.map(upload => (
            <div 
              key={upload.id}
              className="flex items-center gap-3 p-3 bg-[var(--surface-1)] border border-[var(--line)] rounded-lg"
            >
              <div className="flex-1">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-medium text-[var(--fg)] truncate">
                    {upload.file.name}
                  </span>
                  <div className="flex items-center gap-2">
                    {upload.status === 'uploading' && (
                      <span className="text-xs text-[var(--fg-muted)]">
                        {upload.progress}%
                      </span>
                    )}
                    {upload.status === 'completed' && (
                      <span className="text-xs text-[var(--ok)]">Complete</span>
                    )}
                    {upload.status === 'error' && (
                      <span className="text-xs text-[var(--error)]">Failed</span>
                    )}
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => cancelUpload(upload.id)}
                      className="h-6 w-6"
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
                
                {upload.status === 'uploading' && (
                  <Progress 
                    value={upload.progress} 
                    className="h-2"
                  />
                )}
                
                {upload.status === 'error' && upload.error && (
                  <p className="text-xs text-[var(--error)] mt-1">{upload.error}</p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}