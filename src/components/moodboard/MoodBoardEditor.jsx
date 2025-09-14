
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useLanguage } from '@/components/language/LanguageProvider';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Download, 
  RotateCcw, 
  Code, 
  Eye, 
  Palette, 
  Zap,
  Copy,
  FileText,
  Smartphone,
  Monitor,
  Tablet,
  EyeOff
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

const defaultHTML = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>HTML Sandbox</title>
</head>
<body>
    <div class="container">
        <h1>Welcome to HTML Sandbox</h1>
        <p>Start creating your HTML content here!</p>
        <button onclick="showAlert()">Click Me</button>
    </div>
</body>
</html>`;

const defaultCSS = `/* Add your CSS styles here */
.container {
    max-width: 800px;
    margin: 0 auto;
    padding: 20px;
    font-family: Arial, sans-serif;
}

h1 {
    color: #333;
    text-align: center;
    margin-bottom: 20px;
}

p {
    font-size: 16px;
    line-height: 1.6;
    color: #666;
}

button {
    background: #007bff;
    color: white;
    border: none;
    padding: 10px 20px;
    border-radius: 5px;
    cursor: pointer;
    font-size: 14px;
}

button:hover {
    background: #0056b3;
}`;

const defaultJS = `// Add your JavaScript here
function showAlert() {
    alert('Hello from HTML Sandbox!');
}

