import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Upload, Save, Loader2 } from 'lucide-react';
import { UploadFile } from '@/api/integrations';
import { toast } from 'sonner';

const CURRENCIES = [
  { code: 'USD', name: 'US Dollar', symbol: '$' },
  { code: 'EUR', name: 'Euro', symbol: '€' },
  { code: 'GBP', name: 'British Pound', symbol: '£' },
  { code: 'AED', name: 'UAE Dirham', symbol: 'د.إ' },
  { code: 'CAD', name: 'Canadian Dollar', symbol: 'C$' },
  { code: 'AUD', name: 'Australian Dollar', symbol: 'A$' }
];

const TIMEZONES = [
  'UTC',
  'America/New_York',
  'America/Los_Angeles', 
  'Europe/London',
  'Europe/Paris',
  'Asia/Dubai',
  'Asia/Tokyo',
  'Australia/Sydney'
];

export default function WorkspaceSettings({ data, locked, onSave, onDataChange, isSaving }) {
  const [formData, setFormData] = useState({
    org_name: '',
    org_description: '',
    org_logo: '',
    default_currency: 'USD',
    default_timezone: 'UTC',
    contact_email: '',
    website_url: '',
    ...data
  });
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);

  useEffect(() => {
    setFormData({
      org_name: '',
      org_description: '',
      org_logo: '',
      default_currency: 'USD', 
      default_timezone: 'UTC',
      contact_email: '',
      website_url: '',
      ...data
    });
  }, [data]);

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    onDataChange();
  };

  const handleLogoUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    setIsUploadingLogo(true);
    try {
      const { file_url } = await UploadFile({ file });
      handleChange('org_logo', file_url);
      toast.success('Logo uploaded successfully');
    } catch (error) {
      console.error('Logo upload failed:', error);
      toast.error('Failed to upload logo');
    }
    setIsUploadingLogo(false);
  };

  const handleSave = () => {
    onSave(formData);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Organization Details */}
        <Card className="bg-[var(--surface-2)] border-[var(--line)]">
          <CardHeader>
            <CardTitle className="text-lg">Organization Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label className="text-[var(--fg)]">Organization Name *</Label>
              <Input
                value={formData.org_name}
                onChange={(e) => handleChange('org_name', e.target.value)}
                placeholder="Acme Productions"
                className="bg-[var(--surface-1)] border-[var(--line)]"
                disabled={locked}
              />
            </div>

            <div>
              <Label className="text-[var(--fg)]">Description</Label>
              <Textarea
                value={formData.org_description}
                onChange={(e) => handleChange('org_description', e.target.value)}
                placeholder="Brief description of your organization..."
                className="bg-[var(--surface-1)] border-[var(--line)]"
                rows={3}
                disabled={locked}
              />
            </div>

            <div>
              <Label className="text-[var(--fg)]">Contact Email</Label>
              <Input
                type="email"
                value={formData.contact_email}
                onChange={(e) => handleChange('contact_email', e.target.value)}
                placeholder="contact@acmeproductions.com"
                className="bg-[var(--surface-1)] border-[var(--line)]"
                disabled={locked}
              />
            </div>

            <div>
              <Label className="text-[var(--fg)]">Website URL</Label>
              <Input
                type="url"
                value={formData.website_url}
                onChange={(e) => handleChange('website_url', e.target.value)}
                placeholder="https://acmeproductions.com"
                className="bg-[var(--surface-1)] border-[var(--line)]"
                disabled={locked}
              />
            </div>
          </CardContent>
        </Card>

        {/* Branding & Logo */}
        <Card className="bg-[var(--surface-2)] border-[var(--line)]">
          <CardHeader>
            <CardTitle className="text-lg">Branding & Logo</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label className="text-[var(--fg)]">Organization Logo</Label>
              <div className="mt-2">
                {formData.org_logo && (
                  <div className="mb-4 p-4 border border-[var(--line)] rounded-lg bg-[var(--surface-1)]">
                    <img 
                      src={formData.org_logo} 
                      alt="Organization logo" 
                      className="max-h-20 max-w-full object-contain"
                    />
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <input
                    id="logo-upload"
                    type="file"
                    accept="image/*"
                    onChange={handleLogoUpload}
                    className="hidden"
                    disabled={locked || isUploadingLogo}
                  />
                  <Button
                    variant="outline"
                    onClick={() => document.getElementById('logo-upload')?.click()}
                    disabled={locked || isUploadingLogo}
                    className="bg-[var(--surface-1)] border-[var(--line)]"
                  >
                    {isUploadingLogo ? (
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    ) : (
                      <Upload className="w-4 h-4 mr-2" />
                    )}
                    {formData.org_logo ? 'Change Logo' : 'Upload Logo'}
                  </Button>
                  {formData.org_logo && (
                    <Button
                      variant="outline"
                      onClick={() => handleChange('org_logo', '')}
                      disabled={locked}
                      className="text-[var(--error)]"
                    >
                      Remove
                    </Button>
                  )}
                </div>
                <p className="text-xs text-[var(--fg-muted)] mt-1">
                  Recommended: PNG or SVG, max 2MB, transparent background
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Defaults */}
      <Card className="bg-[var(--surface-2)] border-[var(--line)]">
        <CardHeader>
          <CardTitle className="text-lg">Workspace Defaults</CardTitle>
          <p className="text-sm text-[var(--fg-muted)]">
            These settings will be inherited by new projects
          </p>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <Label className="text-[var(--fg)]">Default Currency</Label>
              <Select 
                value={formData.default_currency} 
                onValueChange={(value) => handleChange('default_currency', value)}
                disabled={locked}
              >
                <SelectTrigger className="bg-[var(--surface-1)] border-[var(--line)]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CURRENCIES.map(currency => (
                    <SelectItem key={currency.code} value={currency.code}>
                      {currency.symbol} {currency.name} ({currency.code})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-[var(--fg)]">Default Timezone</Label>
              <Select 
                value={formData.default_timezone} 
                onValueChange={(value) => handleChange('default_timezone', value)}
                disabled={locked}
              >
                <SelectTrigger className="bg-[var(--surface-1)] border-[var(--line)]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TIMEZONES.map(tz => (
                    <SelectItem key={tz} value={tz}>{tz}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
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
          Save Changes
        </Button>
      </div>
    </div>
  );
}