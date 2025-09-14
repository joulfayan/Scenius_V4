import React, { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useI18n } from '@/components/i18n/I18nProvider';
import { X, Loader2 } from 'lucide-react';
import { getRoles } from '@/api/functions';

export default function PersonForm({ person, onSubmit, onCancel, projectId, departments = [] }) {
  const { t, language } = useI18n();
  const [formData, setFormData] = useState({
    category: 'Crew',
    displayName: '',
    email: '',
    phone: '',
    department_id: '',
    role_id: '',
    unionStatus: 'N/A',
    dayRate: '',
    weekRate: '',
    flatRate: '',
    currency: 'USD',
    startDate: '',
    endDate: '',
    notes: '',
    tags: [],
    status: 'Available',
    ...person
  });
  
  const [availableRoles, setAvailableRoles] = useState([]);
  const [isLoadingRoles, setIsLoadingRoles] = useState(false);

  const loadRolesForDepartment = useCallback(async (departmentId) => {
    // Stronger validation to prevent any invalid calls
    if (!departmentId || departmentId === null || departmentId === undefined || typeof departmentId !== 'string' || departmentId.trim() === '') {
      console.log('Invalid departmentId, skipping roles fetch:', departmentId);
      setAvailableRoles([]);
      setIsLoadingRoles(false);
      return;
    }
    
    setIsLoadingRoles(true);
    try {
      console.log('Loading roles for department:', departmentId);
      const rolesData = await getRoles({ departmentId: departmentId.trim(), lang: language });
      setAvailableRoles(rolesData?.data || []);
    } catch (error) {
      console.error('Error loading roles:', error);
      setAvailableRoles([]);
    } finally {
      setIsLoadingRoles(false);
    }
  }, [language]);

  // Load roles when department changes - with stronger validation
  useEffect(() => {
    // Only load roles if we have a valid department ID and the category is Crew
    if (formData.category === 'Crew' && 
        formData.department_id && 
        typeof formData.department_id === 'string' && 
        formData.department_id.trim() !== '') {
      loadRolesForDepartment(formData.department_id);
    } else {
      setAvailableRoles([]);
      setIsLoadingRoles(false);
    }
  }, [formData.department_id, formData.category, loadRolesForDepartment]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.displayName.trim()) return;
    
    const submitData = { ...formData };
    
    // Convert rates to numbers
    if (submitData.dayRate) submitData.dayRate = parseFloat(submitData.dayRate);
    if (submitData.weekRate) submitData.weekRate = parseFloat(submitData.weekRate);
    if (submitData.flatRate) submitData.flatRate = parseFloat(submitData.flatRate);
    
    onSubmit(submitData);
  };

  const handleChange = (field, value) => {
    setFormData(prev => ({ 
      ...prev, 
      [field]: value,
      // Clear role when category changes to non-Crew
      ...(field === 'category' && value !== 'Crew' ? { department_id: '', role_id: '' } : {}),
      // Clear role when department changes
      ...(field === 'department_id' ? { role_id: '' } : {})
    }));
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 rounded-[var(--radii-card)] bg-[var(--surface-1)] border border-[var(--line)] shadow-[var(--shadow-card)]">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-semibold text-[var(--fg)]">
            {person ? t('edit_person') : t('add_person')}
          </h3>
          <button onClick={onCancel} className="p-2 rounded-lg text-[var(--fg-muted)] hover:text-[var(--fg)] hover:bg-[var(--surface-2)]">
            <X className="w-5 h-5" />
          </button>
        </div>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label className="text-[var(--fg)]">{t('category')}</Label>
              <Select value={formData.category} onValueChange={(value) => handleChange('category', value)}>
                <SelectTrigger className="bg-[var(--surface-2)] border-[var(--line)] text-[var(--fg)]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Cast">{t('cast')}</SelectItem>
                  <SelectItem value="Crew">{t('crew')}</SelectItem>
                  <SelectItem value="Vendor">{t('vendors')}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-[var(--fg)]">{t('name')} *</Label>
              <Input
                value={formData.displayName}
                onChange={(e) => handleChange('displayName', e.target.value)}
                placeholder={t('enter_full_name')}
                className="bg-[var(--surface-2)] border-[var(--line)] text-[var(--fg)]"
                required
              />
            </div>

            {formData.category === 'Crew' && (
              <>
                <div>
                  <Label className="text-[var(--fg)]">{t('department')}</Label>
                  <Select 
                    value={formData.department_id || ''} 
                    onValueChange={(value) => handleChange('department_id', value)}
                  >
                    <SelectTrigger className="bg-[var(--surface-2)] border-[var(--line)] text-[var(--fg)]">
                      <SelectValue placeholder={t('select_department')} />
                    </SelectTrigger>
                    <SelectContent>
                      {departments.map((dept) => (
                        <SelectItem key={dept.id} value={dept.id}>
                          {dept.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label className="text-[var(--fg)]">{t('role')}</Label>
                  <Select 
                    value={formData.role_id || ''} 
                    onValueChange={(value) => handleChange('role_id', value)}
                    disabled={!formData.department_id || isLoadingRoles}
                  >
                    <SelectTrigger className="bg-[var(--surface-2)] border-[var(--line)] text-[var(--fg)]">
                      <div className="flex items-center">
                        {isLoadingRoles && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                        <SelectValue placeholder={
                          isLoadingRoles ? t('loading_roles') : 
                          !formData.department_id ? t('select_department_first') : 
                          t('select_role')
                        } />
                      </div>
                    </SelectTrigger>
                    <SelectContent>
                      {availableRoles.map((role) => (
                        <SelectItem key={role.id} value={role.id}>
                          {role.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </>
            )}

            <div>
              <Label className="text-[var(--fg)]">{t('email')}</Label>
              <Input
                type="email"
                value={formData.email}
                onChange={(e) => handleChange('email', e.target.value)}
                placeholder={t('enter_email')}
                className="bg-[var(--surface-2)] border-[var(--line)] text-[var(--fg)]"
              />
            </div>

            <div>
              <Label className="text-[var(--fg)]">{t('phone')}</Label>
              <Input
                value={formData.phone}
                onChange={(e) => handleChange('phone', e.target.value)}
                placeholder={t('enter_phone')}
                className="bg-[var(--surface-2)] border-[var(--line)] text-[var(--fg)]"
              />
            </div>

            <div>
              <Label className="text-[var(--fg)]">{t('union_status')}</Label>
              <Select value={formData.unionStatus} onValueChange={(value) => handleChange('unionStatus', value)}>
                <SelectTrigger className="bg-[var(--surface-2)] border-[var(--line)] text-[var(--fg)]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Union">{t('union')}</SelectItem>
                  <SelectItem value="Non-Union">{t('non_union')}</SelectItem>
                  <SelectItem value="N/A">{t('not_applicable')}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-[var(--fg)]">{t('status')}</Label>
              <Select value={formData.status} onValueChange={(value) => handleChange('status', value)}>
                <SelectTrigger className="bg-[var(--surface-2)] border-[var(--line)] text-[var(--fg)]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Available">{t('available')}</SelectItem>
                  <SelectItem value="Booked">{t('booked')}</SelectItem>
                  <SelectItem value="On Hold">{t('on_hold')}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <Label className="text-[var(--fg)]">{t('day_rate')} ({formData.currency})</Label>
              <Input
                type="number"
                step="0.01"
                value={formData.dayRate}
                onChange={(e) => handleChange('dayRate', e.target.value)}
                placeholder="0.00"
                className="bg-[var(--surface-2)] border-[var(--line)] text-[var(--fg)]"
              />
            </div>
            <div>
              <Label className="text-[var(--fg)]">{t('week_rate')} ({formData.currency})</Label>
              <Input
                type="number"
                step="0.01"
                value={formData.weekRate}
                onChange={(e) => handleChange('weekRate', e.target.value)}
                placeholder="0.00"
                className="bg-[var(--surface-2)] border-[var(--line)] text-[var(--fg)]"
              />
            </div>
            <div>
              <Label className="text-[var(--fg)]">{t('flat_rate')} ({formData.currency})</Label>
              <Input
                type="number"
                step="0.01"
                value={formData.flatRate}
                onChange={(e) => handleChange('flatRate', e.target.value)}
                placeholder="0.00"
                className="bg-[var(--surface-2)] border-[var(--line)] text-[var(--fg)]"
              />
            </div>
          </div>

          <div>
            <Label className="text-[var(--fg)]">{t('notes')}</Label>
            <Textarea
              value={formData.notes}
              onChange={(e) => handleChange('notes', e.target.value)}
              placeholder={t('additional_notes')}
              className="bg-[var(--surface-2)] border-[var(--line)] text-[var(--fg)]"
              rows={3}
            />
          </div>
          
          <div className="flex gap-3 pt-4">
            <Button type="button" variant="outline" onClick={onCancel} className="flex-1 bg-[var(--surface-2)] border-[var(--line)] text-[var(--fg)] hover:bg-[var(--surface-1)]">
              {t('cancel')}
            </Button>
            <Button type="submit" className="flex-1 bg-[var(--accent)] text-white hover:opacity-90">
              {person ? t('update_person') : t('add_person')}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}