document.addEventListener('DOMContentLoaded', function() {
    console.log('HTML Sandbox loaded successfully!');
});`;

export default function MoodBoardEditor({ projectId }) {
  const { t } = useLanguage();
  const [htmlCode, setHtmlCode] = useState(defaultHTML);
  const [cssCode, setCssCode] = useState(defaultCSS);
  const [jsCode, setJsCode] = useState(defaultJS);
  const [previewMode, setPreviewMode] = useState('desktop');
  const [isCodeEditorVisible, setIsCodeEditorVisible] = useState(true);
  const iframeRef = useRef(null);

  const updatePreview = useCallback(() => {
    if (!iframeRef.current) return;

    const doc = iframeRef.current.contentDocument;
    if (!doc) return;

    // Create the complete HTML document
    const fullHTML = htmlCode.includes('<html') 
      ? htmlCode.replace('</head>', `<style>${cssCode}</style></head>`).replace('</body>', `<script>${jsCode}</script></body>`)
      : `
        <!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Preview</title>
            <style>${cssCode}</style>
        </head>
        <body>
            ${htmlCode}
            <script>${jsCode}</script>
        </body>
        </html>
      `;

    doc.open();
    doc.write(fullHTML);
    doc.close();
  }, [htmlCode, cssCode, jsCode]);

  useEffect(() => {
    updatePreview();
  }, [updatePreview]);

  const handleReset = () => {
    if (window.confirm('Are you sure you want to reset all code? This action cannot be undone.')) {
      setHtmlCode(defaultHTML);
      setCssCode(defaultCSS);
      setJsCode(defaultJS);
      toast.success('Code reset successfully!');
    }
  };

  const handleExport = () => {
    const fullHTML = htmlCode.includes('<html') 
      ? htmlCode.replace('</head>', `<style>${cssCode}</style></head>`).replace('</body>', `<script>${jsCode}</script></body>`)
      : `
        <!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Exported HTML</title>
            <style>${cssCode}</style>
        </head>
        <body>
            ${htmlCode}
            <script>${jsCode}</script>
        </body>
        </html>
      `;

    const blob = new Blob([fullHTML], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sandbox-export.html';
    document.body.appendChild(a);
    a.click();
    URL.revokeObjectURL(url);
    document.body.removeChild(a);
    toast.success('HTML file exported successfully!');
  };

  const handleCopyCode = () => {
    const fullCode = `HTML:\n${htmlCode}\n\nCSS:\n${cssCode}\n\nJavaScript:\n${jsCode}`;
    navigator.clipboard.writeText(fullCode);
    toast.success('Code copied to clipboard!');
  };

  const getPreviewWidth = () => {
    switch (previewMode) {
      case 'mobile': return '375px';
      case 'tablet': return '768px';
      case 'desktop': return '100%';
      default: return '100%';
    }
  };

  return (
    <div className="flex h-full bg-[var(--surface-1)]">
      {/* Code Editor Panel */}
      <div className={cn(
          "flex flex-col transition-all duration-300 ease-in-out", 
          isCodeEditorVisible ? "w-1/2" : "w-0 overflow-hidden"
        )}>
        {/* Editor Header */}
        <div className="flex items-center justify-between p-4 border-b border-r border-[var(--line)] bg-[var(--surface-2)] whitespace-nowrap">
          <div className="flex items-center gap-2">
            <Code className="w-5 h-5 text-[var(--fg)]" />
            <h2 className="text-lg font-semibold text-[var(--fg)]">HTML Sandbox</h2>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={handleReset} className="text-[var(--fg)]">
              <RotateCcw className="w-4 h-4 mr-2" />
              Reset
            </Button>
            <Button variant="outline" size="sm" onClick={handleCopyCode} className="text-[var(--fg)]">
              <Copy className="w-4 h-4 mr-2" />
              Copy
            </Button>
            <Button variant="outline" size="sm" onClick={handleExport} className="text-[var(--fg)]">
              <Download className="w-4 h-4 mr-2" />
              Export
            </Button>
            <Button size="sm" onClick={() => setIsCodeEditorVisible(false)} className="bg-[var(--accent)] text-white">
              <EyeOff className="w-4 h-4 mr-2" />
              Hide Code
            </Button>
          </div>
        </div>

        {/* Code Editor Tabs */}
        <div className="flex-1 flex flex-col">
          <Tabs defaultValue="html" className="flex-1 flex flex-col">
            <TabsList className="w-full justify-start rounded-none bg-[var(--surface-2)] border-b border-[var(--line)]">
              <TabsTrigger value="html" className="flex items-center gap-2">
                <FileText className="w-4 h-4" />
                HTML
              </TabsTrigger>
              <TabsTrigger value="css" className="flex items-center gap-2">
                <Palette className="w-4 h-4" />
                CSS
              </TabsTrigger>
              <TabsTrigger value="js" className="flex items-center gap-2">
                <Zap className="w-4 h-4" />
                JavaScript
              </TabsTrigger>
            </TabsList>

            <TabsContent value="html" className="flex-1 p-0 m-0">
              <Textarea
                value={htmlCode}
                onChange={(e) => setHtmlCode(e.target.value)}
                className="w-full h-full resize-none border-0 rounded-none font-mono text-sm bg-[var(--surface-1)] text-[var(--fg)]"
                placeholder="Enter your HTML code here..."
              />
            </TabsContent>

            <TabsContent value="css" className="flex-1 p-0 m-0">
              <Textarea
                value={cssCode}
                onChange={(e) => setCssCode(e.target.value)}
                className="w-full h-full resize-none border-0 rounded-none font-mono text-sm bg-[var(--surface-1)] text-[var(--fg)]"
                placeholder="Enter your CSS code here..."
              />
            </TabsContent>

            <TabsContent value="js" className="flex-1 p-0 m-0">
              <Textarea
                value={jsCode}
                onChange={(e) => setJsCode(e.target.value)}
                className="w-full h-full resize-none border-0 rounded-none font-mono text-sm bg-[var(--surface-1)] text-[var(--fg)]"
                placeholder="Enter your JavaScript code here..."
              />
            </TabsContent>
          </Tabs>
        </div>
      </div>

      {/* Preview Panel */}
      <div className={cn(
          "flex flex-col transition-all duration-300 ease-in-out", 
          isCodeEditorVisible ? "w-1/2" : "w-full"
        )}>
        {/* Preview Header */}
        <div className="flex items-center justify-between p-4 border-b border-[var(--line)] bg-[var(--surface-2)]">
          <div className="flex items-center gap-2">
            {!isCodeEditorVisible && (
              <Button size="sm" onClick={() => setIsCodeEditorVisible(true)} className="bg-[var(--accent)] text-white mr-4">
                <Code className="w-4 h-4 mr-2" />
                Show Code
              </Button>
            )}
            <Eye className="w-5 h-5 text-[var(--fg)]" />
            <h3 className="text-lg font-semibold text-[var(--fg)]">Preview</h3>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant={previewMode === 'mobile' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setPreviewMode('mobile')}
            >
              <Smartphone className="w-4 h-4" />
            </Button>
            <Button
              variant={previewMode === 'tablet' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setPreviewMode('tablet')}
            >
              <Tablet className="w-4 h-4" />
            </Button>
            <Button
              variant={previewMode === 'desktop' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setPreviewMode('desktop')}
            >
              <Monitor className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Preview Content */}
        <div className="flex-1 p-4 bg-gray-100 flex justify-center">
          <div 
            className="bg-white border border-gray-300 transition-all duration-300"
            style={{ 
              width: getPreviewWidth(), 
              height: '100%',
              maxHeight: '100%',
              overflow: 'hidden'
            }}
          >
            <iframe
              ref={iframeRef}
              className="w-full h-full border-0"
              title="HTML Preview"
              sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-modals"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
