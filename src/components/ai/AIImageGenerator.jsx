
import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { 
  Sparkles, 
  ChevronDown, 
  ChevronUp, 
  Settings, 
  Shuffle, 
  Loader2,
  X,
  Wand2
} from 'lucide-react';
import { toast } from 'sonner';
import { generateAndSaveImage } from '@/api/functions';
import { ImageJob } from '@/api/entities';
import { useLanguage } from '@/components/language/LanguageProvider';

export default function AIImageGenerator({ 
  projectId, 
  onClose, 
  onAssetCreated, 
  context = {},
  open = true 
}) {
  const { language, isRTL } = useLanguage();
  const [isGenerating, setIsGenerating] = useState(false);
  const [showNegativePrompt, setShowNegativePrompt] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  
  // Form state
  const [promptLang, setPromptLang] = useState('en');
  const [prompts, setPrompts] = useState({ en: '', ar: '' });
  const [negativePrompts, setNegativePrompts] = useState({ en: '', ar: '' });
  const [aspectRatio, setAspectRatio] = useState('1:1');
  const [seed, setSeed] = useState('');
  const [randomSeed, setRandomSeed] = useState(true);
  const [steps, setSteps] = useState([20]);
  const [cfg, setCfg] = useState([7]);

  // Aspect ratio options with actual dimensions
  const aspectRatios = {
    '1:1': { label: 'Square (768×768)', width: 768, height: 768 },
    '16:9': { label: 'Widescreen (896×512)', width: 896, height: 512 },
    '9:16': { label: 'Vertical (512×896)', width: 512, height: 896 }
  };

  const generateRandomSeed = () => {
    return Math.floor(Math.random() * 1000000);
  };

  const handleGenerate = async () => {
    const currentPrompt = prompts[promptLang].trim();
    if (!currentPrompt) {
      toast.error('Please enter a prompt to generate an image');
      return;
    }

    console.log('Starting generation process...');
    setIsGenerating(true);
    
    try {
      // Create job first
      const finalSeed = randomSeed ? generateRandomSeed() : (parseInt(seed) || generateRandomSeed());
      
      console.log('Creating ImageJob...');
      const job = await ImageJob.create({
        project_id: projectId,
        prompt: currentPrompt,
        negative_prompt: negativePrompts[promptLang] || '',
        params: {
          ratio: aspectRatio,
          steps: steps[0],
          cfg: cfg[0],
          seed: finalSeed
        },
        context
      });

      console.log('ImageJob created:', job.id);
      console.log('Calling generateAndSaveImage function...');

      // Call the generation function
      const { data: responseData } = await generateAndSaveImage({
        jobId: job.id,
        projectId,
        prompt: currentPrompt,
        negativePrompt: negativePrompts[promptLang] || '',
        params: {
          ratio: aspectRatio,
          steps: steps[0],
          cfg: cfg[0],
          seed: finalSeed,
          ...aspectRatios[aspectRatio]
        },
        context
      });

      console.log('Function response data:', responseData);

      if (responseData && responseData.success && responseData.mediaAsset) {
        onAssetCreated(responseData.mediaAsset);
        toast.success('Image generated successfully!');
      } else {
        toast.error(responseData.error || 'Generation failed');
      }

    } catch (error) {
      console.error('Generation error:', error);
      toast.error(`Failed to generate image: ${error.message}`);
    }
    
    setIsGenerating(false);
  };

  const handleRandomizeSeed = () => {
    setSeed(generateRandomSeed().toString());
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto bg-[var(--surface-1)] border-[var(--line)]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-[var(--fg)]">
            <Sparkles className="w-5 h-5 text-[var(--accent-2)]" />
            Generate with AI
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Prompt Section */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label className="text-sm font-medium text-[var(--fg)]">Prompt</Label>
              <Tabs value={promptLang} onValueChange={setPromptLang} className="w-20">
                <TabsList className="grid w-full grid-cols-2 h-8 bg-[var(--surface-2)]">
                  <TabsTrigger value="en" className="text-xs data-[state=active]:bg-[var(--surface-1)]">EN</TabsTrigger>
                  <TabsTrigger value="ar" className="text-xs data-[state=active]:bg-[var(--surface-1)]">AR</TabsTrigger>
                </TabsList>
              </Tabs>
            </div>
            
            <Textarea
              value={prompts[promptLang]}
              onChange={(e) => setPrompts(prev => ({ ...prev, [promptLang]: e.target.value }))}
              placeholder={promptLang === 'en' 
                ? "Describe the shot you want… (e.g., Wide shot of a rainy street at night, neon reflections, noir style)"
                : "صف اللقطة التي تريدها... (مثل: لقطة واسعة لشارع ممطر في الليل، انعكاسات نيون، طراز نوار)"
              }
              className="min-h-[100px] bg-[var(--surface-2)] border-[var(--line)] text-[var(--fg)] placeholder:text-[var(--fg-muted)]"
              dir={promptLang === 'ar' ? 'rtl' : 'ltr'}
            />
          </div>

          {/* Negative Prompt Section */}
          <Collapsible open={showNegativePrompt} onOpenChange={setShowNegativePrompt}>
            <CollapsibleTrigger asChild>
              <Button variant="ghost" className="w-full justify-between p-0 h-auto text-[var(--fg)] hover:bg-transparent">
                <Label className="text-sm font-medium">Negative Prompt (Optional)</Label>
                {showNegativePrompt ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </Button>
            </CollapsibleTrigger>
            <CollapsibleContent className="space-y-3 mt-3">
              <Textarea
                value={negativePrompts[promptLang]}
                onChange={(e) => setNegativePrompts(prev => ({ ...prev, [promptLang]: e.target.value }))}
                placeholder={promptLang === 'en'
                  ? "Things to avoid (e.g., blurry, distorted faces, text artifacts)"
                  : "أشياء يجب تجنبها (مثل: ضبابي، وجوه مشوهة، عيوب نصية)"
                }
                className="min-h-[80px] bg-[var(--surface-2)] border-[var(--line)] text-[var(--fg)] placeholder:text-[var(--fg-muted)]"
                dir={promptLang === 'ar' ? 'rtl' : 'ltr'}
              />
            </CollapsibleContent>
          </Collapsible>

          {/* Generation Settings */}
          <div className="space-y-4 p-4 rounded-lg bg-[var(--surface-2)] border border-[var(--line)]">
            <Label className="text-sm font-medium text-[var(--fg)]">Generation Settings</Label>
            
            {/* Aspect Ratio */}
            <div className="space-y-2">
              <Label className="text-xs text-[var(--fg-muted)]">Aspect Ratio</Label>
              <Select value={aspectRatio} onValueChange={setAspectRatio}>
                <SelectTrigger className="bg-[var(--surface-1)] border-[var(--line)] text-[var(--fg)]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(aspectRatios).map(([key, value]) => (
                    <SelectItem key={key} value={key}>{value.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Seed */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label className="text-xs text-[var(--fg-muted)]">Seed (Optional)</Label>
                <div className="flex items-center gap-2">
                  <Switch 
                    checked={randomSeed} 
                    onCheckedChange={setRandomSeed}
                    className="scale-75"
                  />
                  <span className="text-xs text-[var(--fg-muted)]">Random</span>
                </div>
              </div>
              <div className="flex gap-2">
                <Input
                  type="number"
                  value={seed}
                  onChange={(e) => setSeed(e.target.value)}
                  placeholder="Random seed"
                  disabled={randomSeed}
                  className="bg-[var(--surface-1)] border-[var(--line)] text-[var(--fg)] disabled:opacity-50"
                />
                <Button
                  variant="outline"
                  size="icon"
                  onClick={handleRandomizeSeed}
                  disabled={randomSeed}
                  className="bg-[var(--surface-1)] border-[var(--line)] text-[var(--fg)] hover:bg-[var(--surface-2)] disabled:opacity-50"
                >
                  <Shuffle className="w-4 h-4" />
                </Button>
              </div>
            </div>

            {/* Advanced Settings */}
            <Collapsible open={showAdvanced} onOpenChange={setShowAdvanced}>
              <CollapsibleTrigger asChild>
                <Button variant="ghost" className="w-full justify-between p-2 h-auto text-[var(--fg)] hover:bg-[var(--surface-1)]">
                  <div className="flex items-center gap-2">
                    <Settings className="w-4 h-4" />
                    <span className="text-xs">Advanced Settings</span>
                  </div>
                  {showAdvanced ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </Button>
              </CollapsibleTrigger>
              <CollapsibleContent className="space-y-4 mt-3">
                {/* Steps */}
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <Label className="text-xs text-[var(--fg-muted)]">Steps</Label>
                    <span className="text-xs text-[var(--fg-muted)]">{steps[0]}</span>
                  </div>
                  <Slider
                    value={steps}
                    onValueChange={setSteps}
                    max={50}
                    min={10}
                    step={1}
                    className="w-full"
                  />
                </div>

                {/* CFG Scale */}
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <Label className="text-xs text-[var(--fg-muted)]">CFG Scale</Label>
                    <span className="text-xs text-[var(--fg-muted)]">{cfg[0]}</span>
                  </div>
                  <Slider
                    value={cfg}
                    onValueChange={setCfg}
                    max={20}
                    min={1}
                    step={0.5}
                    className="w-full"
                  />
                </div>
              </CollapsibleContent>
            </Collapsible>
          </div>

          {/* Size Info */}
          <div className="text-xs text-[var(--fg-muted)] p-3 bg-[var(--surface-2)] rounded-lg border border-[var(--line)]">
            <strong>Generation Size:</strong> {aspectRatios[aspectRatio].label} - Recommended "Medium" size for optimal quality and speed.
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex justify-end gap-3 pt-4 border-t border-[var(--line)]">
          <Button variant="outline" onClick={onClose} className="bg-[var(--surface-2)] border-[var(--line)] text-[var(--fg)] hover:bg-[var(--surface-1)]">
            Cancel
          </Button>
          <Button 
            onClick={handleGenerate} 
            disabled={isGenerating || !prompts[promptLang].trim()}
            className="bg-[var(--accent-2)] text-white hover:opacity-90 disabled:opacity-50"
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <Wand2 className="w-4 h-4 mr-2" />
                Generate
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
