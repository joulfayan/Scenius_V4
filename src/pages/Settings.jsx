
import React, { useState, useEffect, useCallback } from 'react';
import { GlobalSettings, GlobalSettingsAuditLog, User } from '@/api/entities';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Settings as SettingsIcon, Users, Palette, FileSearch, FileText, 
  Clock, Plug, Eye, CreditCard, Shield, Download, Upload,
  Lock, Unlock, AlertTriangle, CheckCircle, Loader2
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { useI18n } from '@/components/i18n/I18nProvider';

// Section components
import WorkspaceSettings from '@/components/settings/WorkspaceSettings';
import UsersRolesSettings from '@/components/settings/UsersRolesSettings'; 
import CategoriesSettings from '@/components/settings/CategoriesSettings';
import BreakdownSettings from '@/components/settings/BreakdownSettings';
import ReportsSettings from '@/components/settings/ReportsSettings';
import SchedulingSettings from '@/components/settings/SchedulingSettings';
import IntegrationsSettings from '@/components/settings/IntegrationsSettings';
import UIAccessibilitySettings from '@/components/settings/UIAccessibilitySettings';
import BillingSettings from '@/components/settings/BillingSettings';
import DataSecuritySettings from '@/components/settings/DataSecuritySettings';
import ImportExportSettings from '@/components/settings/ImportExportSettings';

const SETTINGS_SECTIONS = [
  {
    id: 'workspace',
    title: 'Workspace Profile & Branding',
    icon: SettingsIcon,
    component: WorkspaceSettings,
    description: 'Organization name, logo, default branding'
  },
  {
    id: 'users_roles', 
    title: 'Users & Roles',
    icon: Users,
    component: UsersRolesSettings,
    description: 'RBAC, permissions matrix, section-level locking'
  },
  {
    id: 'categories',
    title: 'Categories & Color Legend', 
    icon: Palette,
    component: CategoriesSettings,
    description: 'Default breakdown categories, colors, synonyms'
  },
  {
    id: 'breakdown',
    title: 'Breakdown & Detection',
    icon: FileSearch, 
    component: BreakdownSettings,
    description: 'Auto-detect settings, sensitivity, hidden elements'
  },
  {
    id: 'reports',
    title: 'Reports & Exports',
    icon: FileText,
    component: ReportsSettings,
    description: 'Default reports, formats, templates, branding'
  },
  {
    id: 'scheduling',
    title: 'Scheduling & Time',
    icon: Clock,
    component: SchedulingSettings,
    description: 'Timezone, work week, calendar defaults'
  },
  {
    id: 'integrations',
    title: 'Integrations', 
    icon: Plug,
    component: IntegrationsSettings,
    description: 'Cloud storage, Final Draft, API keys, webhooks'
  },
  {
    id: 'ui_accessibility',
    title: 'UI & Accessibility',
    icon: Eye,
    component: UIAccessibilitySettings,
    description: 'Theme, fonts, shortcuts, accessibility options'
  },
  {
    id: 'billing',
    title: 'Billing',
    icon: CreditCard,
    component: BillingSettings, 
    description: 'Plan details, seats, invoices, usage'
  },
  {
    id: 'data_security',
    title: 'Data & Security',
    icon: Shield,
    component: DataSecuritySettings,
    description: 'SSO, 2FA, data retention, audit logs'
  },
  {
    id: 'import_export',
    title: 'Import/Export/Templates',
    icon: Download,
    component: ImportExportSettings,
    description: 'JSON import/export, templates, dry-run validation'
  }
];

