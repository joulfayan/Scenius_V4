import React, { useState, useEffect, useCallback } from "react";
import { BreakdownElement } from "@/api/entities";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Plus, Users, Edit3, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/components/i18n/I18nProvider";
import CharacterForm from "./CharacterForm";

export default function CharacterManager({ projectId }) {
  const [characters, setCharacters] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingCharacter, setEditingCharacter] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const { t, tTitle } = useI18n();

  const loadCharacters = useCallback(async () => {
    if (!projectId) return;
    
    setIsLoading(true);
    try {
      const elements = await BreakdownElement.filter({
        project_id: projectId,
        category_slug: 'cast'
      });
      setCharacters(elements);
    } catch (error) {
      console.error('Error loading characters:', error);
      toast.error('Failed to load characters');
    } finally {
      setIsLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    loadCharacters();
  }, [loadCharacters]);

  const handleSubmit = async (formData) => {
    try {
      setIsSaving(true);
      
      const elementData = {
        project_id: projectId,
        category_slug: 'cast',
        name: formData.name,
        description: formData.description || '',
        source: 'manual',
        scene_number: 'N/A'
      };

      let element;
      if (editingCharacter) {
        element = await BreakdownElement.update(editingCharacter.id, elementData);
      } else {
        element = await BreakdownElement.create(elementData);
      }

      loadCharacters();
      setShowForm(false);
      setEditingCharacter(null);
      toast.success(editingCharacter ? 'Character updated successfully!' : 'Character created successfully!');
    } catch (error) {
      console.error('Error saving character:', error);
      toast.error('Error saving character: ' + (error.message || 'Unknown error'));
    } finally {
      setIsSaving(false);
    }
  };

  const handleEdit = (character) => {
    setEditingCharacter(character);
    setShowForm(true);
  };

  const handleDelete = async (characterId) => {
    if (!confirm('Are you sure you want to delete this character?')) return;
    
    try {
      await BreakdownElement.delete(characterId);
      loadCharacters();
      toast.success('Character deleted successfully!');
    } catch (error) {
      console.error('Error deleting character:', error);
      toast.error('Failed to delete character');
    }
  };

  const handleCreateNew = () => {
    setEditingCharacter(null);
    setShowForm(true);
  };

  const handleCloseForm = () => {
    setShowForm(false);
    setEditingCharacter(null);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[var(--accent)]"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold text-[var(--fg)]">{tTitle('characters')}</h2>
          <p className="text-[var(--fg-muted)]">Manage cast and characters for your project</p>
        </div>
        <Button onClick={handleCreateNew} className="bg-[var(--accent)] text-white hover:opacity-90">
          <Plus className="w-4 h-4 mr-2" />
          Add Character
        </Button>
      </div>

      {characters.length === 0 ? (
        <div className="text-center py-16 rounded-[var(--radii-card)] bg-[var(--surface-1)] border border-[var(--line)]">
          <Users className="w-16 h-16 text-[var(--fg-muted)] mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-[var(--fg)] mb-2">No characters yet</h3>
          <p className="text-[var(--fg-muted)] mb-6">Add your first character to get started</p>
          <Button onClick={handleCreateNew} className="bg-[var(--accent)] text-white hover:opacity-90">
            <Plus className="w-5 h-5 mr-2" />
            Add Character
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {characters.map((character) => (
            <Card key={character.id} className="bg-[var(--surface-1)] border-[var(--line)] shadow-[var(--shadow-card)]">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <CardTitle className="text-lg text-[var(--fg)] truncate pr-2">
                    {character.name}
                  </CardTitle>
                  <div className="flex gap-1 flex-shrink-0">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleEdit(character)}
                      className="h-8 w-8 p-0 text-[var(--fg-muted)] hover:text-[var(--fg)]"
                    >
                      <Edit3 className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDelete(character.id)}
                      className="h-8 w-8 p-0 text-[var(--fg-muted)] hover:text-[var(--error)]"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              {character.description && (
                <CardContent className="pt-0">
                  <p className="text-sm text-[var(--fg-muted)] line-clamp-3">
                    {character.description}
                  </p>
                </CardContent>
              )}
            </Card>
          ))}
        </div>
      )}

      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editingCharacter ? 'Edit Character' : 'Add New Character'}
            </DialogTitle>
          </DialogHeader>
          <CharacterForm
            character={editingCharacter}
            onSubmit={handleSubmit}
            onCancel={handleCloseForm}
            isLoading={isSaving}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}