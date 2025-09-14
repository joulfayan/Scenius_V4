import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Slider } from '@/components/ui/slider';
import { Save, Loader2, Zap, Eye, Calendar, FileText } from 'lucide-react';

export default function BreakdownSettings({ data, locked, onSave, onDataChange, isSaving }) {
  const [formData, setFormData] = useState({
    auto_detect: true,
    sensitivity: 'medium',
    detect_hidden_elements: true,
    story_day_tracking: true,
    page_count_method: 'standard',
    default_script_view: 'breakdown',
    ai_suggestions: true,
    highlight_threshold: 0.7,
    auto_categorize: true,
    require_confirmation: false,
    ...data
  });

  useEffect(() => {
    setFormData({
      auto_detect: true,
      sensitivity: 'medium', 
      detect_hidden_elements: true,
      story_day_tracking: true,
      page_count_method: 'standard',
      default_script_view: 'breakdown',
      ai_suggestions: true,
      highlight_threshold: 0.7,
      auto_categorize: true,
      require_confirmation: false,
      ...data
    });
  }, [data]);

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    onDataChange();
  };

  const handleSave = () => {
    onSave(formData);
  };

  return (
    <div className="space-y-6">
      {/* Auto-Detection Settings */}
      <Card className="bg-[var(--surface-2)] border-[var(--line)]">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Zap className="w-5 h-5" />
            Auto-Detection
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <Label className="text-[var(--fg)]">Enable Auto-Detection</Label>
              <p className="text-sm text-[var(--fg-muted)]">
                Automatically detect breakdown elements in scripts
              </p>
            </div>
            <Switch
              checked={formData.auto_detect}
              onCheckedChange={(value) => handleChange('auto_detect', value)}
              disabled={locked}
            />
          </div>

          {formData.auto_detect && (
            <>
              <div>
                <Label className="text-[var(--fg)]">Detection Sensitivity</Label>
                <Select 
                  value={formData.sensitivity} 
                  onValueChange={(value) => handleChange('sensitivity', value)}
                  disabled={locked}
                >
                  <SelectTrigger className="bg-[var(--surface-1)] border-[var(--line)]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low - Only obvious elements</SelectItem>
                    <SelectItem value="medium">Medium - Balanced detection</SelectItem>
                    <SelectItem value="high">High - Detect subtle references</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-[var(--fg)]">Highlight Threshold</Label>
                <div className="px-3">
                  <Slider
                    value={[formData.highlight_threshold]}
                    onValueChange={(value) => handleChange('highlight_threshold', value[0])}
                    min={0.3}
                    max={1.0}
                    step={0.1}
                    disabled={locked}
                    className="w-full"
                  />
                  <div className="flex justify-between text-xs text-[var(--fg-muted)] mt-1">
                    <span>Lenient (30%)</span>
                    <span>Current: {Math.round(formData.highlight_threshold * 100)}%</span>
                    <span>Strict (100%)</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <Label className="text-[var(--fg)]">Detect Hidden Elements</Label>
                  <p className="text-sm text-[var(--fg-muted)]">
                    Find implied props, vehicles, and SFX not explicitly mentioned
                  </p>
                </div>
                <Switch
                  checked={formData.detect_hidden_elements}
                  onCheckedChange={(value) => handleChange('detect_hidden_elements', value)}
                  disabled={locked}
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <Label className="text-[var(--fg)]">Auto-Categorize</Label>
                  <p className="text-sm text-[var(--fg-muted)]">
                    Automatically assign detected elements to categories
                  </p>
                </div>
                <Switch
                  checked={formData.auto_categorize}
                  onCheckedChange={(value) => handleChange('auto_categorize', value)}
                  disabled={locked}
                />
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Script Analysis Settings */}
      <Card className="bg-[var(--surface-2)] border-[var(--line)]">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <FileText className="w-5 h-5" />
            Script Analysis
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label className="text-[var(--fg)]">Page Count Method</Label>
            <Select 
              value={formData.page_count_method} 
              onValueChange={(value) => handleChange('page_count_method', value)}
              disabled={locked}
            >
              <SelectTrigger className="bg-[var(--surface-1)] border-[var(--line)]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="standard">Standard (250 words/page)</SelectItem>
                <SelectItem value="industry">Industry (1 page = 1 minute)</SelectItem>
                <SelectItem value="fountain">Fountain Format</SelectItem>
                <SelectItem value="custom">Custom Word Count</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label className="text-[var(--fg)]">Default Script View</Label>
            <Select 
              value={formData.default_script_view} 
              onValueChange={(value) => handleChange('default_script_view', value)}
              disabled={locked}
            >
              <SelectTrigger className="bg-[var(--surface-1)] border-[var(--line)]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="editor">Script Editor Only</SelectItem>
                <SelectItem value="breakdown">Side-by-Side Breakdown</SelectItem>
                <SelectItem value="elements">Elements View Only</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <Label className="text-[var(--fg)]">Story Day Tracking</Label>
              <p className="text-sm text-[var(--fg-muted)]">
                Automatically track story days across scenes
              </p>
            </div>
            <Switch
              checked={formData.story_day_tracking}
              onCheckedChange={(value) => handleChange('story_day_tracking', value)}
              disabled={locked}
            />
          </div>
        </CardContent>
      </Card>

      {/* AI & Suggestions */}
      <Card className="bg-[var(--surface-2)] border-[var(--line)]">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Eye className="w-5 h-5" />
            AI & Smart Suggestions
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <Label className="text-[var(--fg)]">AI Suggestions</Label>
              <p className="text-sm text-[var(--fg-muted)]">
                Get intelligent suggestions for missed elements
              </p>
            </div>
            <Switch
              checked={formData.ai_suggestions}
              onCheckedChange={(value) => handleChange('ai_suggestions', value)}
              disabled={locked}
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <Label className="text-[var(--fg)]">Require Confirmation</Label>
              <p className="text-sm text-[var(--fg-muted)]">
                Ask before automatically adding detected elements
              </p>
            </div>
            <Switch
              checked={formData.require_confirmation}
              onCheckedChange={(value) => handleChange('require_confirmation', value)}
              disabled={locked}
            />
          </div>
        </CardContent>
      </Card>

      {/* Save Button */}
      <div className="flex justify-end">
        <Button 
          onClick={handleSave} 
          disabled={locked || isSaving}
          className="bg-[var(--accent)] text-white min-w-32"
        >
          {isSaving ? (
            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
          ) : (
            <Save className="w-4 h-4 mr-2" />
          )}
          Save Settings
        </Button>
      </div>
    </div>
  );
}