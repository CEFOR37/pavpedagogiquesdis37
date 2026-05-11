import React from 'react';
import { useAppContext } from '../context';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar } from 'recharts';
import { Activity, AlertTriangle, CheckCircle, Clock, Users } from 'lucide-react';
import { Page } from '../types';
import { TEAM_MEMBERS } from '../mockData';

interface DashboardProps {
  onNavigate?: (page: Page) => void;
}

export function Dashboard({ onNavigate }: DashboardProps) {
  const { state } = useAppContext();

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const stats = [
    { label: 'Modules Validés', value: state.modules.filter(m => m.status === 'validé').length, icon: CheckCircle, color: 'text-green-600', target: 'plan' as Page },
    { label: 'En Construction', value: state.modules.filter(m => m.status === 'en construction').length, icon: Activity, color: 'text-blue-600', target: 'plan' as Page },
    { label: 'Tâches en retard', value: state.tasks.filter(t => {
      const due = new Date(t.dueDate);
      due.setHours(0, 0, 0, 0);
      return due < todayStart && t.status !== 'Terminé';
    }).length, icon: AlertTriangle, color: 'text-red-600', target: 'kanban' as Page },
    { label: 'Budget Total Estimé', value: `${(state.modules.reduce((acc, m) => acc + (m.estimatedBudget || m.budgetMax), 0) / 1000).toFixed(0)}k€`, icon: Clock, color: 'text-orange-600', target: 'budget' as Page },
  ];

  const phaseData = [
    { name: 'Phase 1', budget: state.modules.filter(m => m.phase === '1').reduce((acc, m) => acc + m.budgetMax, 0) },
    { name: 'Phase 2', budget: state.modules.filter(m => m.phase === '2').reduce((acc, m) => acc + m.budgetMax, 0) },
    { name: 'Phase 3', budget: state.modules.filter(m => m.phase === '3').reduce((acc, m) => acc + m.budgetMax, 0) },
  ];

  const riskCounts: Record<string, number> = {};
  state.modules.forEach(m => {
    m.risks.forEach(r => {
      riskCounts[r] = (riskCounts[r] || 0) + 1;
    });
  });
  const riskData = Object.keys(riskCounts).map(key => ({ subject: key, A: riskCounts[key], fullMark: state.modules.length }));

  // --- Données pour les nouveaux widgets ---
  
  // Widget 1: Échéances critiques
  const upcomingDeadlines = state.modules
    .filter(m => m.deadline && m.status !== 'validé')
    .sort((a, b) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime())
    .slice(0, 5);

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'critique': return 'bg-[#8B1A1A] text-white';
      case 'haute': return 'bg-[#E85D04] text-white';
      case 'moyenne': return 'bg-[#F9A825] text-white';
      case 'faible': return 'bg-[#2E7D32] text-white';
      default: return 'bg-gray-200 text-gray-800';
    }
  };

  const getPriorityColorHex = (priority: string) => {
    switch (priority) {
      case 'critique': return '#8B1A1A';
      case 'haute': return '#E85D04';
      case 'moyenne': return '#F9A825';
      case 'faible': return '#2E7D32';
      default: return '#9CA3AF';
    }
  };

  // Widget 2: Répartition des tâches par priorité
  const activeTasks = state.tasks.filter(t => t.status !== 'Terminé' && t.status !== 'Annulé');
  const taskCount = activeTasks.length;
  const tasksByPriority = {
    critique: activeTasks.filter(t => t.priority === 'critique').length,
    haute: activeTasks.filter(t => t.priority === 'haute').length,
    moyenne: activeTasks.filter(t => t.priority === 'moyenne').length,
    faible: activeTasks.filter(t => t.priority === 'faible').length,
  };

  // Widget 3: Avancement des modules par phase
  const allPhases = ['1', '2', '3', 'À définir'];
  const phaseProgress = allPhases.map(phaseName => {
    const modulesInPhase = state.modules.filter(m => m.phase === phaseName);
    const validCount = modulesInPhase.filter(m => m.status === 'validé').length;
    const totalCount = modulesInPhase.length;
    const uniqueStatuses = Array.from(new Set(modulesInPhase.map(m => m.status)));
    return {
      name: phaseName,
      valid: validCount,
      total: totalCount,
      statuses: uniqueStatuses
    };
  }).filter(p => p.total > 0);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat, i) => (
          <div 
            key={i} 
            className={`bg-white p-4 rounded-lg shadow-sm border border-gray-200 flex items-center gap-4 ${onNavigate && stat.target ? 'cursor-pointer hover:border-[#1565C0] hover:shadow-md transition-all' : ''}`}
            onClick={() => onNavigate && stat.target && onNavigate(stat.target)}
          >
            <div className={`p-3 rounded-full bg-gray-50 ${stat.color}`}>
              <stat.icon size={24} />
            </div>
            <div>
              <p className="text-sm text-gray-500 font-medium">{stat.label}</p>
              <p className="text-2xl font-bold font-title">{stat.value}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div 
          className={`bg-white p-4 rounded-lg shadow-sm border border-gray-200 ${onNavigate ? 'cursor-pointer hover:border-[#1565C0] hover:shadow-md transition-all' : ''}`}
          onClick={() => onNavigate && onNavigate('plan')}
        >
          <h3 className="text-lg font-bold font-title mb-4">Budget par Phase (€)</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={phaseData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="budget" fill="#E85D04" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div 
          className={`bg-white p-4 rounded-lg shadow-sm border border-gray-200 ${onNavigate ? 'cursor-pointer hover:border-[#1565C0] hover:shadow-md transition-all' : ''}`}
          onClick={() => onNavigate && onNavigate('plan')}
        >
          <h3 className="text-lg font-bold font-title mb-4">Couverture des Risques</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart cx="50%" cy="50%" outerRadius="80%" data={riskData}>
                <PolarGrid />
                <PolarAngleAxis dataKey="subject" tick={{fontSize: 12}} />
                <PolarRadiusAxis angle={30} domain={[0, 'dataMax']} />
                <Radar name="Modules" dataKey="A" stroke="#8B1A1A" fill="#C0392B" fillOpacity={0.6} />
                <Tooltip />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Nouvelle rangée de widgets */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* WIDGET 1 : Échéances critiques */}
        <div 
          className={`bg-white rounded-lg shadow-sm border border-gray-200 p-4 ${onNavigate ? 'cursor-pointer hover:border-[#1565C0] hover:shadow-md transition-all' : ''}`}
          onClick={() => onNavigate && onNavigate('kanban')}
        >
          <h3 className="text-lg font-bold font-title mb-4">Échéances critiques</h3>
          {upcomingDeadlines.length === 0 ? (
            <p className="text-sm text-gray-500">Aucune échéance à venir</p>
          ) : (
            <div className="space-y-3">
              {upcomingDeadlines.map(module => {
                const deadline = new Date(module.deadline);
                deadline.setHours(0, 0, 0, 0);
                const isOverdue = deadline < todayStart;
                return (
                  <div key={module.id} className={`flex justify-between items-center p-2 rounded-md border border-gray-100 ${isOverdue ? 'bg-red-50' : 'bg-gray-50'}`}>
                    <div className="flex flex-col">
                      <span className="text-sm font-medium text-gray-800">{module.name}</span>
                      <span className={`text-xs ${isOverdue ? 'text-red-600 font-bold' : 'text-gray-500'}`}>
                        {new Date(module.deadline).toLocaleDateString()}
                      </span>
                    </div>
                    <span className={`text-xs px-2 py-1 rounded-full capitalize ${getPriorityColor(module.priority)}`}>
                      {module.priority}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* WIDGET 2 : Tâches actives par priorité */}
        <div 
          className={`bg-white rounded-lg shadow-sm border border-gray-200 p-4 ${onNavigate ? 'cursor-pointer hover:border-[#1565C0] hover:shadow-md transition-all' : ''}`}
          onClick={() => onNavigate && onNavigate('kanban')}
        >
          <h3 className="text-lg font-bold font-title mb-4">Tâches actives par priorité</h3>
          <div className="space-y-4">
            {(['critique', 'haute', 'moyenne', 'faible'] as const).map(prio => {
              const count = tasksByPriority[prio];
              const percentage = taskCount === 0 ? 0 : Math.round((count / taskCount) * 100);
              return (
                <div key={prio} className="space-y-1">
                  <div className="flex justify-between text-sm">
                    <span className="capitalize font-medium text-gray-700">{prio}</span>
                    <span className="text-gray-500">{count} tâche(s)</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div 
                      className="h-2 rounded-full" 
                      style={{ 
                        width: `${percentage}%`,
                        backgroundColor: getPriorityColorHex(prio)
                      }}
                    ></div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* WIDGET 3 : Charge de l'équipe */}
        <div 
          className={`bg-white rounded-lg shadow-sm border border-gray-200 p-4 ${onNavigate ? 'cursor-pointer hover:border-[#1565C0] hover:shadow-md transition-all' : ''}`}
          onClick={() => onNavigate && onNavigate('kanban')}
        >
          <h3 className="text-lg font-bold font-title mb-4 flex items-center gap-2">
            <Users size={20} className="text-[#1565C0]" />
            Charge de l'équipe
          </h3>
          <div className="space-y-4">
            {TEAM_MEMBERS.map(member => {
              const memberTasks = activeTasks.filter(t => t.assigneeId === member.id);
              const count = memberTasks.length;
              const overdueCount = memberTasks.filter(t => {
                const due = new Date(t.dueDate);
                due.setHours(0,0,0,0);
                return due < todayStart;
              }).length;
              
              if (count === 0) return null;

              return (
                <div key={member.id} className="flex items-center gap-3">
                  <img src={member.avatar} alt={member.name} className="w-8 h-8 rounded-full bg-gray-200" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">{member.name}</p>
                    <p className="text-xs text-gray-500 truncate">{member.role}</p>
                  </div>
                  <div className="text-right">
                    <span className="text-sm font-bold">{count} tâche{count > 1 ? 's' : ''}</span>
                    {overdueCount > 0 && (
                      <p className="text-xs text-red-600 font-medium">{overdueCount} en retard</p>
                    )}
                  </div>
                </div>
              );
            })}
            {activeTasks.filter(t => t.assigneeId).length === 0 && (
              <p className="text-sm text-gray-500 text-center py-4">Aucune tâche assignée</p>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
