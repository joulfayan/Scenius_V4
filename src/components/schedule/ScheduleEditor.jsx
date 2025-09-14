import React, { useState, useEffect, useCallback } from 'react';
import { Schedule, ScheduleItem } from '@/api/entities';
import { Loader2, Calendar, Plus, Trash2, Edit } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export default function ScheduleEditor({ projectId }) {
    const [schedules, setSchedules] = useState([]);
    const [activeSchedule, setActiveSchedule] = useState(null);
    const [items, setItems] = useState([]);
    const [isLoading, setIsLoading] = useState(true);

    const loadSchedules = useCallback(async () => {
        setIsLoading(true);
        try {
            const fetchedSchedules = await Schedule.filter({ project_id: projectId });
            setSchedules(fetchedSchedules);
            if (fetchedSchedules.length > 0) {
                setActiveSchedule(fetchedSchedules[0]);
            }
        } catch (error) {
            console.error("Error loading schedules:", error);
        }
        setIsLoading(false);
    }, [projectId]);

    const loadItems = useCallback(async () => {
        if (!activeSchedule) return;
        try {
            const fetchedItems = await ScheduleItem.filter({ schedule_id: activeSchedule.id }, 'start_time');
            setItems(fetchedItems);
        } catch (error) {
            console.error("Error loading schedule items:", error);
        }
    }, [activeSchedule]);
    
    useEffect(() => {
        loadSchedules();
    }, [loadSchedules]);

    useEffect(() => {
        loadItems();
    }, [loadItems]);
    
    const createSchedule = async () => {
        const title = prompt("Enter new schedule title:", "Shooting Schedule v1");
        if (title) {
            await Schedule.create({
                project_id: projectId,
                title,
                start_date: new Date().toISOString().split('T')[0],
                end_date: new Date().toISOString().split('T')[0],
            });
            loadSchedules();
        }
    };

    if (isLoading) {
        return (
            <div className="flex items-center justify-center h-64">
                <Loader2 className="w-8 h-8 animate-spin text-[var(--accent)]" />
            </div>
        );
    }
    
    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <h2 className="text-2xl font-semibold text-[var(--fg)]">Schedule</h2>
                <Button onClick={createSchedule} className="bg-[var(--accent)] text-[var(--surface-1)] hover:opacity-90">
                    <Plus className="w-4 h-4 mr-2" /> New Schedule
                </Button>
            </div>
            
            {schedules.length > 0 ? (
                <div className="bg-[var(--surface-1)] border border-[var(--line)] rounded-[var(--radii-card)] p-4">
                    <h3 className="font-bold text-lg mb-4 text-[var(--fg)]">{activeSchedule?.title || "No Schedule Selected"}</h3>
                    <div className="space-y-2">
                        {items.map(item => (
                            <div key={item.id} className="p-3 bg-[var(--surface-2)] rounded-lg text-sm text-[var(--fg-muted)]">
                                {item.title} - {new Date(item.start_time).toLocaleDateString()}
                            </div>
                        ))}
                    </div>
                </div>
            ) : (
                <div className="text-center py-16 rounded-[var(--radii-card)] bg-[var(--surface-1)] border border-[var(--line)]">
                    <Calendar className="w-16 h-16 text-[var(--fg-muted)] mx-auto mb-4" />
                    <h3 className="text-xl font-semibold text-[var(--fg)] mb-2">No Schedules Created</h3>
                    <p className="text-[var(--fg-muted)]">Create a shooting schedule to organize your production days.</p>
                </div>
            )}
        </div>
    );
}