
import React, { useState, useEffect, useCallback } from 'react';
import { Project } from '@/api/entities';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Plus, Film, Calendar, Users, BarChart, Clock, Sparkles, Folder, Camera, Edit, PenSquare, Clapperboard, Loader2 } from 'lucide-react';
import { useI18n } from '@/components/i18n/I18nProvider';
import { cn } from "@/lib/utils";

export default function DashboardPage() {
  const [projects, setProjects] = useState([]);
  const [stats, setStats] = useState({
    totalProjects: 0,
    activeProjects: 0,
    totalScenes: 0,
    totalShots: 0
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  
  const { t, tTitle, isRTL } = useI18n();

  const loadData = useCallback(async (attempt = 1) => {
    setIsLoading(true);
    setError(null);
    
    try {
      const fetchedProjects = await Project.list('-updated_date', 4);
      setProjects(fetchedProjects);
      
      const allProjects = await Project.list();
      setStats({
        totalProjects: allProjects.length,
        activeProjects: allProjects.filter(p => p.status !== 'completed').length,
        totalScenes: allProjects.reduce((sum, p) => sum + (p.scenes_count || 0), 0),
        totalShots: allProjects.reduce((sum, p) => sum + (p.shots_count || 0), 0)
      });
    } catch (error) {
      console.error('Error loading dashboard data:', error);
      
      // Retry logic for network errors
      // A common way to identify network errors from fetch/axios is 'Network Error' in message
      // or specific error codes if the Project.list library wraps them.
      // For simplicity, we'll check for 'Network Error' or 'Failed to fetch'.
      const errorMessage = error.message || '';
      const isNetworkError = errorMessage.includes('Network Error') || errorMessage.includes('Failed to fetch');

      if (isNetworkError && attempt < 3) {
        console.log(`Retrying data load (attempt ${attempt + 1})...`);
        setTimeout(() => {
          loadData(attempt + 1);
        }, 2000 * attempt); // Exponential backoff: 2s, 4s
        return; // Important: return here to prevent setting setIsLoading(false) prematurely
      }
      
      setError(errorMessage || 'Failed to load dashboard data');
    }
    
    setIsLoading(false); // Set to false after success or after all retries/non-network error
  }, []); // Dependencies for useCallback: state setters (setIsLoading, setError, setProjects, setStats) are stable.
          // Project.list is an imported function, also stable.
          // `loadData` itself is called recursively but referencing the same function instance due to `useCallback([])`.

  useEffect(() => {
    loadData();
  }, [loadData]); // `loadData` is now stable due to useCallback, so it can be safely added to dependencies.

  // Calculate project progress based on status
  const getProjectProgress = (status) => {
    switch (status) {
      case 'development': return 10;
      case 'pre_production': return 30;
      case 'production': return 60;
      case 'post_production': return 85;
      case 'completed': return 100;
      default: return 5;
    }
  };

  // Get progress bar color based on status
  const getProgressColor = (status) => {
    switch (status) {
      case 'development': return 'bg-blue-500';
      case 'pre_production': return 'bg-yellow-500';
      case 'production': return 'bg-orange-500';
      case 'post_production': return 'bg-purple-500';
      case 'completed': return 'bg-green-500';
      default: return 'bg-gray-500';
    }
  };

  if (error) {
    return (
      <div className={cn("p-6 space-y-8 max-w-7xl mx-auto", isRTL && "text-right")}>
        <div className="text-center py-24 rounded-[var(--radii-card)] bg-[var(--surface-1)] border-2 border-dashed border-[var(--line)]">
          <Film className="w-16 h-16 text-[var(--fg-muted)] mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-[var(--fg)] mb-2">{tTitle('dashboard.connection_error')}</h3>
          <p className="text-[var(--fg-muted)] mb-6">{error}</p>
          <Button onClick={() => loadData()} className="bg-[var(--accent)] text-white hover:opacity-90">
            <Loader2 className="w-4 h-4 mr-2" />
            {tTitle('common.try_again')}
          </Button>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-[var(--accent)] mx-auto mb-4" />
          <p className="text-[var(--fg-muted)]">{t('dashboard.loading_message')}</p>
        </div>
      </div>
    );
  }

  const quickActions = [
    {
      title: tTitle('common.new_project'),
      icon: Plus,
      href: createPageUrl('Projects'),
      color: 'bg-blue-500'
    },
    {
      title: tTitle('dashboard.new_scene'),
      icon: Film,
      href: createPageUrl('Projects'),
      color: 'bg-green-500'
    },
    {
      title: tTitle('dashboard.new_shot'),
      icon: Camera,
      href: createPageUrl('Projects'),
      color: 'bg-purple-500'
    },
    {
      title: tTitle('dashboard.generate_ai_storyboard'),
      icon: Sparkles,
      href: createPageUrl('Projects'),
      color: 'bg-orange-500'
    }
  ];

  return (
    <div className={cn("p-6 space-y-8 max-w-7xl mx-auto", isRTL && "text-right")}>
      {/* Header */}
      <div className="space-y-2">
        <h1 className="text-3xl font-bold text-[var(--fg)]">{tTitle('dashboard.title')}</h1>
        <p className="text-lg text-[var(--fg-muted)]">{t('dashboard.subtitle')}</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="bg-[var(--surface-1)] border-[var(--line)] shadow-[var(--shadow-card)]">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-[var(--fg-muted)]">
              {tTitle('dashboard.total_projects')}
            </CardTitle>
            <Folder className="h-4 w-4 text-[var(--fg-muted)]" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-[var(--fg)]">{stats.totalProjects}</div>
          </CardContent>
        </Card>

        <Card className="bg-[var(--surface-1)] border-[var(--line)] shadow-[var(--shadow-card)]">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-[var(--fg-muted)]">
              {tTitle('dashboard.active_projects')}
            </CardTitle>
            <Film className="h-4 w-4 text-[var(--fg-muted)]" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-[var(--accent)]">{stats.activeProjects}</div>
          </CardContent>
        </Card>

        <Card className="bg-[var(--surface-1)] border-[var(--line)] shadow-[var(--shadow-card)]">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-[var(--fg-muted)]">
              {tTitle('dashboard.script_pages')}
            </CardTitle>
            <Edit className="h-4 w-4 text-[var(--fg-muted)]" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-[var(--fg)]">{stats.totalScenes}</div>
          </CardContent>
        </Card>

        <Card className="bg-[var(--surface-1)] border-[var(--line)] shadow-[var(--shadow-card)]">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-[var(--fg-muted)]">
              {tTitle('dashboard.shots_planned')}
            </CardTitle>
            <Camera className="h-4 w-4 text-[var(--fg-muted)]" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-[var(--fg)]">{stats.totalShots}</div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions Grid */}
      <div className="space-y-4">
        <h2 className="text-xl font-semibold text-[var(--fg)]">{tTitle('common.quick_actions')}</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {quickActions.map((action, index) => {
            const Icon = action.icon;
            return (
              <Link key={index} to={action.href}>
                <Card className="bg-[var(--surface-1)] border-[var(--line)] shadow-[var(--shadow-card)] hover:shadow-[var(--shadow-2)] transition-all duration-200 hover:-translate-y-1 cursor-pointer">
                  <CardContent className="p-6 text-center space-y-3">
                    <div className={cn("w-12 h-12 rounded-xl mx-auto flex items-center justify-center", action.color)}>
                      <Icon className="w-6 h-6 text-white" />
                    </div>
                    <h3 className="text-sm font-medium text-[var(--fg)] leading-tight">{action.title}</h3>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Recent Projects */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold text-[var(--fg)]">{tTitle('dashboard.recent_projects')}</h2>
          <Link to={createPageUrl('Projects')}>
            <Button variant="outline" size="sm" className="bg-[var(--surface-1)] border-[var(--line)] text-[var(--fg)] hover:bg-[var(--surface-2)]">
              {tTitle('dashboard.view_all_projects')}
            </Button>
          </Link>
        </div>
        
        {projects.length > 0 ? (
          <div className="space-y-4">
            {projects.map((project) => {
              const progress = getProjectProgress(project.status);
              return (
                <Link key={project.id} to={createPageUrl(`Project?id=${project.id}`)}>
                  <Card className="bg-[var(--surface-1)] border-[var(--line)] shadow-[var(--shadow-card)] hover:shadow-[var(--shadow-2)] transition-all duration-200">
                    <CardContent className="p-6">
                      <div className={cn("flex items-start gap-4", isRTL && "flex-row-reverse")}>
                        <div className="w-12 h-12 rounded-xl bg-[var(--surface-2)] flex items-center justify-center flex-shrink-0">
                          <Film className="w-6 h-6 text-[var(--accent)]" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-semibold text-[var(--fg)] truncate">{project.title}</h3>
                          <p className="text-sm text-[var(--fg-muted)] mt-1 line-clamp-2">{project.logline}</p>
                          
                          {/* Progress Section */}
                          <div className="mt-4 space-y-2">
                            <div className="flex items-center justify-between text-sm">
                              <span className="text-[var(--fg-muted)]">{tTitle('dashboard.progress_overview')}</span>
                              <span className="text-[var(--fg)] font-medium">{progress}%</span>
                            </div>
                            <Progress 
                              value={progress} 
                              className="h-2 bg-[var(--surface-2)]"
                            />
                          </div>
                          
                          <div className="flex items-center gap-2 mt-3">
                            <span className="text-xs font-medium text-[var(--fg-muted)] capitalize bg-[var(--surface-2)] px-2 py-1 rounded-full">
                              {project.status?.replace('_', ' ') || 'Development'}
                            </span>
                            <span className="text-xs text-[var(--fg-muted)]">
                              {new Date(project.updated_date).toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </div>
        ) : (
          <Card className="bg-[var(--surface-1)] border-[var(--line)] shadow-[var(--shadow-card)]">
            <CardContent className="p-12 text-center">
              <Film className="w-12 h-12 text-[var(--fg-muted)] mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-[var(--fg)] mb-2">{t('projects.no_projects')}</h3>
              <p className="text-[var(--fg-muted)] mb-6">{t('dashboard.getting_started')}</p>
              <Link to={createPageUrl('Projects')}>
                <Button className="bg-[var(--accent)] text-white hover:opacity-90">
                  <Plus className="w-4 h-4 mr-2" />
                  {tTitle('projects.create_new')}
                </Button>
              </Link>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