export default function SettingsPage() {
  const [activeSection, setActiveSection] = useState('workspace');
  const [settings, setSettings] = useState({});
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const { t, tTitle } = useI18n();

  // Get default data for a section
  const getDefaultData = useCallback((sectionId) => {
    const defaults = {
      workspace: {
        org_name: '',
        org_logo: '',
        default_currency: 'USD',
        default_timezone: 'UTC'
      },
      users_roles: {
        default_role: 'viewer',
        allow_self_registration: false,
        session_timeout: 24
      },
      categories: {
        categories: [
          { name: 'Cast', slug: 'cast', color: '#FFC107', icon: 'Users', order: 1 },
          { name: 'Props', slug: 'props', color: '#F44336', icon: 'Package', order: 2 }
        ]
      },
      breakdown: {
        auto_detect: true,
        sensitivity: 'medium',
        detect_hidden_elements: true,
        story_day_tracking: true,
        page_count_method: 'standard'
      },
      reports: {
        default_format: 'pdf',
        include_metadata: true,
        branded_template: 'standard'
      },
      scheduling: {
        timezone: 'UTC',
        week_start: 'monday',
        working_days: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday']
      },
      integrations: {
        cloud_storage: null,
        final_draft_sync: false,
        webhooks_enabled: false
      },
      ui_accessibility: {
        theme: 'system',
        font_scale: 1.0,
        highlight_density: 'medium'
      },
      billing: {
        plan: 'free',
        seats_used: 1,
        seats_limit: 5
      },
      data_security: {
        sso_enabled: false,
        two_factor_required: false,
        data_retention_days: 365
      },
      import_export: {
        auto_backup: true,
        export_format: 'json',
        template_sharing: false
      }
    };
    
    return defaults[sectionId] || {};
  }, []); // getDefaultData has no external dependencies

  // Load all settings sections
  const loadSettings = useCallback(async () => {
    setIsLoading(true);
    try {
      const allSettings = {};
      
      // Load each section
      for (const section of SETTINGS_SECTIONS) {
        try {
          const sectionSettings = await GlobalSettings.filter({ section: section.id });
          if (sectionSettings.length > 0) {
            allSettings[section.id] = sectionSettings[0];
          } else {
            // Initialize with defaults if not exists
            allSettings[section.id] = {
              section: section.id,
              version: 1,
              locked: false,
              data: getDefaultData(section.id)
            };
          }
        } catch (error) {
          console.error(`Error loading ${section.id} settings:`, error);
          // Initialize with defaults on error
          allSettings[section.id] = {
            section: section.id,
            version: 1,
            locked: false,
            data: getDefaultData(section.id)
          };
        }
      }
      
      setSettings(allSettings);
    } catch (error) {
      console.error('Error loading settings:', error);
      toast.error('Failed to load settings');
    }
    setIsLoading(false);
  }, [getDefaultData, setSettings, setIsLoading]); // Depend on getDefaultData and state setters

  // Load current user and check permissions
  useEffect(() => {
    const loadUser = async () => {
      try {
        const user = await User.me();
        setCurrentUser(user);
        
        if (user.role !== 'admin') {
          toast.error('Access denied. Admin privileges required.');
          return;
        }
        
        await loadSettings();
      } catch (error) {
        console.error('Error loading user:', error);
        toast.error('Failed to load user permissions');
      }
    };
    
    loadUser();
  }, [loadSettings]); // Depend on loadSettings

  // Save settings for a specific section
  const saveSection = async (sectionId, data, locked = null) => {
    if (!currentUser || currentUser.role !== 'admin') {
      toast.error('Unauthorized to save settings');
      return;
    }

    setIsSaving(true);
    try {
      const currentSection = settings[sectionId];
      const updateData = {
        section: sectionId,
        data,
        version: (currentSection?.version || 0) + 1,
        locked: locked !== null ? locked : currentSection?.locked || false,
        last_updated_by: currentUser.email
      };

      let savedSection;
      if (currentSection?.id) {
        // Update existing
        savedSection = await GlobalSettings.update(currentSection.id, updateData);
      } else {
        // Create new
        savedSection = await GlobalSettings.create(updateData);
      }

      // Update local state
      setSettings(prev => ({
        ...prev,
        [sectionId]: savedSection
      }));

      // Log the change
      await GlobalSettingsAuditLog.create({
        section: sectionId,
        action: currentSection?.id ? 'update' : 'create',
        actor_user_id: currentUser.id,
        actor_email: currentUser.email,
        changes_diff: {
          before: currentSection?.data || {},
          after: data
        },
        metadata: {
          user_agent: navigator.userAgent,
          timestamp: new Date().toISOString()
        }
      });

      toast.success(`${SETTINGS_SECTIONS.find(s => s.id === sectionId)?.title} settings saved`);
      setHasUnsavedChanges(false);
    } catch (error) {
      console.error('Error saving settings:', error);
      toast.error('Failed to save settings. Please try again.');
    }
    setIsSaving(false);
  };

  // Toggle section lock
  const toggleSectionLock = async (sectionId) => {
    const section = settings[sectionId];
    const newLocked = !section.locked;
    
    await saveSection(sectionId, section.data, newLocked);
    
    // Log lock action
    await GlobalSettingsAuditLog.create({
      section: sectionId,
      action: newLocked ? 'lock' : 'unlock', 
      actor_user_id: currentUser.id,
      actor_email: currentUser.email,
      changes_diff: { locked: { before: section.locked, after: newLocked } }
    });

    toast.success(`${SETTINGS_SECTIONS.find(s => s.id === sectionId)?.title} ${newLocked ? 'locked' : 'unlocked'}`);
  };

  // Check if user is admin
  const isAdmin = currentUser?.role === 'admin';

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-[var(--accent)]" />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="text-center py-16">
        <Shield className="w-16 h-16 text-[var(--error)] mx-auto mb-4" />
        <h2 className="text-xl font-semibold text-[var(--fg)] mb-2">Access Denied</h2>
        <p className="text-[var(--fg-muted)]">Admin privileges are required to access global settings.</p>
      </div>
    );
  }

  const ActiveComponent = SETTINGS_SECTIONS.find(s => s.id === activeSection)?.component;

  return (
    <div className="flex h-full bg-[var(--bg)]">
      {/* Left Navigation Rail */}
      <div className="w-80 border-r border-[var(--line)] bg-[var(--surface-1)] overflow-y-auto">
        <div className="p-6 border-b border-[var(--line)]">
          <h1 className="text-xl font-semibold text-[var(--fg)]">Global Settings</h1>
          <p className="text-sm text-[var(--fg-muted)] mt-1">Workspace-wide defaults and controls</p>
        </div>
        
        <nav className="p-4 space-y-1">
          {SETTINGS_SECTIONS.map((section) => {
            const Icon = section.icon;
            const sectionSettings = settings[section.id];
            const isActive = activeSection === section.id;
            const isLocked = sectionSettings?.locked;
            
            return (
              <button
                key={section.id}
                onClick={() => setActiveSection(section.id)}
                className={cn(
                  "w-full flex items-center gap-3 p-3 rounded-lg text-left transition-colors",
                  isActive
                    ? "bg-[var(--accent)]/10 text-[var(--accent)] border border-[var(--accent)]/20"
                    : "text-[var(--fg-muted)] hover:text-[var(--fg)] hover:bg-[var(--surface-2)]"
                )}
              >
                <Icon className="w-5 h-5 flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-sm">{section.title}</div>
                  <div className="text-xs opacity-75 truncate">{section.description}</div>
                </div>
                {isLocked && (
                  <Lock className="w-4 h-4 text-[var(--warn)] flex-shrink-0" />
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 overflow-y-auto">
        <div className="p-6">
          {/* Section Header */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-2xl font-semibold text-[var(--fg)]">
                {SETTINGS_SECTIONS.find(s => s.id === activeSection)?.title}
              </h2>
              <p className="text-[var(--fg-muted)] mt-1">
                {SETTINGS_SECTIONS.find(s => s.id === activeSection)?.description}
              </p>
            </div>
            
            <div className="flex items-center gap-2">
              {/* Lock Toggle */}
              <Button
                variant="outline"
                size="sm"
                onClick={() => toggleSectionLock(activeSection)}
                className={cn(
                  "gap-2",
                  settings[activeSection]?.locked
                    ? "border-[var(--warn)] text-[var(--warn)]"
                    : "border-[var(--line)] text-[var(--fg-muted)]"
                )}
              >
                {settings[activeSection]?.locked ? (
                  <>
                    <Lock className="w-4 h-4" />
                    Locked
                  </>
                ) : (
                  <>
                    <Unlock className="w-4 h-4" />
                    Allow Override
                  </>
                )}
              </Button>

              {hasUnsavedChanges && (
                <Badge variant="outline" className="border-[var(--warn)] text-[var(--warn)]">
                  Unsaved Changes
                </Badge>
              )}
            </div>
          </div>

          {/* Lock Warning */}
          {settings[activeSection]?.locked && (
            <div className="mb-6 p-4 rounded-lg bg-[var(--warn)]/10 border border-[var(--warn)]/20">
              <div className="flex items-center gap-2 text-[var(--warn)]">
                <Lock className="w-4 h-4" />
                <span className="font-medium text-sm">Section Locked</span>
              </div>
              <p className="text-sm text-[var(--fg-muted)] mt-1">
                Projects cannot override these settings. New projects will inherit these values.
              </p>
            </div>
          )}

          {/* Section Component */}
          <Card className="bg-[var(--surface-1)] border-[var(--line)]">
            <CardContent className="p-6">
              {ActiveComponent && (
                <ActiveComponent
                  data={settings[activeSection]?.data || {}}
                  locked={settings[activeSection]?.locked || false}
                  onSave={(data) => saveSection(activeSection, data)}
                  onDataChange={() => setHasUnsavedChanges(true)}
                  isSaving={isSaving}
                />
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
