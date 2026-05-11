import React, { useState, KeyboardEvent } from 'react';
import { Module, ModuleType } from '../types';
import { X, Save, Bot, Loader2, Upload, FileText, Trash2 } from 'lucide-react';
import { analyzeArchitecture, estimateBudget } from '../services/geminiService';
import { useAppContext } from '../context';
import { toast } from 'sonner';

interface TagInputProps {
  tags: string[];
  onChange: (tags: string[]) => void;
  placeholder?: string;
  label: string;
}

const TagInput: React.FC<TagInputProps> = ({ tags, onChange, placeholder, label }) => {
  const [inputValue, setInputValue] = useState('');

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const val = inputValue.trim();
      if (val && !tags.includes(val)) {
        onChange([...tags, val]);
      }
      setInputValue('');
    }
  };

  const removeTag = (tagToRemove: string) => {
    onChange(tags.filter(t => t !== tagToRemove));
  };

  const currentTags = tags || [];

  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
      <div className="border border-gray-300 rounded p-2 focus-within:ring-2 focus-within:ring-[#8B1A1A] focus-within:border-[#8B1A1A] bg-white min-h-[80px]">
        <div className="flex flex-wrap gap-2 mb-2">
          {currentTags.map(tag => (
            <span key={tag} className="flex items-center gap-1 bg-gray-100 text-gray-800 px-2 py-1 rounded-md text-sm border border-gray-200">
              {tag}
              <button 
                type="button" 
                onClick={() => removeTag(tag)} 
                className="text-gray-500 hover:text-red-500 rounded-full hover:bg-gray-200 p-0.5"
                title="Retirer"
              >
                <X size={14} />
              </button>
            </span>
          ))}
        </div>
        <input
          type="text"
          value={inputValue}
          onChange={e => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={currentTags.length === 0 ? placeholder : "Ajouter un autre... (Appuyez sur Entrée)"}
          className="w-full outline-none text-sm bg-transparent"
        />
      </div>
      <p className="text-xs text-gray-500 mt-1">Appuyez sur Entrée pour valider chaque élément.</p>
    </div>
  );
};

interface Props {
  module: Module;
  onClose: () => void;
  onSave: (module: Module) => void;
}

