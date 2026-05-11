import React, { useState } from 'react';
import { useAppContext } from '../context';
import { Task, TaskStatus, Priority } from '../types';
import { DragDropContext, Droppable, Draggable, DropResult } from '@hello-pangea/dnd';
import { Calendar, AlertCircle, Clock, X, Edit2, Trash2 } from 'lucide-react';
import { TEAM_MEMBERS } from '../mockData';

const COLUMNS: TaskStatus[] = ['À faire', 'En cours', 'En attente', 'Terminé', 'Annulé'];

export function Kanban() {
  const { state, dispatch } = useAppContext();
  const [filter, setFilter] = useState('');
  
  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Partial<Task>>({});
  const [taskToDelete, setTaskToDelete] = useState<string | null>(null);

  const onDragEnd = (result: DropResult) => {
    if (!result.destination) return;

    const { draggableId, destination } = result;
    const newStatus = destination.droppableId as TaskStatus;

    dispatch({
      type: 'UPDATE_TASK_STATUS',
      payload: { taskId: draggableId, status: newStatus }
    });
  };

  const openNewTaskModal = () => {
    setEditingTask({
      title: '',
      description: '',
      status: 'À faire',
      priority: 'moyenne',
      startDate: new Date().toISOString().split('T')[0],
      dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // + 7 days
    });
    setIsModalOpen(true);
  };

  const openEditTaskModal = (task: Task) => {
    setEditingTask({ ...task });
    setIsModalOpen(true);
  };

  const saveTask = () => {
    if (!editingTask.title || !editingTask.dueDate) return;

    if (editingTask.id) {
      dispatch({ type: 'UPDATE_TASK', payload: editingTask as Task });
    } else {
      const newTask: Task = {
        ...(editingTask as Task),
        id: `t${Date.now()}`,
      };
      dispatch({ type: 'ADD_TASK', payload: newTask });
    }
    setIsModalOpen(false);
  };

  const confirmDeleteTask = () => {
    if (taskToDelete) {
      dispatch({ type: 'DELETE_TASK', payload: taskToDelete });
      setTaskToDelete(null);
    }
  };

  const filteredTasks = state.tasks.filter(t => 
    t.title.toLowerCase().includes(filter.toLowerCase()) || 
    t.description.toLowerCase().includes(filter.toLowerCase())
  );

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'critique': return 'border-l-4 border-l-[#8B1A1A]';
      case 'haute': return 'border-l-4 border-l-[#E85D04]';
      case 'moyenne': return 'border-l-4 border-l-[#F9A825]';
      case 'faible': return 'border-l-4 border-l-[#2E7D32]';
      default: return 'border-l-4 border-l-gray-300';
    }
  };

  const getDateStatus = (dueDate: string, status: TaskStatus) => {
    if (status === 'Terminé' || status === 'Annulé') return { color: 'text-gray-400', icon: null, bg: '' };
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const taskDate = new Date(dueDate);
    taskDate.setHours(0, 0, 0, 0);
    
    const diffTime = taskDate.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays < 0) {
      return { color: 'text-red-600 font-bold', icon: <AlertCircle size={14} className="text-red-600" />, bg: 'bg-red-50 border-red-200' };
    } else if (diffDays <= 3) {
      return { color: 'text-orange-600 font-bold', icon: <Clock size={14} className="text-orange-600" />, bg: 'bg-orange-50 border-orange-200' };
    }
    return { color: 'text-gray-500', icon: null, bg: '' };
  };

  return (
    <div className="h-full flex flex-col relative">
      <div className="mb-4 flex justify-between items-center">
        <input 
          type="text" 
          placeholder="Filtrer les tâches..." 
          className="px-4 py-2 border border-gray-300 rounded-md w-64 focus:outline-none focus:border-[#1565C0]"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        />
        <button 
          onClick={openNewTaskModal}
          className="bg-[#8B1A1A] text-white px-4 py-2 rounded-md hover:bg-[#C0392B] transition-colors"
        >
          Nouvelle Tâche
        </button>
      </div>

      <DragDropContext onDragEnd={onDragEnd}>
        <div className="flex-1 flex gap-4 overflow-x-auto pb-4">
          {COLUMNS.map(column => {
            const columnTasks = filteredTasks.filter(t => t.status === column);
            return (
              <div key={column} className="flex-shrink-0 w-80 bg-gray-100 rounded-lg flex flex-col max-h-full">
                <div className="p-3 border-b border-gray-200 flex justify-between items-center font-bold font-title text-gray-700">
                  {column}
                  <span className="bg-gray-200 text-gray-600 px-2 py-0.5 rounded-full text-xs">{columnTasks.length}</span>
                </div>
                
                <Droppable droppableId={column}>
                  {(provided, snapshot) => (
                    <div 
                      ref={provided.innerRef}
                      {...provided.droppableProps}
                      className={`flex-1 p-3 overflow-y-auto space-y-3 ${snapshot.isDraggingOver ? 'bg-gray-200' : ''}`}
                    >
                      {columnTasks.map((task, index) => {
                        const dateStatus = getDateStatus(task.dueDate, task.status);
                        return (
                          // @ts-expect-error - React 19 types issue with Draggable key
                          <Draggable key={task.id} draggableId={task.id} index={index}>
                            {(provided, snapshot) => (
                              <div
                                ref={provided.innerRef}
                                {...provided.draggableProps}
                                {...provided.dragHandleProps}
                                className={`bg-white p-3 rounded shadow-sm border border-gray-200 group relative ${getPriorityColor(task.priority)} ${dateStatus.bg} ${snapshot.isDragging ? 'shadow-lg rotate-2 z-50' : ''}`}
                              >
                                <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                  <button 
                                    onClick={() => openEditTaskModal(task)}
                                    className="p-1 text-gray-400 hover:text-gray-700 bg-white rounded-md hover:bg-gray-100"
                                    title="Modifier"
                                  >
                                    <Edit2 size={14} />
                                  </button>
                                  <button 
                                    onClick={() => setTaskToDelete(task.id)}
                                    className="p-1 text-gray-400 hover:text-red-600 bg-white rounded-md hover:bg-red-50"
                                    title="Supprimer"
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                </div>
                                <h4 className="font-medium text-sm mb-1 pr-12">{task.title}</h4>
                                <p className="text-xs text-gray-500 mb-3 line-clamp-2">{task.description}</p>
                                <div className={`flex justify-between items-center text-xs`}>
                                  <div className={`flex items-center gap-1 ${dateStatus.color}`}>
                                    <Calendar size={12} />
                                    <span>{new Date(task.dueDate).toLocaleDateString()}</span>
                                    {dateStatus.icon}
                                  </div>
                                  
                                  {task.assigneeId && (
                                    <div className="flex items-center">
                                      {TEAM_MEMBERS.find(m => m.id === task.assigneeId) ? (
                                        <img 
                                          src={TEAM_MEMBERS.find(m => m.id === task.assigneeId)?.avatar} 
                                          alt={TEAM_MEMBERS.find(m => m.id === task.assigneeId)?.name}
                                          className="w-6 h-6 rounded-full border-2 border-white shadow-sm"
                                          title={TEAM_MEMBERS.find(m => m.id === task.assigneeId)?.name}
                                        />
                                      ) : null}
                                    </div>
                                  )}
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
              </div>
            );
          })}
        </div>
      </DragDropContext>

      {/* Task Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md flex flex-col max-h-[90vh]">
            <div className="flex justify-between items-center p-4 border-b border-gray-200">
              <h3 className="text-lg font-bold font-title">{editingTask.id ? 'Modifier la tâche' : 'Nouvelle tâche'}</h3>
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
              {editingTask.id && (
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
              )}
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

      {/* Delete Confirmation Modal for Tasks */}
      {taskToDelete && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-sm overflow-hidden p-6 text-center">
            <Trash2 size={48} className="text-red-500 mx-auto mb-4" />
            <h3 className="text-xl font-bold font-title text-gray-900 mb-2">Supprimer la tâche ?</h3>
            <p className="text-gray-500 text-sm mb-6">Cette action est définitive. La tâche sera définitivement supprimée du tableau.</p>
            <div className="flex gap-3 justify-center">
              <button 
                onClick={() => setTaskToDelete(null)}
                className="px-4 py-2 text-gray-600 font-medium hover:bg-gray-100 rounded-lg transition w-full"
              >
                Annuler
              </button>
              <button 
                onClick={confirmDeleteTask}
                className="px-4 py-2 bg-red-600 text-white font-medium hover:bg-red-700 rounded-lg transition w-full"
              >
                Supprimer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
