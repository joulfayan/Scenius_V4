import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Slider } from '@/components/ui/slider';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Save, Loader2, Eye, Palette, Type } from 'lucide-react';

export default function UIAccessibilitySettings({ data, locked, onSave, onDataChange, isSaving }) {
  const [formData, setFormData] = useState({
    theme: 'system',
    font_scale: 1.0,
    highlight_density: 'medium',
    high_contrast: false,
    reduce_motion: false,
    ...data
  });

  useEffect(() => {
    setFormData({
      theme: 'system',
      font_scale: 1.0,
      highlight_density: 'medium',
      high_contrast: false,
      reduce_motion: false,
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
      {/* Theme & Appearance */}
      <Card className="bg-[var(--surface-2)] border-[var(--line)]">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Palette className="w-5 h-5" />
            Theme & Appearance
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label className="text-[var(--fg)]">Default Theme</Label>
            <Select 
              value={formData.theme} 
              onValueChange={(value) => handleChange('theme', value)}
              disabled={locked}
            >
              <SelectTrigger className="bg-[var(--surface-1)] border-[var(--line)]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="light">Light</SelectItem>
                <SelectItem value="dark">Dark</SelectItem>
                <SelectItem value="system">System</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label className="text-[var(--fg)]">Highlight Density</Label>
            <Select 
              value={formData.highlight_density} 
              onValueChange={(value) => handleChange('highlight_density', value)}
              disabled={locked}
            >
              <SelectTrigger className="bg-[var(--surface-1)] border-[var(--line)]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="low">Low</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="high">High</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <Label className="text-[var(--fg)]">High Contrast Mode</Label>
              <p className="text-sm text-[var(--fg-muted)]">
                Increase contrast for better readability
              </p>
            </div>
            <Switch
              checked={formData.high_contrast}
              onCheckedChange={(value) => handleChange('high_contrast', value)}
              disabled={locked}
            />
          </div>
        </CardContent>
      </Card>

      {/* Typography */}
      <Card className="bg-[var(--surface-2)] border-[var(--line)]">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Type className="w-5 h-5" />
            Typography
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label className="text-[var(--fg)]">Font Scale</Label>
            <div className="px-3">
              <Slider
                value={[formData.font_scale]}
                onValueChange={(value) => handleChange('font_scale', value[0])}
                min={0.8}
                max={1.4}
                step={0.1}
                disabled={locked}
                className="w-full"
              />
              <div className="flex justify-between text-xs text-[var(--fg-muted)] mt-1">
                <span>Small (80%)</span>
                <span>Current: {Math.round(formData.font_scale * 100)}%</span>
                <span>Large (140%)</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Accessibility */}
      <Card className="bg-[var(--surface-2)] border-[var(--line)]">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Eye className="w-5 h-5" />
            Accessibility
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <Label className="text-[var(--fg)]">Reduce Motion</Label>
              <p className="text-sm text-[var(--fg-muted)]">
                Minimize animations and transitions
              </p>
            </div>
            <Switch
              checked={formData.reduce_motion}
              onCheckedChange={(value) => handleChange('reduce_motion', value)}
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