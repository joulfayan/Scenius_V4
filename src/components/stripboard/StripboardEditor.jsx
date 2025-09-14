import React, { useState, useEffect, useCallback } from 'react';
import { BreakdownElement, Strip, Project } from '@/api/entities';
import { Loader2, Columns, GripVertical } from 'lucide-react';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';

const stripColors = {
    'INT. DAY': 'bg-yellow-200 text-yellow-800 border-yellow-300',
    'INT. NIGHT': 'bg-blue-200 text-blue-800 border-blue-300',
    'EXT. DAY': 'bg-green-200 text-green-800 border-green-300',
    'EXT. NIGHT': 'bg-indigo-200 text-indigo-800 border-indigo-300',
    'DEFAULT': 'bg-gray-200 text-gray-800 border-gray-300',
};

const darkStripColors = {
    'INT. DAY': 'dark:bg-yellow-900/50 dark:text-yellow-300 dark:border-yellow-700',
    'INT. NIGHT': 'dark:bg-blue-900/50 dark:text-blue-300 dark:border-blue-700',
    'EXT. DAY': 'dark:bg-green-900/50 dark:text-green-300 dark:border-green-700',
    'EXT. NIGHT': 'dark:bg-indigo-900/50 dark:text-indigo-300 dark:border-indigo-700',
    'DEFAULT': 'dark:bg-gray-700/50 dark:text-gray-300 dark:border-gray-600',
};

const getStripColor = (intExt, dayNight) => {
    const key = `${intExt?.toUpperCase()}. ${dayNight?.toUpperCase()}`;
    const light = stripColors[key] || stripColors.DEFAULT;
    const dark = darkStripColors[key] || darkStripColors.DEFAULT;
    return `${light} ${dark}`;
}

export default function StripboardEditor({ projectId }) {
    const [strips, setStrips] = useState([]);
    const [isLoading, setIsLoading] = useState(true);

    const generateStrips = useCallback(async () => {
        setIsLoading(true);
        try {
            // First, delete existing strips for this project to regenerate
            const existingStrips = await Strip.filter({ project_id: projectId });
            for (const strip of existingStrips) {
                await Strip.delete(strip.id);
            }

            const project = await Project.get(projectId);
            const script = project.script_content || '';
            const sceneHeadings = script.match(/^(INT\.|EXT\.|INT\.\/EXT\.)[^\n]*/gim) || [];

            const newStrips = [];
            let order = 0;
            for (const heading of sceneHeadings) {
                const parts = heading.split(/ - | – /);
                const sceneNumberMatch = heading.match(/^\d+/);
                const sceneNumber = sceneNumberMatch ? sceneNumberMatch[0] : `S-${order + 1}`;
                const location = parts[1] ? parts[1].trim() : 'Unknown Location';
                const timeOfDay = (parts[2] ? parts[2].trim() : 'DAY').toUpperCase();
                const intExtMatch = heading.match(/^(INT\.|EXT\.|INT\.\/EXT\.)/i);
                const intExt = intExtMatch ? intExtMatch[0].toUpperCase().replace(/\.$/, '') : 'INT./EXT.';
                
                const createdStrip = await Strip.create({
                    project_id: projectId,
                    scene_number: sceneNumber,
                    int_ext: intExt,
                    time_of_day: timeOfDay,
                    description: `${location}`,
                    location: location,
                    board_order: order,
                });
                newStrips.push(createdStrip);
                order++;
            }
            setStrips(newStrips.sort((a,b) => a.board_order - b.board_order));
        } catch (error) {
            console.error("Error generating strips:", error);
        }
        setIsLoading(false);
    }, [projectId]);

    const loadStrips = useCallback(async () => {
        setIsLoading(true);
        try {
            const fetchedStrips = await Strip.filter({ project_id: projectId });
            if (fetchedStrips.length > 0) {
                setStrips(fetchedStrips.sort((a, b) => a.board_order - b.board_order));
            } else {
                await generateStrips();
            }
        } catch (error) {
            console.error("Error loading strips:", error);
        }
        setIsLoading(false);
    }, [projectId, generateStrips]);

    useEffect(() => {
        loadStrips();
    }, [loadStrips]);

    const onDragEnd = async (result) => {
        if (!result.destination) return;
        
        const items = Array.from(strips);
        const [reorderedItem] = items.splice(result.source.index, 1);
        items.splice(result.destination.index, 0, reorderedItem);

        const updatedStrips = items.map((item, index) => ({ ...item, board_order: index }));
        setStrips(updatedStrips);
        
        // Persist changes
        try {
            for (const strip of updatedStrips) {
                await Strip.update(strip.id, { board_order: strip.board_order });
            }
        } catch (error) {
            console.error("Failed to save strip order:", error);
            // Optionally rollback state
        }
    };

    if (isLoading) {
        return (
            <div className="flex items-center justify-center h-64">
                <Loader2 className="w-8 h-8 animate-spin text-[var(--accent)]" />
            </div>
        );
    }
    
    return (
        <div className="space-y-4">
            <h2 className="text-2xl font-semibold text-[var(--fg)]">Stripboard</h2>
            <div className="bg-[var(--surface-1)] p-4 rounded-[var(--radii-card)] border border-[var(--line)]">
            <DragDropContext onDragEnd={onDragEnd}>
                <Droppable droppableId="stripboard">
                    {(provided) => (
                        <div {...provided.droppableProps} ref={provided.innerRef}>
                            {strips.map((strip, index) => (
                                <Draggable key={strip.id} draggableId={strip.id} index={index}>
                                    {(provided) => (
                                        <div 
                                            ref={provided.innerRef}
                                            {...provided.draggableProps}
                                            {...provided.dragHandleProps}
                                            className={`p-2 my-1 rounded-md flex items-center gap-4 text-sm border ${getStripColor(strip.int_ext, strip.time_of_day)}`}
                                        >
                                            <GripVertical className="w-5 h-5 opacity-50" />
                                            <span className="font-bold w-12">{strip.scene_number}</span>
                                            <span className="font-semibold w-20">{strip.int_ext} {strip.time_of_day}</span>
                                            <span className="flex-1">{strip.description}</span>
                                            <span className="w-20 text-right">{strip.pages || '1/8'}</span>
                                        </div>
                                    )}
                                </Draggable>
                            ))}
                            {provided.placeholder}
                        </div>
                    )}
                </Droppable>
            </DragDropContext>
            </div>
        </div>
    );
}