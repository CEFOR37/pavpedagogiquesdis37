import React, { useState } from 'react';
import { useAppContext } from '../context';
import { Save, AlertTriangle } from 'lucide-react';

export function Settings() {
  const { state, dispatch } = useAppContext();
  const [geminiKey, setGeminiKey] = useState(state.geminiKey || '');
  const [isDemoMode, setIsDemoMode] = useState(state.isDemoMode);
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    localStorage.setItem('sdis_isDemoMode', isDemoMode.toString());

    dispatch({
      type: 'SET_CONFIG',
      payload: {
        isDemoMode,
        geminiKey: null,
        firebaseConfig: null
      }
    });

    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
        <h2 className="text-2xl font-bold font-title mb-6 border-b pb-2">Paramètres de l'Application</h2>
        
        <div className="space-y-6">
          {/* Mode de fonctionnement */}
          <div>
            <h3 className="text-lg font-medium mb-3">Mode de fonctionnement</h3>
            <div className="flex items-center gap-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input 
                  type="radio" 
                  checked={isDemoMode} 
                  onChange={() => setIsDemoMode(true)}
                  className="text-[#1565C0] focus:ring-[#1565C0]"
                />
                <span>Mode Démo (Données locales)</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input 
                  type="radio" 
                  checked={!isDemoMode} 
                  onChange={() => setIsDemoMode(false)}
                  className="text-[#1565C0] focus:ring-[#1565C0]"
                />
                <span>Mode Production (Firebase)</span>
              </label>
            </div>
            {!isDemoMode && (
              <div className="mt-4 p-4 bg-orange-50 border border-orange-200 rounded-md flex gap-3 text-orange-800 text-sm">
                <AlertTriangle className="shrink-0" size={20} />
                <p>Le mode production nécessite une configuration Firebase valide ci-dessous. Les données seront synchronisées avec le cloud.</p>
              </div>
            )}
          </div>

          {/* Configuration Firebase (Automatique) */}
          <div>
            <h3 className="text-lg font-medium mb-3">Configuration Firebase</h3>
            <p className="text-sm text-gray-500 mb-2">La base de données Firebase est configurée automatiquement et prête à l'emploi. Vous n'avez aucune action à effectuer ici.</p>
          </div>

          <div className="pt-4 border-t flex items-center justify-between">
            {saved ? (
              <span className="text-green-600 font-medium flex items-center gap-2">
                <Save size={20} /> Paramètres sauvegardés
              </span>
            ) : (
              <span></span>
            )}
            <button 
              onClick={handleSave}
              className="bg-[#1C2526] text-white px-6 py-2 rounded-md hover:bg-gray-800 transition-colors flex items-center gap-2"
            >
              <Save size={20} /> Sauvegarder
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
