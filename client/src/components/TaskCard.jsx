import { Draggable } from '@hello-pangea/dnd';
import { AlertTriangle, MessageSquare, Clock } from 'lucide-react';

const PRIORITY_STYLES = {
  low: 'bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-400',
  medium: 'bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
  high: 'bg-orange-50 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400',
  urgent: 'bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-400'
};

const TAG_STYLES = {
  bug: 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300',
  feature: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300',
  chore: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  refactor: 'bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300'
};

const TaskCard = ({ task, index, onClick }) => {
  return (
    <Draggable draggableId={task._id} index={index}>
      {(provided, snapshot) => (
        <div
          ref={provided.innerRef}
          {...provided.draggableProps}
          {...provided.dragHandleProps}
          onClick={() => onClick(task)}
          className={`mb-3 cursor-pointer rounded-lg border border-slate-200 bg-white p-3.5 shadow-sm transition-shadow hover:shadow-md dark:border-slate-800 dark:bg-slate-900 ${
            snapshot.isDragging ? 'ring-2 ring-brand-500 shadow-lg' : ''
          }`}
        >
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className={`badge ${TAG_STYLES[task.tag]}`}>{task.tag}</span>
            <span className={`badge ${PRIORITY_STYLES[task.priority]}`}>{task.priority}</span>
          </div>

          <p className="mb-2 text-sm font-medium leading-snug text-slate-800 dark:text-slate-100 line-clamp-3">
            {task.title}
          </p>

          {task.blocker && (
            <div className="mb-2 flex items-start gap-1.5 rounded-md bg-red-50 px-2 py-1 text-[11px] text-red-600 dark:bg-red-900/20 dark:text-red-400">
              <AlertTriangle size={12} className="mt-0.5 shrink-0" />
              <span className="line-clamp-2">{task.blocker}</span>
            </div>
          )}

          <div className="mt-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="flex h-5 min-w-5 items-center justify-center rounded bg-brand-50 px-1 text-[11px] font-bold text-brand-700 dark:bg-brand-900/30 dark:text-brand-300">
                {task.storyPoints}
              </span>
              {task.loggedHours > 0 && (
                <span className="flex items-center gap-0.5 text-[11px] text-slate-400">
                  <Clock size={11} /> {task.loggedHours}h
                </span>
              )}
              {task.comments?.length > 0 && (
                <span className="flex items-center gap-0.5 text-[11px] text-slate-400">
                  <MessageSquare size={11} /> {task.comments.length}
                </span>
              )}
            </div>

            {task.assignee ? (
              <div
                title={task.assignee.name}
                className="flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-semibold text-white"
                style={{ backgroundColor: task.assignee.avatarColor }}
              >
                {task.assignee.name?.charAt(0)?.toUpperCase()}
              </div>
            ) : (
              <div className="flex h-6 w-6 items-center justify-center rounded-full border border-dashed border-slate-300 text-[9px] text-slate-400 dark:border-slate-700">
                —
              </div>
            )}
          </div>
        </div>
      )}
    </Draggable>
  );
};

export default TaskCard;
