import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Person } from '@/api/entities';
import { useLanguage } from '@/components/language/LanguageProvider';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Loader2, Database, Search, User, Users, Building, Check } from 'lucide-react';
import { toast } from 'sonner';
import { getDepartments, getRoles } from '@/api/functions/all';
import { ScrollArea } from '@/components/ui/scroll-area';

const PersonCard = ({ person, isSelected, onSelect }) => {
  return (
    <div
      onClick={() => onSelect(person.id)}
      className={`p-3 border rounded-lg cursor-pointer flex items-center gap-4 transition-all ${isSelected ? 'bg-blue-500/10 border-blue-500' : 'bg-[var(--surface-2)] border-[var(--line)] hover:border-[var(--fg-muted)]'}`}
    >
      <div className={`w-8 h-8 rounded-full flex items-center justify-center ${isSelected ? 'bg-blue-500 text-white' : 'bg-[var(--surface-1)] text-[var(--fg-muted)]'}`}>
        {isSelected ? <Check className="w-5 h-5"/> : <User className="w-5 h-5"/>}
      </div>
      <div>
        <p className="font-semibold">{person.displayName}</p>
        <p className="text-xs text-[var(--fg-muted)]">{person.email}</p>
      </div>
    </div>
  );
};

export default function ImportPersonDialog({ onImport, onCancel, projectId }) {
  const [people, setPeople] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedIds, setSelectedIds] = useState([]);
  const [filters, setFilters] = useState({ query: '', category: 'All', departmentId: 'All' });
  const [departments, setDepartments] = useState([]);

  const { t, language } = useLanguage();

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [peopleData, { data: deptData }] = await Promise.all([
        Person.list(),
        getDepartments({ lang: language })
      ]);
      setPeople(peopleData || []);
      setDepartments(deptData || []);
    } catch (error) {
      console.error("Error loading data for import:", error);
      toast.error("Failed to load global database.");
    }
    setIsLoading(false);
  }, [language]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSelectPerson = (id) => {
    setSelectedIds(prev =>
      prev.includes(id) ? prev.filter(pId => pId !== id) : [...prev, id]
    );
  };
  
  const handleFilterChange = (key, value) => {
      setFilters(prev => ({...prev, [key]: value}));
  };
  
  const filteredPeople = useMemo(() => {
      return people.filter(p => {
          const queryMatch = filters.query ? p.displayName?.toLowerCase().includes(filters.query.toLowerCase()) || p.email?.toLowerCase().includes(filters.query.toLowerCase()) : true;
          const categoryMatch = filters.category === 'All' ? true : p.category === filters.category;
          const departmentMatch = filters.departmentId === 'All' ? true : p.department_id === filters.departmentId;
          return queryMatch && categoryMatch && departmentMatch;
      });
  }, [people, filters]);

  return (
    <Dialog open={true} onOpenChange={onCancel}>
      <DialogContent className="max-w-4xl h-[80vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><Database className="w-5 h-5"/> {t('import_from_database')}</DialogTitle>
          <DialogDescription>{t('select_people_to_import')}</DialogDescription>
        </DialogHeader>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 border-b">
          <Input placeholder={t('search_people')} value={filters.query} onChange={e => handleFilterChange('query', e.target.value)} />
          <Select value={filters.category} onValueChange={val => handleFilterChange('category', val)}>
            <SelectTrigger><SelectValue/></SelectTrigger>
            <SelectContent>
                <SelectItem value="All">{t('all_categories')}</SelectItem>
                <SelectItem value="Crew">{t('crew')}</SelectItem>
                <SelectItem value="Cast">{t('cast')}</SelectItem>
                <SelectItem value="Vendor">{t('vendors')}</SelectItem>
            </SelectContent>
          </Select>
          <Select value={filters.departmentId} onValueChange={val => handleFilterChange('departmentId', val)}>
            <SelectTrigger><SelectValue/></SelectTrigger>
            <SelectContent>
                <SelectItem value="All">{t('all_departments')}</SelectItem>
                {departments.map(d => <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        <ScrollArea className="flex-grow">
            <div className="p-4">
            {isLoading ? (
                <div className="flex items-center justify-center h-full"><Loader2 className="w-8 h-8 animate-spin"/></div>
            ) : (
                filteredPeople.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                        {filteredPeople.map(p => <PersonCard key={p.id} person={p} isSelected={selectedIds.includes(p.id)} onSelect={handleSelectPerson} />)}
                    </div>
                ) : (
                    <div className="text-center py-16"><p>{t('no_people_found')}</p></div>
                )
            )}
            </div>
        </ScrollArea>
        
        <DialogFooter className="border-t p-4">
          <Button variant="ghost" onClick={onCancel}>{t('cancel')}</Button>
          <Button onClick={() => onImport(selectedIds)} disabled={selectedIds.length === 0}>
            {t('import_selected')} ({selectedIds.length})
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}