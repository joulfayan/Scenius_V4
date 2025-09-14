import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Save, Loader2, Clock, Calendar } from 'lucide-react';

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

const DAYS_OF_WEEK = [
  { id: 'monday', label: 'Monday' },
  { id: 'tuesday', label: 'Tuesday' },
  { id: 'wednesday', label: 'Wednesday' },
  { id: 'thursday', label: 'Thursday' },
  { id: 'friday', label: 'Friday' },
  { id: 'saturday', label: 'Saturday' },
  { id: 'sunday', label: 'Sunday' }
];

export default function SchedulingSettings({ data, locked, onSave, onDataChange, isSaving }) {
  const [formData, setFormData] = useState({
    timezone: 'UTC',
    week_start: 'monday',
    working_days: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'],
    default_call_time: '06:00',
    default_wrap_time: '18:00',
    ...data
  });

  useEffect(() => {
    setFormData({
      timezone: 'UTC',
      week_start: 'monday', 
      working_days: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'],
      default_call_time: '06:00',
      default_wrap_time: '18:00',
      ...data
    });
  }, [data]);

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    onDataChange();
  };

  const handleWorkingDayChange = (dayId, checked) => {
    const updatedDays = checked 
      ? [...formData.working_days, dayId]
      : formData.working_days.filter(day => day !== dayId);
    handleChange('working_days', updatedDays);
  };

  const handleSave = () => {
    onSave(formData);
  };

  return (
    <div className="space-y-6">
      {/* Time Zone & Calendar */}
      <Card className="bg-[var(--surface-2)] border-[var(--line)]">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Clock className="w-5 h-5" />
            Time Zone & Calendar
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label className="text-[var(--fg)]">Default Timezone</Label>
            <Select 
              value={formData.timezone} 
              onValueChange={(value) => handleChange('timezone', value)}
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

          <div>
            <Label className="text-[var(--fg)]">Week Starts On</Label>
            <Select 
              value={formData.week_start} 
              onValueChange={(value) => handleChange('week_start', value)}
              disabled={locked}
            >
              <SelectTrigger className="bg-[var(--surface-1)] border-[var(--line)]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="sunday">Sunday</SelectItem>
                <SelectItem value="monday">Monday</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Working Days */}
      <Card className="bg-[var(--surface-2)] border-[var(--line)]">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Calendar className="w-5 h-5" />
            Working Days
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label className="text-[var(--fg)] mb-3 block">Default Working Days</Label>
            <div className="grid grid-cols-2 gap-3">
              {DAYS_OF_WEEK.map(day => (
                <div key={day.id} className="flex items-center space-x-2">
                  <Checkbox
                    id={day.id}
                    checked={formData.working_days.includes(day.id)}
                    onCheckedChange={(checked) => handleWorkingDayChange(day.id, checked)}
                    disabled={locked}
                  />
                  <Label htmlFor={day.id} className="text-[var(--fg)]">
                    {day.label}
                  </Label>
                </div>
              ))}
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
          Save Settings
        </Button>
      </div>
    </div>
  );
}