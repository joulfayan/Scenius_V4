import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Save, Loader2, FileText, Eye, Palette } from 'lucide-react';

export default function ReportsSettings({ data, locked, onSave, onDataChange, isSaving }) {
  const [formData, setFormData] = useState({
    default_format: 'pdf',
    include_metadata: true,
    branded_template: 'standard',
    numbering_style: 'numeric',
    include_thumbnails: true,
    ...data
  });

  useEffect(() => {
    setFormData({
      default_format: 'pdf',
      include_metadata: true,
      branded_template: 'standard',
      numbering_style: 'numeric',
      include_thumbnails: true,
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
      {/* Export Defaults */}
      <Card className="bg-[var(--surface-2)] border-[var(--line)]">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <FileText className="w-5 h-5" />
            Export Defaults
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label className="text-[var(--fg)]">Default Export Format</Label>
            <Select 
              value={formData.default_format} 
              onValueChange={(value) => handleChange('default_format', value)}
              disabled={locked}
            >
              <SelectTrigger className="bg-[var(--surface-1)] border-[var(--line)]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="pdf">PDF</SelectItem>
                <SelectItem value="excel">Excel</SelectItem>
                <SelectItem value="csv">CSV</SelectItem>
                <SelectItem value="json">JSON</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label className="text-[var(--fg)]">Numbering Style</Label>
            <Select 
              value={formData.numbering_style} 
              onValueChange={(value) => handleChange('numbering_style', value)}
              disabled={locked}
            >
              <SelectTrigger className="bg-[var(--surface-1)] border-[var(--line)]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="numeric">1, 2, 3...</SelectItem>
                <SelectItem value="alphabetic">A, B, C...</SelectItem>
                <SelectItem value="roman">I, II, III...</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <Label className="text-[var(--fg)]">Include Metadata</Label>
              <p className="text-sm text-[var(--fg-muted)]">
                Add creation date, user info, etc. to exports
              </p>
            </div>
            <Switch
              checked={formData.include_metadata}
              onCheckedChange={(value) => handleChange('include_metadata', value)}
              disabled={locked}
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <Label className="text-[var(--fg)]">Include Thumbnails</Label>
              <p className="text-sm text-[var(--fg-muted)]">
                Add image thumbnails in reports where applicable
              </p>
            </div>
            <Switch
              checked={formData.include_thumbnails}
              onCheckedChange={(value) => handleChange('include_thumbnails', value)}
              disabled={locked}
            />
          </div>
        </CardContent>
      </Card>

      {/* Template & Branding */}
      <Card className="bg-[var(--surface-2)] border-[var(--line)]">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Palette className="w-5 h-5" />
            Template & Branding
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label className="text-[var(--fg)]">Report Template</Label>
            <Select 
              value={formData.branded_template} 
              onValueChange={(value) => handleChange('branded_template', value)}
              disabled={locked}
            >
              <SelectTrigger className="bg-[var(--surface-1)] border-[var(--line)]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="standard">Standard Template</SelectItem>
                <SelectItem value="branded">Branded Template</SelectItem>
                <SelectItem value="minimal">Minimal Template</SelectItem>
                <SelectItem value="detailed">Detailed Template</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Button
            variant="outline"
            onClick={() => {/* TODO: Implement preview */}}
            disabled={locked}
            className="bg-[var(--surface-1)] border-[var(--line)]"
          >
            <Eye className="w-4 h-4 mr-2" />
            Preview Template
          </Button>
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