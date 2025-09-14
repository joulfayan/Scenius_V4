
import React, { useState, useEffect, useCallback } from 'react';
import { Project } from '@/api/entities';
import { UploadFile } from "@/api/integrations";
import { Link, useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import {
  Plus, Sparkles, Film, Folder, MoreHorizontal, Edit, Trash2, Loader2, Image as ImageIcon, Save
} from 'lucide-react';
import { useI18n } from '@/components/i18n/I18nProvider';
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "sonner";

const ProjectCard = ({ project, onDelete, onEdit }) => {
  const { isRTL } = useI18n();
  return (
    <div className="group relative overflow-hidden rounded-[var(--radii-card)] border border-[var(--line)] bg-[var(--surface-1)] shadow-[var(--shadow-card)] transition-all duration-300 hover:shadow-[var(--shadow-2)] hover:-translate-y-1">
      <Link to={createPageUrl(`Project?id=${project.id}`)} className="block">
        <div className="h-40 bg-[var(--surface-2)] flex items-center justify-center">
          {project.cover_image ? (
            <img src={project.cover_image} alt={project.title} className="w-full h-full object-cover" />
          ) : (
            <Film className="w-12 h-12 text-[var(--fg-muted)]" />
          )}
        </div>
        <div className="p-4">
          <h3 className="font-semibold text-lg text-[var(--fg)] truncate">{project.title}</h3>
          <p className="text-sm text-[var(--fg-muted)] truncate h-10">{project.logline}</p>
          <div className="mt-4 flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--fg-muted)] capitalize bg-[var(--surface-2)] px-2 py-1 rounded-full">
              {project.status?.replace('_', ' ') || 'Development'}
            </span>
          </div>
        </div>
      </Link>
      <div className="absolute top-3 right-3">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="w-8 h-8 rounded-full bg-black/20 text-white backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity">
              <MoreHorizontal className="w-4 h-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="bg-[var(--surface-1)] border-[var(--line)]">
            <DropdownMenuItem onClick={() => onEdit(project)} className="text-[var(--fg)] hover:!bg-[var(--surface-2)]">
              <Edit className="w-4 h-4 mr-2" /> Edit Details
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => onDelete(project.id)} className="text-[var(--error)] hover:!bg-red-500/10 hover:!text-[var(--error)]">
              <Trash2 className="w-4 h-4 mr-2" /> Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
};


export default function ProjectsPage() {
  const [projects, setProjects] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [retryCount, setRetryCount] = useState(0);
  const [showDialog, setShowDialog] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [projectData, setProjectData] = useState({
    title: '',
    logline: '',
    format: 'feature',
    genre: 'drama',
    cover_image: ''
  });
  const [coverImageFile, setCoverImageFile] = useState(null);

  const navigate = useNavigate();
  const { t, isRTL } = useI18n();

  const loadProjects = useCallback(async (attempt = 1) => {
    setIsLoading(true);
    setError(null); // Clear previous errors
    
    try {
      const fetchedProjects = await Project.list('-updated_date');
      setProjects(fetchedProjects);
      setRetryCount(0); // Reset retry count on success
    } catch (error) {
      console.error('Error loading projects:', error);
      
      const errorMessage = error.message || String(error);

      // Retry logic for network errors (e.g., 'Network Error' from Axios, 'Failed to fetch' from browser fetch API)
      if ((errorMessage.includes('Network Error') || errorMessage.includes('Failed to fetch')) && attempt < 3) {
        console.log(`Retrying... Attempt ${attempt + 1}`);
        setRetryCount(attempt); // Update retry count for display in loading state
        setTimeout(() => {
          loadProjects(attempt + 1);
        }, 2000 * attempt); // Exponential backoff (2s, 4s)
        return; // Important: prevent setting error and isLoading(false) prematurely
      }
      
      setError(errorMessage || t('common.failed_to_load_data'));
      toast.error(t('common.failed_to_load_check_connection'));
    }
    
    setIsLoading(false);
  }, [t]);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  const handleOpenDialog = (project = null) => {
    if (project) {
      setEditingProject(project);
      setProjectData({
        title: project.title || '',
        logline: project.logline || '',
        format: project.format || 'feature',
        genre: project.genre || 'drama',
        cover_image: project.cover_image || ''
      });
    } else {
      setEditingProject(null);
      setProjectData({ title: '', logline: '', format: 'feature', genre: 'drama', cover_image: '' });
    }
    setCoverImageFile(null);
    setShowDialog(true);
  };
  
  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setCoverImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setProjectData(prev => ({...prev, cover_image: reader.result}));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    let finalData = { ...projectData };

    try {
      if (coverImageFile) {
        const { file_url } = await UploadFile({ file: coverImageFile });
        finalData.cover_image = file_url;
      }
      
      if (editingProject) {
        await Project.update(editingProject.id, finalData);
        toast.success(t('projects.updated_successfully'));
      } else {
        const newProject = await Project.create(finalData);
        toast.success(t('projects.created_successfully'));
        navigate(createPageUrl(`Project?id=${newProject.id}`));
      }
      
      setShowDialog(false);
      loadProjects();
    } catch (error) {
      console.error('Error saving project:', error);
      toast.error(t('projects.failed_to_save'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteProject = async (projectId) => {
    if (window.confirm(t('projects.confirm_delete'))) {
      try {
        await Project.delete(projectId);
        toast.success(t('projects.deleted_successfully'));
        loadProjects();
      } catch (error) {
        console.error("Error deleting project:", error);
        toast.error(t('projects.failed_to_delete'));
      }
    }
  };

  if (error) {
    return (
      <div className="p-4 sm:p-6 md:p-8" dir={isRTL ? "rtl" : "ltr"}>
        <div className="max-w-7xl mx-auto">
          <div className="text-center py-24 rounded-[var(--radii-card)] bg-[var(--surface-1)] border-2 border-dashed border-[var(--line)]">
            <Folder className="w-16 h-16 text-[var(--fg-muted)] mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-[var(--fg)] mb-2">{t('common.connection_error')}</h3>
            <p className="text-[var(--fg-muted)] mb-6">{error}</p>
            <Button onClick={() => loadProjects()} className="bg-[var(--fg)] text-[var(--bg)] hover:bg-[var(--fg-muted)]">
              <Loader2 className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
              {t('common.try_again')}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full bg-[var(--bg)]">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-[var(--accent)] mx-auto mb-4" />
          <p className="text-[var(--fg-muted)]">
            {retryCount > 0 ? t('common.retrying_connection', { count: retryCount, max: 3 }) : t('common.loading_projects')}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 md:p-8" dir={isRTL ? "rtl" : "ltr"}>
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-8 gap-4">
          <div className={isRTL ? "text-right" : "text-left"}>
            <h1 className="text-2xl md:text-3xl font-bold text-[var(--fg)] mb-2">{t('common.projects')}</h1>
            <p className="text-[var(--fg-muted)]">{t('projects.manage_creative_portfolio')}</p>
          </div>
          <Button onClick={() => handleOpenDialog()} className="w-full sm:w-auto text-center px-6 py-3 rounded-xl font-medium transition-all duration-200 active:scale-95 bg-[var(--fg)] text-[var(--bg)] hover:bg-[var(--fg-muted)]">
            <Plus className={`w-5 h-5 inline ${isRTL ? 'ml-2' : 'mr-2'}`} />
            {t('common.new_project')}
          </Button>
        </div>

        {/* Projects Grid */}
        {projects.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {projects.map(p => (
              <ProjectCard key={p.id} project={p} onDelete={handleDeleteProject} onEdit={handleOpenDialog} />
            ))}
          </div>
        ) : (
          <div className="text-center py-24 rounded-[var(--radii-card)] bg-[var(--surface-1)] border-2 border-dashed border-[var(--line)]">
            <Folder className="w-16 h-16 text-[var(--fg-muted)] mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-[var(--fg)] mb-2">{t('projects.no_projects')}</h3>
            <p className="text-[var(--fg-muted)] mb-6">{t('projects.start_by_creating_new_project')}</p>
            <Button onClick={() => handleOpenDialog()} className="bg-[var(--fg)] text-[var(--bg)] hover:bg-[var(--fg-muted)]">
              <Sparkles className="w-5 h-5 mr-2" />
              {t('projects.create_first_project')}
            </Button>
          </div>
        )}
      </div>

      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="sm:max-w-md bg-[var(--surface-1)] border-[var(--line)]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-[var(--fg)]">
              <Sparkles className="w-5 h-5 text-[var(--accent)]" />
              {editingProject ? t('common.edit') + ' ' + t('common.project') : t('projects.create_new')}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="title" className="text-[var(--fg)]">{t('projects.project_title')}</Label>
              <Input
                id="title"
                value={projectData.title}
                onChange={(e) => setProjectData({...projectData, title: e.target.value})}
                placeholder={t('projects.enter_name')}
                className="bg-[var(--surface-2)] border-[var(--line)] text-[var(--fg)] placeholder:text-[var(--fg-muted)]"
              />
            </div>
            <div>
              <Label htmlFor="logline" className="text-[var(--fg)]">{t('projects.logline')}</Label>
              <Input
                id="logline"
                value={projectData.logline}
                onChange={(e) => setProjectData({...projectData, logline: e.target.value})}
                placeholder={t('projects.one_sentence_summary')}
                className="bg-[var(--surface-2)] border-[var(--line)] text-[var(--fg)] placeholder:text-[var(--fg-muted)]"
              />
            </div>
            
            <div>
              <Label className="text-[var(--fg)] mb-2 block">{t('projects.cover_image')}</Label>
              <div className="flex items-center gap-4">
                <div className="w-24 h-16 rounded-lg bg-[var(--surface-2)] border-[var(--line)] flex items-center justify-center overflow-hidden">
                    {projectData.cover_image ? (
                        <img src={projectData.cover_image} alt="preview" className="w-full h-full object-cover" />
                    ) : (
                        <ImageIcon className="w-6 h-6 text-[var(--fg-muted)]" />
                    )}
                </div>
                <Input id="cover-image-upload" type="file" onChange={handleFileChange} className="hidden" accept="image/*" />
                <Button asChild variant="outline" className="bg-[var(--surface-1)] border-[var(--line)] text-[var(--fg)] hover:bg-[var(--surface-2)]">
                  <label htmlFor="cover-image-upload">{t('projects.choose_image')}</label>
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-[var(--fg)]">{t('projects.format')}</Label>
                <Select value={projectData.format} onValueChange={(value) => setProjectData({...projectData, format: value})}>
                  <SelectTrigger className="bg-[var(--surface-2)] border-[var(--line)] text-[var(--fg)]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-[var(--surface-1)] border-[var(--line)]">
                    <SelectItem value="feature" className="text-[var(--fg)] hover:bg-[var(--surface-2)]">{t('projects.formats.feature')}</SelectItem>
                    <SelectItem value="short" className="text-[var(--fg)] hover:bg-[var(--surface-2)]">{t('projects.formats.short')}</SelectItem>
                    <SelectItem value="series" className="text-[var(--fg)] hover:bg-[var(--surface-2)]">{t('projects.formats.series')}</SelectItem>
                    <SelectItem value="commercial" className="text-[var(--fg)] hover:bg-[var(--surface-2)]">{t('projects.formats.commercial')}</SelectItem>
                    <SelectItem value="music_video" className="text-[var(--fg)] hover:bg-[var(--surface-2)]">{t('projects.formats.music_video')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-[var(--fg)]">{t('projects.genre')}</Label>
                <Select value={projectData.genre} onValueChange={(value) => setProjectData({...projectData, genre: value})}>
                  <SelectTrigger className="bg-[var(--surface-2)] border-[var(--line)] text-[var(--fg)]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-[var(--surface-1)] border-[var(--line)]">
                    <SelectItem value="drama" className="text-[var(--fg)] hover:bg-[var(--surface-2)]">{t('projects.genres.drama')}</SelectItem>
                    <SelectItem value="comedy" className="text-[var(--fg)] hover:bg-[var(--surface-2)]">{t('projects.genres.comedy')}</SelectItem>
                    <SelectItem value="thriller" className="text-[var(--fg)] hover:bg-[var(--surface-2)]">{t('projects.genres.thriller')}</SelectItem>
                    <SelectItem value="action" className="text-[var(--fg)] hover:bg-[var(--surface-2)]">{t('projects.genres.action')}</SelectItem>
                    <SelectItem value="horror" className="text-[var(--fg)] hover:bg-[var(--surface-2)]">{t('projects.genres.horror')}</SelectItem>
                    <SelectItem value="sci-fi" className="text-[var(--fg)] hover:bg-[var(--surface-2)]">{t('projects.genres.sci_fi')}</SelectItem>
                    <SelectItem value="documentary" className="text-[var(--fg)] hover:bg-[var(--surface-2)]">{t('projects.genres.documentary')}</SelectItem>
                    <SelectItem value="other" className="text-[var(--fg)] hover:bg-[var(--surface-2)]">{t('projects.genres.other')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-4">
              <Button type="button" variant="outline" onClick={() => setShowDialog(false)} className="bg-[var(--surface-1)] border-[var(--line)] text-[var(--fg)] hover:bg-[var(--surface-2)]">
                {t('common.cancel')}
              </Button>
              <Button type="submit" disabled={isSubmitting} className="bg-[var(--fg)] text-[var(--bg)] hover:bg-[var(--fg-muted)]">
                {isSubmitting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : (editingProject ? <Save className="w-4 h-4 mr-2" /> : <Plus className="w-4 h-4 mr-2" />)}
                {editingProject ? t('common.save') : t('common.create')}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
