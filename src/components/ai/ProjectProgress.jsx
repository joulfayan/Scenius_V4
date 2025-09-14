import React, { useState, useEffect, useCallback } from 'react';
import { Project, StoryboardFrame, BreakdownElement, Budget, Schedule, CallSheet } from '@/api/entities';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Calendar, Clock, CheckCircle, AlertTriangle, TrendingUp } from 'lucide-react';
import { useLanguage } from '@/components/language/LanguageProvider';
import { cn } from '@/lib/utils';

export default function ProjectProgress({ projectId, project }) {
  const [progressData, setProgressData] = useState({
    overall: 0,
    milestones: {
      script: 0,
      breakdown: 0,
      budget: 0,
      schedule: 0,
      storyboard: 0,
      callsheets: 0
    }
  });
  const [isLoading, setIsLoading] = useState(true);
  
  const { t, isRTL } = useLanguage();

  const calculateProgress = useCallback(async () => {
    setIsLoading(true);
    try {
      const milestones = {
        script: 0,
        breakdown: 0,
        budget: 0,
        schedule: 0,
        storyboard: 0,
        callsheets: 0
      };

      // Script completion (based on word count)
      const scriptWords = project?.script_content ? project.script_content.split(/\s+/).length : 0;
      milestones.script = Math.min((scriptWords / 1000) * 100, 100); // Assume 1000 words = 100%

      // Breakdown completion
      const breakdownElements = await BreakdownElement.filter({ project_id: projectId });
      milestones.breakdown = breakdownElements.length > 0 ? Math.min(breakdownElements.length * 10, 100) : 0;

      // Budget completion
      const budgets = await Budget.filter({ project_id: projectId });
      milestones.budget = budgets.length > 0 ? 100 : 0;

      // Schedule completion
      const schedules = await Schedule.filter({ project_id: projectId });
      milestones.schedule = schedules.length > 0 ? 100 : 0;

      // Storyboard completion
      const storyboardFrames = await StoryboardFrame.filter({ project_id: projectId });
      milestones.storyboard = storyboardFrames.length > 0 ? Math.min(storyboardFrames.length * 5, 100) : 0;

      // Call sheets completion
      const callSheets = await CallSheet.filter({ project_id: projectId });
      milestones.callsheets = callSheets.length > 0 ? 100 : 0;

      // Overall progress (average of all milestones)
      const overall = Object.values(milestones).reduce((sum, val) => sum + val, 0) / 6;

      setProgressData({ overall, milestones });
    } catch (error) {
      console.error('Error calculating progress:', error);
    }
    setIsLoading(false);
  }, [projectId, project]);

  useEffect(() => {
    calculateProgress();
  }, [calculateProgress]);

  const getProgressColor = (progress) => {
    if (progress >= 80) return 'text-green-600';
    if (progress >= 50) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getProgressStatus = (progress) => {
    if (progress >= 80) return { text: t('on_track'), color: 'bg-green-100 text-green-800' };
    if (progress >= 50) return { text: t('in_progress'), color: 'bg-yellow-100 text-yellow-800' };
    return { text: t('behind_schedule'), color: 'bg-red-100 text-red-800' };
  };

  const milestoneItems = [
    { key: 'script', label: t('script_completion'), icon: CheckCircle },
    { key: 'breakdown', label: t('breakdown_completion'), icon: CheckCircle },
    { key: 'budget', label: t('budget_completion'), icon: CheckCircle },
    { key: 'schedule', label: t('schedule_completion'), icon: CheckCircle },
    { key: 'storyboard', label: t('storyboard_completion'), icon: CheckCircle },
    { key: 'callsheets', label: t('call_sheets_ready'), icon: CheckCircle }
  ];

  if (isLoading) {
    return (
      <Card className="bg-[var(--surface-1)] border-[var(--line)]">
        <CardContent className="p-6">
          <div className="animate-pulse space-y-4">
            <div className="h-4 bg-[var(--surface-2)] rounded w-1/3"></div>
            <div className="h-8 bg-[var(--surface-2)] rounded"></div>
            <div className="space-y-2">
              {[1, 2, 3, 4, 5, 6].map(i => (
                <div key={i} className="h-4 bg-[var(--surface-2)] rounded"></div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  const overallStatus = getProgressStatus(progressData.overall);

  return (
    <div className="space-y-4">
      {/* Overall Progress Card */}
      <Card className="bg-[var(--surface-1)] border-[var(--line)]">
        <CardHeader>
          <CardTitle className={cn("flex items-center gap-2 text-[var(--fg)]", isRTL ? "flex-row-reverse" : "")}>
            <TrendingUp className="w-5 h-5 text-[var(--accent)]" />
            {t('project_progress')}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <p className="text-2xl font-bold text-[var(--fg)]">{Math.round(progressData.overall)}%</p>
              <Badge className={overallStatus.color}>
                {overallStatus.text}
              </Badge>
            </div>
          </div>
          
          <Progress 
            value={progressData.overall} 
            className="h-3 bg-[var(--surface-2)]"
          />
          
          <p className="text-sm text-[var(--fg-muted)]">
            {t('progress_description')}
          </p>
        </CardContent>
      </Card>

      {/* Milestones Breakdown */}
      <Card className="bg-[var(--surface-1)] border-[var(--line)]">
        <CardHeader>
          <CardTitle className={cn("flex items-center gap-2 text-[var(--fg)]", isRTL ? "flex-row-reverse" : "")}>
            <CheckCircle className="w-5 h-5 text-[var(--accent)]" />
            {t('milestones')}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {milestoneItems.map(({ key, label, icon: Icon }) => (
              <div key={key} className={cn("flex items-center gap-3", isRTL ? "flex-row-reverse" : "")}>
                <Icon className={cn("w-5 h-5", getProgressColor(progressData.milestones[key]))} />
                <div className="flex-1">
                  <div className={cn("flex items-center justify-between mb-1", isRTL ? "flex-row-reverse" : "")}>
                    <span className="text-sm font-medium text-[var(--fg)]">{label}</span>
                    <span className="text-sm text-[var(--fg-muted)]">
                      {Math.round(progressData.milestones[key])}%
                    </span>
                  </div>
                  <Progress 
                    value={progressData.milestones[key]} 
                    className="h-2 bg-[var(--surface-2)]"
                  />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* AI Timeline Suggestions */}
      <Card className="bg-[var(--surface-1)] border-[var(--line)]">
        <CardHeader>
          <CardTitle className={cn("flex items-center gap-2 text-[var(--fg)]", isRTL ? "flex-row-reverse" : "")}>
            <Calendar className="w-5 h-5 text-[var(--accent)]" />
            {t('timeline')}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div className={cn("flex items-center gap-3 p-3 rounded-lg bg-[var(--surface-2)]", isRTL ? "flex-row-reverse" : "")}>
              <AlertTriangle className="w-5 h-5 text-yellow-600" />
              <div className={cn("flex-1", isRTL ? "text-right" : "text-left")}>
                <p className="text-sm font-medium text-[var(--fg)]">{t('ai_recommendation')}</p>
                <p className="text-xs text-[var(--fg-muted)]">
                  {progressData.overall < 50 
                    ? t('focus_on_script_completion')
                    : t('ready_for_pre_production')
                  }
                </p>
              </div>
            </div>
            
            <Button variant="outline" className="w-full bg-[var(--surface-2)] border-[var(--line)]">
              <Clock className="w-4 h-4 mr-2" />
              {t('set_deadline')}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}