export const ModuleEditModal: React.FC<Props> = ({ module, onClose, onSave }) => {
  const { state, dispatch } = useAppContext();
  const [editForm, setEditForm] = useState<Module>(module);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');
  
  const totalSurface = (editForm.surface || 0) 
    + (editForm.architectureSpecs?.superficieEtages || 0)
    + (editForm.architectureSpecs?.sousSol ? (editForm.architectureSpecs?.superficieSousSol || 0) : 0)
    + (editForm.architectureSpecs?.combles ? (editForm.architectureSpecs?.superficieCombles || 0) : 0);

  const apiKey = state.geminiKey || process.env.GEMINI_API_KEY;

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    const newDoc = {
      id: `doc_${Date.now()}`,
      name: file.name,
      type: file.type,
      url: URL.createObjectURL(file), // Mock url pour preview
      moduleId: editForm.id,
      uploadDate: new Date().toISOString(),
      size: file.size
    };
    
    dispatch({ type: 'ADD_DOCUMENT', payload: newDoc });
    toast.success(`${file.name} ajouté (Simulé temporairement pour le prototype)`);
    e.target.value = '';
  };

  const handleDeleteDocument = (docId: string) => {
    dispatch({ type: 'DELETE_DOCUMENT', payload: docId });
  };

  const handleAiArchitecture = async () => {
    if (!apiKey) {
      setAiError('Clé API manquante.');
      return;
    }
    setIsAiLoading(true);
    setAiError('');
    try {
      const arch = await analyzeArchitecture(editForm, apiKey);
      setEditForm(prev => ({ ...prev, architecture: arch }));
    } catch (err: any) {
      setAiError(err.message || 'Erreur lors de l\'analyse');
    } finally {
      setIsAiLoading(false);
    }
  };

  const handleAiBudget = async () => {
    if (!apiKey) {
      setAiError('Clé API manquante.');
      return;
    }
    setIsAiLoading(true);
    setAiError('');
    try {
      const budget = await estimateBudget(editForm, apiKey);
      setEditForm(prev => ({ 
        ...prev, 
        budgetEstimation: budget,
        budgetMin: budget.totalMin,
        budgetMax: budget.totalMax
      }));
    } catch (err: any) {
      setAiError(err.message || 'Erreur lors de l\'estimation');
    } finally {
      setIsAiLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl flex flex-col max-h-[90vh]">
        <div className="flex justify-between items-center p-4 border-b border-gray-200 bg-[#1C2526] text-white">
          <div className="flex items-center gap-2 w-1/2">
            <input 
              type="text" 
              value={editForm.name} 
              onChange={e => setEditForm({...editForm, name: e.target.value})}
              placeholder="Nom du module..."
              className="bg-[#2A3638] text-xl font-bold font-title border border-[#3E4E50] rounded px-3 py-1 hover:border-gray-400 focus:bg-white focus:text-black focus:outline-none w-full transition-colors"
            />
          </div>
          <button onClick={onClose} className="text-gray-300 hover:text-white p-1 rounded hover:bg-gray-700 transition">
            <X size={24} />
          </button>
        </div>
        
        <div className="flex-1 overflow-y-auto p-6 space-y-8">
          {aiError && (
            <div className="bg-red-50 text-red-600 p-3 rounded border border-red-200 text-sm">
              {aiError}
            </div>
          )}

          <div className="grid grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
              <select 
                value={editForm.type}
                onChange={e => setEditForm({...editForm, type: e.target.value as ModuleType})}
                className="w-full border border-gray-300 rounded p-2"
              >
                <option value="ZONE">ZONE (Rectangle)</option>
                <option value="SILO">SILO (Cercle)</option>
                <option value="PAVILLON">PAVILLON (Forme libre)</option>
                <option value="VOIE">VOIE</option>
                <option value="BUFFER">BUFFER</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Surface au sol / RDC (m²)</label>
              <input 
                type="number" 
                value={editForm.surface}
                onChange={e => {
                  const newSurface = Number(e.target.value) || 0;
                  let newShape = { ...editForm.shape };
                  if (newSurface > 0) {
                    if (newShape.type === 'ZONE' && newShape.width && newShape.height) {
                      const currentArea = (newShape.width / 10) * (newShape.height / 10);
                      const scaleFactor = Math.sqrt(newSurface / (currentArea || 1));
                      newShape.width = Math.round(newShape.width * scaleFactor);
                      newShape.height = Math.round(newShape.height * scaleFactor);
                    } else if (newShape.type === 'SILO') {
                      newShape.r = Math.round(Math.sqrt(newSurface / Math.PI) * 10);
                    }
                  }
                  setEditForm({...editForm, surface: newSurface, shape: newShape});
                }}
                className="w-full border border-gray-300 rounded p-2"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Statut du projet</label>
              <select 
                value={editForm.status || 'Non démarré'}
                onChange={e => setEditForm({...editForm, status: e.target.value as any})}
                className="w-full border border-gray-300 rounded p-2"
              >
                <option value="Non démarré">Non démarré</option>
                <option value="En réflexion">En réflexion</option>
                <option value="Devis en cours">Devis en cours</option>
                <option value="En validation">En validation</option>
                <option value="Validé">Validé</option>
                <option value="En travaux">En travaux</option>
                <option value="Opérationnel">Opérationnel</option>
                <option value="Reporté">Reporté</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Priorité (Arbitrage)</label>
              <select 
                value={editForm.priority || 'Optionnel'}
                onChange={e => setEditForm({...editForm, priority: e.target.value as any})}
                className="w-full border border-gray-300 rounded p-2"
              >
                <option value="Indispensable (Phase 1)">Indispensable (Phase 1)</option>
                <option value="Fortement recommandé">Fortement recommandé</option>
                <option value="Envisageable (Phase 2)">Envisageable (Phase 2)</option>
                <option value="Optionnel">Optionnel</option>
              </select>
            </div>
          </div>
          
          <div className="bg-blue-50 p-3 rounded-md border border-blue-100 flex justify-between items-center">
            <span className="text-blue-800 font-medium">Surface Totale Estimée (RDC + Étages + S-S + Combles) :</span>
            <span className="text-blue-900 font-bold text-lg">{totalSurface} m²</span>
          </div>

          <div className="space-y-4">
            <h3 className="text-lg font-bold border-b border-gray-200 pb-2">Caractéristiques Architecturales (Saisie manuelle)</h3>
            <p className="text-sm text-gray-500 mb-4">Pour un calcul plus précis du budget et une génération architecturale ciblée, veuillez renseigner vos choix. Si vous êtes novice, laissez l'IA générer pour vous à partir des informations de base.</p>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {(editForm.type === 'ZONE' || editForm.type === 'PAVILLON') && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Nombre d'étages (hors RDC)</label>
                    <input 
                      type="number" 
                      min="0"
                      value={editForm.architectureSpecs?.nombreEtages || 0}
                      onChange={e => setEditForm({...editForm, architectureSpecs: {...editForm.architectureSpecs, nombreEtages: Number(e.target.value)}})}
                      className="w-full border border-gray-300 rounded p-2"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Surface des étages (m²)</label>
                    <input 
                      type="number" 
                      min="0"
                      value={editForm.architectureSpecs?.superficieEtages || ''}
                      onChange={e => setEditForm({...editForm, architectureSpecs: {...editForm.architectureSpecs, superficieEtages: Number(e.target.value)}})}
                      className="w-full border border-gray-300 rounded p-2"
                    />
                  </div>
                  <div className="flex flex-col gap-2 mt-6">
                    <label className="flex items-center gap-2">
                      <input 
                        type="checkbox" 
                        checked={editForm.architectureSpecs?.sousSol || false}
                        onChange={e => setEditForm({...editForm, architectureSpecs: {...editForm.architectureSpecs, sousSol: e.target.checked}})}
                        className="w-4 h-4 text-[#8B1A1A] focus:ring-[#8B1A1A]"
                      />
                      <span className="text-sm font-medium text-gray-700">Avec sous-sol</span>
                    </label>
                  </div>

                  {editForm.architectureSpecs?.sousSol && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Surface sous-sol (m²)</label>
                      <input 
                        type="number" 
                        min="0"
                        value={editForm.architectureSpecs?.superficieSousSol || ''}
                        onChange={e => setEditForm({...editForm, architectureSpecs: {...editForm.architectureSpecs, superficieSousSol: Number(e.target.value)}})}
                        className="w-full border border-gray-300 rounded p-2"
                      />
                    </div>
                  )}

                  <div className="flex flex-col gap-2 mt-6">
                    <label className="flex items-center gap-2">
                      <input 
                        type="checkbox" 
                        checked={editForm.architectureSpecs?.combles || false}
                        onChange={e => setEditForm({...editForm, architectureSpecs: {...editForm.architectureSpecs, combles: e.target.checked}})}
                        className="w-4 h-4 text-[#8B1A1A] focus:ring-[#8B1A1A]"
                      />
                      <span className="text-sm font-medium text-gray-700">Avec combles</span>
                    </label>
                  </div>

                  {editForm.architectureSpecs?.combles && (
                    <>
                      <div className="flex items-center gap-2 mt-6">
                        <input 
                          type="checkbox" 
                          id="comblesAmenageables"
                          checked={editForm.architectureSpecs?.comblesAmenageables || false}
                          onChange={e => setEditForm({...editForm, architectureSpecs: {...editForm.architectureSpecs, comblesAmenageables: e.target.checked}})}
                          className="w-4 h-4 text-[#8B1A1A] focus:ring-[#8B1A1A]"
                        />
                        <label htmlFor="comblesAmenageables" className="text-sm font-medium text-gray-700">Accessibles / Aménageables</label>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Surface combles (m²)</label>
                        <input 
                          type="number" 
                          min="0"
                          value={editForm.architectureSpecs?.superficieCombles || ''}
                          onChange={e => setEditForm({...editForm, architectureSpecs: {...editForm.architectureSpecs, superficieCombles: Number(e.target.value)}})}
                          className="w-full border border-gray-300 rounded p-2"
                        />
                      </div>
                    </>
                  )}

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Type de construction</label>
                    <select 
                      value={editForm.architectureSpecs?.typeConstruction || ''}
                      onChange={e => setEditForm({...editForm, architectureSpecs: {...editForm.architectureSpecs, typeConstruction: e.target.value as any}})}
                      className="w-full border border-gray-300 rounded p-2"
                    >
                      <option value="">(Non défini)</option>
                      <option value="Bois">Bois</option>
                      <option value="Parpaing">Parpaing</option>
                      <option value="Béton banché">Béton banché</option>
                      <option value="Métallique">Métallique</option>
                      <option value="Mixte">Mixte</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Type de charpente</label>
                    <select 
                      value={editForm.architectureSpecs?.typeCharpente || ''}
                      onChange={e => setEditForm({...editForm, architectureSpecs: {...editForm.architectureSpecs, typeCharpente: e.target.value as any}})}
                      className="w-full border border-gray-300 rounded p-2"
                    >
                      <option value="">(Non défini)</option>
                      <option value="Traditionnelle">Traditionnelle</option>
                      <option value="Fermette (Américaine)">Fermette (Américaine)</option>
                      <option value="Métallique">Métallique</option>
                      <option value="Toit Plat">Toit Plat</option>
                    </select>
                  </div>

                  <div className="flex flex-col gap-2 mt-6">
                    <label className="flex items-center gap-2">
                      <input 
                        type="checkbox" 
                        checked={editForm.architectureSpecs?.toitureAccessible || false}
                        onChange={e => setEditForm({...editForm, architectureSpecs: {...editForm.architectureSpecs, toitureAccessible: e.target.checked}})}
                        className="w-4 h-4 text-[#8B1A1A] focus:ring-[#8B1A1A]"
                      />
                      <span className="text-sm font-medium text-gray-700">Toiture accessible</span>
                    </label>
                    <label className="flex items-center gap-2">
                      <input 
                        type="checkbox" 
                        checked={editForm.architectureSpecs?.optionsPV || false}
                        onChange={e => setEditForm({...editForm, architectureSpecs: {...editForm.architectureSpecs, optionsPV: e.target.checked}})}
                        className="w-4 h-4 text-[#8B1A1A] focus:ring-[#8B1A1A]"
                      />
                      <span className="text-sm font-medium text-gray-700">Panneaux photovoltaïques</span>
                    </label>
                  </div>

                  {editForm.architectureSpecs?.optionsPV && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Surface PV (m²)</label>
                      <input 
                        type="number" 
                        min="0"
                        value={editForm.architectureSpecs?.surfacePV || ''}
                        onChange={e => setEditForm({...editForm, architectureSpecs: {...editForm.architectureSpecs, surfacePV: Number(e.target.value)}})}
                        className="w-full border border-gray-300 rounded p-2"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Bornes électriques (V.E.)</label>
                    <input 
                      type="number" 
                      min="0"
                      value={editForm.architectureSpecs?.bornesIRVE || ''}
                      onChange={e => setEditForm({...editForm, architectureSpecs: {...editForm.architectureSpecs, bornesIRVE: Number(e.target.value)}})}
                      className="w-full border border-gray-300 rounded p-2"
                    />
                  </div>
                </>
              )}

              {editForm.type === 'SILO' && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Volume (m³)</label>
                    <input 
                      type="number" 
                      min="0"
                      value={editForm.architectureSpecs?.volume || ''}
                      onChange={e => setEditForm({...editForm, architectureSpecs: {...editForm.architectureSpecs, volume: Number(e.target.value)}})}
                      className="w-full border border-gray-300 rounded p-2"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Hauteur (m)</label>
                    <input 
                      type="number" 
                      min="0"
                      value={editForm.architectureSpecs?.hauteurSilo || ''}
                      onChange={e => setEditForm({...editForm, architectureSpecs: {...editForm.architectureSpecs, hauteurSilo: Number(e.target.value)}})}
                      className="w-full border border-gray-300 rounded p-2"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Matériau du silo</label>
                    <select 
                      value={editForm.architectureSpecs?.materiauSilo || ''}
                      onChange={e => setEditForm({...editForm, architectureSpecs: {...editForm.architectureSpecs, materiauSilo: e.target.value as any}})}
                      className="w-full border border-gray-300 rounded p-2"
                    >
                      <option value="">(Non défini)</option>
                      <option value="Acier">Acier</option>
                      <option value="Béton">Béton</option>
                      <option value="Inox">Inox</option>
                      <option value="Autre">Autre</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Type de stockage</label>
                    <select 
                      value={editForm.architectureSpecs?.typeStockage || ''}
                      onChange={e => setEditForm({...editForm, architectureSpecs: {...editForm.architectureSpecs, typeStockage: e.target.value as any}})}
                      className="w-full border border-gray-300 rounded p-2"
                    >
                      <option value="">(Non défini)</option>
                      <option value="Liquide">Liquide / Gaz</option>
                      <option value="Céréales">Céréales</option>
                      <option value="Poudre">Poudre</option>
                      <option value="Pellets">Pellets / Granulés</option>
                      <option value="Autre">Autre</option>
                    </select>
                  </div>
                  <div className="flex flex-col gap-2 mt-6">
                    <label className="flex items-center gap-2">
                      <input 
                        type="checkbox" 
                        checked={editForm.architectureSpecs?.presenceEchelleCrinoline || false}
                        onChange={e => setEditForm({...editForm, architectureSpecs: {...editForm.architectureSpecs, presenceEchelleCrinoline: e.target.checked}})}
                        className="w-4 h-4 text-[#8B1A1A] focus:ring-[#8B1A1A]"
                      />
                      <span className="text-sm font-medium text-gray-700">Échelle à crinoline / Accès haut</span>
                    </label>
                  </div>
                </>
              )}

              {editForm.type === 'VOIE' && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Longueur (m)</label>
                    <input 
                      type="number" 
                      min="0"
                      value={editForm.architectureSpecs?.longueurVoie || ''}
                      onChange={e => setEditForm({...editForm, architectureSpecs: {...editForm.architectureSpecs, longueurVoie: Number(e.target.value)}})}
                      className="w-full border border-gray-300 rounded p-2"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Largeur (m)</label>
                    <input 
                      type="number" 
                      min="0"
                      value={editForm.architectureSpecs?.largeurVoie || ''}
                      onChange={e => setEditForm({...editForm, architectureSpecs: {...editForm.architectureSpecs, largeurVoie: Number(e.target.value)}})}
                      className="w-full border border-gray-300 rounded p-2"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Revêtement</label>
                    <select 
                      value={editForm.architectureSpecs?.revetement || ''}
                      onChange={e => setEditForm({...editForm, architectureSpecs: {...editForm.architectureSpecs, revetement: e.target.value as any}})}
                      className="w-full border border-gray-300 rounded p-2"
                    >
                      <option value="">(Non défini)</option>
                      <option value="Enrobé">Enrobé (Macadam)</option>
                      <option value="Béton">Béton</option>
                      <option value="Grave">Grave (Chemin)</option>
                      <option value="Terre">Terre cuite / naturelle</option>
                      <option value="Autre">Autre</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Résistance Tonnage (V.L. / P.L.)</label>
                    <input 
                      type="number" 
                      min="0"
                      placeholder="ex: 19 ou 32"
                      value={editForm.architectureSpecs?.resistanceTonnage || ''}
                      onChange={e => setEditForm({...editForm, architectureSpecs: {...editForm.architectureSpecs, resistanceTonnage: Number(e.target.value)}})}
                      className="w-full border border-gray-300 rounded p-2"
                    />
                    <p className="text-xs text-gray-500 mt-1">Ex: 19t ou 32t pour véhicules de secours</p>
                  </div>
                </>
              )}

              <div className="md:col-span-2 lg:col-span-3">
                <label className="block text-sm font-medium text-gray-700 mb-1">Description libre / Autres options</label>
                <textarea 
                  value={editForm.architectureSpecs?.descriptionArchitecturale || ''}
                  onChange={e => setEditForm({...editForm, architectureSpecs: {...editForm.architectureSpecs, descriptionArchitecturale: e.target.value}})}
                  className="w-full border border-gray-300 rounded p-2 h-20 resize-none"
                  placeholder="Ex: Local de stockage amiante, cuve de récupération d'eau..."
                />
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-lg font-bold border-b border-gray-200 pb-2">Couverture des Risques & Réglementation</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <TagInput
                label="Risques Identifiés"
                tags={editForm.risks || []}
                onChange={(newTags) => setEditForm({ ...editForm, risks: newTags })}
                placeholder="Ex: Incendie, Risque chimique, Effondrement..."
              />
              <TagInput
                label="Scénarios Pédagogiques"
                tags={editForm.scenarios || []}
                onChange={(newTags) => setEditForm({ ...editForm, scenarios: newTags })}
                placeholder="Ex: Feu de cave, Sauvetage de plain-pied..."
              />
            </div>
            
            <div className="mt-4">
              <TagInput
                label="Formations Applicables"
                tags={editForm.formations || []}
                onChange={(newTags) => setEditForm({ ...editForm, formations: newTags })}
                placeholder="Ex: FAE INC, Maintien des acquis, FAE SAP..."
              />
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-bold">Architecture & IA</h3>
              <button 
                onClick={handleAiArchitecture}
                disabled={isAiLoading}
                className="flex items-center gap-2 bg-[#E85D04] text-white px-3 py-1.5 rounded hover:bg-[#c74e03] disabled:opacity-50"
              >
                {isAiLoading ? <Loader2 size={16} className="animate-spin" /> : <Bot size={16} />}
                Générer (IA)
              </button>
            </div>
            {editForm.architecture ? (
              <div className="bg-gray-50 p-4 rounded border border-gray-200 text-sm grid grid-cols-2 gap-4">
                <div><strong>Niveaux:</strong> {editForm.architecture.niveaux}</div>
                <div><strong>Fondations:</strong> {editForm.architecture.fondations}</div>
                <div><strong>Toiture:</strong> {editForm.architecture.toiture}</div>
                <div><strong>Structure:</strong> {editForm.architecture.structurePrincipale}</div>
                <div className="col-span-2"><strong>Notes:</strong> {editForm.architecture.notesArchitecte}</div>
              </div>
            ) : (
              <p className="text-sm text-gray-500 italic">Aucune architecture définie.</p>
            )}
          </div>

          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-bold">Estimation Budgétaire & IA</h3>
              <button 
                onClick={handleAiBudget}
                disabled={isAiLoading || !editForm.architecture}
                className="flex items-center gap-2 bg-[#1565C0] text-white px-3 py-1.5 rounded hover:bg-[#115099] disabled:opacity-50"
                title={!editForm.architecture ? "Veuillez générer l'architecture d'abord" : ""}
              >
                {isAiLoading ? <Loader2 size={16} className="animate-spin" /> : <Bot size={16} />}
                Estimer (IA)
              </button>
            </div>
            {editForm.budgetEstimation ? (
              <div className="bg-gray-50 p-4 rounded border border-gray-200">
                <div className="mb-4">
                  <h4 className="font-bold text-[#8B1A1A] text-lg">Total estimé : {editForm.budgetEstimation.totalMin.toLocaleString()} € - {editForm.budgetEstimation.totalMax.toLocaleString()} €</h4>
                  <p className="text-sm text-gray-500">Indice de confiance : {editForm.budgetEstimation.indiceConfiance}/5</p>
                </div>
                <table className="w-full text-sm text-left">
                  <thead className="bg-gray-100">
                    <tr>
                      <th className="px-2 py-1">Poste</th>
                      <th className="px-2 py-1 text-right">Coût Min</th>
                      <th className="px-2 py-1 text-right">Coût Max</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {editForm.budgetEstimation.postes.map((p, i) => (
                      <tr key={i}>
                        <td className="px-2 py-1">{p.nom}</td>
                        <td className="px-2 py-1 text-right">{p.coutMin.toLocaleString()} €</td>
                        <td className="px-2 py-1 text-right">{p.coutMax.toLocaleString()} €</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div className="mt-4 pt-4 border-t border-gray-200">
                  <p className="text-sm"><strong>Références de prix & méthodes de calcul :</strong> {editForm.budgetEstimation.referencesDePrix || 'Non spécifié'}</p>
                  {editForm.budgetEstimation.sources && editForm.budgetEstimation.sources.length > 0 && (
                    <div className="mt-2 text-sm text-gray-500">
                      <strong>Sources utilisées :</strong>
                      <ul className="list-disc pl-5 mt-1">
                        {editForm.budgetEstimation.sources.map((s, i) => <li key={i}>{s}</li>)}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <p className="text-sm text-gray-500 italic">Aucune estimation budgétaire.</p>
            )}
          </div>
          <div className="space-y-4">
            <div className="flex justify-between items-center border-b border-gray-200 pb-2">
              <h3 className="text-lg font-bold">Documents & Photos de Référence</h3>
              <div className="flex items-center gap-3">
                <span className="text-xs text-gray-400 italic">Test: upload simulé en mémoire</span>
                <label className="cursor-pointer bg-white border border-gray-300 text-gray-700 px-3 py-1.5 rounded text-sm hover:bg-gray-50 transition-colors inline-flex items-center gap-2">
                  <Upload size={16} /> Ajouter un fichier
                  <input type="file" className="hidden" onChange={handleFileUpload} />
                </label>
              </div>
            </div>
            
            <div className="space-y-2">
              {state.documents.filter(d => d.moduleId === editForm.id).length > 0 ? (
                state.documents.filter(d => d.moduleId === editForm.id).map(doc => (
                  <div key={doc.id} className="flex justify-between items-center bg-gray-50 p-3 rounded-md border border-gray-200">
                    <div className="flex items-center gap-3">
                      <FileText size={20} className="text-[#1565C0]" />
                      <div>
                        <a href={doc.url} target="_blank" rel="noreferrer" className="text-sm font-medium text-[#1565C0] hover:underline">
                          {doc.name}
                        </a>
                        <p className="text-xs text-gray-500">
                          {new Date(doc.uploadDate).toLocaleDateString()} • {(doc.size / 1024 / 1024).toFixed(2)} MB
                        </p>
                      </div>
                    </div>
                    <button 
                      onClick={() => handleDeleteDocument(doc.id)}
                      className="text-gray-400 hover:text-red-600 transition-colors p-2 rounded hover:bg-red-50"
                      title="Supprimer"
                    >
                       <Trash2 size={16} />
                    </button>
                  </div>
                ))
              ) : (
                <div className="bg-gray-50 p-6 rounded-md border border-gray-200 border-dashed text-center">
                  <p className="text-sm text-gray-500">Aucun document associé (devis, plan, photo...). Cliquez sur "Ajouter un fichier" pour commencer.</p>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="p-4 border-t border-gray-200 bg-gray-50 rounded-b-lg flex justify-end gap-3">
          <button 
            onClick={onClose}
            className="px-4 py-2 text-gray-700 hover:bg-gray-200 rounded-md"
          >
            Annuler
          </button>
          <button 
            onClick={() => onSave(editForm)}
            className="flex items-center gap-2 px-4 py-2 bg-[#8B1A1A] text-white rounded-md hover:bg-[#6c1414]"
          >
            <Save size={18} /> Enregistrer
          </button>
        </div>
      </div>
    </div>
  );
};
