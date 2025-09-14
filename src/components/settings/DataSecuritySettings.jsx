import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Save, Loader2, Shield, Key, Download, FileText } from 'lucide-react';

export default function DataSecuritySettings({ data, locked, onSave, onDataChange, isSaving }) {
  const [formData, setFormData] = useState({
    sso_enabled: false,
    two_factor_required: false,
    data_retention_days: 365,
    audit_log_retention: 90,
    ...data
  });

  useEffect(() => {
    setFormData({
      sso_enabled: false,
      two_factor_required: false,
      data_retention_days: 365,
      audit_log_retention: 90,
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
      {/* Authentication */}
      <Card className="bg-[var(--surface-2)] border-[var(--line)]">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Key className="w-5 h-5" />
            Authentication & Access
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <Label className="text-[var(--fg)]">Single Sign-On (SSO)</Label>
              <p className="text-sm text-[var(--fg-muted)]">
                Enable SSO with Google, Microsoft, or SAML
              </p>
            </div>
            <Switch
              checked={formData.sso_enabled}
              onCheckedChange={(value) => handleChange('sso_enabled', value)}
              disabled={locked}
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <Label className="text-[var(--fg)]">Require Two-Factor Authentication</Label>
              <p className="text-sm text-[var(--fg-muted)]">
                Force all users to enable 2FA
              </p>
            </div>
            <Switch
              checked={formData.two_factor_required}
              onCheckedChange={(value) => handleChange('two_factor_required', value)}
              disabled={locked}
            />
          </div>
        </CardContent>
      </Card>

      {/* Data Retention */}
      <Card className="bg-[var(--surface-2)] border-[var(--line)]">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <FileText className="w-5 h-5" />
            Data Retention
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label className="text-[var(--fg)]">Data Retention Period (days)</Label>
            <Input
              type="number"
              value={formData.data_retention_days}
              onChange={(e) => handleChange('data_retention_days', parseInt(e.target.value))}
              className="bg-[var(--surface-1)] border-[var(--line)]"
              disabled={locked}
              min="30"
              max="2555" // ~7 years
            />
            <p className="text-xs text-[var(--fg-muted)] mt-1">
              How long to keep project data after deletion (30-2555 days)
            </p>
          </div>

          <div>
            <Label className="text-[var(--fg)]">Audit Log Retention (days)</Label>
            <Input
              type="number"
              value={formData.audit_log_retention}
              onChange={(e) => handleChange('audit_log_retention', parseInt(e.target.value))}
              className="bg-[var(--surface-1)] border-[var(--line)]"
              disabled={locked}
              min="30"
              max="365"
            />
            <p className="text-xs text-[var(--fg-muted)] mt-1">
              How long to keep audit logs (30-365 days)
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Security Monitoring */}
      <Card className="bg-[var(--surface-2)] border-[var(--line)]">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Shield className="w-5 h-5" />
            Security Monitoring
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Button
            variant="outline"
            onClick={() => {/* TODO: Implement audit log export */}}
            disabled={locked}
            className="bg-[var(--surface-1)] border-[var(--line)]"
          >
            <Download className="w-4 h-4 mr-2" />
            Export Audit Logs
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