
import React, { useState, useCallback } from 'react';
import { InvokeLLM, GenerateImage } from '@/api/integrations';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Loader2, Presentation, Download, Edit, Plus, Trash2, X } from 'lucide-react';
import { useLanguage } from '@/components/language/LanguageProvider';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

export default function PitchDeckGenerator({ project, scriptAnalytics, moodBoardData }) {
  const [slides, setSlides] = useState([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [exportMode, setExportMode] = useState('bilingual');
  const [editingSlide, setEditingSlide] = useState(null);
  
  const { t, language, isRTL, getScriptEditorClass } = useLanguage();

  const generatePitchDeck = useCallback(async () => {
    setIsGenerating(true);
    try {
      const projectData = {
        title: project.title,
        logline: project.logline,
        genre: project.genre,
        format: project.format,
        scriptStats: scriptAnalytics,
        moodBoard: moodBoardData
      };

      const isArabic = language === 'ar';
      
      const prompt = isArabic
        ? `أنت خبير في إنشاء عروض الأفلام التقديمية. أنشئ عرضاً تقديمياً احترافياً للمشروع التالي. يجب أن يكون العرض جذاباً ومقنعاً للمستثمرين والمنتجين.

معلومات المشروع:
${JSON.stringify(projectData, null, 2)}

أنشئ 8-10 شرائح تتضمن:
1. العنوان والملخص
2. القصة والشخصيات
3. الرؤية البصرية
4. الجمهور المستهدف
5. خطة الإنتاج
6. الميزانية المتوقعة
7. الفريق
8. الخطوات التالية

لكل شريحة، قدم محتوى باللغتين العربية والإنجليزية. اجعل النص موجزاً وتأثيرياً.`

        : `You are an expert pitch deck creator for film projects. Create a professional, compelling pitch deck for the following project that will appeal to investors and producers.

Project Information:
${JSON.stringify(projectData, null, 2)}

Create 8-10 slides including:
1. Title & Logline
2. Story & Characters  
3. Visual Style
4. Target Audience
5. Production Plan
6. Estimated Budget
7. Team
8. Next Steps

For each slide, provide content in both Arabic and English. Keep text concise and impactful.`;

      const result = await InvokeLLM({ 
        prompt,
        response_json_schema: {
          type: "object",
          properties: {
            slides: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  title: { type: "object", properties: { en: { type: "string" }, ar: { type: "string" } } },
                  content: { type: "object", properties: { en: { type: "string" }, ar: { type: "string" } } },
                  slideType: { type: "string" },
                  imagePrompt: { type: "string" }
                }
              }
            }
          }
        }
      });

      if (result.slides) {
        // Generate images for slides that need them
        const slidesWithImages = await Promise.all(
          result.slides.map(async (slide) => {
            if (slide.imagePrompt) {
              try {
                const imageResult = await GenerateImage({ prompt: slide.imagePrompt });
                return { ...slide, imageUrl: imageResult.url };
              } catch (error) {
                console.error('Error generating image for slide:', error);
                return slide;
              }
            }
            return slide;
          })
        );

        setSlides(slidesWithImages);
        toast.success(t('pitch_deck_generated'));
      }
    } catch (error) {
      console.error('Error generating pitch deck:', error);
      toast.error(t('error_generating_pitch_deck'));
    }
    setIsGenerating(false);
  }, [project, scriptAnalytics, moodBoardData, language, t]);

  const exportDeck = () => {
    // Create a simple HTML export
    const exportWindow = window.open('', '_blank');
    const currentLang = exportMode === 'english' ? 'en' : exportMode === 'arabic' ? 'ar' : language;
    
    const slideHtml = slides.map((slide, index) => {
      const title = exportMode === 'bilingual' 
        ? `${slide.title.en} / ${slide.title.ar}`
        : slide.title[currentLang] || slide.title.en;
        
      const content = exportMode === 'bilingual'
        ? `${slide.content.en}\n\n${slide.content.ar}`
        : slide.content[currentLang] || slide.content.en;

      return `
        <div class="slide" style="page-break-after: always; padding: 2rem; min-height: 90vh; display: flex; flex-direction: column; justify-content: center;">
          <h1 style="font-size: 2.5rem; font-weight: bold; margin-bottom: 2rem; color: #1a1a1a;">${title}</h1>
          ${slide.imageUrl ? `<img src="${slide.imageUrl}" style="max-width: 100%; max-height: 300px; object-fit: cover; margin: 1rem 0;" />` : ''}
          <div style="font-size: 1.2rem; line-height: 1.6; white-space: pre-line;">${content}</div>
        </div>
      `;
    }).join('');

    exportWindow.document.write(`
      <html>
        <head>
          <title>${project.title} - Pitch Deck</title>
          <style>
            body { 
              font-family: 'Inter', sans-serif; 
              margin: 0; 
              direction: ${currentLang === 'ar' ? 'rtl' : 'ltr'};
              text-align: ${currentLang === 'ar' ? 'right' : 'left'};
            }
            @media print { 
              .slide { page-break-after: always; } 
            }
          </style>
        </head>
        <body>${slideHtml}</body>
      </html>
    `);
    
    exportWindow.document.close();
    exportWindow.print();
  };

  const updateSlide = (index, updates) => {
    setSlides(prev => prev.map((slide, i) => i === index ? { ...slide, ...updates } : slide));
  };

  const SlideEditor = ({ slide, index, onClose }) => (
    <Card className="bg-[var(--surface-1)] border-[var(--line)]">
      <CardHeader>
        <CardTitle className="flex items-center justify-between text-[var(--fg)]">
          {t('edit_slide')} {index + 1}
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X className="w-4 h-4" />
          </Button>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <label className="text-sm font-medium text-[var(--fg)]">{t('title_english')}</label>
          <Input
            value={slide.title.en}
            onChange={(e) => updateSlide(index, { 
              title: { ...slide.title, en: e.target.value }
            })}
            className="bg-[var(--surface-2)] border-[var(--line)]"
          />
        </div>
        <div>
          <label className="text-sm font-medium text-[var(--fg)]">{t('title_arabic')}</label>
          <Input
            value={slide.title.ar}
            onChange={(e) => updateSlide(index, { 
              title: { ...slide.title, ar: e.target.value }
            })}
            className={cn("bg-[var(--surface-2)] border-[var(--line)]", "text-right")}
            dir="rtl"
          />
        </div>
        <div>
          <label className="text-sm font-medium text-[var(--fg)]">{t('content_english')}</label>
          <Textarea
            value={slide.content.en}
            onChange={(e) => updateSlide(index, { 
              content: { ...slide.content, en: e.target.value }
            })}
            className="bg-[var(--surface-2)] border-[var(--line)] h-32"
            rows={6}
          />
        </div>
        <div>
          <label className="text-sm font-medium text-[var(--fg)]">{t('content_arabic')}</label>
          <Textarea
            value={slide.content.ar}
            onChange={(e) => updateSlide(index, { 
              content: { ...slide.content, ar: e.target.value }
            })}
            className={cn("bg-[var(--surface-2)] border-[var(--line)] h-32", "text-right")}
            dir="rtl"
            rows={6}
          />
        </div>
      </CardContent>
    </Card>
  );

  return (
    <div className="space-y-6">
      <Card className="bg-[var(--surface-1)] border-[var(--line)]">
        <CardHeader>
          <CardTitle className={cn("flex items-center gap-2 text-[var(--fg)]", isRTL ? "flex-row-reverse" : "")}>
            <Presentation className="w-5 h-5 text-[var(--accent)]" />
            {t('pitch_deck_generator')}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-4 flex-wrap">
            <Button 
              onClick={generatePitchDeck} 
              disabled={isGenerating}
              className="bg-[var(--accent)] text-white hover:opacity-90"
            >
              {isGenerating ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Plus className="w-4 h-4 mr-2" />}
              {t('auto_generate_deck')}
            </Button>
            
            {slides.length > 0 && (
              <>
                <Select value={exportMode} onValueChange={setExportMode}>
                  <SelectTrigger className="w-48 bg-[var(--surface-2)] border-[var(--line)]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-[var(--surface-1)] border-[var(--line)]">
                    <SelectItem value="bilingual" className="text-[var(--fg)]">{t('bilingual_mode')}</SelectItem>
                    <SelectItem value="english" className="text-[var(--fg)]">{t('english_only')}</SelectItem>
                    <SelectItem value="arabic" className="text-[var(--fg)]">{t('arabic_only')}</SelectItem>
                  </SelectContent>
                </Select>
                
                <Button onClick={exportDeck} variant="outline" className="bg-[var(--surface-2)] border-[var(--line)]">
                  <Download className="w-4 h-4 mr-2" />
                  {t('export_deck')}
                </Button>
              </>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Slide Editor */}
      {editingSlide !== null && (
        <SlideEditor 
          slide={slides[editingSlide]} 
          index={editingSlide}
          onClose={() => setEditingSlide(null)}
        />
      )}

      {/* Slides Preview */}
      {slides.length > 0 && (
        <div className="grid gap-4">
          <h3 className="text-lg font-semibold text-[var(--fg)]">{t('slide_content')}</h3>
          {slides.map((slide, index) => (
            <Card key={index} className="bg-[var(--surface-1)] border-[var(--line)]">
              <CardHeader>
                <CardTitle className="flex items-center justify-between text-[var(--fg)]">
                  <span>{slide.title[language] || slide.title.en}</span>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    onClick={() => setEditingSlide(index)}
                  >
                    <Edit className="w-4 h-4" />
                  </Button>
                </CardTitle>
              </CardHeader>
              <CardContent>
                {slide.imageUrl && (
                  <img 
                    src={slide.imageUrl} 
                    alt={`Slide ${index + 1}`}
                    className="w-full h-48 object-cover rounded-lg mb-4"
                  />
                )}
                <div className={cn(
                  "whitespace-pre-line text-[var(--fg)]",
                  getScriptEditorClass(slide.content[language] || slide.content.en)
                )}>
                  {exportMode === 'bilingual' 
                    ? `${slide.content.en}\n\n${slide.content.ar}`
                    : slide.content[language] || slide.content.en
                  }
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
