import React from 'react';
import { useAppContext } from '../context';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import { Euro, ArrowLeft } from 'lucide-react';

import { Page } from '../types';

export function Budget({ onNavigate }: { onNavigate?: (page: Page) => void }) {
  const { state } = useAppContext();

  const COLORS = ['#1565C0', '#E85D04', '#2E7D32', '#C0392B', '#8E44AD', '#F39C12', '#16A085', '#34495E'];

  // Aggréger tous les budgets breakdown de tous les modules
  const allBreakdowns: { category: string; cost: number }[] = [];
  state.modules.forEach(m => {
    if (m.budgetBreakdown) {
      allBreakdowns.push(...m.budgetBreakdown);
    }
  });

  // Regrouper par catégorie
  const groupedBreakdown = allBreakdowns.reduce((acc, curr) => {
    acc[curr.category] = (acc[curr.category] || 0) + curr.cost;
    return acc;
  }, {} as Record<string, number>);

  const chartData = Object.keys(groupedBreakdown).map(key => ({
    name: key,
    value: groupedBreakdown[key]
  })).sort((a, b) => b.value - a.value);

  const totalEstimate = state.modules.reduce((acc, m) => acc + (m.estimatedBudget || m.budgetMax), 0);
  const totalAI = chartData.reduce((acc, curr) => acc + curr.value, 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        {onNavigate && (
          <button 
            onClick={() => onNavigate('dashboard')}
            className="p-2 bg-white border border-gray-200 rounded-md shadow-sm hover:bg-gray-50 text-gray-600"
          >
            <ArrowLeft size={20} />
          </button>
        )}
        <h2 className="text-2xl font-bold font-title">Détail du Budget Global</h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 flex items-center gap-4">
          <div className="p-4 rounded-full bg-orange-50 text-orange-600">
            <Euro size={32} />
          </div>
          <div>
            <p className="text-sm text-gray-500 font-medium">Budget Total Provisoire / Estimé</p>
            <p className="text-3xl font-bold font-title">{totalEstimate.toLocaleString()} €</p>
          </div>
        </div>
        
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 flex items-center gap-4">
           <div className="p-4 rounded-full bg-blue-50 text-blue-600">
            <Euro size={32} />
          </div>
          <div>
            <p className="text-sm text-gray-500 font-medium">Total détaillé par l'IA</p>
            <p className="text-3xl font-bold font-title">{totalAI.toLocaleString()} €</p>
          </div>
        </div>
      </div>

      <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
        <h3 className="text-lg font-bold font-title mb-6">Répartition Globale par Poste de Dépense</h3>
        {chartData.length > 0 ? (
          <div className="flex flex-col lg:flex-row items-center gap-8">
            <div className="w-full lg:w-1/2 h-80">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={chartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={80}
                    outerRadius={120}
                    paddingAngle={2}
                    dataKey="value"
                  >
                    {chartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value: number) => `${value.toLocaleString()} €`} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
            
            <div className="w-full lg:w-1/2">
              <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2">
                {chartData.map((item, idx) => (
                  <div key={item.name} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-100">
                    <div className="flex items-center gap-3">
                      <div 
                        className="w-4 h-4 rounded-full" 
                        style={{ backgroundColor: COLORS[idx % COLORS.length] }}
                      ></div>
                      <span className="font-medium text-gray-700 capitalize">{item.name}</span>
                    </div>
                    <span className="font-bold text-gray-900">{item.value.toLocaleString()} €</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="text-center py-12 text-gray-500">
            <p>Aucun détail budgétaire généré par l'IA n'est disponible pour le moment.</p>
            <p className="text-sm mt-2">Utilisez l'assistant IA dans la vue Plan 2D pour estimer le budget des modules.</p>
          </div>
        )}
      </div>
      
      <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
        <h3 className="text-lg font-bold font-title mb-6">Détail par Module (Généré par l'IA)</h3>
        
        <div className="space-y-6">
          {state.modules.filter(m => m.budgetBreakdown && m.budgetBreakdown.length > 0).map(module => (
            <div key={module.id} className="border border-gray-200 rounded-lg overflow-hidden">
              <div className="bg-gray-50 px-4 py-3 border-b border-gray-200 flex justify-between items-center">
                <h4 className="font-bold text-gray-800">{module.name}</h4>
                <span className="font-bold text-[#E85D04]">{module.estimatedBudget?.toLocaleString()} €</span>
              </div>
              <div className="p-4 bg-white">
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                  {module.budgetBreakdown!.map((item, idx) => (
                    <div key={idx} className="flex justify-between items-end border-b border-gray-100 pb-2">
                      <span className="text-sm text-gray-600 capitalize">{item.category}</span>
                      <span className="font-medium text-gray-900">{item.cost.toLocaleString()} €</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))}

          {state.modules.filter(m => m.budgetBreakdown && m.budgetBreakdown.length > 0).length === 0 && (
             <p className="text-gray-500 text-center py-4">Aucun module n'a de budget détaillé estimé.</p>
          )}
        </div>
      </div>
    </div>
  );
}
