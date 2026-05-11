import React, { useState } from 'react';
import { useAppContext } from '../context';
import { FileText, Image as ImageIcon, FileSpreadsheet, File, Trash2, Download, Plus, Search, X, Folder, FolderPlus, Home, ChevronRight } from 'lucide-react';
import { AppDocument } from '../types';

export function Documents() {
  const { state, dispatch } = useAppContext();
  const [searchTerm, setSearchTerm] = useState('');
  
  // Navigation & Dossiers
  const [currentFolderId, setCurrentFolderId] = useState<string | null>(null);
  const [isFolderModalOpen, setIsFolderModalOpen] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');

  // Fichiers
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [newDocData, setNewDocData] = useState({ name: '', type: 'pdf', moduleId: '' });

  const formatFileSize = (bytes: number, type: string) => {
    if (type === 'folder') return '--';
    if (bytes === 0) return '0 Octets';
    const k = 1024;
    const sizes = ['Octets', 'Ko', 'Mo', 'Go'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getFileIcon = (type: string) => {
    switch (type.toLowerCase()) {
      case 'folder': return <Folder className="text-yellow-500 fill-yellow-500" />;
      case 'pdf': return <FileText className="text-red-500" />;
      case 'image': 
      case 'jpg':
      case 'png': return <ImageIcon className="text-blue-500" />;
      case 'excel':
      case 'csv': return <FileSpreadsheet className="text-green-500" />;
      default: return <File className="text-gray-500" />;
    }
  };

  // Logique du fil d'Ariane
  const getBreadcrumbs = () => {
    const crumbs = [];
    let currId = currentFolderId;
    while (currId) {
      const folder = state.documents.find(d => d.id === currId);
      if (folder) {
        crumbs.unshift(folder);
        currId = folder.folderId || null;
      } else {
        break;
      }
    }
    return crumbs;
  };

  const breadcrumbs = getBreadcrumbs();

  // Filtrage
  let displayDocs = state.documents;
  if (searchTerm) {
    displayDocs = state.documents.filter(doc => 
      doc.name.toLowerCase().includes(searchTerm.toLowerCase())
    );
  } else {
    displayDocs = state.documents.filter(doc => 
      currentFolderId ? doc.folderId === currentFolderId : !doc.folderId
    );
  }

  // Tri : Dossiers en premier, puis ordre alphabétique
  displayDocs.sort((a, b) => {
    if (a.type === 'folder' && b.type !== 'folder') return -1;
    if (b.type === 'folder' && a.type !== 'folder') return 1;
    return a.name.localeCompare(b.name);
  });

  // Suppression récursive (pour les dossiers pleins)
  const recursivelyDelete = (id: string) => {
    const children = state.documents.filter(d => d.folderId === id);
    children.forEach(child => recursivelyDelete(child.id));
    dispatch({ type: 'DELETE_DOCUMENT', payload: id });
  };

  const [docToDelete, setDocToDelete] = useState<{id: string, isFolder: boolean} | null>(null);

  const confirmDeleteDoc = () => {
    if (docToDelete) {
      if (docToDelete.isFolder) {
        recursivelyDelete(docToDelete.id);
      } else {
        dispatch({ type: 'DELETE_DOCUMENT', payload: docToDelete.id });
      }
      setDocToDelete(null);
    }
  };

  const handleDelete = (id: string, isFolder: boolean) => {
    setDocToDelete({ id, isFolder });
  };

  const handleFolderSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderName.trim()) return;

    const newFolder: AppDocument = {
      id: `folder-${Date.now()}`,
      name: newFolderName,
      type: 'folder',
      url: '',
      uploadDate: new Date().toISOString().split('T')[0],
      size: 0,
      folderId: currentFolderId || undefined,
    };

    dispatch({ type: 'ADD_DOCUMENT', payload: newFolder });
    setIsFolderModalOpen(false);
    setNewFolderName('');
  };

  const handleUploadSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDocData.name.trim()) return;

    const newDoc: AppDocument = {
      id: `doc-${Date.now()}`,
      name: newDocData.name,
      type: newDocData.type,
      url: '#', // Lien fictif pour la démo
      moduleId: newDocData.moduleId || undefined,
      uploadDate: new Date().toISOString().split('T')[0],
      size: Math.floor(Math.random() * 5000000) + 100000, // Taille aléatoire
      folderId: currentFolderId || undefined,
    };

    dispatch({ type: 'ADD_DOCUMENT', payload: newDoc });
    setIsUploadModalOpen(false);
    setNewDocData({ name: '', type: 'pdf', moduleId: '' });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold font-title text-gray-900">Gestion Électronique des Documents (GED)</h2>
          <p className="text-gray-500 text-sm">Centralisez et partagez les plans, rapports et notices techniques.</p>
        </div>
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <button 
            onClick={() => setIsFolderModalOpen(true)}
            className="bg-white border border-gray-300 text-gray-700 px-4 py-2 rounded-md font-medium hover:bg-gray-50 transition flex items-center gap-2 flex-1 sm:flex-none justify-center"
          >
            <FolderPlus size={18} />
            <span className="hidden sm:inline">Nouveau dossier</span>
            <span className="sm:hidden">Dossier</span>
          </button>
          <button 
            onClick={() => setIsUploadModalOpen(true)}
            className="bg-[#1565C0] text-white px-4 py-2 rounded-md font-medium hover:bg-blue-700 transition flex items-center gap-2 flex-1 sm:flex-none justify-center"
          >
            <Plus size={18} />
            <span className="hidden sm:inline">Nouveau document</span>
            <span className="sm:hidden">Document</span>
          </button>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="p-4 border-b border-gray-200">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            
            {/* Breadcrumbs */}
            {!searchTerm ? (
              <div className="flex items-center flex-wrap gap-2 text-sm text-gray-600 bg-gray-50 px-3 py-2 rounded-md border border-gray-200">
                <button onClick={() => setCurrentFolderId(null)} className="hover:text-[#1565C0] font-medium flex items-center gap-1">
                  <Home size={16} /> Accueil
                </button>
                {breadcrumbs.map(crumb => (
                  <React.Fragment key={crumb.id}>
                    <ChevronRight size={16} className="text-gray-400" />
                    <button onClick={() => setCurrentFolderId(crumb.id)} className="hover:text-[#1565C0] font-medium">
                      {crumb.name}
                    </button>
                  </React.Fragment>
                ))}
              </div>
            ) : (
               <div className="text-sm font-medium text-[#1565C0] bg-blue-50 px-3 py-2 rounded-md border border-blue-100 flex items-center gap-2">
                 <Search size={16} /> Résultats de la recherche globale
               </div>
            )}

            {/* Barre de recherche */}
            <div className={`relative ${searchTerm ? 'w-full' : 'w-full sm:w-64 md:w-80'}`}>
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <input 
                type="text" 
                placeholder="Rechercher partout..." 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:border-[#1565C0] focus:ring-1 focus:ring-[#1565C0] outline-none transition"
              />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 border-b border-gray-200 text-gray-600 font-medium h-10">
              <tr>
                <th className="px-4 py-2">Nom</th>
                <th className="px-4 py-2 w-24">Type</th>
                <th className="px-4 py-2">Lié au module</th>
                <th className="px-4 py-2 w-32">Taille</th>
                <th className="px-4 py-2 w-32">Date d'ajout</th>
                <th className="px-4 py-2 w-24 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {displayDocs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-gray-500">
                    {searchTerm ? "Aucun résultat pour cette recherche." : "Ce dossier est vide."}
                  </td>
                </tr>
              ) : (
                displayDocs.map(doc => {
                  const linkedModule = state.modules.find(m => m.id === doc.moduleId);
                  const isFolder = doc.type === 'folder';

                  return (
                    <tr 
                      key={doc.id} 
                      className={`border-b border-gray-100 transition ${isFolder ? 'hover:bg-blue-50 cursor-pointer' : 'hover:bg-gray-50'}`}
                      onClick={() => { if(isFolder) setCurrentFolderId(doc.id) }}
                    >
                      <td className="px-4 py-3 font-medium text-gray-800 flex items-center gap-3">
                        {getFileIcon(doc.type)}
                        {doc.name}
                      </td>
                      <td className="px-4 py-3 uppercase text-xs font-bold text-gray-500 tracking-wider">
                        {doc.type}
                      </td>
                      <td className="px-4 py-3">
                        {linkedModule ? (
                          <span className="bg-gray-200 text-gray-700 px-2 py-1 rounded text-xs">
                            {linkedModule.name}
                          </span>
                        ) : (
                          <span className="text-gray-400 text-xs italic">-</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-gray-600">
                        {formatFileSize(doc.size, doc.type)}
                      </td>
                      <td className="px-4 py-3 text-gray-600">
                        {new Date(doc.uploadDate).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3 text-right space-x-2">
                        {!isFolder && (
                          <button 
                            onClick={(e) => e.stopPropagation()}
                            className="p-1.5 text-gray-500 hover:bg-gray-200 hover:text-[#1565C0] rounded transition tooltip-trigger" 
                            title="Télécharger"
                          >
                            <Download size={18} />
                          </button>
                        )}
                        <button 
                          onClick={(e) => { e.stopPropagation(); handleDelete(doc.id, isFolder); }}
                          className="p-1.5 text-gray-500 hover:bg-red-100 hover:text-red-600 rounded transition tooltip-trigger" 
                          title="Supprimer"
                        >
                          <Trash2 size={18} />
                        </button>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Delete Confirmation Modal for Documents */}
      {docToDelete && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-sm overflow-hidden p-6 text-center">
            <Trash2 size={48} className="text-red-500 mx-auto mb-4" />
            <h3 className="text-xl font-bold font-title text-gray-900 mb-2">
              {docToDelete.isFolder ? 'Supprimer ce dossier ?' : 'Supprimer ce document ?'}
            </h3>
            <p className="text-gray-500 text-sm mb-6">
              {docToDelete.isFolder 
                ? "Cette action est définitive et effacera le dossier ainsi que tout son contenu." 
                : "Cette action est définitive et ne peut pas être annulée."}
            </p>
            <div className="flex gap-3 justify-center">
              <button 
                onClick={() => setDocToDelete(null)}
                className="px-4 py-2 text-gray-600 font-medium hover:bg-gray-100 rounded-lg transition w-full"
              >
                Annuler
              </button>
              <button 
                onClick={confirmDeleteDoc}
                className="px-4 py-2 bg-red-600 text-white font-medium hover:bg-red-700 rounded-lg transition w-full"
              >
                Supprimer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal d'ajout de DOSSIER */}
      {isFolderModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
              <h3 className="font-bold font-title text-lg text-gray-900">Nouveau dossier</h3>
              <button onClick={() => setIsFolderModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleFolderSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nom du dossier *</label>
                <input 
                  type="text" 
                  required
                  autoFocus
                  value={newFolderName}
                  onChange={e => setNewFolderName(e.target.value)}
                  className="w-full border border-gray-300 rounded px-3 py-2 outline-none focus:border-[#1565C0] focus:ring-1 focus:ring-[#1565C0]"
                  placeholder="Ex: Factures Phase 1"
                />
              </div>
            
              <div className="pt-2 flex justify-end gap-2 text-sm">
                <button 
                  type="button" 
                  onClick={() => setIsFolderModalOpen(false)}
                  className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded font-medium"
                >
                  Annuler
                </button>
                <button 
                  type="submit" 
                  disabled={!newFolderName.trim()}
                  className="px-4 py-2 bg-[#1565C0] text-white rounded font-medium disabled:opacity-50 hover:bg-blue-700"
                >
                  Créer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal d'ajout de FICHIER (Document) */}
      {isUploadModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
              <h3 className="font-bold font-title text-lg text-gray-900">Ajouter un document</h3>
              <button onClick={() => setIsUploadModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleUploadSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nom du document *</label>
                <input 
                  type="text" 
                  required
                  value={newDocData.name}
                  onChange={e => setNewDocData({...newDocData, name: e.target.value})}
                  className="w-full border border-gray-300 rounded px-3 py-2 outline-none focus:border-[#1565C0] focus:ring-1 focus:ring-[#1565C0]"
                  placeholder="Ex: Plan électriques RDC"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Type de fichier</label>
                <select 
                  value={newDocData.type}
                  onChange={e => setNewDocData({...newDocData, type: e.target.value})}
                  className="w-full border border-gray-300 rounded px-3 py-2 outline-none focus:border-[#1565C0]"
                >
                  <option value="pdf">Document PDF</option>
                  <option value="image">Image (JPG, PNG)</option>
                  <option value="excel">Tableur (Excel, CSV)</option>
                  <option value="word">Document Word</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Associer à un module (Optionnel)</label>
                <select 
                  value={newDocData.moduleId}
                  onChange={e => setNewDocData({...newDocData, moduleId: e.target.value})}
                  className="w-full border border-gray-300 rounded px-3 py-2 outline-none focus:border-[#1565C0]"
                >
                  <option value="">-- Aucun module --</option>
                  {state.modules.map(m => (
                    <option key={m.id} value={m.id}>{m.name}</option>
                  ))}
                </select>
              </div>
              
              {/* Fake file upload zone */}
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 flex flex-col items-center justify-center text-gray-500 bg-gray-50">
                <UploadCloudIcon className="mb-2" size={32} />
                <p className="text-sm font-medium">Cliquez ou glissez un fichier ici</p>
                <p className="text-xs mt-1">Simulé pour la démo</p>
              </div>

              <div className="pt-4 flex justify-end gap-2 border-t border-gray-200 mt-6 text-sm">
                <button 
                  type="button" 
                  onClick={() => setIsUploadModalOpen(false)}
                  className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded font-medium"
                >
                  Annuler
                </button>
                <button 
                  type="submit" 
                  disabled={!newDocData.name}
                  className="px-4 py-2 bg-[#1565C0] text-white rounded font-medium disabled:opacity-50 hover:bg-blue-700"
                >
                  Ajouter
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// Simple internal icon for upload area
function UploadCloudIcon(props: any) {
  return (
    <svg 
      {...props}
      xmlns="http://www.w3.org/2000/svg" 
      width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
    >
      <path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242"/>
      <path d="M12 12v9"/>
      <path d="m16 16-4-4-4 4"/>
    </svg>
  );
}
