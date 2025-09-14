import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { 
  Plus, Edit, Trash2, Save, Loader2, Palette, GripVertical,
  Users, Package, Shirt, Car, Zap, Music, MapPin, Sofa, Wrench, Calendar
} from 'lucide-react';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { toast } from 'sonner';

const ICON_OPTIONS = [
  { value: 'Users', icon: Users, label: 'Users' },
  { value: 'Package', icon: Package, label: 'Package' },
  { value: 'Shirt', icon: Shirt, label: 'Shirt' },
  { value: 'Car', icon: Car, label: 'Car' },
  { value: 'Zap', icon: Zap, label: 'Zap' },
  { value: 'Music', icon: Music, label: 'Music' },
  { value: 'MapPin', icon: MapPin, label: 'Map Pin' },
  { value: 'Sofa', icon: Sofa, label: 'Sofa' },
  { value: 'Wrench', icon: Wrench, label: 'Wrench' },
  { value: 'Calendar', icon: Calendar, label: 'Calendar' }
];

const DEFAULT_CATEGORIES = [
  { name: 'Cast', slug: 'cast', color: '#FFC107', icon: 'Users', order: 1 },
  { name: 'Extras', slug: 'extras', color: '#FFE082', icon: 'Users', order: 2 },
  { name: 'Props', slug: 'props', color: '#F44336', icon: 'Package', order: 3 },
  { name: 'Wardrobe', slug: 'wardrobe', color: '#2196F3', icon: 'Shirt', order: 4 },
  { name: 'Hair & Makeup', slug: 'makeup', color: '#9C27B0', icon: 'Palette', order: 5 },
  { name: 'Vehicles/Animals', slug: 'vehicles', color: '#4CAF50', icon: 'Car', order: 6 },
  { name: 'Stunts', slug: 'stunts', color: '#FF5722', icon: 'Zap', order: 7 },
  { name: 'SFX/VFX', slug: 'sfx', color: '#607D8B', icon: 'Zap', order: 8 },
  { name: 'Music/Sound', slug: 'sound', color: '#795548', icon: 'Music', order: 9 },
  { name: 'Locations', slug: 'locations', color: '#009688', icon: 'MapPin', order: 10 },
  { name: 'Set Dressing', slug: 'set_dressing', color: '#8BC34A', icon: 'Sofa', order: 11 },
  { name: 'Special Equipment', slug: 'equipment', color: '#9E9E9E', icon: 'Wrench', order: 12 },
  { name: 'Story Days', slug: 'story_days', color: '#CDDC39', icon: 'Calendar', order: 13 }
];

