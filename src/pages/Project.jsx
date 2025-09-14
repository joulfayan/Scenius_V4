
import React, { useState, useEffect, useCallback } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Project } from "@/api/entities";
import { createPageUrl } from "@/utils";
import {
  FileText, Clapperboard, Settings, ChevronLeft, Loader2, Save, Check,
  Sparkles, Camera, Calendar, PenSquare, Scissors, Eye, Briefcase, Film,
  Presentation, File, Columns, ClipboardList, RectangleVertical, Diamond,
  LayoutGrid, BookUser, Library, MapPin, HeartPulse, BarChart2, Goal, Wallet,
  AlertCircle, Users, PanelLeft, PanelLeftClose, Home, ChevronRight
} from "lucide-react";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { cn } from "@/lib/utils";
import ScriptEditor from "@/components/script/ScriptEditor";
import StoryboardEditor from "@/components/storyboard/StoryboardEditor";
import ShotlistEditor from "@/components/shotlist/ShotlistEditor";
import CallSheetEditor from "@/components/callsheet/CallSheetEditor";
import AVScriptEditor from "@/components/script/AVScriptEditor";
import ComingSoon from "@/components/placeholders/ComingSoon";
import BeatSheetEditor from "@/components/story/BeatSheetEditor";
import ScriptAnalytics from "@/components/story/ScriptAnalytics";
import BreakdownEditor from '@/components/breakdown/BreakdownEditor'; // Added import for BreakdownEditor
// Removed: import AdvancedBreakdownEditor from "@/components/breakdown/AdvancedBreakdownEditor"; // Changed import - no longer used
import MoodBoardEditor from "@/components/moodboard/MoodBoardEditor";
import TeamManager from "@/components/team/TeamManager";
import CatalogViewer from "@/components/catalog/CatalogViewer";
import BudgetEditor from "@/components/budget/BudgetEditor";
import { featureFlags } from "@/components/featureFlags";
import { useI18n } from "@/components/i18n/I18nProvider";
import { useTheme } from "@/components/theme/ThemeProvider";
import DocsManager from "@/components/docs/DocsManager";
import PeopleManager from "@/components/people/PeopleManager";
import CharacterManager from "@/components/characters/CharacterManager";
import LocationManager from "@/components/locations/LocationManager";
import PropsManager from "@/components/props/PropsManager";
import MediaLibrary from "@/components/media/MediaLibrary";
import StripboardEditor from "@/components/stripboard/StripboardEditor";
import ScheduleEditor from "@/components/schedule/ScheduleEditor";
import SidesGenerator from "@/components/sides/SidesGenerator";
import SceneManager from "@/components/story/SceneManager";


// Define all navigation items with groups using translation keys - now includes Script section
const navigationGroupsConfig = [
  {
    titleKey: 'overview',
    items: [
      { id: 'dashboard', labelKey: 'project_dashboard', icon: Home },
    ]
  },
  {
    titleKey: 'script',
    items: [
      { id: 'script', labelKey: 'script_editor_nav', icon: PenSquare },
      { id: 'characters', labelKey: 'characters', icon: Users },
      { id: 'scenes', labelKey: 'scenes', icon: LayoutGrid },
      { id: 'locations', labelKey: 'locations_nav', icon: Film },
      { id: 'props', labelKey: 'props', icon: Scissors },
    ]
  },
  {
    titleKey: 'story_development',
    items: [
      { id: 'beat_sheet', labelKey: 'beat_sheet', icon: HeartPulse },
      { id: 'script_analytics', labelKey: 'script_analytics', icon: BarChart2 },
      { id: 'storyboard', labelKey: 'storyboard_nav', icon: Clapperboard },
      { id: 'moodboard', labelKey: 'mood_board', icon: LayoutGrid },
    ]
  },
  {
    titleKey: 'script_management',
    items: [
      // The original 'script' item has been moved to the new 'script' group above
      { id: 'av_script', labelKey: 'av_script', icon: Presentation },
      { id: 'docs', labelKey: 'docs', icon: File },
    ]
  },
  {
    titleKey: 'pre_production',
    items: [
      { id: 'breakdowns', labelKey: 'breakdown_nav', icon: Scissors },
      featureFlags.catalog_v1 && { id: 'catalog', labelKey: 'catalog', icon: Diamond },
      { id: 'shotlist', labelKey: 'shot_list_nav', icon: Camera },
      { id: 'stripboard', labelKey: 'stripboard', icon: Columns },
      { id: 'schedule', labelKey: 'schedule_nav', icon: Calendar },
      { id: 'contacts', labelKey: 'cast_crew', icon: BookUser }, // Changed labelKey from 'contacts' to 'cast_crew'
      { id: 'sides', labelKey: 'script_sides', icon: RectangleVertical },
    ].filter(Boolean)
  },
  {
    titleKey: 'production',
    items: [
      { id: 'budget', labelKey: 'budget_nav', icon: Wallet },
      { id: 'callsheet', labelKey: 'call_sheets', icon: Calendar },
      { id: 'reports', labelKey: 'production_reports', icon: ClipboardList },
      // Changed ID to disambiguate from script section locations
      { id: 'locations_nav', labelKey: 'locations_nav', icon: MapPin },
      { id: 'media_library', labelKey: 'media_library', icon: Library },
    ]
  },
  {
    titleKey: 'collaboration',
    items: [
      { id: 'team', labelKey: 'team_nav', icon: Users },
    ]
  },
];

