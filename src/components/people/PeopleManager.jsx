
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Person, ProjectPerson } from '@/api/entities';
import { useI18n } from '@/components/i18n/I18nProvider';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Loader2, Plus, Users, User, Tv, Building, MoreHorizontal, Edit, Trash2, Database, UploadCloud } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import PersonForm from './PersonForm';
import ImportPersonDialog from './ImportPersonDialog';
import { getDepartments } from '@/api/functions';
import { getRoles } from '@/api/functions';

const PersonCard = ({ person, onEdit, onDelete, onPromote, departments, roles }) => {
  const { t, isRTL } = useI18n();
  const isLinked = !!person.person_id;

  // Get department and role names
  const department = departments.find(d => d.id === person.department_id);
  const role = roles.find(r => r.id === person.role_id);
  
  const displayRole = role?.name || person.roleName || person.category;
  const displayDepartment = department?.name || '';

  return (
    <div className="bg-[var(--surface-1)] border border-[var(--line)] rounded-xl p-4 shadow-[var(--shadow-card)] group">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-full bg-[var(--surface-2)] flex items-center justify-center">
            <Users className="w-6 h-6 text-[var(--fg-muted)]"/>
          </div>
          <div>
            <h4 className="font-bold text-[var(--fg)]">{person.displayName}</h4>
            <div className="text-sm text-[var(--fg-muted)]">
              {displayRole}
              {displayDepartment && ` • ${displayDepartment}`}
            </div>
          </div>
        </div>
        <div className="relative">
          <MoreHorizontal 
            className="w-5 h-5 text-[var(--fg-muted)] cursor-pointer" 
            onClick={(e) => { 
              // Close other open menus if any
              document.querySelectorAll('.person-card-menu').forEach(menu => {
                if (menu !== e.currentTarget.nextElementSibling && !menu.classList.contains('hidden')) {
                  menu.classList.add('hidden');
                }
              });
              e.currentTarget.nextElementSibling.classList.toggle('hidden');
            }} 
          />
          <div className="person-card-menu absolute right-0 mt-2 w-48 bg-[var(--surface-1)] border border-[var(--line)] rounded-lg shadow-lg z-10 hidden">
            <button 
              onClick={() => onEdit(person)} 
              className="block w-full text-left px-4 py-2 text-sm text-[var(--fg)] hover:bg-[var(--surface-2)] flex items-center gap-2"
            >
              <Edit className="w-4 h-4"/>{t('edit')}
            </button>
            <button 
              onClick={() => onDelete(person.id)} 
              className="block w-full text-left px-4 py-2 text-sm text-red-500 hover:bg-red-500/10 flex items-center gap-2"
            >
              <Trash2 className="w-4 h-4"/>{t('delete')}
            </button>
            {!isLinked && (
              <button 
                onClick={() => onPromote(person)} 
                className="block w-full text-left px-4 py-2 text-sm text-blue-500 hover:bg-blue-500/10 flex items-center gap-2"
              >
                <UploadCloud className="w-4 h-4"/>{t('promote_to_db')}
              </button>
            )}
          </div>
        </div>
      </div>
      <div className="mt-4 flex items-center justify-between text-xs text-[var(--fg-muted)]">
        <span>{person.email}</span>
        {isLinked && <Badge variant="outline" className="text-blue-500 border-blue-500/50">{t('global_record')}</Badge>}
      </div>
    </div>
  );
};

