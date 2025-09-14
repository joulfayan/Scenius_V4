import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Download, Upload, Save, Loader2, FileText, AlertTriangle, 
  CheckCircle, Eye, Copy, RefreshCw
} from 'lucide-react';
import { toast } from 'sonner';

export default function ImportExportSettings({ data, locked, onSave, onDataChange, isSaving }) {
  const [formData, setFormData] = useState({
    auto_backup: true,
    export_format: 'json',
    template_sharing: false,
    backup_frequency: 'daily',
    ...data
  });
  
  const [showImportDialog, setShowImportDialog] = useState(false);
  const [importData, setImportData] = useState('');
  const [importValidation, setImportValidation] = useState(null);
  const [isDryRun, setIsDryRun] = useState(false);

  useEffect(() => {
    setFormData({
      auto_backup: true,
      export_format: 'json', 
      template_sharing: false,
      backup_frequency: 'daily',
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

  const exportSettings = async () => {
    try {
      // Get all current settings
      const exportData = {
        version: '1.0',
        exported_at: new Date().toISOString(),
        settings: formData,
        metadata: {
          export_type: 'global_settings',
          app_version: '1.0.0'
        }
      };

      const blob = new Blob([JSON.stringify(exportData, null, 2)], { 
        type: 'application/json' 
      });
      
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `scenius-settings-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      
      toast.success('Settings exported successfully');
    } catch (error) {
      console.error('Export failed:', error);
      toast.error('Failed to export settings');
    }
  };

  const validateImportData = (jsonString) => {
    try {
      const parsed = JSON.parse(jsonString);
      
      const validation = {
        isValid: true,
        errors: [],
        warnings: [],
        data: parsed
      };

      // Basic structure validation
      if (!parsed.settings) {
        validation.errors.push('Missing settings object');
        validation.isValid = false;
      }

      if (!parsed.version) {
        validation.warnings.push('No version specified - assuming current version');
      }

      // Field validation
      const requiredFields = ['auto_backup', 'export_format'];
      requiredFields.forEach(field => {
        if (parsed.settings && !(field in parsed.settings)) {
          validation.warnings.push(`Missing field: ${field} - will use default`);
        }
      });

      // Type validation
      if (parsed.settings?.auto_backup !== undefined && typeof parsed.settings.auto_backup !== 'boolean') {
        validation.errors.push('auto_backup must be a boolean');
        validation.isValid = false;
      }

      return validation;
    } catch (error) {
      return {
        isValid: false,
        errors: [`Invalid JSON: ${error.message}`],
        warnings: [],
        data: null
      };
    }
  };

  const runDryImport = () => {
    if (!importData.trim()) {
      toast.error('Please enter JSON data to validate');
      return;
    }

    const validation = validateImportData(importData);
    setImportValidation(validation);
    setIsDryRun(true);
    
    if (validation.isValid) {
      toast.success('Validation passed - import looks good!');
    } else {
      toast.error('Validation failed - check errors below');
    }
  };

  const executeImport = () => {
    if (!importValidation?.isValid) {
      toast.error('Please fix validation errors before importing');
      return;
    }

    const newData = {
      ...formData,
      ...importValidation.data.settings
    };

    setFormData(newData);
    onDataChange();
    setShowImportDialog(false);
    setImportData('');
    setImportValidation(null);
    setIsDryRun(false);
    
    toast.success('Settings imported successfully');
  };

  return (
    <div className="space-y-6">
      {/* Export Settings */}
      <Card className="bg-[var(--surface-2)] border-[var(--line)]">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Download className="w-5 h-5" />
            Export Settings
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label className="text-[var(--fg)]">Export Format</Label>
              <select
                value={formData.export_format}
                onChange={(e) => handleChange('export_format', e.target.value)}
                disabled={locked}
                className="w-full px-3 py-2 bg-[var(--surface-1)] border border-[var(--line)] rounded-md text-[var(--fg)]"
              >
                <option value="json">JSON</option>
                <option value="yaml">YAML</option>
                <option value="csv">CSV</option>
              </select>
            </div>
            
            <div>
              <Label className="text-[var(--fg)]">Backup Frequency</Label>
              <select
                value={formData.backup_frequency}
                onChange={(e) => handleChange('backup_frequency', e.target.value)}
                disabled={locked}
                className="w-full px-3 py-2 bg-[var(--surface-1)] border border-[var(--line)] rounded-md text-[var(--fg)]"
              >
                <option value="never">Never</option>
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
              </select>
            </div>
          </div>

          <div className="flex justify-start">
            <Button 
              onClick={exportSettings}
              disabled={locked}
              className="bg-[var(--accent)] text-white"
            >
              <Download className="w-4 h-4 mr-2" />
              Export Current Settings
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Import Settings */}
      <Card className="bg-[var(--surface-2)] border-[var(--line)]">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Upload className="w-5 h-5" />
            Import Settings
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex justify-start">
            <Dialog open={showImportDialog} onOpenChange={setShowImportDialog}>
              <DialogTrigger asChild>
                <Button 
                  disabled={locked}
                  className="bg-[var(--accent-2)] text-white"
                >
                  <Upload className="w-4 h-4 mr-2" />
                  Import Settings
                </Button>
              </DialogTrigger>
              <DialogContent className="bg-[var(--surface-1)] border-[var(--line)] max-w-2xl">
                <DialogHeader>
                  <DialogTitle>Import Global Settings</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label className="text-[var(--fg)]">JSON Settings Data</Label>
                    <Textarea
                      value={importData}
                      onChange={(e) => setImportData(e.target.value)}
                      placeholder="Paste exported JSON settings here..."
                      className="bg-[var(--surface-2)] border-[var(--line)] h-40 font-mono text-sm"
                    />
                  </div>

                  {/* Validation Results */}
                  {importValidation && (
                    <div className="space-y-2">
                      {importValidation.errors.length > 0 && (
                        <Alert className="border-[var(--error)] bg-[var(--error)]/10">
                          <AlertTriangle className="h-4 w-4 text-[var(--error)]" />
                          <AlertDescription>
                            <div className="font-medium text-[var(--error)] mb-1">Validation Errors:</div>
                            <ul className="text-sm space-y-1">
                              {importValidation.errors.map((error, idx) => (
                                <li key={idx} className="text-[var(--error)]">• {error}</li>
                              ))}
                            </ul>
                          </AlertDescription>
                        </Alert>
                      )}

                      {importValidation.warnings.length > 0 && (
                        <Alert className="border-[var(--warn)] bg-[var(--warn)]/10">
                          <AlertTriangle className="h-4 w-4 text-[var(--warn)]" />
                          <AlertDescription>
                            <div className="font-medium text-[var(--warn)] mb-1">Warnings:</div>
                            <ul className="text-sm space-y-1">
                              {importValidation.warnings.map((warning, idx) => (
                                <li key={idx} className="text-[var(--warn)]">• {warning}</li>
                              ))}
                            </ul>
                          </AlertDescription>
                        </Alert>
                      )}

                      {importValidation.isValid && (
                        <Alert className="border-[var(--ok)] bg-[var(--ok)]/10">
                          <CheckCircle className="h-4 w-4 text-[var(--ok)]" />
                          <AlertDescription className="text-[var(--ok)]">
                            Validation successful! Ready to import.
                          </AlertDescription>
                        </Alert>
                      )}
                    </div>
                  )}

                  <div className="flex justify-between gap-2">
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        onClick={runDryImport}
                        className="bg-[var(--surface-2)] border-[var(--line)]"
                      >
                        <Eye className="w-4 h-4 mr-2" />
                        Dry Run
                      </Button>
                      
                      {isDryRun && importValidation?.isValid && (
                        <Button
                          onClick={executeImport}
                          className="bg-[var(--ok)] text-white"
                        >
                          <CheckCircle className="w-4 h-4 mr-2" />
                          Execute Import
                        </Button>
                      )}
                    </div>
                    
                    <Button
                      variant="outline"
                      onClick={() => {
                        setShowImportDialog(false);
                        setImportData('');
                        setImportValidation(null);
                        setIsDryRun(false);
                      }}
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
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