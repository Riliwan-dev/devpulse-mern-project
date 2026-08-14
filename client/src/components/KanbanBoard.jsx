import { DragDropContext, Droppable } from '@hello-pangea/dnd';
import { Plus } from 'lucide-react';
import TaskCard from './TaskCard';
import api from '../api/axios';

const COLUMNS = [
  { id: 'backlog', label: 'Backlog', accent: 'border-t-slate-400' },
  { id: 'todo', label: 'To Do', accent: 'border-t-sky-400' },
  { id: 'in-progress', label: 'In Progress', accent: 'border-t-amber-400' },
  { id: 'code-review', label: 'Code Review', accent: 'border-t-purple-400' },
  { id: 'done', label: 'Done', accent: 'border-t-green-500' }
];

const KanbanBoard = ({ tasks, setTasks, onCardClick, onAddClick }) => {
  const grouped = COLUMNS.reduce((acc, col) => {
    acc[col.id] = tasks
      .filter((t) => t.status === col.id)
      .sort((a, b) => a.order - b.order);
    return acc;
  }, {});

  const handleDragEnd = async (result) => {
    const { source, destination, draggableId } = result;
    if (!destination) return;
    if (source.droppableId === destination.droppableId && source.index === destination.index) return;

    const sourceCol = [...grouped[source.droppableId]];
    const destCol =
      source.droppableId === destination.droppableId ? sourceCol : [...grouped[destination.droppableId]];

    const [moved] = sourceCol.splice(source.index, 1);
    moved.status = destination.droppableId;
    destCol.splice(destination.index, 0, moved);

    // Recompute local order values for both affected columns
    const updates = [];
    sourceCol.forEach((t, idx) => updates.push({ id: t._id, status: source.droppableId, order: idx }));
    if (source.droppableId !== destination.droppableId) {
      destCol.forEach((t, idx) => updates.push({ id: t._id, status: destination.droppableId, order: idx }));
    } else {
      // same column already covered by sourceCol pass above (it *is* destCol)
    }

    // Optimistic UI update
    const nextTasks = tasks.map((t) => {
      const match = updates.find((u) => u.id === t._id);
      return match ? { ...t, status: match.status, order: match.order } : t;
    });
    setTasks(nextTasks);

    try {
      await api.put('/tasks/reorder', { updates });
    } catch (err) {
      console.error('Failed to persist board order', err);
    }
  };

  return (
    <DragDropContext onDragEnd={handleDragEnd}>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {COLUMNS.map((col) => (
          <div key={col.id} className={`flex flex-col rounded-xl border-t-4 ${col.accent} bg-slate-50 dark:bg-slate-900/50`}>
            <div className="flex items-center justify-between px-3 py-3">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">{col.label}</h3>
                <span className="rounded-full bg-slate-200 px-1.5 py-0.5 text-[11px] font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                  {grouped[col.id].length}
                </span>
              </div>
              <button
                onClick={() => onAddClick(col.id)}
                className="rounded p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-600 dark:hover:bg-slate-800"
                title={`Add task to ${col.label}`}
              >
                <Plus size={14} />
              </button>
            </div>

            <Droppable droppableId={col.id}>
              {(provided, snapshot) => (
                <div
                  ref={provided.innerRef}
                  {...provided.droppableProps}
                  className={`min-h-[120px] flex-1 px-2 pb-2 transition-colors ${
                    snapshot.isDraggingOver ? 'bg-brand-50/50 dark:bg-brand-900/10' : ''
                  }`}
                >
                  {grouped[col.id].map((task, index) => (
                    <TaskCard key={task._id} task={task} index={index} onClick={onCardClick} />
                  ))}
                  {provided.placeholder}
                  {grouped[col.id].length === 0 && (
                    <div className="flex h-20 items-center justify-center rounded-lg border border-dashed border-slate-300 text-xs text-slate-400 dark:border-slate-700">
                      No tasks
                    </div>
                  )}
                </div>
              )}
            </Droppable>
          </div>
        ))}
      </div>
    </DragDropContext>
  );
};

export default KanbanBoard;
