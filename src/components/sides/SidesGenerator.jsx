import React, { useState, useEffect, useCallback } from 'react';
import { BreakdownElement, Project } from '@/api/entities';
import { Loader2, RectangleVertical, Download, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';

export default function SidesGenerator({ projectId }) {
    const [scenes, setScenes] = useState([]);
    const [characters, setCharacters] = useState([]);
    const [selectedScenes, setSelectedScenes] = useState(new Set());
    const [selectedCharacters, setSelectedCharacters] = useState(new Set());
    const [isLoading, setIsLoading] = useState(true);

    const loadData = useCallback(async () => {
        setIsLoading(true);
        try {
            const project = await Project.get(projectId);
            const script = project.script_content || '';
            const sceneHeadings = script.match(/^(INT\.|EXT\.|INT\.\/EXT\.)[^\n]*/gim) || [];
            setScenes(sceneHeadings.map((h, i) => ({ id: `scene-${i}`, name: h })));

            const elements = await BreakdownElement.filter({ project_id: projectId, element_type: 'cast_members' });
            const charNames = [...new Set(elements.map(e => e.name))];
            setCharacters(charNames.map(name => ({ id: name, name })));
        } catch (error) {
            console.error("Error loading data for sides:", error);
        }
        setIsLoading(false);
    }, [projectId]);

    useEffect(() => {
        loadData();
    }, [loadData]);

    if (isLoading) {
        return (
            <div className="flex items-center justify-center h-64">
                <Loader2 className="w-8 h-8 animate-spin text-[var(--accent)]" />
            </div>
        );
    }
    
    return (
        <div className="space-y-6">
            <h2 className="text-2xl font-semibold text-[var(--fg)]">Generate Script Sides</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-[var(--surface-1)] p-4 rounded-[var(--radii-card)] border border-[var(--line)]">
                    <h3 className="font-semibold mb-4 text-[var(--fg)]">Select Scenes</h3>
                    <div className="space-y-2 max-h-96 overflow-y-auto">
                        {scenes.map(scene => (
                            <div key={scene.id} className="flex items-center space-x-2">
                                <Checkbox id={scene.id} onCheckedChange={checked => {
                                    const newSet = new Set(selectedScenes);
                                    checked ? newSet.add(scene.id) : newSet.delete(scene.id);
                                    setSelectedScenes(newSet);
                                }}/>
                                <Label htmlFor={scene.id} className="text-sm text-[var(--fg-muted)]">{scene.name}</Label>
                            </div>
                        ))}
                    </div>
                </div>
                <div className="bg-[var(--surface-1)] p-4 rounded-[var(--radii-card)] border border-[var(--line)]">
                    <h3 className="font-semibold mb-4 text-[var(--fg)]">Select Characters</h3>
                     <div className="space-y-2 max-h-96 overflow-y-auto">
                        {characters.map(char => (
                            <div key={char.id} className="flex items-center space-x-2">
                                <Checkbox id={char.id} onCheckedChange={checked => {
                                    const newSet = new Set(selectedCharacters);
                                    checked ? newSet.add(char.id) : newSet.delete(char.id);
                                    setSelectedCharacters(newSet);
                                }}/>
                                <Label htmlFor={char.id} className="text-sm text-[var(--fg-muted)]">{char.name}</Label>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
             <Button className="w-full bg-[var(--accent)] text-[var(--surface-1)] hover:opacity-90">
                <Download className="w-4 h-4 mr-2" />
                Generate and Download Sides
            </Button>
        </div>
    );
}