export default function CategoriesSettings({ data, locked, onSave, onDataChange, isSaving }) {
  const [categories, setCategories] = useState(data?.categories || DEFAULT_CATEGORIES);
  const [showCategoryForm, setShowCategoryForm] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [synonyms, setSynonyms] = useState(data?.synonyms || {});

  useEffect(() => {
    setCategories(data?.categories || DEFAULT_CATEGORIES);
    setSynonyms(data?.synonyms || {});
  }, [data]);

  const handleDragEnd = (result) => {
    if (!result.destination || locked) return;

    const items = Array.from(categories);
    const [reorderedItem] = items.splice(result.source.index, 1);
    items.splice(result.destination.index, 0, reorderedItem);

    const reorderedCategories = items.map((item, index) => ({
      ...item,
      order: index + 1
    }));

    setCategories(reorderedCategories);
    onDataChange();
  };

  const addCategory = (categoryData) => {
    const newCategory = {
      ...categoryData,
      slug: categoryData.name.toLowerCase().replace(/\s+/g, '_'),
      order: categories.length + 1
    };
    setCategories([...categories, newCategory]);
    onDataChange();
    setShowCategoryForm(false);
    setEditingCategory(null);
  };

  const updateCategory = (categoryData) => {
    setCategories(categories.map(cat => 
      cat.slug === editingCategory.slug ? { ...categoryData, slug: editingCategory.slug } : cat
    ));
    onDataChange();
    setShowCategoryForm(false);
    setEditingCategory(null);
  };

  const deleteCategory = (categorySlug) => {
    if (window.confirm('Are you sure you want to delete this category?')) {
      setCategories(categories.filter(cat => cat.slug !== categorySlug));
      onDataChange();
    }
  };

  const handleSave = () => {
    onSave({
      categories,
      synonyms
    });
  };

  const resetToDefaults = () => {
    if (window.confirm('Reset all categories to industry defaults? This will overwrite your custom categories.')) {
      setCategories(DEFAULT_CATEGORIES);
      onDataChange();
    }
  };

  return (
    <div className="space-y-6">
      {/* Categories Management */}
      <Card className="bg-[var(--surface-2)] border-[var(--line)]">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-lg">Breakdown Categories</CardTitle>
              <p className="text-sm text-[var(--fg-muted)] mt-1">
                Manage default categories for script breakdown
              </p>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={resetToDefaults}
                disabled={locked}
                className="bg-[var(--surface-1)] border-[var(--line)]"
              >
                Reset to Defaults
              </Button>
              <Dialog open={showCategoryForm} onOpenChange={setShowCategoryForm}>
                <DialogTrigger asChild>
                  <Button 
                    size="sm" 
                    disabled={locked}
                    className="bg-[var(--accent)] text-white"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Add Category
                  </Button>
                </DialogTrigger>
                <DialogContent className="bg-[var(--surface-1)] border-[var(--line)]">
                  <DialogHeader>
                    <DialogTitle>
                      {editingCategory ? 'Edit Category' : 'Add New Category'}
                    </DialogTitle>
                  </DialogHeader>
                  <CategoryForm
                    category={editingCategory}
                    onSave={editingCategory ? updateCategory : addCategory}
                    onCancel={() => {
                      setShowCategoryForm(false);
                      setEditingCategory(null);
                    }}
                  />
                </DialogContent>
              </Dialog>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <DragDropContext onDragEnd={handleDragEnd}>
            <Droppable droppableId="categories">
              {(provided, snapshot) => (
                <div
                  ref={provided.innerRef}
                  {...provided.droppableProps}
                  className={`space-y-2 min-h-32 p-4 rounded-lg transition-colors ${
                    snapshot.isDraggingOver ? 'bg-[var(--accent)]/10' : 'bg-[var(--surface-1)]'
                  }`}
                >
                  {categories.map((category, index) => {
                    const IconComponent = ICON_OPTIONS.find(opt => opt.value === category.icon)?.icon || Package;
                    
                    return (
                      <Draggable key={category.slug} draggableId={category.slug} index={index}>
                        {(provided, snapshot) => (
                          <div
                            ref={provided.innerRef}
                            {...provided.draggableProps}
                            className={`flex items-center gap-3 p-3 rounded-lg border transition-all ${
                              snapshot.isDragging ? 'shadow-lg bg-[var(--surface-2)]' : 'bg-white hover:bg-[var(--surface-2)]'
                            } border-[var(--line)]`}
                          >
                            <div {...provided.dragHandleProps} className="cursor-grab active:cursor-grabbing">
                              <GripVertical className="w-4 h-4 text-[var(--fg-muted)]" />
                            </div>
                            
                            <div 
                              className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0"
                              style={{ backgroundColor: category.color }}
                            >
                              <IconComponent className="w-4 h-4 text-white" />
                            </div>
                            
                            <div className="flex-1">
                              <div className="font-medium text-[var(--fg)]">{category.name}</div>
                              <div className="text-xs text-[var(--fg-muted)]">{category.slug}</div>
                            </div>
                            
                            <Badge 
                              style={{ backgroundColor: category.color }} 
                              className="text-white text-xs"
                            >
                              {category.color}
                            </Badge>
                            
                            <div className="flex gap-1">
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => {
                                  setEditingCategory(category);
                                  setShowCategoryForm(true);
                                }}
                                disabled={locked}
                                className="h-8 w-8"
                              >
                                <Edit className="w-3 h-3" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => deleteCategory(category.slug)}
                                disabled={locked}
                                className="h-8 w-8 text-[var(--error)] hover:text-[var(--error)]"
                              >
                                <Trash2 className="w-3 h-3" />
                              </Button>
                            </div>
                          </div>
                        )}
                      </Draggable>
                    );
                  })}
                  {provided.placeholder}
                </div>
              )}
            </Droppable>
          </DragDropContext>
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
          Save Categories
        </Button>
      </div>
    </div>
  );
}

// Category Form Component
const CategoryForm = ({ category, onSave, onCancel }) => {
  const [formData, setFormData] = useState({
    name: category?.name || '',
    color: category?.color || '#2196F3',
    icon: category?.icon || 'Package'
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      toast.error('Category name is required');
      return;
    }
    onSave(formData);
  };

  const SelectedIcon = ICON_OPTIONS.find(opt => opt.value === formData.icon)?.icon || Package;

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <Label className="text-[var(--fg)]">Category Name</Label>
        <Input
          value={formData.name}
          onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
          placeholder="e.g., Props, Cast, Wardrobe"
          className="bg-[var(--surface-2)] border-[var(--line)]"
        />
      </div>

      <div>
        <Label className="text-[var(--fg)]">Color</Label>
        <div className="flex items-center gap-2">
          <input
            type="color"
            value={formData.color}
            onChange={(e) => setFormData(prev => ({ ...prev, color: e.target.value }))}
            className="w-12 h-10 rounded border border-[var(--line)]"
          />
          <Input
            value={formData.color}
            onChange={(e) => setFormData(prev => ({ ...prev, color: e.target.value }))}
            placeholder="#2196F3"
            className="bg-[var(--surface-2)] border-[var(--line)]"
          />
        </div>
      </div>

      <div>
        <Label className="text-[var(--fg)]">Icon</Label>
        <div className="grid grid-cols-5 gap-2">
          {ICON_OPTIONS.map(option => {
            const IconComp = option.icon;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => setFormData(prev => ({ ...prev, icon: option.value }))}
                className={`p-3 rounded border transition-colors ${
                  formData.icon === option.value 
                    ? 'border-[var(--accent)] bg-[var(--accent)]/10' 
                    : 'border-[var(--line)] hover:bg-[var(--surface-2)]'
                }`}
              >
                <IconComp className="w-5 h-5 mx-auto" />
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex justify-end gap-2 pt-4">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" className="bg-[var(--accent)] text-white">
          {category ? 'Update' : 'Add'} Category
        </Button>
      </div>
    </form>
  );
};