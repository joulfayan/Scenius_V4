
import React, { useState, useEffect, useCallback } from 'react';
import { Project, ScriptRevision, ScriptGoal, ScriptInsight, BreakdownElement } from '@/api/entities';
import { computeScriptInsights } from '@/api/functions';
import { InvokeLLM } from '@/api/integrations';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import {
    BarChart2, Clock, Users, MessageSquare, FileText, Eye, Plus, Target, Goal, X, RefreshCw,
    Layers, MapPin, Sun, Moon, Sparkles, TrendingUp, AlertTriangle, CheckCircle, Lightbulb,
    Edit, ArrowRight, Scissors, Brain, Zap
} from 'lucide-react';
import { PieChart, Pie, Cell, BarChart, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer, Bar, LineChart, Line } from 'recharts';
import GoalForm from './GoalForm';
import { useLanguage } from '@/components/language/LanguageProvider';
import { cn } from '@/lib/utils';

const COLORS = ['#60A64B', '#7C4DFF', '#A8B0BA', '#E9B200', '#E05252'];

const MetricCard = ({ title, value, subtitle, icon: Icon, color = 'var(--accent)', trend, onClick }) => (
    <Card className={cn("bg-[var(--surface-1)] border-[var(--line)] shadow-[var(--shadow-card)] hover:shadow-lg transition-all cursor-pointer", onClick && "hover:bg-[var(--surface-2)]")} onClick={onClick}>
        <CardContent className="p-6">
            <div className="flex items-center justify-between">
                <div className="flex-1">
                    <p className="text-sm font-medium text-[var(--fg-muted)]">{title}</p>
                    <div className="flex items-baseline gap-2">
                        <p className="text-3xl font-bold text-[var(--fg)]">{value}</p>
                        {trend && (
                            <div className={cn("flex items-center text-xs", trend > 0 ? "text-green-600" : "text-red-600")}>
                                <TrendingUp className={cn("w-3 h-3 mr-1", trend < 0 && "rotate-180")} />
                                {Math.abs(trend)}%
                            </div>
                        )}
                    </div>
                    {subtitle && <p className="text-xs text-[var(--fg-muted)] mt-1">{subtitle}</p>}
                </div>
                <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ backgroundColor: color + '20', color: color }}>
                    <Icon className="w-6 h-6" />
                </div>
            </div>
        </CardContent>
    </Card>
);

const AIInsightCard = ({ insight, onDismiss }) => {
    const getInsightIcon = (type) => {
        switch(type) {
            case 'warning': return AlertTriangle;
            case 'suggestion': return Lightbulb;
            case 'success': return CheckCircle;
            default: return Brain;
        }
    };

    const getInsightColor = (type) => {
        switch(type) {
            case 'warning': return 'border-yellow-400 bg-yellow-50';
            case 'suggestion': return 'border-blue-400 bg-blue-50';
            case 'success': return 'border-green-400 bg-green-50';
            default: return 'border-purple-400 bg-purple-50';
        }
    };

    const Icon = getInsightIcon(insight.type);

    return (
        <Card className={cn("border-2", getInsightColor(insight.type))}>
            <CardContent className="p-4">
                <div className="flex items-start justify-between">
                    <div className="flex items-start gap-3">
                        <Icon className="w-5 h-5 mt-0.5 text-current" />
                        <div>
                            <h4 className="font-semibold text-sm mb-1">{insight.title}</h4>
                            <p className="text-sm text-[var(--fg-muted)]">{insight.description}</p>
                            {insight.action && (
                                <Button size="sm" className="mt-2 h-7" onClick={insight.action.handler}>
                                    {insight.action.label}
                                    <ArrowRight className="w-3 h-3 ml-1" />
                                </Button>
                            )}
                        </div>
                    </div>
                    {onDismiss && (
                        <Button variant="ghost" size="icon" onClick={onDismiss} className="w-6 h-6 hover:bg-white/50">
                            <X className="w-3 h-3" />
                        </Button>
                    )}
                </div>
            </CardContent>
        </Card>
    );
};

