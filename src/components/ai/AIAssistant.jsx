
import React, { useState, useCallback } from 'react';
import { InvokeLLM } from '@/api/integrations';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Sparkles, Loader2, Wand2, Clock, DollarSign, CheckCircle, X } from 'lucide-react';
import { useLanguage } from '@/components/language/LanguageProvider';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

export default function AIAssistant({ 
  projectId, 
  scriptContent = '', 
  mode = 'script', // 'script', 'schedule', 'budget'
  onApplySuggestion,
  breakdownData = null,
  budgetData = null 
}) {
  const [suggestion, setSuggestion] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('dialogue');
  const [customPrompt, setCustomPrompt] = useState('');
  
  const { t, language, isRTL, detectTextLanguage, getScriptEditorClass } = useLanguage();

  const generateSuggestion = useCallback(async (type, customText = '') => {
    setIsLoading(true);
    setSuggestion('');
    
    try {
      let prompt = '';
      const isArabic = language === 'ar';
      
      if (mode === 'script') {
        const lastPortion = scriptContent.slice(-1000);
        
        switch (type) {
          case 'dialogue':
            prompt = isArabic 
              ? `أنت كاتب سيناريو محترف. حلل المقطع التالي من السيناريو وقدم اقتراحات لتحسين الحوار. اجعله أكثر طبيعية وتأثيراً وواقعية. قدم الاقتراحات باللغة العربية:\n\n${lastPortion}\n\nالاقتراحات:`
              : `You are a professional screenwriter. Analyze this script excerpt and provide suggestions to improve the dialogue. Make it more natural, impactful, and realistic:\n\n${lastPortion}\n\nSuggestions:`;
            break;
          case 'action':
            prompt = isArabic
              ? `أنت كاتب سيناريو محترف. حلل المقطع التالي وقدم اقتراحات لتحسين وصف الأحداث. اجعله أكثر وضوحاً وحيوية وسينمائية:\n\n${lastPortion}\n\nالاقتراحات:`
              : `You are a professional screenwriter. Analyze this script excerpt and provide suggestions to improve the action descriptions. Make them clearer, more vivid, and cinematic:\n\n${lastPortion}\n\nSuggestions:`;
            break;
          case 'pacing':
            prompt = isArabic
              ? `أنت كاتب سيناريو محترف. حلل إيقاع هذا المقطع من السيناريو وقدم اقتراحات لتحسين التدفق والتوتر الدرامي:\n\n${lastPortion}\n\nاقتراحات الإيقاع:`
              : `You are a professional screenwriter. Analyze the pacing of this script excerpt and provide suggestions to improve flow and dramatic tension:\n\n${lastPortion}\n\nPacing suggestions:`;
            break;
          case 'custom':
            prompt = isArabic
              ? `أنت مساعد كتابة سيناريو ذكي. ${customText}\n\nالسيناريو:\n${lastPortion}\n\nالرد:`
              : `You are an AI screenwriting assistant. ${customText}\n\nScript:\n${lastPortion}\n\nResponse:`;
            break;
        }
      } else if (mode === 'schedule') {
        prompt = isArabic
          ? `أنت مساعد إنتاج ذكي متخصص في جدولة التصوير. بناءً على بيانات تفكيك السيناريو التالية، قدم توصيات لجدولة مثلى:\n\n${JSON.stringify(breakdownData, null, 2)}\n\nتوصيات الجدولة:`
          : `You are an AI production assistant specializing in shooting schedules. Based on this script breakdown data, provide optimal scheduling recommendations:\n\n${JSON.stringify(breakdownData, null, 2)}\n\nScheduling recommendations:`;
      } else if (mode === 'budget') {
        prompt = isArabic
          ? `أنت مساعد ميزانية ذكي متخصص في الإنتاج السينمائي. حلل بيانات التفكيك التالية وقدم تقديرات للتكاليف واقتراحات الميزانية:\n\n${JSON.stringify(breakdownData, null, 2)}\n\nتحليل الميزانية:`
          : `You are an AI budget analyst specializing in film production. Analyze this breakdown data and provide cost estimates and budget suggestions:\n\n${JSON.stringify(breakdownData, null, 2)}\n\nBudget analysis:`;
      }

      const result = await InvokeLLM({ prompt });
      
      if (typeof result === 'string') {
        setSuggestion(result);
      }
    } catch (error) {
      console.error('AI Assistant Error:', error);
      toast.error(t('error'));
      setSuggestion(t('error'));
    } finally {
      setIsLoading(false);
    }
  }, [scriptContent, mode, breakdownData, language, t]);

  const applySuggestion = () => {
    if (suggestion && onApplySuggestion) {
      onApplySuggestion(suggestion);
      setSuggestion('');
      toast.success(t('ai_suggestion_applied'));
    }
  };

  const SuggestionCard = ({ children }) => (
    <Card className="bg-[var(--surface-1)] border-[var(--line)]">
      <CardContent className="p-4">
        {children}
      </CardContent>
    </Card>
  );

  if (mode === 'script') {
    return (
      <div className={cn("space-y-4", isRTL ? "text-right" : "text-left")}>
        <Card className="bg-[var(--surface-1)] border-[var(--line)]">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-[var(--fg)]">
              <Sparkles className="w-5 h-5 text-[var(--accent)]" />
              {t('ai_script_suggestions')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="dialogue">{t('improve_dialogue')}</TabsTrigger>
                <TabsTrigger value="action">{t('enhance_action')}</TabsTrigger>
                <TabsTrigger value="pacing">{t('pacing_suggestions')}</TabsTrigger>
                <TabsTrigger value="custom">{t('custom')}</TabsTrigger>
              </TabsList>
              
              <TabsContent value="dialogue" className="space-y-4">
                <Button 
                  onClick={() => generateSuggestion('dialogue')} 
                  disabled={isLoading || !scriptContent}
                  className="w-full"
                >
                  {isLoading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Wand2 className="w-4 h-4 mr-2" />}
                  {t('improve_dialogue')}
                </Button>
              </TabsContent>

              <TabsContent value="action" className="space-y-4">
                <Button 
                  onClick={() => generateSuggestion('action')} 
                  disabled={isLoading || !scriptContent}
                  className="w-full"
                >
                  {isLoading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Wand2 className="w-4 h-4 mr-2" />}
                  {t('enhance_action')}
                </Button>
              </TabsContent>

              <TabsContent value="pacing" className="space-y-4">
                <Button 
                  onClick={() => generateSuggestion('pacing')} 
                  disabled={isLoading || !scriptContent}
                  className="w-full"
                >
                  {isLoading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Clock className="w-4 h-4 mr-2" />}
                  {t('pacing_suggestions')}
                </Button>
              </TabsContent>

              <TabsContent value="custom" className="space-y-4">
                <Textarea
                  value={customPrompt}
                  onChange={(e) => setCustomPrompt(e.target.value)}
                  placeholder={t('enter_custom_prompt')}
                  className={cn("bg-[var(--surface-2)] border-[var(--line)]", getScriptEditorClass(customPrompt))}
                />
                <Button 
                  onClick={() => generateSuggestion('custom', customPrompt)} 
                  disabled={isLoading || !customPrompt}
                  className="w-full"
                >
                  {isLoading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Sparkles className="w-4 h-4 mr-2" />}
                  {t('get_ai_help')}
                </Button>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        {suggestion && (
          <SuggestionCard>
            <div className="space-y-4">
              <div className={cn(
                "p-4 rounded-lg bg-[var(--surface-2)] border border-dashed border-[var(--accent)]",
                getScriptEditorClass(suggestion)
              )}>
                <p className="text-[var(--fg)] whitespace-pre-wrap">{suggestion}</p>
              </div>
              <div className="flex gap-2 justify-end">
                <Button variant="outline" onClick={() => setSuggestion('')}>
                  <X className="w-4 h-4 mr-2" />
                  {t('dismiss_suggestion')}
                </Button>
                <Button onClick={applySuggestion} className="bg-[var(--accent)] text-white">
                  <CheckCircle className="w-4 h-4 mr-2" />
                  {t('apply_suggestion')}
                </Button>
              </div>
            </div>
          </SuggestionCard>
        )}
      </div>
    );
  }

  // Schedule and Budget modes
  return (
    <div className="space-y-4">
      <Card className="bg-[var(--surface-1)] border-[var(--line)]">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-[var(--fg)]">
            {mode === 'schedule' ? <Clock className="w-5 h-5" /> : <DollarSign className="w-5 h-5" />}
            {mode === 'schedule' ? t('ai_schedule_suggestions') : t('ai_budget_analysis')}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Button 
            onClick={() => generateSuggestion(mode)} 
            disabled={isLoading}
            className="w-full"
          >
            {isLoading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Sparkles className="w-4 h-4 mr-2" />}
            {mode === 'schedule' ? t('get_schedule_recommendations') : t('analyze_budget')}
          </Button>
        </CardContent>
      </Card>

      {suggestion && (
        <SuggestionCard>
          <div className="space-y-4">
            <div className={cn(
              "p-4 rounded-lg bg-[var(--surface-2)]",
              isRTL ? "text-right" : "text-left"
            )}>
              <p className="text-[var(--fg)] whitespace-pre-wrap">{suggestion}</p>
            </div>
            <Button variant="outline" onClick={() => setSuggestion('')} className="w-full">
              <CheckCircle className="w-4 h-4 mr-2" />
              {t('close')}
            </Button>
          </div>
        </SuggestionCard>
      )}
    </div>
  );
}
