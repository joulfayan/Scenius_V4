import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Save, Loader2, Users, Shield, UserCheck } from 'lucide-react';

export default function UsersRolesSettings({ data, locked, onSave, onDataChange, isSaving }) {
  const [formData, setFormData] = useState({
    default_role: 'viewer',
    allow_self_registration: false,
    session_timeout: 24,
    max_projects_per_user: 10,
    require_email_verification: true,
    ...data
  });

  useEffect(() => {
    setFormData({
      default_role: 'viewer',
      allow_self_registration: false,
      session_timeout: 24,
      max_projects_per_user: 10,
      require_email_verification: true,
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
      {/* User Management */}
      <Card className="bg-[var(--surface-2)] border-[var(--line)]">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Users className="w-5 h-5" />
            User Management
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label className="text-[var(--fg)]">Default Role for New Users</Label>
            <Select 
              value={formData.default_role} 
              onValueChange={(value) => handleChange('default_role', value)}
              disabled={locked}
            >
              <SelectTrigger className="bg-[var(--surface-1)] border-[var(--line)]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="admin">Admin</SelectItem>
                <SelectItem value="editor">Editor</SelectItem>
                <SelectItem value="viewer">Viewer</SelectItem>
                <SelectItem value="guest">Guest</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <Label className="text-[var(--fg)]">Allow Self Registration</Label>
              <p className="text-sm text-[var(--fg-muted)]">
                Let users sign up without invitation
              </p>
            </div>
            <Switch
              checked={formData.allow_self_registration}
              onCheckedChange={(value) => handleChange('allow_self_registration', value)}
              disabled={locked}
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <Label className="text-[var(--fg)]">Require Email Verification</Label>
              <p className="text-sm text-[var(--fg-muted)]">
                Users must verify their email before accessing
              </p>
            </div>
            <Switch
              checked={formData.require_email_verification}
              onCheckedChange={(value) => handleChange('require_email_verification', value)}
              disabled={locked}
            />
          </div>
        </CardContent>
      </Card>

      {/* Session Management */}
      <Card className="bg-[var(--surface-2)] border-[var(--line)]">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Shield className="w-5 h-5" />
            Session & Security
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label className="text-[var(--fg)]">Session Timeout (hours)</Label>
            <Input
              type="number"
              value={formData.session_timeout}
              onChange={(e) => handleChange('session_timeout', parseInt(e.target.value))}
              className="bg-[var(--surface-1)] border-[var(--line)]"
              disabled={locked}
              min="1"
              max="168"
            />
            <p className="text-xs text-[var(--fg-muted)] mt-1">
              Maximum time users can stay logged in (1-168 hours)
            </p>
          </div>

          <div>
            <Label className="text-[var(--fg)]">Max Projects per User</Label>
            <Input
              type="number"
              value={formData.max_projects_per_user}
              onChange={(e) => handleChange('max_projects_per_user', parseInt(e.target.value))}
              className="bg-[var(--surface-1)] border-[var(--line)]"
              disabled={locked}
              min="1"
              max="100"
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