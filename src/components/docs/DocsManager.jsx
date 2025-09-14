
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Document } from '@/api/entities'; // Changed from '@/api/entities' to '@/api/entities'
import { UploadPrivateFile, CreateFileSignedUrl } from '@/api/integrations';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { FileText, FileUp, Download, Trash2, Loader2, FolderOpen, Image, FileArchive, FileSpreadsheet, FileAudio, FileVideo, FileCode } from 'lucide-react';
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const getFileIcon = (fileType) => {
  if (!fileType) return <FileText className="w-5 h-5 text-gray-500" />;
  if (fileType.startsWith('image/')) return <Image className="w-5 h-5 text-blue-500" />;
  if (fileType.startsWith('application/pdf')) return <FileText className="w-5 h-5 text-red-500" />;
  if (fileType.includes('spreadsheet') || fileType.includes('excel')) return <FileSpreadsheet className="w-5 h-5 text-green-500" />;
  if (fileType.includes('word')) return <FileText className="w-5 h-5 text-blue-600" />;
  if (fileType.startsWith('audio/')) return <FileAudio className="w-5 h-5 text-purple-500" />;
  if (fileType.startsWith('video/')) return <FileVideo className="w-5 h-5 text-orange-500" />;
  if (fileType.startsWith('application/zip') || fileType.startsWith('application/x-rar')) return <FileArchive className="w-5 h-5 text-yellow-600" />;
  if (fileType.startsWith('text/')) return <FileCode className="w-5 h-5 text-gray-600" />;
  return <FileText className="w-5 h-5 text-gray-500" />;
};

const formatBytes = (bytes, decimals = 2) => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
};

export default function DocsManager({ projectId }) {
  const [documents, setDocuments] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef(null);

  const loadDocuments = useCallback(async () => {
    setIsLoading(true);
    try {
      const fetchedDocs = await Document.filter({ project_id: projectId }, '-created_date');
      setDocuments(fetchedDocs);
    } catch (error) {
      console.error('Error loading documents:', error);
      toast.error('Failed to load documents.');
    }
    setIsLoading(false);
  }, [projectId]);

  useEffect(() => {
    loadDocuments();
  }, [loadDocuments]);

  const handleFileUpload = async (files) => {
    if (!files || files.length === 0) return;
    
    setIsUploading(true);
    try {
      for (const file of files) {
        const { file_uri } = await UploadPrivateFile({ file });
        await Document.create({
          project_id: projectId,
          name: file.name,
          file_uri: file_uri,
          file_type: file.type,
          file_size: file.size,
        });
      }
      toast.success(`${files.length} document(s) uploaded successfully.`);
      await loadDocuments();
    } catch (error) {
      console.error('Error uploading file:', error);
      toast.error('File upload failed.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleDownload = async (doc) => {
    try {
      const { signed_url } = await CreateFileSignedUrl({ file_uri: doc.file_uri });
      window.open(signed_url, '_blank');
    } catch (error) {
      console.error('Error generating download link:', error);
      toast.error('Failed to generate download link.');
    }
  };

  const handleDelete = async (docId) => {
    try {
      await Document.delete(docId);
      toast.success('Document deleted successfully.');
      setDocuments(prev => prev.filter(doc => doc.id !== docId));
    } catch (error) {
      console.error('Error deleting document:', error);
      toast.error('Failed to delete document.');
    }
  };

  const handleDragEnter = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      handleFileUpload(files);
    }
  };

  if (isLoading) {
    return <div className="flex justify-center items-center h-64"><Loader2 className="w-8 h-8 animate-spin" /></div>;
  }

  return (
    <div className="space-y-6">
      <Card
        onDragEnter={handleDragEnter}
        onDragLeave={handleDragLeave}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        className={cn(
          "border-dashed border-2 transition-all duration-300",
          isDragging ? "border-[var(--accent)] bg-[var(--surface-2)]" : "border-[var(--line)] bg-[var(--surface-1)]"
        )}
      >
        <CardContent className="p-6 text-center">
          <FileUp className="w-12 h-12 mx-auto text-[var(--fg-muted)]" />
          <h3 className="mt-2 text-lg font-medium text-[var(--fg)]">
            {isUploading ? 'Uploading...' : 'Drag & drop files or click to upload'}
          </h3>
          <p className="mt-1 text-sm text-[var(--fg-muted)]">
            Upload Word, PDF, Text, Spreadsheets, and more.
          </p>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            className="hidden"
            onChange={(e) => handleFileUpload(e.target.files)}
            disabled={isUploading}
          />
          <Button
            className="mt-4 bg-[var(--accent)] text-[var(--surface-1)] hover:opacity-90"
            onClick={() => fileInputRef.current.click()}
            disabled={isUploading}
          >
            {isUploading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <FileUp className="w-4 h-4 mr-2" />}
            Select Files
          </Button>
        </CardContent>
      </Card>

      <Card className="bg-[var(--surface-1)] border-[var(--line)]">
        <CardHeader>
          <CardTitle className="text-[var(--fg)]">Project Documents</CardTitle>
        </CardHeader>
        <CardContent>
          {documents.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow className="border-[var(--line)]">
                  <TableHead className="w-1/2 text-[var(--fg-muted)]">Name</TableHead>
                  <TableHead className="text-[var(--fg-muted)]">Type</TableHead>
                  <TableHead className="text-[var(--fg-muted)]">Size</TableHead>
                  <TableHead className="text-[var(--fg-muted)]">Uploaded</TableHead>
                  <TableHead className="text-right text-[var(--fg-muted)]">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {documents.map(doc => (
                  <TableRow key={doc.id} className="border-[var(--line)] hover:bg-[var(--surface-2)]">
                    <TableCell className="font-medium flex items-center gap-3 text-[var(--fg)]">
                      {getFileIcon(doc.file_type)}
                      <span>{doc.name}</span>
                    </TableCell>
                    <TableCell className="text-sm text-[var(--fg-muted)]">{doc.file_type}</TableCell>
                    <TableCell className="text-sm text-[var(--fg-muted)]">{formatBytes(doc.file_size)}</TableCell>
                    <TableCell className="text-sm text-[var(--fg-muted)]">{new Date(doc.created_date).toLocaleDateString()}</TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="icon" onClick={() => handleDownload(doc)} className="text-[var(--fg-muted)] hover:text-[var(--fg)]">
                        <Download className="w-4 h-4" />
                      </Button>
                      <Button variant="ghost" size="icon" className="text-red-500 hover:text-red-600" onClick={() => handleDelete(doc.id)}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="text-center py-12 text-[var(--fg-muted)]">
              <FolderOpen className="w-12 h-12 mx-auto mb-2" />
              <p>No documents uploaded yet.</p>
              <p className="text-sm">Drag files here or use the button above to get started.</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