export default function ScriptAnalytics({ projectId }) {
    const [project, setProject] = useState(null);
    const [latestRevision, setLatestRevision] = useState(null);
    const [insights, setInsights] = useState(null);
    const [goals, setGoals] = useState([]);
    const [breakdownElements, setBreakdownElements] = useState([]);
    const [aiInsights, setAiInsights] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isCalculating, setIsCalculating] = useState(false);
    const [isGeneratingAI, setIsGeneratingAI] = useState(false);
    const [showGoalForm, setShowGoalForm] = useState(false);
    const { t, isRTL } = useLanguage();

    const handleCalculateInsights = useCallback(async (revision) => {
        if (!revision || !revision.content) {
            toast.info("No script content to analyze.");
            return;
        }
        setIsCalculating(true);
        try {
            const { data: newInsights } = await computeScriptInsights({
                projectId,
                script_revision_id: revision.id,
                content: revision.content
            });
            setInsights(newInsights);
            toast.success("Insights updated successfully!");
        } catch (error) {
            console.error("Error calculating insights:", error);
            toast.error("Failed to calculate insights.");
        }
        setIsCalculating(false);
    }, [projectId]);

    const generateAIInsights = useCallback(async () => {
        if (!insights || !latestRevision) return;

        setIsGeneratingAI(true);
        try {
            const prompt = `You are a professional script analyst. Analyze this screenplay data and provide actionable insights:

Script Stats:
- ${insights.totals.pages} pages, ${insights.totals.words} words
- ${insights.pacing.scene_count} scenes (avg ${insights.pacing.avg_scene_words} words per scene)
- Character distribution: ${insights.characters.slice(0, 3).map(c => `${c.name} (${c.share_pct}%)`).join(', ')}
- ${insights.locations.int_count} interior / ${insights.locations.ext_count} exterior scenes
- ${insights.locations.day_count} day / ${insights.locations.night_count} night scenes

Provide 3-5 specific insights about:
1. Pacing and structure
2. Character development balance
3. Scene variety and visual storytelling
4. Potential production challenges
5. Genre conventions adherence

Format as JSON with: {insights: [{type: "warning/suggestion/success", title: "...", description: "...", priority: 1-10}]}`;

            const result = await InvokeLLM({
                prompt,
                response_json_schema: {
                    type: "object",
                    properties: {
                        insights: {
                            type: "array",
                            items: {
                                type: "object",
                                properties: {
                                    type: { type: "string" },
                                    title: { type: "string" },
                                    description: { type: "string" },
                                    priority: { type: "number" }
                                }
                            }
                        }
                    }
                }
            });

            if (result?.insights) {
                setAiInsights(result.insights.sort((a, b) => (b.priority || 0) - (a.priority || 0)));
                toast.success("AI insights generated!");
            }
        } catch (error) {
            console.error("Error generating AI insights:", error);
            toast.error("Failed to generate AI insights.");
        }
        setIsGeneratingAI(false);
    }, [insights, latestRevision]);

    const loadData = useCallback(async () => {
        setIsLoading(true);
        try {
            const [proj, revisions, fetchedGoals, elements] = await Promise.all([
                Project.get(projectId),
                ScriptRevision.filter({ project_id: projectId }, '-created_date', 1),
                ScriptGoal.filter({ project_id: projectId }, '-created_date'),
                BreakdownElement.filter({ project_id: projectId })
            ]);

            setProject(proj);
            setGoals(fetchedGoals);
            setBreakdownElements(elements);

            if (revisions && revisions.length > 0) {
                const latestRev = revisions[0];
                setLatestRevision(latestRev);
                const insightRecords = await ScriptInsight.filter({ script_revision_id: latestRev.id }, '-created_date', 1);
                if (insightRecords.length > 0) {
                    setInsights(insightRecords[0]);
                } else {
                    handleCalculateInsights(latestRev);
                }
            } else {
                setInsights(null);
            }
        } catch (error) {
            console.error('Error loading analytics data:', error);
            toast.error("Failed to load analytics data.");
        }
        setIsLoading(false);
    }, [projectId, handleCalculateInsights]);

    useEffect(() => {
        loadData();
    }, [loadData]);

    const handleSaveGoal = async (formData) => {
        try {
            const newGoal = await ScriptGoal.create({ ...formData, project_id: projectId });
            setGoals(prevGoals => [...prevGoals, newGoal]);
            toast.success("Goal added successfully!");
            setShowGoalForm(false);
        } catch (error) {
            console.error("Error saving goal:", error);
            toast.error("Failed to save goal.");
        }
    };

    const navigateToScript = () => {
        window.location.href = createPageUrl(`Project?id=${projectId}&view=script`);
    };

    const navigateToBreakdown = () => {
        window.location.href = createPageUrl(`Project?id=${projectId}&view=breakdowns`);
    };

    if (isLoading) return (
        <div className="flex items-center justify-center h-full">
            <div className="text-center">
                <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-4 text-[var(--accent)]" />
                <p className="text-[var(--fg-muted)]">Analyzing script...</p>
            </div>
        </div>
    );

    if (!insights) {
        return (
            <div className="p-6">
                <div className="text-center py-16 rounded-[var(--radii-card)] bg-[var(--surface-1)] border border-[var(--line)]">
                    <FileText className="w-16 h-16 text-[var(--fg-muted)] mx-auto mb-4" />
                    <h3 className="text-xl font-semibold text-[var(--fg)] mb-2">No Script Content</h3>
                    <p className="text-[var(--fg-muted)] mb-4">Write your script to see detailed analytics and AI insights.</p>
                    <Button onClick={navigateToScript} className="bg-[var(--accent)] text-white">
                        <Edit className="w-4 h-4 mr-2" />
                        Open Script Editor
                    </Button>
                </div>
            </div>
        );
    }

    const balanceData = [
        { name: 'Action', value: insights.balance.action_pct },
        { name: 'Dialogue', value: insights.balance.dialogue_pct },
        { name: 'Other', value: insights.balance.other_pct },
    ];

    const sceneTypeData = [
        { name: 'Interior', count: insights.locations.int_count },
        { name: 'Exterior', count: insights.locations.ext_count }
    ];

    const timeOfDayData = [
        { name: 'Day', count: insights.locations.day_count },
        { name: 'Night', count: insights.locations.night_count }
    ];

    return (
        <div className="space-y-6 p-6 max-w-7xl mx-auto">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-3xl font-bold text-[var(--fg)]">Script Analytics</h2>
                    <p className="text-sm text-[var(--fg-muted)] mt-1">
                        AI-powered insights for "{project?.title}" • Last updated: {new Date(insights.created_date).toLocaleString()}
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <Button onClick={navigateToScript} variant="outline" className="bg-[var(--surface-2)] border-[var(--line)] text-[var(--fg)]">
                        <Edit className="w-4 h-4 mr-2" />
                        Edit Script
                    </Button>
                    <Button onClick={navigateToBreakdown} variant="outline" className="bg-[var(--surface-2)] border-[var(--line)] text-[var(--fg)]">
                        <Scissors className="w-4 h-4 mr-2" />
                        Breakdown
                    </Button>
                    <Button onClick={generateAIInsights} disabled={isGeneratingAI} className="bg-[var(--accent-2)] text-white">
                        {isGeneratingAI ? <RefreshCw className="w-4 h-4 mr-2 animate-spin" /> : <Sparkles className="w-4 h-4 mr-2" />}
                        AI Insights
                    </Button>
                    <Button onClick={() => setShowGoalForm(true)} className="bg-[var(--accent)] text-white">
                        <Plus className="w-4 h-4 mr-2" />
                        Add Goal
                    </Button>
                    <Button onClick={() => handleCalculateInsights(latestRevision)} disabled={isCalculating} variant="outline" className="bg-[var(--surface-2)] border-[var(--line)] text-[var(--fg)]">
                        {isCalculating ? <RefreshCw className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                    </Button>
                </div>
            </div>

            {/* AI Insights */}
            {aiInsights.length > 0 && (
                <div className="space-y-4">
                    <div className="flex items-center gap-2">
                        <Brain className="w-5 h-5 text-[var(--accent-2)]" />
                        <h3 className="text-lg font-semibold text-[var(--fg)]">AI Insights</h3>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {aiInsights.map((insight, index) => (
                            <AIInsightCard
                                key={index}
                                insight={insight}
                                onDismiss={() => setAiInsights(prev => prev.filter((_, i) => i !== index))}
                            />
                        ))}
                    </div>
                </div>
            )}

            {/* KPI Metrics */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <MetricCard title="Script Pages" value={insights.totals.pages} subtitle={`~${insights.totals.est_minutes} minutes`} icon={Layers} onClick={navigateToScript} />
                <MetricCard title="Total Words" value={insights.totals.words.toLocaleString()} subtitle="Industry standard" icon={FileText} />
                <MetricCard title="Scenes" value={insights.pacing.scene_count} subtitle={`${insights.pacing.avg_scene_words} avg words/scene`} icon={BarChart2} />
                <MetricCard title="Elements" value={breakdownElements.length} subtitle="Breakdown items" icon={Scissors} onClick={navigateToBreakdown} />
            </div>

            {/* Charts Row */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Content Balance */}
                <Card className="bg-[var(--surface-1)] border-[var(--line)] shadow-[var(--shadow-card)]">
                    <CardHeader>
                        <CardTitle className="text-[var(--fg)] flex items-center gap-2">
                            <MessageSquare className="w-5 h-5" />
                            Content Balance
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <ResponsiveContainer width="100%" height={200}>
                            <PieChart>
                                <Pie data={balanceData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} fill="#8884d8" label>
                                    {balanceData.map((entry, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
                                </Pie>
                                <Tooltip contentStyle={{ backgroundColor: 'var(--surface-2)', border: '1px solid var(--line)', borderRadius: '8px' }} />
                                <Legend />
                            </PieChart>
                        </ResponsiveContainer>
                    </CardContent>
                </Card>

                {/* Scene Types */}
                <Card className="bg-[var(--surface-1)] border-[var(--line)] shadow-[var(--shadow-card)]">
                    <CardHeader>
                        <CardTitle className="text-[var(--fg)] flex items-center gap-2">
                            <MapPin className="w-5 h-5" />
                            Scene Types
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <ResponsiveContainer width="100%" height={200}>
                            <BarChart data={sceneTypeData}>
                                <XAxis dataKey="name" />
                                <YAxis />
                                <Tooltip contentStyle={{ backgroundColor: 'var(--surface-2)', border: '1px solid var(--line)', borderRadius: '8px' }} />
                                <Bar dataKey="count" fill={COLORS[0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </CardContent>
                </Card>

                {/* Time of Day */}
                <Card className="bg-[var(--surface-1)] border-[var(--line)] shadow-[var(--shadow-card)]">
                    <CardHeader>
                        <CardTitle className="text-[var(--fg)] flex items-center gap-2">
                            <Clock className="w-5 h-5" />
                            Time Distribution
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <ResponsiveContainer width="100%" height={200}>
                            <BarChart data={timeOfDayData}>
                                <XAxis dataKey="name" />
                                <YAxis />
                                <Tooltip contentStyle={{ backgroundColor: 'var(--surface-2)', border: '1px solid var(--line)', borderRadius: '8px' }} />
                                <Bar dataKey="count" fill={COLORS[1]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </CardContent>
                </Card>
            </div>

            {/* Character Analysis & Goals Row */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Character Share */}
                <Card className="bg-[var(--surface-1)] border-[var(--line)] shadow-[var(--shadow-card)]">
                    <CardHeader>
                        <CardTitle className="text-[var(--fg)] flex items-center gap-2">
                            <Users className="w-5 h-5" />
                            Character Distribution
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-4">
                            {insights.characters.slice(0, 8).map((char, index) => (
                                <div key={char.name}>
                                    <div className="flex justify-between mb-2 text-sm">
                                        <span className="font-medium text-[var(--fg)]">{char.name}</span>
                                        <span className="text-[var(--fg-muted)]">{char.share_pct}% ({char.words} words)</span>
                                    </div>
                                    <Progress value={char.share_pct} className="h-2" style={{ '--progress-background': COLORS[index % COLORS.length] }} />
                                </div>
                            ))}
                        </div>
                    </CardContent>
                </Card>

                {/* Goals */}
                <Card className="bg-[var(--surface-1)] border-[var(--line)] shadow-[var(--shadow-card)]">
                    <CardHeader>
                        <CardTitle className="text-[var(--fg)] flex items-center gap-2">
                            <Target className="w-5 h-5" />
                            Writing Goals
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        {goals.length === 0 ? (
                            <div className="text-center py-8">
                                <Goal className="w-12 h-12 text-[var(--fg-muted)] mx-auto mb-2" />
                                <p className="text-[var(--fg-muted)]">No goals set yet</p>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {goals.map(goal => (
                                    <div key={goal.id} className="p-3 border border-[var(--line)] rounded-lg bg-[var(--surface-2)]">
                                        <div className="flex items-start justify-between">
                                            <div className="flex-1">
                                                <h4 className="font-medium text-[var(--fg)]">{goal.title}</h4>
                                                <p className="text-xs text-[var(--fg-muted)] mt-1">{goal.goal_type}: {goal.target_value}</p>
                                                {goal.current_value && (
                                                    <Progress value={(goal.current_value / goal.target_value) * 100} className="h-2 mt-2" />
                                                )}
                                            </div>
                                            <Badge variant="outline" className="text-[var(--fg-muted)] border-[var(--line)]">{goal.status}</Badge>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>

            {/* Breakdown Connection */}
            {breakdownElements.length > 0 && (
                <Card className="bg-[var(--surface-1)] border-[var(--line)] shadow-[var(--shadow-card)]">
                    <CardHeader>
                        <CardTitle className="text-[var(--fg)] flex items-center gap-2">
                            <Scissors className="w-5 h-5" />
                            Breakdown Elements ({breakdownElements.length})
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                            {Object.entries(
                                breakdownElements.reduce((acc, el) => {
                                    acc[el.element_type] = (acc[el.element_type] || 0) + 1;
                                    return acc;
                                }, {})
                            ).map(([type, count]) => (
                                <div key={type} className="text-center p-3 border border-[var(--line)] rounded-lg">
                                    <p className="font-bold text-lg text-[var(--fg)]">{count}</p>
                                    <p className="text-xs text-[var(--fg-muted)] capitalize">{type.replace('_', ' ')}</p>
                                </div>
                            ))}
                        </div>
                        <div className="mt-4 text-center">
                            <Button onClick={navigateToBreakdown} variant="outline" className="bg-[var(--surface-2)] border-[var(--line)] text-[var(--fg)]">
                                <Scissors className="w-4 h-4 mr-2" />
                                View Full Breakdown
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            )}

            {/* Goal Form Dialog */}
            {showGoalForm && (
                <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
                    <div className="bg-[var(--surface-1)] p-6 rounded-2xl w-96 max-h-[80vh] overflow-y-auto border border-[var(--line)] shadow-[var(--shadow-2)]">
                        <GoalForm
                            onSave={handleSaveGoal}
                            onCancel={() => setShowGoalForm(false)}
                            projectId={projectId}
                        />
                    </div>
                </div>
            )}
        </div>
    );
}
