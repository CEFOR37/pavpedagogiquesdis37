import React, { useMemo, useState } from 'react';
import { useAppContext } from '../context';
import { Calendar, AlertCircle, Clock, X } from 'lucide-react';
import { TEAM_MEMBERS } from '../mockData';
import { Task, TaskStatus, Priority } from '../types';

const COLUMNS: TaskStatus[] = ['À faire', 'En cours', 'En attente', 'Terminé', 'Annulé'];

export function Planning() {
  const { state, dispatch } = useAppContext();
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Partial<Task>>({});

  const openEditTaskModal = (task: Task) => {
    setEditingTask({ ...task });
    setIsModalOpen(true);
  };

  const saveTask = () => {
    if (!editingTask.title || !editingTask.dueDate) return;

    if (editingTask.id) {
      dispatch({ type: 'UPDATE_TASK', payload: editingTask as Task });
    }
    setIsModalOpen(false);
  };

  // Simple calculation of start and end of all tasks to define timeline scale
  const { timelineStart, timelineEnd, totalDays } = useMemo(() => {
    if (state.tasks.length === 0) {
      return { timelineStart: new Date(), timelineEnd: new Date(), totalDays: 1 };
    }
    
    let minDate = new Date(state.tasks[0].startDate || state.tasks[0].dueDate);
    let maxDate = new Date(state.tasks[0].dueDate);

    state.tasks.forEach(t => {
      const start = new Date(t.startDate || t.dueDate);
      const end = new Date(t.dueDate);
      if (start < minDate) minDate = start;
      if (end > maxDate) maxDate = end;
    });

    // Add some padding
    minDate.setDate(minDate.getDate() - 5);
    maxDate.setDate(maxDate.getDate() + 15);

    const totalDays = Math.ceil((maxDate.getTime() - minDate.getTime()) / (1000 * 3600 * 24));

    return { timelineStart: minDate, timelineEnd: maxDate, totalDays };
  }, [state.tasks]);

  const getTaskPosition = (task: any) => {
    const start = new Date(task.startDate || task.dueDate);
    const end = new Date(task.dueDate);
    
    // Assure end is at least start
    if (end < start) end.setTime(start.getTime());
    
    const leftOffset = Math.max(0, (start.getTime() - timelineStart.getTime()) / (1000 * 3600 * 24));
    const duration = Math.max(1, (end.getTime() - start.getTime()) / (1000 * 3600 * 24));
    
    const leftPercent = (leftOffset / totalDays) * 100;
    const widthPercent = (duration / totalDays) * 100;
    
    return { left: `${leftPercent}%`, width: `${widthPercent}%` };
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Terminé': return 'bg-green-500';
      case 'En cours': return 'bg-blue-500';
      case 'À faire': return 'bg-gray-400';
      case 'En attente': return 'bg-orange-400';
      case 'Annulé': return 'bg-red-500';
      default: return 'bg-gray-400';
    }
  };

  // Generate an array of dates to show at the top
  const headerDates = useMemo(() => {
    const dates = [];
    let current = new Date(timelineStart);
    // Add every 7 days as a marker
    while (current <= timelineEnd) {
      dates.push(new Date(current));
      current.setDate(current.getDate() + 7);
    }
    return dates;
  }, [timelineStart, timelineEnd]);

  return (
    <div className="h-full flex flex-col bg-white rounded-lg shadow-sm border border-gray-200">
      <div className="p-4 border-b border-gray-200 flex justify-between items-center bg-gray-50 rounded-t-lg">
        <h2 className="text-lg font-bold font-title text-gray-800 flex items-center gap-2">
          <Calendar size={20} className="text-[#1565C0]" />
          Rétroplanning (V1)
        </h2>
        <div className="flex items-center gap-4 text-sm text-gray-500">
          <span className="flex items-center gap-1"><div className="w-3 h-3 rounded-full bg-blue-500"></div> En cours</span>
          <span className="flex items-center gap-1"><div className="w-3 h-3 rounded-full bg-green-500"></div> Terminé</span>
          <span className="flex items-center gap-1"><div className="w-3 h-3 rounded-full bg-gray-400"></div> À faire</span>
        </div>
      </div>

      <div className="flex-1 overflow-auto p-4 relative">
        <div className="min-w-[800px]">
          {/* Header (Dates) */}
          <div className="flex relative border-b border-gray-200 pb-2 mb-4 h-8">
            {headerDates.map((date, i) => {
              const leftPercent = ((date.getTime() - timelineStart.getTime()) / (1000 * 3600 * 24) / totalDays) * 100;
              return (
                <div key={i} className="absolute text-xs text-gray-400 border-l border-gray-200 pl-1 h-full" style={{ left: `${leftPercent}%` }}>
                  {date.toLocaleDateString(undefined, { day: '2-digit', month: 'short' })}
                </div>
              );
            })}
            
            {/* Ligne "Aujourd'hui" */}
            <div 
              className="absolute top-0 bottom-0 border-l-2 border-red-500 z-10" 
              style={{ 
                left: `${((new Date().getTime() - timelineStart.getTime()) / (1000 * 3600 * 24) / totalDays) * 100}%`,
                height: `${state.tasks.length * 64 + 40}px` // Hauteur approximative pour traverser toutes les tâches
              }}
              title="Aujourd'hui"
            >
              <div className="bg-red-500 text-white text-[10px] px-1 rounded-sm -ml-4 mt-2">Auj.</div>
            </div>
          </div>

          {/* Kanban / Tasks Lines */}
          <div className="space-y-4">
            {state.tasks.map(task => {
              const pos = getTaskPosition(task);
              const assignee = TEAM_MEMBERS.find(m => m.id === task.assigneeId);
              return (
                <div key={task.id} className="relative h-12 border-b border-gray-50 group hover:bg-gray-50">
                  <div 
                    onClick={() => openEditTaskModal(task)}
                    className={`absolute h-8 rounded-md shadow-sm flex items-center px-2 truncate cursor-pointer transition-transform hover:scale-[1.01] ${getStatusColor(task.status)} text-white text-xs font-medium`}
                    style={{ left: pos.left, width: pos.width }}
                    title={`${task.title}\nDu ${new Date(task.startDate || task.dueDate).toLocaleDateString()} au ${new Date(task.dueDate).toLocaleDateString()}${assignee ? `\nAssigné à: ${assignee.name}` : ''}`}
                  >
                    {assignee && (
                      <img 
                        src={assignee.avatar} 
                        alt={assignee.name}
                        className="w-5 h-5 rounded-full border border-white/50 mr-2 shrink-0" 
                      />
                    )}
                    <span className="truncate">{task.title}</span>
                  </div>
                </div>
              );
            })}
            
            {state.tasks.length === 0 && (
              <div className="text-center py-10 text-gray-500">
                Aucune tâche trouvée pour générer le planning.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Task Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md flex flex-col max-h-[90vh]">
            <div className="flex justify-between items-center p-4 border-b border-gray-200">
              <h3 className="text-lg font-bold font-title">Modifier la tâche</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-gray-500 hover:text-gray-700">
                <X size={20} />
              </button>
            </div>
            <div className="p-4 overflow-y-auto space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Titre</label>
                <input 
                  type="text" 
                  value={editingTask.title || ''}
                  onChange={(e) => setEditingTask({...editingTask, title: e.target.value})}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:border-[#1565C0]"
                  placeholder="Titre de la tâche"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <textarea 
                  value={editingTask.description || ''}
                  onChange={(e) => setEditingTask({...editingTask, description: e.target.value})}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:border-[#1565C0] h-24 resize-none"
                  placeholder="Description détaillée..."
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Date de début</label>
                  <input 
                    type="date" 
                    value={editingTask.startDate || ''}
                    onChange={(e) => setEditingTask({...editingTask, startDate: e.target.value})}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:border-[#1565C0]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Date de fin</label>
                  <input 
                    type="date" 
                    value={editingTask.dueDate || ''}
                    onChange={(e) => setEditingTask({...editingTask, dueDate: e.target.value})}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:border-[#1565C0]"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Priorité</label>
                  <select 
                    value={editingTask.priority || 'moyenne'}
                    onChange={(e) => setEditingTask({...editingTask, priority: e.target.value as Priority})}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:border-[#1565C0]"
                  >
                    <option value="faible">Faible</option>
                    <option value="moyenne">Moyenne</option>
                    <option value="haute">Haute</option>
                    <option value="critique">Critique</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Assigné à</label>
                  <select 
                    value={editingTask.assigneeId || ''}
                    onChange={(e) => setEditingTask({...editingTask, assigneeId: e.target.value})}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:border-[#1565C0]"
                  >
                    <option value="">Non assigné</option>
                    {TEAM_MEMBERS.map(member => (
                      <option key={member.id} value={member.id}>{member.name} ({member.role})</option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Statut</label>
                <select 
                  value={editingTask.status || 'À faire'}
                  onChange={(e) => setEditingTask({...editingTask, status: e.target.value as TaskStatus})}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:border-[#1565C0]"
                >
                  {COLUMNS.map(col => (
                    <option key={col} value={col}>{col}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="p-4 border-t border-gray-200 flex justify-end gap-3 bg-gray-50 rounded-b-lg">
              <button 
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-2 text-gray-700 hover:bg-gray-200 rounded-md transition-colors"
              >
                Annuler
              </button>
              <button 
                onClick={saveTask}
                disabled={!editingTask.title || !editingTask.dueDate}
                className="px-4 py-2 bg-[#1C2526] text-white rounded-md hover:bg-gray-800 transition-colors disabled:opacity-50"
              >
                Enregistrer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
