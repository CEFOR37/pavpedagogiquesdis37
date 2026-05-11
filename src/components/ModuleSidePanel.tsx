import React from 'react';
import { Module } from '../types';
import { Edit2, ShieldAlert } from 'lucide-react';

interface Props {
  module: Module;
  onEdit: () => void;
  onClose: () => void;
}

export const ModuleSidePanel: React.FC<Props> = ({ module, onEdit, onClose }) => {
  return (
    <div className="w-96 bg-white border-l border-gray-200 shadow-xl shrink-0 flex flex-col h-full transform transition-transform">
      <div className="p-4 border-b border-gray-200 flex justify-between items-center bg-[#1C2526] text-white">
        <h2 className="text-lg font-bold font-title">{module.name}</h2>
        <button onClick={onClose} className="text-gray-300 hover:text-white">&times;</button>
      </div>
      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        <div>
          <span className="text-xs text-gray-500 uppercase font-bold tracking-wider">Type</span>
          <p className="mt-1 font-medium">{module.type}</p>
        </div>
        <div>
          <span className="text-xs text-gray-500 uppercase font-bold tracking-wider">Statut</span>
          <div className="mt-1 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
            {module.status}
          </div>
        </div>
        <div>
          <span className="text-xs text-gray-500 uppercase font-bold tracking-wider">Priorité</span>
          <div className="mt-1 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border border-[#E85D04] text-[#E85D04]">
            {module.priority}
          </div>
        </div>
        <div>
          <span className="text-xs text-gray-500 uppercase font-bold tracking-wider">Surface Totale</span>
          <p className="mt-1 font-medium">
            {(module.surface || 0) + (module.architectureSpecs?.superficieEtages || 0) + (module.architectureSpecs?.sousSol ? (module.architectureSpecs?.superficieSousSol || 0) : 0) + (module.architectureSpecs?.combles ? (module.architectureSpecs?.superficieCombles || 0) : 0)} m² 
            <span className="text-gray-400 text-sm ml-1">(RDC: {module.surface} m²)</span>
          </p>
        </div>
        <div>
          <span className="text-xs text-gray-500 uppercase font-bold tracking-wider">Budget</span>
          <p className="mt-1 font-medium">{module.budgetMin.toLocaleString()} € - {module.budgetMax.toLocaleString()} €</p>
          {module.budgetEstimation && (
            <p className="mt-1 text-sm text-[#E85D04] font-bold">
              IA: {module.budgetEstimation.totalMin.toLocaleString()} € - {module.budgetEstimation.totalMax.toLocaleString()} €
            </p>
          )}
        </div>
        <div>
          <span className="text-xs text-gray-500 uppercase font-bold tracking-wider flex items-center gap-1">
            <ShieldAlert size={14} /> Risques à couvrir
          </span>
          {module.risks && module.risks.length > 0 ? (
            <div className="mt-2 flex flex-wrap gap-2">
              {module.risks.map(r => (
                <span key={r} className="px-2 py-1 bg-red-100 text-red-800 text-xs rounded-md">
                  {r}
                </span>
              ))}
            </div>
          ) : (
            <p className="mt-1 text-sm text-gray-400 italic">Aucun risque identifié</p>
          )}
        </div>
        <div>
          <span className="text-xs text-gray-500 uppercase font-bold tracking-wider">Scénarios pédagogiques</span>
          {module.scenarios && module.scenarios.length > 0 ? (
            <div className="mt-2 flex flex-wrap gap-2">
              {module.scenarios.map(s => (
                <span key={s} className="px-2 py-1 bg-blue-50 text-blue-800 border border-blue-100 text-xs rounded-md">
                  {s}
                </span>
              ))}
            </div>
          ) : (
            <p className="mt-1 text-sm text-gray-400 italic">Aucun scénario défini</p>
          )}
        </div>
        <div>
          <span className="text-xs text-gray-500 uppercase font-bold tracking-wider">Formations applicables</span>
          {module.formations && module.formations.length > 0 ? (
            <div className="mt-2 flex flex-wrap gap-2">
              {module.formations.map(f => (
                <span key={f} className="px-2 py-1 bg-green-50 text-green-800 border border-green-100 text-xs rounded-md">
                  {f}
                </span>
              ))}
            </div>
          ) : (
            <p className="mt-1 text-sm text-gray-400 italic">Aucune formation définie</p>
          )}
        </div>
      </div>
      <div className="p-4 border-t border-gray-200">
        <button 
          onClick={onEdit}
          className="w-full flex items-center justify-center gap-2 bg-[#1C2526] text-white py-2 px-4 rounded-md hover:bg-black transition-colors"
        >
          <Edit2 size={16} /> Éditer la fiche
        </button>
      </div>
    </div>
  );
};