export default function PeopleManager({ projectId }) {
  const [activeCategory, setActiveCategory] = useState('Crew');
  const [people, setPeople] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [roles, setRoles] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false); // New state from outline
  const [showForm, setShowForm] = useState(false); // Renamed from isFormOpen to showForm
  const [showImportDialog, setShowImportDialog] = useState(false);
  const [editingPerson, setEditingPerson] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  
  const { t, language } = useI18n();

  const loadPeople = useCallback(async () => {
    setIsLoading(true); // Keep local loading true, will be set false by useEffect
    try {
      const pPeople = await ProjectPerson.filter({ project_id: projectId });
      const linkedPersonIds = pPeople.map(pp => pp.person_id).filter(Boolean);
      
      let globalPeopleData = {};
      if (linkedPersonIds.length > 0) {
        const globalPeople = await Person.filter({ id: { $in: linkedPersonIds } });
        globalPeopleData = globalPeople.reduce((acc, p) => ({...acc, [p.id]: p}), {});
      }

      const combined = pPeople.map(pp => {
        if (pp.person_id) {
          const globalData = globalPeopleData[pp.person_id];
          return { ...globalData, ...pp, displayName: globalData?.displayName || pp.displayName };
        }
        return pp;
      });
      
      setPeople(combined);
    } catch (error) {
      console.error('Error loading people:', error);
      toast.error('Failed to load cast & crew.');
    } finally {
        // Will be handled by the main useEffect's final setIsLoading(false)
    }
  }, [projectId]);

  const loadDepartmentsAndRoles = useCallback(async () => {
    try {
      // 1. Fetch all departments first
      const deptResponse = await getDepartments({ lang: language });
      const fetchedDepartments = deptResponse.data; // Assuming getDepartments returns { data: [...] }

      if (!fetchedDepartments || !Array.isArray(fetchedDepartments)) {
        throw new Error('Failed to fetch departments or invalid format');
      }
      setDepartments(fetchedDepartments);

      // 2. Create promises to fetch roles for EACH valid department
      const rolePromises = fetchedDepartments
        .filter(dept => dept && dept.id) // Ensure department and its ID are valid
        .map(dept => 
          getRoles({ departmentId: dept.id, lang: language })
            .then(roleResponse => {
              if (roleResponse.data && Array.isArray(roleResponse.data)) { // Assuming getRoles returns { data: [...] }
                // Return roles with departmentId attached for easy lookup
                return roleResponse.data.map(role => ({ ...role, departmentId: dept.id }));
              }
              return []; // Return empty array if a specific role fetch fails
            })
            .catch(error => {
              console.warn(`Could not load roles for department ${dept.name} (${dept.id}):`, error); // Using dept.name for warning
              return []; // Gracefully handle individual failures
            })
        );

      // 3. Wait for all role fetches to complete
      const allRolesArrays = await Promise.all(rolePromises);
      
      // 4. Flatten the array of arrays into a single list of roles
      setRoles(allRolesArrays.flat());

    } catch (error) {
      console.error('Error loading departments and roles:', error);
      toast.error('Error loading departments and roles: ' + (error.message || 'Request failed'));
    }
  }, [language]);

  useEffect(() => {
    const initialize = async () => {
      setIsLoading(true);
      try {
        await Promise.all([
          loadPeople(),
          loadDepartmentsAndRoles()
        ]);
      } catch (error) {
        console.error("Initialization failed:", error);
        toast.error("Failed to load initial data.");
      } finally {
        setIsLoading(false);
      }
    };
    initialize();
  }, [loadPeople, loadDepartmentsAndRoles]);

  const handleOpenForm = (person = null) => {
    setEditingPerson(person);
    setShowForm(true); // Updated to setShowForm
  };
  
  const handleSavePerson = async (formData) => {
    setIsSaving(true); // Set saving state
    try {
      if (editingPerson) {
        await ProjectPerson.update(editingPerson.id, formData);
        toast.success(t('person_updated'));
      } else {
        await ProjectPerson.create({ ...formData, project_id: projectId });
        toast.success(t('person_added'));
      }
      setShowForm(false); // Updated to setShowForm
      setEditingPerson(null);
      loadPeople();
    } catch (error) {
      console.error('Error saving person:', error);
      toast.error('Failed to save person.');
    } finally {
      setIsSaving(false); // Reset saving state
    }
  };

  const handleDeletePerson = async (projectPersonId) => {
    if (window.confirm(t('confirm_delete_person'))) {
      try {
        await ProjectPerson.delete(projectPersonId);
        toast.success(t('person_deleted'));
        loadPeople();
      } catch (error) {
        console.error('Error deleting person:', error);
        toast.error('Failed to delete person.');
      }
    }
  };
  
  const handlePromotePerson = async (projectPerson) => {
      try {
        const { id, project_id, ...globalData } = projectPerson;
        const newGlobalPerson = await Person.create(globalData);
        
        await ProjectPerson.update(projectPerson.id, { person_id: newGlobalPerson.id });
        
        toast.success(`${projectPerson.displayName} promoted to global database.`);
        loadPeople();
      } catch (error) {
          console.error("Error promoting person:", error);
          toast.error("Failed to promote person.");
      }
  };
  
  const handleImport = async (selectedIds) => {
    try {
        const peopleToImport = await Person.filter({ id: { $in: selectedIds } });
        const existingProjectPersonLinks = people.map(p => p.person_id);
        
        const newProjectPeople = peopleToImport
            .filter(p => !existingProjectPersonLinks.includes(p.id))
            .map(p => ({
                project_id: projectId,
                person_id: p.id,
                category: p.category,
                displayName: p.displayName,
                email: p.email,
                phone: p.phone,
                department_id: p.department_id,
                role_id: p.role_id,
            }));

        if (newProjectPeople.length > 0) {
            await ProjectPerson.bulkCreate(newProjectPeople);
        }
        
        toast.success(`${newProjectPeople.length} people imported successfully.`);
        setShowImportDialog(false);
        loadPeople();
    } catch(error) {
        console.error('Error importing people:', error);
        toast.error('Failed to import people.');
    }
  };

  const handleRoleChange = useCallback(async (personId, newRoleId) => {
    if (!newRoleId) return;
    
    try {
      const role = roles.find(r => r.id === newRoleId);
      if (!role || !role.departmentId) {
        toast.error(t("could_not_find_department_for_role")); // Updated error message
        return;
      }

      await ProjectPerson.update(personId, {
        role_id: newRoleId,
        department_id: role.departmentId
      });
      
      loadPeople();
      toast.success(t('role_updated_successfully'));
    } catch (error) {
      console.error('Error updating role:', error);
      toast.error(t('failed_to_update_role'));
    }
  }, [roles, loadPeople, t]);

  const filteredPeople = useMemo(() => {
    return people.filter(p =>
        p.category === activeCategory &&
        (p.displayName?.toLowerCase().includes(searchTerm.toLowerCase()) || 
         p.email?.toLowerCase().includes(searchTerm.toLowerCase()))
    );
  }, [people, activeCategory, searchTerm]);

  return (
    <div className="h-full flex flex-col p-6 bg-[var(--bg)]">
      {showForm && ( // Updated to showForm
        <PersonForm 
          person={editingPerson} 
          onSubmit={handleSavePerson} 
          onCancel={() => setShowForm(false)} // Updated to setShowForm
          projectId={projectId} 
          departments={departments} 
          isSaving={isSaving} // Pass isSaving state
          // Corrected: Do not pass roles. PersonForm handles fetching them internally based on department.
        />
      )}
      {showImportDialog && <ImportPersonDialog onImport={handleImport} onCancel={() => setShowImportDialog(false)} projectId={projectId} />}
      
      <div className="flex flex-col sm:flex-row items-center justify-between mb-6 gap-4">
        <div>
          <h2 className="text-2xl font-bold text-[var(--fg)]">{t('cast_crew')}</h2>
          <p className="text-sm text-[var(--fg-muted)]">{t('manage_project_people')}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setShowImportDialog(true)}>
            <Database className="w-4 h-4 mr-2"/>{t('import_from_database')}
          </Button>
          <Button onClick={() => handleOpenForm(null)}>
            <Plus className="w-4 h-4 mr-2"/>{t('add_person')}
          </Button>
        </div>
      </div>
      
      <div className="flex flex-col sm:flex-row items-center justify-between mb-4 gap-4">
          <Input 
            placeholder={t('search_people')} 
            value={searchTerm} 
            onChange={(e) => setSearchTerm(e.target.value)}
            className="max-w-sm"
          />
      </div>

      <Tabs value={activeCategory} onValueChange={setActiveCategory} className="flex-grow flex flex-col">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="Crew"><Users className="w-4 h-4 mr-2"/>{t('crew')}</TabsTrigger>
          <TabsTrigger value="Cast"><User className="w-4 h-4 mr-2"/>{t('cast')}</TabsTrigger>
          <TabsTrigger value="Vendor"><Building className="w-4 h-4 mr-2"/>{t('vendors')}</TabsTrigger>
        </TabsList>
        <TabsContent value={activeCategory} className="flex-grow mt-4">
          {isLoading ? (
            <div className="flex items-center justify-center h-full">
              <Loader2 className="w-8 h-8 animate-spin text-[var(--accent)]" />
            </div>
          ) : (
            filteredPeople.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {filteredPeople.map(p => (
                  <PersonCard 
                    key={p.id} 
                    person={p} 
                    onEdit={handleOpenForm} 
                    onDelete={handleDeletePerson} 
                    onPromote={handlePromotePerson}
                    departments={departments}
                    roles={roles} // roles are still passed to PersonCard for display
                  />
                ))}
              </div>
            ) : (
              <div className="text-center py-16">
                <p>{t('no_people_found_in_category', { category: t(activeCategory.toLowerCase()) })}</p>
              </div>
            )
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
