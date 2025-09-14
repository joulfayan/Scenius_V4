import React from 'react';
import { X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

export default function ImagePreview({ asset, onClose }) {
  if (!asset) return null;

  return (
    <div 
      className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4 animate-in fade-in-0 duration-300" 
      onClick={onClose}
    >
      <div 
        className="relative max-w-5xl max-h-[90vh] w-full h-full flex items-center justify-center" 
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute -top-2 -right-2 md:top-4 md:right-4 z-10 p-2 rounded-full bg-black/50 text-white hover:bg-black/70 transition-colors"
        >
          <X className="w-6 h-6" />
        </button>
        
        {/* Main image */}
        <img
          src={asset.file_url}
          alt={asset.file_name || 'Image preview'}
          className="max-w-full max-h-full object-contain rounded-lg shadow-2xl animate-in zoom-in-95 duration-300"
        />
        
        {/* Image info overlay */}
        {(asset.file_name || asset.source || asset.width) && (
            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-4 rounded-b-lg text-white pointer-events-none">
                <h3 className="text-lg font-semibold mb-2 drop-shadow-md">{asset.file_name}</h3>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
                {asset.source && (
                    <div className="flex items-center gap-1">
                    <span className="text-gray-300">Source:</span>
                    <span className="capitalize">{asset.source}</span>
                    </div>
                )}
                {asset.width && asset.height && (
                    <div className="flex items-center gap-1">
                    <span className="text-gray-300">Size:</span>
                    <span>{asset.width}×{asset.height}</span>
                    </div>
                )}
                {asset.created_date && (
                    <div className="flex items-center gap-1">
                    <span className="text-gray-300">Created:</span>
                    <span>{new Date(asset.created_date).toLocaleDateString()}</span>
                    </div>
                )}
                </div>
                
                {asset.tags && asset.tags.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-2">
                    {asset.tags.map(tag => (
                    <Badge key={tag} className="bg-white/20 text-white text-xs backdrop-blur-sm">
                        {tag}
                    </Badge>
                    ))}
                </div>
                )}
                
                {asset.source === 'ai' && asset.prompt?.en && (
                <div className="mt-3 p-3 bg-white/10 rounded max-w-2xl">
                    <span className="text-gray-300 text-xs uppercase font-semibold tracking-wider">AI Prompt</span>
                    <p className="text-sm mt-1">{asset.prompt.en}</p>
                </div>
                )}
            </div>
        )}
      </div>
    </div>
  );
}