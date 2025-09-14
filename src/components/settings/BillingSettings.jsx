import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Save, Loader2, CreditCard, Users, Download } from 'lucide-react';

export default function BillingSettings({ data, locked, onSave, onDataChange, isSaving }) {
  const [formData, setFormData] = useState({
    plan: 'free',
    seats_used: 1,
    seats_limit: 5,
    billing_cycle: 'monthly',
    ...data
  });

  useEffect(() => {
    setFormData({
      plan: 'free',
      seats_used: 1,
      seats_limit: 5,
      billing_cycle: 'monthly',
      ...data
    });
  }, [data]);

  const handleSave = () => {
    onSave(formData);
  };

  const getPlanBadgeColor = (plan) => {
    switch (plan) {
      case 'free': return 'bg-gray-100 text-gray-800';
      case 'pro': return 'bg-blue-100 text-blue-800';
      case 'enterprise': return 'bg-purple-100 text-purple-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="space-y-6">
      {/* Current Plan */}
      <Card className="bg-[var(--surface-2)] border-[var(--line)]">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <CreditCard className="w-5 h-5" />
            Current Plan
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-[var(--fg)] capitalize">{formData.plan} Plan</h3>
              <p className="text-sm text-[var(--fg-muted)]">
                {formData.billing_cycle === 'monthly' ? 'Billed monthly' : 'Billed annually'}
              </p>
            </div>
            <Badge className={getPlanBadgeColor(formData.plan)}>
              {formData.plan.toUpperCase()}
            </Badge>
          </div>

          <div>
            <div className="flex items-center justify-between text-sm mb-2">
              <span className="text-[var(--fg-muted)]">Team Seats</span>
              <span className="text-[var(--fg)]">
                {formData.seats_used} / {formData.seats_limit} used
              </span>
            </div>
            <Progress 
              value={(formData.seats_used / formData.seats_limit) * 100} 
              className="h-2 bg-[var(--surface-1)]"
            />
          </div>

          <div className="pt-4 border-t border-[var(--line)]">
            <Button variant="outline" className="bg-[var(--surface-1)] border-[var(--line)]">
              Manage Subscription
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Usage & Invoices */}
      <Card className="bg-[var(--surface-2)] border-[var(--line)]">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Users className="w-5 h-5" />
            Usage & Invoices
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="text-center p-4 bg-[var(--surface-1)] rounded-lg">
              <div className="text-2xl font-bold text-[var(--fg)]">{formData.seats_used}</div>
              <div className="text-sm text-[var(--fg-muted)]">Active Users</div>
            </div>
            <div className="text-center p-4 bg-[var(--surface-1)] rounded-lg">
              <div className="text-2xl font-bold text-[var(--fg)]">$0</div>
              <div className="text-sm text-[var(--fg-muted)]">This Month</div>
            </div>
          </div>

          <div className="pt-4 border-t border-[var(--line)]">
            <Button variant="outline" className="bg-[var(--surface-1)] border-[var(--line)]">
              <Download className="w-4 h-4 mr-2" />
              Download Invoices
            </Button>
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