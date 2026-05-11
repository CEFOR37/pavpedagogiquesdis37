import React, { useState, useEffect } from 'react';
import { useAppContext } from '../context';
import { 
  LayoutDashboard, 
  Map, 
  KanbanSquare, 
  Files, 
  MessageSquare, 
  BarChart2, 
  Calendar, 
  Settings, 
  Bell, 
  Search, 
  Menu,
  X,
  Bot,
  LogIn,
  LogOut
} from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { Page } from '../types';
import { GoogleGenAI } from '@google/genai';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function Layout({ children, currentPage, onNavigate }: { children: React.ReactNode, currentPage: Page, onNavigate: (page: Page) => void }) {
  const { state, login, loginWithEmail, logout } = useAppContext();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isAiOpen, setIsAiOpen] = useState(false);
  const [aiInput, setAiInput] = useState('');
  const [aiMessages, setAiMessages] = useState<{role: 'user' | 'assistant', content: string}[]>([
    { role: 'assistant', content: 'Bonjour ! Je suis votre assistant IA. Je peux vous aider avec la réglementation, les scénarios pédagogiques, ou analyser des documents. Comment puis-je vous aider ?' }
  ]);
  const [isAiLoading, setIsAiLoading] = useState(false);

  // States for Email auth
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // Nouveaux états pour la recherche et les notifications
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [globalSearchQuery, setGlobalSearchQuery] = useState('');
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);

  // Raccourci clavier Ctrl+K pour ouvrir la recherche
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setIsSearchOpen(true);
      }
      if (e.key === 'Escape') {
        setIsSearchOpen(false);
        setIsNotificationsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleNavigateFromSearch = (page: Page) => {
    onNavigate(page);
    setIsSearchOpen(false);
    setGlobalSearchQuery('');
  };

  const searchResults = () => {
    if (!globalSearchQuery.trim()) return [];
    const lowerQuery = globalSearchQuery.toLowerCase();
    
    const results = [];
    
    state.tasks.forEach(task => {
      if (task.title.toLowerCase().includes(lowerQuery) || task.description.toLowerCase().includes(lowerQuery)) {
        results.push({ id: task.id, type: 'Tâche', title: task.title, subtitle: `Statut: ${task.status}`, icon: <KanbanSquare size={16} className="text-[#E85D04]" />, navigateTo: 'kanban' as Page });
      }
    });

    state.modules.forEach(module => {
      if (module.name.toLowerCase().includes(lowerQuery) || module.description.toLowerCase().includes(lowerQuery)) {
        results.push({ id: module.id, type: 'Module', title: module.name, subtitle: `Statut: ${module.status}`, icon: <LayoutDashboard size={16} className="text-[#1565C0]"/>, navigateTo: 'dashboard' as Page });
      }
    });

    state.documents.forEach(doc => {
      if (doc.type !== 'folder' && doc.name.toLowerCase().includes(lowerQuery)) {
        results.push({ id: doc.id, type: 'Document', title: doc.name, subtitle: `Type: ${doc.type.toUpperCase()}`, icon: <Files size={16} className="text-gray-500" />, navigateTo: 'ged' as Page });
      }
    });

    return results;
  };

  const getNotifications = () => {
    const notifications = [];
    
    // Tâches en retard et à venir
    const today = new Date();
    today.setHours(0,0,0,0);
    
    const next7Days = new Date(today);
    next7Days.setDate(next7Days.getDate() + 7);

    const overdueTasks = state.tasks.filter(t => {
      if (t.status === 'Terminé' || t.status === 'Annulé') return false;
      const dueDate = new Date(t.dueDate);
      dueDate.setHours(0,0,0,0);
      return dueDate.getTime() < today.getTime();
    });

    const upcomingTasks = state.tasks.filter(t => {
      if (t.status === 'Terminé' || t.status === 'Annulé') return false;
      const dueDate = new Date(t.dueDate);
      dueDate.setHours(0,0,0,0);
      return dueDate.getTime() >= today.getTime() && dueDate.getTime() <= next7Days.getTime();
    });
    
    if (overdueTasks.length > 0) {
      notifications.push({ id: 'n-tasks', title: `${overdueTasks.length} tâche(s) critique(s) en retard !`, time: 'Récent', read: false, onClick: () => { onNavigate('kanban'); setIsNotificationsOpen(false); } });
    }

    if (upcomingTasks.length > 0) {
      notifications.push({ id: 'n-upcoming', title: `${upcomingTasks.length} échéance(s) dans les 7 prochains jours`, time: "Bientôt", read: false, onClick: () => { onNavigate('planning'); setIsNotificationsOpen(false); } });
    }

    // Toujours une petite notification dynamique pour la démonstration
    notifications.push({ id: 'n-msg', title: `Activité récente dans les discussions`, time: 'Il y a 5 min', read: false, onClick: () => { onNavigate('discussions'); setIsNotificationsOpen(false); } });
    
    // Sondages actifs
    const activePolls = state.polls.filter(p => p.status === 'active');
    if (activePolls.length > 0) {
        notifications.push({ id: 'n-polls', title: `Nouveau(x) sondage(s) en attente de votre vote`, time: 'Hier', read: true, onClick: () => { onNavigate('polls'); setIsNotificationsOpen(false); } });
    }

    return notifications;
  };

  const notificationsList = getNotifications();
  const unreadCount = notificationsList.filter(n => !n.read).length;

  const handleAiSubmit = async () => {
    if (!aiInput.trim()) return;
    
    const userMsg = aiInput;
    setAiInput('');
    setAiMessages(prev => [...prev, { role: 'user', content: userMsg }]);

    const geminiKey = state.geminiKey || process.env.GEMINI_API_KEY;

    if (!geminiKey) {
      setAiMessages(prev => [...prev, { role: 'assistant', content: 'Erreur : Clé API Gemini manquante. Veuillez la configurer dans les paramètres.' }]);
      return;
    }

    setIsAiLoading(true);
    try {
      const ai = new GoogleGenAI({ apiKey: geminiKey });

      const history = aiMessages.map(msg => ({
        role: msg.role === 'user' ? 'user' : 'model',
        parts: [{ text: msg.content }]
      }));

      const systemInstruction = `Tu es un assistant expert pour un Service Départemental d'Incendie et de Secours (SDIS). 
Contexte des modules actuels : ${JSON.stringify(state.modules.map(m => ({nom: m.name, statut: m.status, budget: m.budgetMax})))}.
Tu dois aider sur la réglementation, proposer des scénarios, estimer des budgets, etc.`;

      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: [
          ...history,
          { role: 'user', parts: [{ text: userMsg }]}
        ],
        config: {
          systemInstruction,
        }
      });

      setAiMessages(prev => [...prev, { role: 'assistant', content: response.text || '' }]);
    } catch (error: any) {
      setAiMessages(prev => [...prev, { role: 'assistant', content: `Erreur : ${error.message}` }]);
    } finally {
      setIsAiLoading(false);
    }
  };

  const navItems = [
    { id: 'dashboard', label: 'Tableau de bord', icon: LayoutDashboard },
    { id: 'plan', label: 'Plan 2D', icon: Map },
    { id: 'kanban', label: 'Tâches', icon: KanbanSquare },
    { id: 'ged', label: 'Documents', icon: Files },
    { id: 'discussions', label: 'Discussions', icon: MessageSquare },
    { id: 'polls', label: 'Sondages', icon: BarChart2 },
    { id: 'planning', label: 'Planning', icon: Calendar },
    { id: 'settings', label: 'Paramètres', icon: Settings },
  ] as const;

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setIsLoggingIn(true);
    try {
      await loginWithEmail(email, password);
    } catch (err: any) {
      console.error("Login email error details:", err);
      if (err.code === 'auth/operation-not-allowed') {
        setAuthError('La connexion par email n\'est pas activée dans Firebase. Veuillez l\'activer dans Authentification > Méthodes de connexion.');
      } else if (err.code === 'auth/invalid-credential' || err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password') {
        setAuthError('Email ou mot de passe incorrect.');
      } else if (err.code === 'auth/too-many-requests') {
        setAuthError('Trop de tentatives échouées. Veuillez réessayer plus tard.');
      } else {
        setAuthError(`Erreur: ${err.message || 'Une erreur est survenue lors de la connexion.'}`);
      }
    } finally {
      setIsLoggingIn(false);
    }
  };

  if (!state.user && !state.isDemoMode) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#F5F0E8] font-sans">
        <div className="bg-white p-8 rounded-xl shadow-xl max-w-md w-full text-center">
          <div className="w-16 h-16 bg-[#1C2526] rounded-full mx-auto flex items-center justify-center mb-6">
            <span className="text-2xl font-bold font-title text-[#E85D04]">S</span>
          </div>
          <h2 className="text-2xl font-bold font-title text-[#1C2526] mb-2">SDIS COLLAB</h2>
          <p className="text-gray-500 mb-6">Veuillez vous connecter pour accéder à l'espace de travail.</p>
          
          <form onSubmit={handleEmailLogin} className="space-y-4 mb-6">
            <div>
              <input 
                type="email" 
                placeholder="Adresse email professionnelle" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#E85D04] text-left"
                required
              />
            </div>
            <div>
              <input 
                type="password" 
                placeholder="Mot de passe" 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#E85D04] text-left"
                required
              />
            </div>
            {authError && <p className="text-red-500 text-sm text-left">{authError}</p>}
            <button 
              type="submit"
              disabled={isLoggingIn}
              className="w-full flex items-center justify-center gap-2 bg-[#1C2526] hover:bg-black text-white py-2 px-4 rounded-lg font-medium transition-colors disabled:opacity-70"
            >
              {isLoggingIn ? 'Connexion...' : 'Se connecter par email'}
            </button>
          </form>

          <div className="relative flex items-center justify-center mb-6">
            <div className="absolute inset-x-0 border-t border-gray-200"></div>
            <span className="relative bg-white px-4 text-sm text-gray-400">OU</span>
          </div>

          <button 
            onClick={login}
            className="w-full flex items-center justify-center gap-3 border border-gray-300 hover:bg-gray-50 text-[#1C2526] py-3 px-4 rounded-lg font-medium transition-colors"
          >
            <LogIn size={20} className="text-[#E85D04]" />
            Se connecter avec Google
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-[#F5F0E8] text-[#1C2526] font-sans overflow-hidden">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-64 bg-[#1C2526] text-white">
        <div className="p-4 flex items-center justify-center border-b border-gray-700">
          <h1 className="text-2xl font-bold font-title text-[#E85D04]">SDIS COLLAB</h1>
        </div>
        <nav className="flex-1 overflow-y-auto py-4">
          <ul className="space-y-1 px-2">
            {navItems.map((item) => (
              <li key={item.id}>
                <button
                  onClick={() => onNavigate(item.id as Page)}
                  className={cn(
                    "w-full flex items-center gap-3 px-3 py-2 rounded-md transition-colors text-left",
                    currentPage === item.id ? "bg-[#8B1A1A] text-white" : "hover:bg-gray-800 text-gray-300"
                  )}
                >
                  <item.icon size={20} />
                  <span className="font-medium">{item.label}</span>
                </button>
              </li>
            ))}
          </ul>
        </nav>
        <div className="p-4 border-t border-gray-700 flex items-center gap-3">
          {state.user?.avatar ? (
            <img src={state.user.avatar} alt="Avatar" className="w-10 h-10 rounded-full border border-gray-600" />
          ) : (
            <div className="w-10 h-10 rounded-full bg-[#E85D04] flex items-center justify-center text-white font-bold">
              {state.user?.name?.charAt(0) || '?'}
            </div>
          )}
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">{state.user?.name}</p>
            <p className="text-xs text-gray-400 truncate">{state.user?.role}</p>
          </div>
          <button onClick={logout} className="ml-auto text-gray-400 hover:text-white" title="Se déconnecter">
            <LogOut size={18} />
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
        {/* Header */}
        <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-4 shrink-0">
          <div className="flex items-center gap-4">
            <button className="md:hidden" onClick={() => setIsMobileMenuOpen(true)}>
              <Menu size={24} />
            </button>
            <h2 className="text-xl font-bold font-title hidden sm:block">
              {navItems.find(i => i.id === currentPage)?.label}
            </h2>
          </div>
          <div className="flex items-center gap-4 relative">
            <button 
              onClick={() => setIsSearchOpen(true)}
              className="p-2 text-gray-500 hover:bg-gray-100 rounded-full relative transition-colors"
            >
              <Search size={20} />
              <span className="hidden sm:inline-block ml-2 text-xs border border-gray-300 rounded px-1 text-gray-400">Ctrl+K</span>
            </button>
            <div className="relative">
              <button 
                onClick={() => setIsNotificationsOpen(!isNotificationsOpen)}
                className="p-2 text-gray-500 hover:bg-gray-100 rounded-full relative transition-colors"
              >
                <Bell size={20} />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-[#C0392B] border-2 border-white rounded-full"></span>
                )}
              </button>

              {/* Panneau de notifications */}
              {isNotificationsOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white rounded-lg shadow-xl border border-gray-200 z-50 overflow-hidden">
                  <div className="p-3 border-b border-gray-100 flex justify-between items-center bg-gray-50">
                    <h4 className="font-bold font-title text-gray-900">Notifications</h4>
                    <button onClick={() => setIsNotificationsOpen(false)} className="text-gray-400 hover:text-gray-600">
                      <X size={16} />
                    </button>
                  </div>
                  <div className="max-h-96 overflow-y-auto">
                    {notificationsList.length === 0 ? (
                      <div className="p-6 text-center text-gray-500 text-sm">Aucune notification</div>
                    ) : (
                      <div className="divide-y divide-gray-100">
                        {notificationsList.map(notif => (
                          <div 
                            key={notif.id} 
                            onClick={notif.onClick}
                            className={cn(
                              "p-4 hover:bg-gray-50 cursor-pointer transition flex items-start gap-3",
                              !notif.read ? "bg-red-50/30" : ""
                            )}
                          >
                            <div className={cn("w-2 h-2 rounded-full mt-1.5 shrink-0", !notif.read ? "bg-[#C0392B]" : "bg-transparent")} />
                            <div>
                              <p className={cn("text-sm text-gray-800", !notif.read ? "font-semibold" : "font-medium")}>
                                {notif.title}
                              </p>
                              <p className="text-xs text-gray-500 mt-1">{notif.time}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Modal de recherche globale */}
        {isSearchOpen && (
          <div className="fixed inset-0 bg-black/50 flex items-start justify-center z-[100] pt-20 p-4" onClick={() => setIsSearchOpen(false)}>
            <div 
              className="bg-white rounded-xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[70vh]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-4 border-b border-gray-100 flex items-center gap-3">
                <Search size={20} className="text-gray-400" />
                <input 
                  type="text"
                  autoFocus
                  value={globalSearchQuery}
                  onChange={(e) => setGlobalSearchQuery(e.target.value)}
                  placeholder="Rechercher des modules, tâches, documents..."
                  className="flex-1 border-none focus:ring-0 text-lg outline-none"
                />
                <button onClick={() => setIsSearchOpen(false)} className="text-gray-400 hover:text-gray-600 bg-gray-100 hover:bg-gray-200 p-1 rounded-md text-xs font-medium px-2">
                  Échap
                </button>
              </div>
              
              {globalSearchQuery.trim() !== '' && (
                <div className="overflow-y-auto p-2">
                  {searchResults().length === 0 ? (
                    <div className="p-8 text-center text-gray-500">
                      Aucun résultat trouvé pour "{globalSearchQuery}"
                    </div>
                  ) : (
                    <ul className="space-y-1">
                      {searchResults().map((result, idx) => (
                        <li key={`${result.id}-${idx}`}>
                          <button
                            onClick={() => handleNavigateFromSearch(result.navigateTo)}
                            className="w-full text-left p-3 hover:bg-gray-50 rounded-lg flex items-center gap-4 transition group"
                          >
                            <div className="p-2 bg-gray-100 rounded-md group-hover:bg-white group-hover:shadow-sm transition">
                              {result.icon}
                            </div>
                            <div className="flex-1 min-w-0">
                              <h4 className="font-semibold text-gray-900 truncate">{result.title}</h4>
                              <p className="text-xs text-gray-500">{result.type} • {result.subtitle}</p>
                            </div>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Page Content */}
        <div className="flex-1 overflow-auto p-4 md:p-6">
          {children}
        </div>

        {/* AI Assistant FAB */}
        <button 
          onClick={() => setIsAiOpen(!isAiOpen)}
          className="absolute bottom-6 right-6 w-14 h-14 bg-[#1565C0] text-white rounded-full shadow-lg flex items-center justify-center hover:bg-blue-700 transition-colors z-50"
        >
          <Bot size={28} />
        </button>

        {/* AI Chat Panel */}
        {isAiOpen && (
          <div className="absolute bottom-24 right-6 w-80 md:w-96 h-[500px] bg-white rounded-lg shadow-2xl border border-gray-200 flex flex-col z-50 overflow-hidden">
            <div className="bg-[#1565C0] text-white p-3 flex justify-between items-center">
              <h3 className="font-bold font-title flex items-center gap-2"><Bot size={20}/> Assistant IA</h3>
              <button onClick={() => setIsAiOpen(false)}><X size={20}/></button>
            </div>
            <div className="flex-1 p-4 overflow-y-auto bg-gray-50 text-sm space-y-4">
              {aiMessages.map((msg, idx) => (
                <div key={idx} className={cn("p-3 rounded-lg max-w-[85%]", msg.role === 'assistant' ? "bg-blue-100 text-blue-800 rounded-tl-none" : "bg-gray-200 text-gray-800 rounded-tr-none ml-auto")}>
                  {msg.content}
                </div>
              ))}
              {isAiLoading && (
                <div className="bg-blue-100 text-blue-800 p-3 rounded-lg rounded-tl-none max-w-[85%] animate-pulse">
                  Réflexion en cours...
                </div>
              )}
            </div>
            <div className="p-3 border-t border-gray-200 bg-white">
              <div className="flex gap-2">
                <input 
                  type="text" 
                  value={aiInput}
                  onChange={(e) => setAiInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleAiSubmit()}
                  placeholder="Posez votre question..." 
                  className="flex-1 border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:border-[#1565C0]" 
                />
                <button 
                  onClick={handleAiSubmit}
                  disabled={isAiLoading || !aiInput.trim()}
                  className="bg-[#1565C0] text-white px-3 py-2 rounded-md hover:bg-blue-700 disabled:opacity-50"
                >
                  Envoyer
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 flex justify-around p-2 z-40">
        {navItems.slice(0, 5).map((item) => (
          <button
            key={item.id}
            onClick={() => onNavigate(item.id)}
            className={cn(
              "flex flex-col items-center p-2 rounded-lg",
              currentPage === item.id ? "text-[#8B1A1A]" : "text-gray-500"
            )}
          >
            <item.icon size={24} />
            <span className="text-[10px] mt-1 font-medium">{item.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