const ProjectDashboard = ({ project }) => {
  const [stats, setStats] = useState({
    scriptPages: 0,
    sceneCount: 0,
    shotCount: 0,
    teamMembers: 0
  });

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="p-6 rounded-[var(--radii-card)] bg-[var(--surface-1)] border border-[var(--line)] shadow-[var(--shadow-card)]">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 rounded-xl flex items-center justify-center bg-[var(--surface-2)]">
              <FileText className="w-6 h-6 text-blue-600" />
            </div>
          </div>
          <h3 className="text-2xl font-bold text-[var(--fg)] mb-1">{stats.scriptPages}</h3>
          <p className="text-sm font-medium text-[var(--fg-muted)]">Script Pages</p>
        </div>

        <div className="p-6 rounded-[var(--radii-card)] bg-[var(--surface-1)] border border-[var(--line)] shadow-[var(--shadow-card)]">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 rounded-xl flex items-center justify-center bg-[var(--surface-2)]">
              <LayoutGrid className="w-6 h-6 text-green-600" />
            </div>
          </div>
          <h3 className="text-2xl font-bold text-[var(--fg)] mb-1">{stats.sceneCount}</h3>
          <p className="text-sm font-medium text-[var(--fg-muted)]">Scenes</p>
        </div>

        <div className="p-6 rounded-[var(--radii-card)] bg-[var(--surface-1)] border border-[var(--line)] shadow-[var(--shadow-card)]">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 rounded-xl flex items-center justify-center bg-[var(--surface-2)]">
              <Camera className="w-6 h-6 text-purple-600" />
            </div>
          </div>
          <h3 className="text-2xl font-bold text-[var(--fg)] mb-1">{stats.shotCount}</h3>
          <p className="text-sm font-medium text-[var(--fg-muted)]">Shots Planned</p>
        </div>

        <div className="p-6 rounded-[var(--radii-card)] bg-[var(--surface-1)] border border-[var(--line)] shadow-[var(--shadow-card)]">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 rounded-xl flex items-center justify-center bg-[var(--surface-2)]">
              <Users className="w-6 h-6 text-orange-600" />
            </div>
          </div>
          <h3 className="text-2xl font-bold text-[var(--fg)] mb-1">{stats.teamMembers}</h3>
          <p className="text-sm font-medium text-[var(--fg-muted)]">Team Members</p>
        </div>
      </div>

      {/* Project Status */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-6 rounded-[var(--radii-card)] bg-[var(--surface-1)] border border-[var(--line)] shadow-[var(--shadow-card)]">
          <h3 className="text-lg font-semibold text-[var(--fg)] mb-4">Project Status</h3>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-[var(--fg-muted)]">Current Phase</span>
              <span className="capitalize font-medium text-[var(--fg)]">{project.status?.replace('_', ' ')}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-[var(--fg-muted)]">Genre</span>
              <span className="capitalize font-medium text-[var(--fg)]">{project.genre}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-[var(--fg-muted)]">Format</span>
              <span className="capitalize font-medium text-[var(--fg)]">{project.format}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-[var(--fg-muted)]">Last Updated</span>
              <span className="font-medium text-[var(--fg)]">{new Date(project.updated_date).toLocaleDateString()}</span>
            </div>
          </div>
        </div>

        <div className="p-6 rounded-[var(--radii-card)] bg-[var(--surface-1)] border border-[var(--line)] shadow-[var(--shadow-card)]">
          <h3 className="text-lg font-semibold text-[var(--fg)] mb-4">Quick Actions</h3>
          <div className="grid grid-cols-2 gap-3">
            <Link
              to={createPageUrl(`Project?id=${project.id}&view=script`)}
              className="p-3 rounded-xl text-center transition-all hover:-translate-y-0.5 bg-[var(--surface-2)] border border-[var(--line)] shadow-[var(--shadow-card)]"
            >
              <FileText className="w-6 h-6 text-blue-600 mx-auto mb-1" />
              <span className="text-sm font-medium text-[var(--fg)]">Edit Script</span>
            </Link>
            <Link
              to={createPageUrl(`Project?id=${project.id}&view=storyboard`)}
              className="p-3 rounded-xl text-center transition-all hover:-translate-y-0.5 bg-[var(--surface-2)] border border-[var(--line)] shadow-[var(--shadow-card)]"
            >
              <Clapperboard className="w-6 h-6 text-purple-600 mx-auto mb-1" />
              <span className="text-sm font-medium text-[var(--fg)]">Storyboard</span>
            </Link>
            <Link
              to={createPageUrl(`Project?id=${project.id}&view=shotlist`)}
              className="p-3 rounded-xl text-center transition-all hover:-translate-y-0.5 bg-[var(--surface-2)] border border-[var(--line)] shadow-[var(--shadow-card)]"
            >
              <Camera className="w-6 h-6 text-green-600 mx-auto mb-1" />
              <span className="text-sm font-medium text-[var(--fg)]">Shot List</span>
            </Link>
            <Link
              to={createPageUrl(`Project?id=${project.id}&view=team`)}
              className="p-3 rounded-xl text-center transition-all hover:-translate-y-0.5 bg-[var(--surface-2)] border border-[var(--line)] shadow-[var(--shadow-card)]"
            >
              <Users className="w-6 h-6 text-orange-600 mx-auto mb-1" />
              <span className="text-sm font-medium text-[var(--fg)]">Team</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default function ProjectPage() {
  const [project, setProject] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeView, setActiveView] = useState("dashboard");
  const [isNavOpen, setIsNavOpen] = useState(true);
  // Include 'script' in the initial open sections
  const [openSections, setOpenSections] = useState(['overview', 'script', 'story_development', 'script_management', 'pre_production', 'production', 'collaboration']);
  const location = useLocation();
  const navigate = useNavigate();
  const { t, tTitle, isRTL } = useI18n(); // Using useI18n directly
  const { isDark } = useTheme();

  useEffect(() => {
    const searchParams = new URLSearchParams(location.search);
    const projectId = searchParams.get('id');
    let view = searchParams.get('view');

    // Default to 'dashboard' if view is missing, but handle a special case for locations
    // This disambiguates between the 'locations' link in Script section and Production section
    if (view === 'locations_nav') {
      view = 'locations_production';
    } else if (!view) {
      view = 'dashboard';
    }

    setActiveView(view);

    // Auto-open project panel if landing on script-related routes
    const scriptViews = ['script', 'characters', 'scenes', 'locations', 'props'];
    if (scriptViews.includes(view)) {
      setIsNavOpen(true);
    }
    
    // Robust check for a valid project ID
    if (!projectId || projectId === 'null') {
      navigate(createPageUrl("Projects"));
      return;
    }

    loadProject(projectId);
  }, [location.search, navigate]);

  const loadProject = async (id) => {
    setIsLoading(true);
    setError(null);
    try {
      const fetchedProject = await Project.get(id);
      setProject(fetchedProject);
    } catch (err) {
      console.error("Error loading project:", err);
      setError(`Error loading project: ${err.message}`);
    }
    setIsLoading(false);
  };

  const toggleSection = (titleKey) => {
    setOpenSections(prev =>
      prev.includes(titleKey)
        ? prev.filter(t => t !== titleKey)
        : [...prev, titleKey]
    );
  };

  const handleSaveScript = async (content) => {
    if (!project) return;
    try {
      await Project.update(project.id, { script_content: content });
      setProject(prev => ({ ...prev, script_content: content }));
      return true;
    } catch (err) {
      console.error("Failed to save script:", err);
      return false;
    }
  };

  // Project Navigation Sidebar - positioned correctly for RTL
  const ProjectNav = () => (
    <aside className={cn(
      "transition-all duration-300 ease-in-out overflow-hidden bg-[var(--surface-1)] border-[var(--line)]",
      isNavOpen ? 'w-64 p-4' : 'w-0 p-0',
      isRTL ? "border-l" : "border-r"
    )}>
      <div className="h-full flex flex-col">
        <div className={cn("flex-grow overflow-y-auto", isRTL ? "pr-2 -mr-2" : "pl-2 -ml-2")}>
          <nav className="space-y-1">
            {navigationGroupsConfig.map(group => (
              <Collapsible
                key={group.titleKey}
                open={openSections.includes(group.titleKey)}
                onOpenChange={() => toggleSection(group.titleKey)}
                className="w-full"
              >
                <CollapsibleTrigger className={cn(
                  "flex items-center justify-between w-full p-2 text-sm font-semibold rounded-lg transition-colors duration-200 text-[var(--fg-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--fg)]",
                  isRTL ? "flex-row-reverse" : ""
                )}>
                  <span className="text-xs uppercase tracking-wider">{tTitle(group.titleKey)}</span>
                  <ChevronRight className={cn(
                    "w-4 h-4 transition-transform duration-200",
                    openSections.includes(group.titleKey) && (isRTL ? "-rotate-90" : "rotate-90"),
                    isRTL && "scale-x-[-1]"
                  )} />
                </CollapsibleTrigger>
                <CollapsibleContent className={cn("pt-1 pb-1 space-y-1", isRTL ? "pr-4" : "pl-4")}>
                  {group.items.map(item => {
                    if (!item) return null;
                    // Check activeView against both item.id and the potentially remapped 'locations_production'
                    const isActive = activeView === item.id || (item.id === 'locations_nav' && activeView === 'locations_production');
                    return (
                      <Link
                        key={item.id}
                        // Use the original item.id for creating the URL, useEffect handles remapping internally
                        to={createPageUrl(`Project?id=${project?.id}&view=${item.id}`)}
                        className={cn(
                          "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200",
                          isActive ? 'bg-[var(--surface-2)] text-[var(--fg)] font-semibold' : 'text-[var(--fg-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--fg)]',
                          isRTL ? "flex-row-reverse" : ""
                        )}
                      >
                        <item.icon className="w-4 h-4" />
                        <span className="truncate">{tTitle(item.labelKey)}</span>
                      </Link>
                    );
                  })}
                </CollapsibleContent>
              </Collapsible>
            ))}
          </nav>
        </div>
      </div>
    </aside>
  );

  // Project edge chevron for when panel is hidden
  const ProjectNavChevron = () => {
    if (isNavOpen) return null;

    return (
      <div className={cn(
        "fixed top-1/2 -translate-y-1/2 z-50 w-8 h-18 flex items-center justify-center rounded-lg cursor-pointer transition-all duration-200 hover:bg-[var(--surface-2)] bg-[var(--surface-1)] shadow-[var(--shadow-card)]",
        isRTL ? "right-0 rounded-r-none" : "left-0 rounded-l-none"
      )}
      onClick={() => setIsNavOpen(true)}>
        <ChevronRight className={cn(
          "w-4 h-4 text-[var(--fg)]",
          isRTL ? "rotate-180" : ""
        )} />
      </div>
    );
  };

  const ProjectHeader = () => (
    <div className={cn("flex flex-col sm:flex-row items-start sm:items-center justify-between mb-6 gap-4", isRTL ? "sm:flex-row-reverse" : "")}>
      <div className={cn("flex items-center gap-2", isRTL ? "flex-row-reverse" : "")}>
        <button
          onClick={() => setIsNavOpen(!isNavOpen)}
          className="p-2 rounded-lg transition-colors duration-200 hover:bg-[var(--surface-2)] text-[var(--fg-muted)] hover:text-[var(--fg)]"
          title={tTitle('hide_panel')}
        >
          {isNavOpen ? (
            <PanelLeftClose className={cn("w-5 h-5", isRTL ? "scale-x-[-1]" : "")} />
          ) : (
            <PanelLeft className={cn("w-5 h-5", isRTL ? "scale-x-[-1]" : "")} />
          )}
        </button>
        <Link
          to={createPageUrl("Projects")}
          className="p-2 rounded-lg flex items-center justify-center transition-colors duration-200 hover:bg-[var(--surface-2)] text-[var(--fg-muted)] hover:text-[var(--fg)]"
          title={tTitle('back')}
        >
          <ChevronLeft className={cn("w-5 h-5", isRTL ? "scale-x-[-1]" : "")} />
        </Link>
        <div className={cn(isRTL ? "text-right" : "text-left")}>
          {project && (
            <>
              <h1 className="text-xl md:text-2xl font-bold truncate text-[var(--fg)]" title={project.title}>{project.title}</h1>
              <p className="text-sm truncate text-[var(--fg-muted)]" title={project.logline}>{project.logline}</p>
            </>
          )}
        </div>
      </div>
      <div className={cn("flex items-center gap-2")}>
        {project && (
          <Link
            to={createPageUrl(`ProjectSettings?id=${project.id}`)}
            className="p-2 rounded-lg transition-colors duration-200 hover:bg-[var(--surface-2)] text-[var(--fg-muted)] hover:text-[var(--fg)]"
            title={tTitle('settings')}
          >
            <Settings className="w-5 h-5" />
          </Link>
        )}
      </div>
    </div>
  );

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full bg-[var(--bg)]">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-8 h-8 animate-spin text-[var(--accent-2)]" />
          <p className="text-[var(--fg-muted)]">Loading project...</p>
        </div>
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="flex items-center justify-center h-full bg-[var(--bg)]">
        <div className="flex flex-col items-center gap-4 text-center max-w-md p-4">
          <AlertCircle className="w-16 h-16 text-[var(--error)]" />
          <h2 className="text-xl font-semibold text-[var(--fg)]">Project Not Found</h2>
          <p className="text-[var(--fg-muted)]">{error || "The project you're looking for doesn't exist or you don't have access to it."}</p>
          <Link to={createPageUrl("Projects")} className="px-4 py-2 bg-[var(--accent-2)] text-white rounded-[var(--radii-pill)] hover:opacity-90 transition-opacity">
            Back to Projects
          </Link>
        </div>
      </div>
    );
  }

  const renderActiveView = () => {
    if (!project) return <div className="text-center p-8 text-[var(--fg-muted)]">Select a project to begin.</div>;

    switch (activeView) {
      case 'dashboard':
        return <ProjectDashboard project={project} />;
      case 'script':
        return (
          <ScriptEditor
            initialContent={project.script_content || ''}
            onSave={handleSaveScript}
            projectId={project.id}
          />
        );
      case 'characters':
        return <CharacterManager projectId={project.id} />;
      case 'scenes':
        return <SceneManager projectId={project.id} />;
      case 'locations':
        return <LocationManager projectId={project.id} />;
      case 'locations_production': // This handles the production specific locations view
         return <LocationManager projectId={project.id} />;
      case 'props':
        return <PropsManager projectId={project.id} />;
      case 'storyboard':
        return <StoryboardEditor projectId={project.id} />;
      case 'shotlist':
        return <ShotlistEditor projectId={project.id} />;
      case 'callsheet':
        return <CallSheetEditor projectId={project.id} />;
      case 'av_script':
        return <AVScriptEditor projectId={project.id} />;
      case 'docs':
        return <DocsManager projectId={project.id} />;
      case 'budget':
        return <BudgetEditor projectId={project.id} />;
      case 'beat_sheet':
        return <BeatSheetEditor projectId={project.id} />;
      case 'script_analytics':
        return <ScriptAnalytics projectId={project.id} />;
      case 'breakdowns':
        return <BreakdownEditor projectId={project.id} />;
      case 'moodboard':
        return <MoodBoardEditor projectId={project.id} />;
      case 'catalog':
        if (featureFlags.catalog_v1) {
          return <CatalogViewer projectId={project.id} />;
        }
        return <ComingSoon title={tTitle('catalog')} description={t('feature_not_enabled')} icon={Diamond} />;
      case 'contacts': // This is where PeopleManager is rendered for 'contacts' (now 'cast_crew')
        return <PeopleManager projectId={project.id} />;
      case 'team':
        return <TeamManager projectId={project.id} />;
      case 'stripboard':
        return <StripboardEditor projectId={project.id} />;
      case 'schedule':
        return <ScheduleEditor projectId={project.id} />;
      case 'sides':
        return <SidesGenerator projectId={project.id} />;
      case 'media_library':
        return <MediaLibrary projectId={project.id} />;
      default:
        return <ProjectDashboard project={project} />;
    }
  };

  const isFullScreenView = ['script', 'av_script', 'breakdowns', 'moodboard', 'stripboard'].includes(activeView);

  return (
    <div className={cn("flex h-full", isRTL ? "flex-row-reverse" : "flex-row")} style={{ background: 'var(--bg)' }}>
      <ProjectNavChevron />
      <ProjectNav />
      <main className="flex-1 flex flex-col overflow-hidden">
        <div className="p-4 sm:p-6 border-b border-[var(--line)] bg-[var(--surface-1)]">
          <ProjectHeader />
        </div>
        <div className={`flex-1 overflow-y-auto ${isFullScreenView ? '' : 'p-4 sm:p-6'}`}>
          {renderActiveView()}
        </div>
      </main>
    </div>
  );
}
