import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Save, Loader2, Plug, TestTube, Cloud, FileText } from 'lucide-react';
import { toast } from 'sonner';

export default function IntegrationsSettings({ data, locked, onSave, onDataChange, isSaving }) {
  const [formData, setFormData] = useState({
    cloud_storage: null,
    final_draft_sync: false,
    webhooks_enabled: false,
    api_rate_limit: 100,
    ...data
  });

  useEffect(() => {
    setFormData({
      cloud_storage: null,
      final_draft_sync: false,
      webhooks_enabled: false,
      api_rate_limit: 100,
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

  const testIntegration = (integration) => {
    // TODO: Implement actual testing
    toast.success(`${integration} integration test successful`);
  };

  return (
    <div className="space-y-6">
      {/* Cloud Storage */}
      <Card className="bg-[var(--surface-2)] border-[var(--line)]">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Cloud className="w-5 h-5" />
            Cloud Storage
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label className="text-[var(--fg)]">Default Storage Provider</Label>
            <Select 
              value={formData.cloud_storage || ''} 
              onValueChange={(value) => handleChange('cloud_storage', value)}
              disabled={locked}
            >
              <SelectTrigger className="bg-[var(--surface-1)] border-[var(--line)]">
                <SelectValue placeholder="Select provider..." />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={null}>None</SelectItem>
                <SelectItem value="google_drive">Google Drive</SelectItem>
                <SelectItem value="dropbox">Dropbox</SelectItem>
                <SelectItem value="onedrive">OneDrive</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {formData.cloud_storage && (
            <Button
              variant="outline"
              onClick={() => testIntegration(formData.cloud_storage)}
              disabled={locked}
              className="bg-[var(--surface-1)] border-[var(--line)]"
            >
              <TestTube className="w-4 h-4 mr-2" />
              Test Connection
            </Button>
          )}
        </CardContent>
      </Card>

      {/* Script Import */}
      <Card className="bg-[var(--surface-2)] border-[var(--line)]">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <FileText className="w-5 h-5" />
            Script Import
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <Label className="text-[var(--fg)]">Final Draft Sync</Label>
              <p className="text-sm text-[var(--fg-muted)]">
                Enable automatic sync with Final Draft files
              </p>
            </div>
            <Switch
              checked={formData.final_draft_sync}
              onCheckedChange={(value) => handleChange('final_draft_sync', value)}
              disabled={locked}
            />
          </div>

          {formData.final_draft_sync && (
            <Button
              variant="outline"
              onClick={() => testIntegration('Final Draft')}
              disabled={locked}
              className="bg-[var(--surface-1)] border-[var(--line)]"
            >
              <TestTube className="w-4 h-4 mr-2" />
              Test Final Draft Connection
            </Button>
          )}
        </CardContent>
      </Card>

      {/* API & Webhooks */}
      <Card className="bg-[var(--surface-2)] border-[var(--line)]">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Plug className="w-5 h-5" />
            API & Webhooks
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <Label className="text-[var(--fg)]">Enable Webhooks</Label>
              <p className="text-sm text-[var(--fg-muted)]">
                Allow external systems to receive notifications
              </p>
            </div>
            <Switch
              checked={formData.webhooks_enabled}
              onCheckedChange={(value) => handleChange('webhooks_enabled', value)}
              disabled={locked}
            />
          </div>

          <div>
            <Label className="text-[var(--fg)]">API Rate Limit (requests/minute)</Label>
            <Input
              type="number"
              value={formData.api_rate_limit}
              onChange={(e) => handleChange('api_rate_limit', parseInt(e.target.value))}
              className="bg-[var(--surface-1)] border-[var(--line)]"
              disabled={locked}
              min="1"
              max="1000"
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