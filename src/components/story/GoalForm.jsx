import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { X } from 'lucide-react';
import { toast } from 'sonner';
import { ScriptGoal } from '@/api/entities';

export default function GoalForm({ onSave, onCancel, projectId }) {
  const [formData, setFormData] = useState({
    title: '',
    goal_type: 'page_count',
    target_value: 90,
    deadline: '',
    notes: ''
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await ScriptGoal.create({
        project_id: projectId,
        ...formData
      });
      toast.success('Goal created successfully');
      if(onSave) onSave();
    } catch (error) {
      console.error('Error creating goal:', error);
      toast.error('Failed to create goal');
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <Card className="w-full max-w-md bg-[var(--surface-1)] border-[var(--line)]">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-[var(--fg)]">Add New Goal</CardTitle>
          <Button variant="ghost" size="icon" onClick={onCancel}>
            <X className="w-4 h-4 text-[var(--fg-muted)]" />
          </Button>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label className="text-[var(--fg)]">Goal Title</Label>
              <Input
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="e.g., Complete First Draft"
                className="bg-[var(--surface-2)] border-[var(--line)] text-[var(--fg)]"
                required
              />
            </div>
            
            <div>
              <Label className="text-[var(--fg)]">Goal Type</Label>
              <Select value={formData.goal_type} onValueChange={(value) => setFormData({ ...formData, goal_type: value })}>
                <SelectTrigger className="bg-[var(--surface-2)] border-[var(--line)] text-[var(--fg)]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-[var(--surface-1)] border-[var(--line)]">
                  <SelectItem value="page_count" className="text-[var(--fg)] hover:bg-[var(--surface-2)]">Total Pages</SelectItem>
                  <SelectItem value="word_count" className="text-[var(--fg)] hover:bg-[var(--surface-2)]">Total Words</SelectItem>
                  <SelectItem value="pages_per_day" className="text-[var(--fg)] hover:bg-[var(--surface-2)]">Pages per Day</SelectItem>
                  <SelectItem value="words_per_day" className="text-[var(--fg)] hover:bg-[var(--surface-2)]">Words per Day</SelectItem>
                  <SelectItem value="total_by_date" className="text-[var(--fg)] hover:bg-[var(--surface-2)]">Complete by Date</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-[var(--fg)]">Target Value</Label>
              <Input
                type="number"
                value={formData.target_value}
                onChange={(e) => setFormData({ ...formData, target_value: parseInt(e.target.value) })}
                className="bg-[var(--surface-2)] border-[var(--line)] text-[var(--fg)]"
                required
              />
            </div>

            {['total_by_date'].includes(formData.goal_type) && <div>
              <Label className="text-[var(--fg)]">Deadline</Label>
              <Input
                type="date"
                value={formData.deadline}
                onChange={(e) => setFormData({ ...formData, deadline: e.target.value })}
                className="bg-[var(--surface-2)] border-[var(--line)] text-[var(--fg)]"
                required
              />
            </div>}

            <div className="flex gap-2 pt-4">
              <Button type="button" variant="outline" onClick={onCancel} className="flex-1 bg-[var(--surface-2)] border-[var(--line)] text-[var(--fg)] hover:bg-[var(--surface-1)]">
                Cancel
              </Button>
              <Button type="submit" className="flex-1 bg-[var(--accent)] text-white hover:opacity-90">
                Create Goal
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}