import React, { useState, useEffect, useCallback, useRef } from "react";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Save,
  Check,
  Sparkles,
  Loader2,
  Wand2,
  Download,
  Upload,
  History,
  Lock,
  Settings,
  FileDown,
  Plus,
  X,
  FileText,
  Clock,
  BrainCircuit,
  BarChartHorizontal,
  AlignLeft,
  AlignCenter,
  AlignRight,
} from "lucide-react";
import { InvokeLLM } from "@/api/integrations";
import { ScriptRevision } from "@/api/entities";
import { useLanguage } from "@/components/language/LanguageProvider";
import { cn } from "@/lib/utils";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";

const ScriptFooter = ({ content, projectId }) => {
  const [wordCount, setWordCount] = useState(0);
  const [writingTime, setWritingTime] = useState(0);
  const [thinkingTime, setThinkingTime] = useState(0);
  const { translate } = useLanguage();
  const typingTimeoutRef = useRef(null);
  const intervalRef = useRef(null);

  useEffect(() => {
    const words = content.split(/\s+/).filter(Boolean);
    setWordCount(words.length);
  }, [content]);

  useEffect(() => {
    const textarea = document.getElementById('script-textarea');

    // Start thinking timer immediately if editor is open
    // This interval will be cleared if the user starts typing
    intervalRef.current = setInterval(() => {
        setThinkingTime(prev => prev + 1);
    }, 1000);

    const handleKeyDown = () => {
      setWritingTime(prev => prev + 1);
      // User is active, stop thinking timer
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      // Clear any pending timeout to restart thinking timer
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
        typingTimeoutRef.current = null;
      }
    };

    const handleKeyUp = () => {
      // User stopped typing, set a timeout to restart thinking timer after 2 seconds
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      typingTimeoutRef.current = setTimeout(() => {
        if (!intervalRef.current) { // Only start if not already running
           intervalRef.current = setInterval(() => {
            setThinkingTime(prev => prev + 1);
          }, 1000);
        }
      }, 2000); // 2 seconds of inactivity to restart "thinking" timer
    };

    if (textarea) {
        textarea.addEventListener('keydown', handleKeyDown);
        textarea.addEventListener('keyup', handleKeyUp);
    }
    
    return () => {
      if (textarea) {
        textarea.removeEventListener('keydown', handleKeyDown);
        textarea.removeEventListener('keyup', handleKeyUp);
      }
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
       if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, []); // Empty dependency array means it runs once on mount and cleans up on unmount

  const formatTime = (seconds) => {
    const h = Math.floor(seconds / 3600).toString().padStart(2, '0');
    const m = Math.floor((seconds % 3600) / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${h}:${m}:${s}`;
  }

  const estimatedPages = Math.ceil(wordCount / 250);

  return (
    <div className="flex items-center justify-between p-2 px-4 border-t border-[var(--line)] gap-4 bg-[var(--surface-1)] text-xs text-[var(--fg-muted)]">
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-1.5" title={translate('word_count')}>
          <FileText className="w-3.5 h-3.5" />
          <span>{wordCount.toLocaleString()} {translate('words')}</span>
        </div>
        <div className="flex items-center gap-1.5" title={translate('estimated_runtime')}>
          <Clock className="w-3.5 h-3.5" />
          <span>~{estimatedPages} {translate('min')}</span>
        </div>
        <div className="flex items-center gap-1.5" title={translate('thinking_vs_writing_time')}>
          <BrainCircuit className="w-3.5 h-3.5" />
          <span>{formatTime(thinkingTime)} / {formatTime(writingTime)}</span>
        </div>
      </div>
      <Link to={createPageUrl(`Project?id=${projectId}&view=script_analytics`)} className="flex items-center gap-1.5 hover:text-[var(--accent)] transition-colors">
        <BarChartHorizontal className="w-3.5 h-3.5" />
        <span>{translate('insights')}</span>
      </Link>
    </div>
  )
};

export default function ScriptEditor({ initialContent, onSave, projectId }) {
  const [content, setContent] = useState(initialContent);
  const [saveStatus, setSaveStatus] = useState("idle");
  const [aiStatus, setAiStatus] = useState("idle");
  const [formatStatus, setFormatStatus] = useState("idle");
  const [aiSuggestion, setAiSuggestion] = useState("");
  const [showRevisions, setShowRevisions] = useState(false);
  const [revisions, setRevisions] = useState([]);
  const [currentElement, setCurrentElement] = useState("action");
  const [showSettings, setShowSettings] = useState(false);
  const [autoSave, setAutoSave] = useState(true);
  const [isLocked, setIsLocked] = useState(false);
  
  // New state for typography
  const [fontFamily, setFontFamily] = useState('Special Elite');
  const [fontSize, setFontSize] = useState(14);
  const [textAlign, setTextAlign] = useState('left');

  const { translate, isRTL, getScriptEditorClass } = useLanguage();

  // Load settings from localStorage
  useEffect(() => {
    const savedFont = localStorage.getItem('script-editor-fontFamily') || 'Special Elite';
    const savedSize = localStorage.getItem('script-editor-fontSize') || '14';
    const savedAlign = localStorage.getItem('script-editor-textAlign') || (isRTL ? 'right' : 'left');
    
    setFontFamily(savedFont);
    setFontSize(parseInt(savedSize, 10));
    setTextAlign(savedAlign);
  }, [isRTL]);

  // Save settings to localStorage
  useEffect(() => {
    localStorage.setItem('script-editor-fontFamily', fontFamily);
    localStorage.setItem('script-editor-fontSize', String(fontSize));
    localStorage.setItem('script-editor-textAlign', textAlign);
  }, [fontFamily, fontSize, textAlign]);

  const loadRevisions = useCallback(async () => {
    try {
      const fetchedRevisions = await ScriptRevision.filter({ project_id: projectId }, '-created_date');
      setRevisions(fetchedRevisions);
    } catch (error) {
      console.error('Error loading revisions:', error);
    }
  }, [projectId]);

  const createRevision = useCallback(async () => {
    try {
      // Mark all previous revisions as not current
      for (const revision of revisions) {
        if (revision.is_current) {
          await ScriptRevision.update(revision.id, { is_current: false });
        }
      }

      const newRevisionNumber = `v${revisions.length + 1}`;
      const newRevision = await ScriptRevision.create({
        project_id: projectId,
        revision_number: newRevisionNumber,
        content: content,
        notes: translate('auto_saved_on', { date: new Date().toLocaleString() }),
        is_current: true
      });

      setRevisions(prev => [newRevision, ...prev]);
    } catch (error) {
      console.error('Error creating revision:', error);
    }
  }, [projectId, content, revisions, translate]);

  const handleSave = useCallback(async () => {
    if (isLocked) return;

    setSaveStatus("saving");
    const success = await onSave(content);
    if (success) {
      setSaveStatus("saved");
      if (projectId) {
        await createRevision();
      }
      setTimeout(() => setSaveStatus("idle"), 2000);
    } else {
      setSaveStatus("error");
      setTimeout(() => setSaveStatus("idle"), 2000);
    }
  }, [content, onSave, projectId, createRevision, isLocked]);

  useEffect(() => {
    setContent(initialContent);
    if (projectId) {
      loadRevisions();
    }
  }, [initialContent, projectId, loadRevisions]);

  useEffect(() => {
    if (autoSave && content !== initialContent) {
      const timer = setTimeout(() => {
        handleSave();
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [content, autoSave, initialContent, handleSave]);

  const handleContentChange = (e) => {
    if (isLocked) return;
    setContent(e.target.value);
    setSaveStatus("idle");
  };

  const insertScriptElement = () => {
    const textarea = document.getElementById('script-textarea');
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    let elementText = "";

    switch (currentElement) {
      case "scene_heading":
        elementText = isRTL ? "\n\nداخلي. مكان - نهار\n\n" : "\n\nINT. LOCATION - DAY\n\n";
        break;
      case "character":
        elementText = isRTL ? "\n\nشخصية\n" : "\n\nCHARACTER\n";
        break;
      case "dialogue":
        elementText = isRTL ? "النص هنا.\n\n" : "Dialogue goes here.\n\n";
        break;
      case "parenthetical":
        elementText = isRTL ? "\n(توضيحي)\n" : "\n(parenthetical)\n";
        break;
      case "action":
        elementText = isRTL ? "\n\nوصف الحدث هنا.\n\n" : "\n\nAction description goes here.\n\n";
        break;
      case "transition":
        elementText = isRTL ? "\n\nظهور تدريجي:\n\n" : "\n\nFADE IN:\n\n";
        break;
      default:
        elementText = "\n\n";
    }

    const newContent = content.substring(0, start) + elementText + content.substring(end);
    setContent(newContent);

    // After updating content, set the cursor position
    // This needs to be done after the state update has rendered
    requestAnimationFrame(() => {
      textarea.selectionStart = start + elementText.length;
      textarea.selectionEnd = start + elementText.length;
    });
  };

  const getAIAssistance = async () => {
    setAiStatus("thinking");
    setAiSuggestion("");
    try {
      const lastPortion = content.slice(-1000);
      const prompt = isRTL
        ? `أنت كاتب سيناريو محترف. بناءً على مقطع السيناريو التالي، قدم استكمالاً مقنعاً وموجزاً للحوار أو الحدث. اجعله قصيراً وبتنسيق السيناريو المناسب. لا تستخدم أي تنسيق markdown أو علامات كود.\n\nالسيناريو:\n---\n${lastPortion}\n\nالاستكمال:`
        : `You are a professional screenwriter. Based on the following script snippet, provide a concise, compelling continuation of the dialogue or action. Keep it brief and in proper script format. Do not use any markdown formatting or code fences.\n\nSCRIPT:\n---\n${lastPortion}\n\nCONTINUATION:`;

      const result = await InvokeLLM({ prompt });

      if (typeof result === 'string') {
        // Clean up any markdown code fence syntax
        let cleanedResult = result.replace(/```fountain\s*/g, '').replace(/```\s*/g, '').trim();
        setAiSuggestion(cleanedResult);
      }
    } catch (error) {
      console.error("AI Assistant Error:", error);
      setAiSuggestion(translate('error'));
    } finally {
      setAiStatus("idle");
    }
  };

  const handleFormatScript = async () => {
    if (isLocked) return;

    setFormatStatus("formatting");
    try {
      const prompt = isRTL
        ? `أنت خبير في تنسيق السيناريو. خذ النص التالي وأرجعه بتنسيق سيناريو مثالي وفقاً لمعايير الصناعة باللغة العربية. لا تستخدم أي تنسيق markdown أو علامات كود.\n- عناوين المشاهد (مثل داخلي أو خارجي) يجب أن تكون بأحرف كبيرة.\n- أسماء الشخصيات قبل الحوار يجب أن تكون بأحرف كبيرة ووسط.\n- التوضيحات يجب أن تكون في سطر منفصل، محاطة بأقواس.\n- الحوار يجب أن يتبع أسماء الشخصيات أو التوضيحات.\n- سطور الأحداث يجب ألا تحتوي على تنسيق خاص.\n- لا تضف أي محتوى جديد أو مشاهد أو حوارات. فقط أعد تنسيق النص الموجود.\n\nإليك السيناريو للتنسيق:\n---\n${content}`
        : `You are an expert script formatter. Take the following text and return it in perfect industry-standard screenplay format. Do not use any markdown formatting, code fences, or special syntax.\n- Scene headings (like INT. or EXT.) must be in all caps.\n- Character names before dialogue must be in all caps and centered.\n- Parentheticals should be on their own line, enclosed in parentheses.\n- Dialogue should follow character names or parentheticals.\n- Action lines should have no special formatting.\n- Do not add any new content, scenes, or dialogue. Only reformat the existing text.\n- Return only the formatted script content, no explanations or additional text.\n\nHere is the script to format:\n---\n${content}`;

      const formattedContent = await InvokeLLM({ prompt });

      if (typeof formattedContent === 'string') {
        // Clean up any markdown code fence syntax
        let cleanedContent = formattedContent.replace(/```fountain\s*/g, '').replace(/```\s*/g, '').trim();
        setContent(cleanedContent);
        setFormatStatus("idle");
      }
    } catch (error) {
      console.error("AI Formatting Error:", error);
      setFormatStatus("error");
      setTimeout(() => setFormatStatus("idle"), 2000);
    }
  };

  const exportToPDF = async () => {
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
      <html>
        <head>
          <title>Script Export</title>
          <style>
            @import url('https://fonts.googleapis.com/css2?family=Special+Elite&family=Courier+Prime&family=Amiri&family=Arial&family=Times+New_Roman&display=swap');
            body {
              font-family: '${fontFamily}', monospace;
              font-size: ${fontSize}px;
              text-align: ${textAlign};
              margin: 1in;
              line-height: ${fontFamily === 'Amiri' ? 1.8 : 1.6};
              direction: ${isRTL ? 'rtl' : 'ltr'};
            }
            pre {
              white-space: pre-wrap;
              font-family: inherit;
              font-size: inherit;
            }
          </style>
        </head>
        <body>
          <pre>${content}</pre>
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.print();
  };

  const loadRevision = async (revision) => {
    setContent(revision.content);
    setShowRevisions(false);
  };

  const insertSuggestion = () => {
    if (aiSuggestion && !isLocked) {
      setContent(prev => prev + '\n\n' + aiSuggestion);
      setAiSuggestion('');
    }
  };

  const RevisionPanel = () => (
    <div className={cn(
      "w-64 h-full p-4 bg-[var(--surface-1)] border-[var(--line)] flex flex-col",
      isRTL ? "border-l" : "border-r"
    )}>
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-[var(--fg)]">{translate('revisions')}</h3>
        <button onClick={() => setShowRevisions(false)}>
          <X className="w-4 h-4 text-[var(--fg-muted)]" />
        </button>
      </div>

      <div className="space-y-2 overflow-y-auto">
        {revisions.map((revision) => (
          <button
            key={revision.id}
            onClick={() => loadRevision(revision)}
            className={cn(
              "w-full p-3 rounded-lg text-left transition-all bg-[var(--surface-2)] hover:bg-[var(--surface-1)] border border-[var(--line)]",
              revision.is_current && "bg-[var(--accent)] text-[var(--surface-1)]"
            )}
          >
            <div className="flex items-center justify-between">
              <span className="font-medium">{revision.revision_number}</span>
              {revision.is_current && (
                <span className="text-xs">{translate('current')}</span>
              )}
            </div>
            <p className="text-xs text-[var(--fg-muted)] mt-1">
              {new Date(revision.created_date).toLocaleDateString()}
            </p>
            {revision.notes && (
              <p className="text-xs text-[var(--fg-muted)] mt-1">{revision.notes}</p>
            )}
          </button>
        ))}
      </div>
    </div>
  );

  const SettingsPanel = () => (
    <div className={cn(
      "absolute top-full mt-2 w-72 p-4 rounded-xl z-50 bg-[var(--surface-1)] border border-[var(--line)] shadow-[var(--shadow-card)]",
      isRTL ? "left-0" : "right-0"
    )}>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <Label className="text-[var(--fg)]">{translate('auto_save')}</Label>
          <input
            type="checkbox"
            checked={autoSave}
            onChange={(e) => setAutoSave(e.target.checked)}
            className="rounded bg-[var(--surface-2)] border-[var(--line)]"
          />
        </div>
        <div className="flex items-center justify-between">
          <Label className="text-[var(--fg)]">{translate('lock_script')}</Label>
          <input
            type="checkbox"
            checked={isLocked}
            onChange={(e) => setIsLocked(e.target.checked)}
            className="rounded bg-[var(--surface-2)] border-[var(--line)]"
          />
        </div>

        <div className="border-t border-[var(--line)] my-2"></div>

        <div className="space-y-2">
          <Label className="text-sm text-[var(--fg-muted)]">{translate('typography')}</Label>
          <div className="space-y-3">
             <div>
                <Label className="text-xs text-[var(--fg)]">{translate('font_family')}</Label>
                <Select value={fontFamily} onValueChange={setFontFamily}>
                  <SelectTrigger className="w-full bg-[var(--surface-2)] border-[var(--line)] text-[var(--fg)] h-9">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-[var(--surface-1)] border-[var(--line)]">
                    <SelectItem value="Special Elite">Special Elite</SelectItem>
                    <SelectItem value="Courier Prime">Courier</SelectItem>
                    <SelectItem value="Amiri">Amiri (Arabic)</SelectItem>
                    <SelectItem value="Arial">Arial</SelectItem>
                    <SelectItem value="Times New Roman">Times New Roman</SelectItem>
                  </SelectContent>
                </Select>
             </div>
             <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label className="text-xs text-[var(--fg)]">{translate('font_size')}</Label>
                  <Input 
                    type="number" 
                    value={fontSize} 
                    onChange={(e) => setFontSize(parseInt(e.target.value, 10) || 12)}
                    className="w-full bg-[var(--surface-2)] border-[var(--line)] text-[var(--fg)] h-9"
                  />
                </div>
                <div>
                    <Label className="text-xs text-[var(--fg)]">{translate('alignment')}</Label>
                    <div className="flex items-center border border-[var(--line)] rounded-lg p-1 bg-[var(--surface-2)]">
                        <Button variant="ghost" size="icon" onClick={() => setTextAlign('left')} className={cn("h-7 w-7 flex-1", textAlign === 'left' ? 'bg-[var(--surface-1)]' : '')}><AlignLeft className="w-4 h-4" /></Button>
                        <Button variant="ghost" size="icon" onClick={() => setTextAlign('center')} className={cn("h-7 w-7 flex-1", textAlign === 'center' ? 'bg-[var(--surface-1)]' : '')}><AlignCenter className="w-4 h-4" /></Button>
                        <Button variant="ghost" size="icon" onClick={() => setTextAlign('right')} className={cn("h-7 w-7 flex-1", textAlign === 'right' ? 'bg-[var(--surface-1)]' : '')}><AlignRight className="w-4 h-4" /></Button>
                    </div>
                </div>
             </div>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className={cn("flex h-full bg-[var(--bg)]", isRTL ? "flex-row-reverse" : "")}>
      {showRevisions && <RevisionPanel />}

      <div className="flex-1 flex flex-col">
        {/* Script Toolbar */}
        <div className="flex flex-col sm:flex-row items-center justify-between p-4 gap-4 border-b border-[var(--line)] bg-[var(--surface-1)]">
          <div className="flex items-center gap-2 flex-wrap">
            <Select value={currentElement} onValueChange={setCurrentElement}>
              <SelectTrigger className="w-32 bg-[var(--surface-2)] border-[var(--line)] text-[var(--fg)]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-[var(--surface-1)] border-[var(--line)]">
                <SelectItem value="action" className="text-[var(--fg)] hover:bg-[var(--surface-2)]">{translate('action')}</SelectItem>
                <SelectItem value="scene_heading" className="text-[var(--fg)] hover:bg-[var(--surface-2)]">{translate('scene_heading')}</SelectItem>
                <SelectItem value="character" className="text-[var(--fg)] hover:bg-[var(--surface-2)]">{translate('character')}</SelectItem>
                <SelectItem value="dialogue" className="text-[var(--fg)] hover:bg-[var(--surface-2)]">{translate('dialogue')}</SelectItem>
                <SelectItem value="parenthetical" className="text-[var(--fg)] hover:bg-[var(--surface-2)]">{translate('parenthetical')}</SelectItem>
                <SelectItem value="transition" className="text-[var(--fg)] hover:bg-[var(--surface-2)]">{translate('transition')}</SelectItem>
              </SelectContent>
            </Select>

            <Button size="sm" onClick={insertScriptElement} disabled={isLocked} className="bg-[var(--surface-2)] text-[var(--fg)] hover:bg-[var(--surface-1)] border border-[var(--line)]">
              <Plus className="w-4 h-4 mr-1" />
              {translate('insert')}
            </Button>
          </div>

          <div className="flex items-center gap-2 flex-wrap justify-end">
            <Button size="sm" variant="outline" onClick={() => setShowRevisions(!showRevisions)} className="bg-[var(--surface-2)] text-[var(--fg)] hover:bg-[var(--surface-1)] border border-[var(--line)]">
              <History className="w-4 h-4 mr-1" />
              {translate('revisions')}
            </Button>

            <Button size="sm" variant="outline" onClick={exportToPDF} className="bg-[var(--surface-2)] text-[var(--fg)] hover:bg-[var(--surface-1)] border border-[var(--line)]">
              <Download className="w-4 h-4 mr-1" />
              {translate('export_pdf')}
            </Button>

            <div className="relative">
              <Button size="sm" variant="outline" onClick={() => setShowSettings(!showSettings)} className="bg-[var(--surface-2)] text-[var(--fg)] hover:bg-[var(--surface-1)] border border-[var(--line)]">
                <Settings className="w-4 h-4" />
              </Button>
              {showSettings && <SettingsPanel />}
            </div>
          </div>
        </div>

        {/* Script Editor */}
        <div className="flex-1 p-6 relative bg-[var(--surface-1)] overflow-y-auto">
          <Textarea
            id="script-textarea"
            value={content}
            onChange={handleContentChange}
            placeholder={isRTL
              ? "ظهور تدريجي:&#10;&#10;داخلي. مقهى - نهار&#10;&#10;أشعة الشمس تتسرب عبر النافذة..."
              : "FADE IN:&#10;&#10;INT. COFFEE SHOP - DAY&#10;&#10;Sunlight streams through the window..."
            }
            className={cn(
              "w-full h-full bg-transparent border-none focus-visible:ring-0 resize-none leading-loose text-[var(--fg)]"
            )}
            style={{
                fontFamily: fontFamily,
                fontSize: `${fontSize}px`,
                textAlign: textAlign,
                lineHeight: fontFamily === 'Amiri' ? 1.8 : 1.6
            }}
            dir={isRTL ? "rtl" : "ltr"}
            disabled={isLocked}
          />

          {isLocked && (
            <div className="absolute inset-0 bg-[var(--bg)] bg-opacity-50 flex items-center justify-center">
              <div className="flex items-center gap-2 px-4 py-2 bg-[var(--surface-1)] rounded-lg shadow-[var(--shadow-card)] border border-[var(--line)]">
                <Lock className="w-4 h-4 text-[var(--fg-muted)]" />
                <span className="text-sm text-[var(--fg-muted)]">{translate('script_locked')}</span>
              </div>
            </div>
          )}
        </div>
        
        <ScriptFooter content={content} projectId={projectId} />

        {/* Bottom Toolbar */}
        <div className="flex flex-col sm:flex-row items-center justify-between p-4 border-t border-[var(--line)] gap-4 bg-[var(--surface-1)]">
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={getAIAssistance}
              disabled={aiStatus === 'thinking' || isLocked}
              className="flex items-center px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200 bg-[var(--surface-2)] text-[var(--accent)] hover:bg-[var(--surface-1)] border border-[var(--line)] disabled:opacity-50"
            >
              {aiStatus === 'thinking' ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4 mr-2" />
              )}
              {translate('ai_assist')}
            </button>

            <button
              onClick={handleFormatScript}
              disabled={formatStatus === 'formatting' || isLocked}
              className="flex items-center px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200 bg-[var(--surface-2)] text-[var(--accent-2)] hover:bg-[var(--surface-1)] border border-[var(--line)] disabled:opacity-50"
            >
              {formatStatus === 'formatting' ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Wand2 className="w-4 h-4 mr-2" />
              )}
              {translate('format_script')}
            </button>
          </div>

          <button
            onClick={handleSave}
            disabled={saveStatus === 'saving' || saveStatus === 'saved' || isLocked}
            className={cn(
              "px-6 py-3 rounded-xl font-medium transition-all duration-200 active:scale-95 disabled:opacity-70",
              saveStatus === 'saved'
                ? 'bg-[var(--ok)] text-[var(--surface-1)]'
                : 'bg-[var(--accent)] text-[var(--surface-1)]'
            )}
          >
            {saveStatus === "saving" && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
            {saveStatus === "saved" && <Check className="w-4 h-4 mr-2" />}
            {saveStatus === "idle" && <Save className="w-4 h-4 mr-2" />}
            {saveStatus === "saving" ? translate('saving') : saveStatus === "saved" ? translate('saved') : translate('save_script')}
          </button>
        </div>

        {aiSuggestion && (
          <div className={cn(
            "m-4 p-4 rounded-xl border border-dashed border-[var(--accent)] bg-[var(--surface-2)]",
            isRTL ? "text-right" : "text-left"
          )}>
            <p className="text-sm font-semibold text-[var(--accent)] mb-2">{translate('ai_suggestions')}:</p>
            <Textarea
              value={aiSuggestion}
              onChange={(e) => setAiSuggestion(e.target.value)}
              className="w-full bg-[var(--bg)] border-[var(--line)] focus-visible:ring-1 focus-visible:ring-[var(--accent)] resize-y"
              style={{
                  fontFamily: fontFamily,
                  fontSize: `${fontSize}px`,
                  lineHeight: fontFamily === 'Amiri' ? 1.8 : 1.6
              }}
              dir={isRTL ? "rtl" : "ltr"}
              rows={5}
            />
            <div className="flex justify-end gap-2 mt-3">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setAiSuggestion('')}
                className="bg-[var(--surface-1)] border-[var(--line)] text-[var(--fg-muted)] hover:bg-[var(--surface-2)]"
              >
                <X className="w-4 h-4 mr-1" />
                {translate('dismiss_suggestion')}
              </Button>
              <Button
                size="sm"
                onClick={insertSuggestion}
                disabled={isLocked}
                className="bg-[var(--ok)] text-white hover:opacity-90"
              >
                <Check className="w-4 h-4 mr-1" />
                {translate('apply_suggestion')}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}