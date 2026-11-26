'use client';

import { Subject } from '@prisma/client';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Grip, Pencil } from 'lucide-react';
import { useState, useEffect } from 'react';
import {
  DragDropContext,
  Droppable,
  Draggable,
  DropResult,
} from '@hello-pangea/dnd';

interface SubjectsListProps {
  items: Subject[];
  onEdit: (id: string) => void;
  onReorder: (updateData: { id: string; position: number }[]) => void;
}

export default function SubjectsList({
  items,
  onEdit,
  onReorder,
}: SubjectsListProps) {
  const [isMounted, setIsMounted] = useState(false);
  const [subjects, setSubjects] = useState(items);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    if (isMounted) {
      setSubjects(items);
    }
  }, [items, isMounted]);

  const onDragEnd = (result: DropResult) => {
    if (!result.destination) return;

    const list = Array.from(subjects);
    const [reordered] = list.splice(result.source.index, 1);
    list.splice(result.destination.index, 0, reordered);

    const startIndex = Math.min(result.source.index, result.destination.index);
    const endIndex = Math.max(result.source.index, result.destination.index);

    const updatedSubjects = list.slice(startIndex, endIndex + 1);
    setSubjects(list);

    const bulkUpdateData = updatedSubjects.map((subject) => ({
      id: subject.id,
      position: list.findIndex((item) => item.id === subject.id),
    }));

    onReorder(bulkUpdateData);
  };

  return (
    <DragDropContext onDragEnd={onDragEnd}>
      <Droppable droppableId="subjects">
        {(provided) => (
          <div
            {...provided.droppableProps}
            ref={provided.innerRef}
            className="space-y-2 mt-3"
          >
            {subjects.map((subject, index) => (
              <Draggable
                key={subject.id}
                draggableId={subject.id}
                index={index}
              >
                {(dragProvided, snapshot) => (
                  <div
                    className={cn(
                      'flex items-center gap-x-2 bg-white border border-gray-200 text-gray-700 rounded-lg text-sm shadow-sm hover:shadow-md transition-shadow duration-200',
                      subject.isPublished && 'bg-blue-50 border-blue-200',
                      snapshot.isDragging && 'shadow-lg',
                    )}
                    ref={dragProvided.innerRef}
                    {...dragProvided.draggableProps}
                  >
                    <div
                      className="px-3 py-4 border-r border-gray-200 hover:bg-gray-50 rounded-l-lg transition-colors cursor-grab active:cursor-grabbing"
                      {...dragProvided.dragHandleProps}
                    >
                      <Grip className="h-4 w-4 text-gray-400" />
                    </div>

                    <div className="flex-1 py-4 font-medium">
                      {subject.name}
                    </div>

                    <div className="pr-4 flex items-center gap-x-2">
                      <Badge
                        className={cn(
                          'bg-gray-600 hover:bg-gray-700 text-white',
                          subject.isPublished &&
                            'bg-blue-600 hover:bg-blue-700',
                        )}
                      >
                        {subject.isPublished ? 'Published' : 'Draft'}
                      </Badge>
                      <button
                        onClick={() => onEdit(subject.id)}
                        className="p-1 hover:bg-gray-100 rounded transition-colors"
                      >
                        <Pencil className="w-4 h-4 text-gray-500 hover:text-gray-700" />
                      </button>
                    </div>
                  </div>
                )}
              </Draggable>
            ))}
            {provided.placeholder}
          </div>
        )}
      </Droppable>
    </DragDropContext>
  );
}


