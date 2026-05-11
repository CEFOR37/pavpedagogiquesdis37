import React, { useState, useRef, useEffect } from 'react';
import { useAppContext } from '../context';
import { Hash, MessageSquare, Send, Search, User } from 'lucide-react';
import { AppMessage } from '../types';
import clsx from 'clsx';

export function Discussions() {
  const { state, dispatch } = useAppContext();
  const [activeChannelId, setActiveChannelId] = useState<string>('general');
  const [newMessage, setNewMessage] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Définition des canaux
  const channels = [
    { id: 'general', name: 'Général', type: 'global' },
    ...state.modules.map(m => ({ id: m.id, name: m.name, type: 'module' }))
  ];

  const activeChannel = channels.find(c => c.id === activeChannelId);

  // Filtrage des messages
  const activeMessages = state.messages.filter(m => m.channelId === activeChannelId);

  // Marquer comme lu le canal actif
  useEffect(() => {
    const latestMessage = activeMessages.length > 0 ? activeMessages[activeMessages.length - 1] : null;
    const timestamp = latestMessage ? latestMessage.timestamp : new Date().toISOString();
    dispatch({ 
      type: 'MARK_CHANNEL_READ', 
      payload: { channelId: activeChannelId, timestamp } 
    });
  }, [activeChannelId, activeMessages.length, dispatch]);

  // Scroll automatique en bas
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [activeMessages.length, activeChannelId]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !state.user) return;

    const msg: AppMessage = {
      id: `msg-${Date.now()}`,
      channelId: activeChannelId,
      authorId: state.user.id,
      authorName: state.user.name,
      content: newMessage.trim(),
      timestamp: new Date().toISOString()
    };

    dispatch({ type: 'ADD_MESSAGE', payload: msg });
    setNewMessage('');
  };

  const hasUnread = (channelId: string) => {
    if (channelId === activeChannelId) return false;
    
    // Unread messages imply there is a message from someone else that is newer than lastRead time
    const channelMessages = state.messages.filter(m => m.channelId === channelId);
    if (channelMessages.length === 0) return false;

    // Filter out our own messages from determining unread status since we just posted them
    const otherMessages = channelMessages.filter(m => m.authorId !== state.user?.id);
    if (otherMessages.length === 0) return false;

    const latestMessage = otherMessages[otherMessages.length - 1];
    const lastReadTime = state.lastRead[channelId];

    if (!lastReadTime) return true; // Never read
    return new Date(latestMessage.timestamp).getTime() > new Date(lastReadTime).getTime();
  };

  const getInitials = (name: string) => {
    return name.substring(0, 2).toUpperCase();
  };

  const filteredChannels = channels.filter(c => 
    c.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="flex flex-col md:flex-row h-[calc(100vh-140px)] bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
      
      {/* Sidebar - Liste des Canaux */}
      <div className="w-full md:w-64 lg:w-72 bg-gray-50 flex flex-col border-r border-gray-200">
        <div className="p-4 border-b border-gray-200">
          <h2 className="text-xl font-bold font-title text-gray-900 mb-4 flex items-center gap-2">
            <MessageSquare size={20} className="text-[#1565C0]"/>
            Discussions
          </h2>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
            <input 
              type="text" 
              placeholder="Chercher un canal..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-sm border border-gray-300 rounded focus:border-[#1565C0] focus:ring-1 focus:ring-[#1565C0] outline-none transition"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-1">
          {filteredChannels.length === 0 && (
            <p className="text-xs text-gray-500 text-center py-4">Aucun canal trouvé.</p>
          )}

          {filteredChannels.filter(c => c.type === 'global').length > 0 && (
            <div className="mb-4">
              <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2 ml-2">Équipe Globale</p>
              {filteredChannels.filter(c => c.type === 'global').map(channel => {
                const unread = hasUnread(channel.id);
                return (
                  <button
                    key={channel.id}
                    onClick={() => setActiveChannelId(channel.id)}
                    className={clsx(
                      "w-full text-left px-3 py-2 rounded-md transition flex items-center justify-between font-medium text-sm group",
                      activeChannelId === channel.id 
                        ? "bg-blue-100 text-[#1565C0]" 
                        : unread 
                          ? "bg-blue-50 text-gray-900" 
                          : "text-gray-700 hover:bg-gray-200"
                    )}
                  >
                    <div className="flex items-center gap-2">
                      <Hash size={16} className={clsx(
                        activeChannelId === channel.id ? "text-[#1565C0]" : unread ? "text-[#1565C0]" : "text-gray-400 group-hover:text-gray-600"
                      )} />
                      <span className={clsx(unread && activeChannelId !== channel.id && "font-bold")}>{channel.name}</span>
                    </div>
                    {unread && activeChannelId !== channel.id && (
                      <span className="w-2 h-2 rounded-full bg-[#1565C0]"></span>
                    )}
                  </button>
                )
              })}
            </div>
          )}

          {filteredChannels.filter(c => c.type === 'module').length > 0 && (
            <div>
              <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2 ml-2">Par Module</p>
              {filteredChannels.filter(c => c.type === 'module').map(channel => {
                const unread = hasUnread(channel.id);
                return (
                  <button
                    key={channel.id}
                    onClick={() => setActiveChannelId(channel.id)}
                    className={clsx(
                      "w-full text-left px-3 py-2 rounded-md transition flex items-center justify-between font-medium text-sm group",
                      activeChannelId === channel.id 
                        ? "bg-blue-100 text-[#1565C0]" 
                        : unread 
                          ? "bg-blue-50 text-gray-900" 
                          : "text-gray-700 hover:bg-gray-200"
                    )}
                  >
                    <div className="flex items-center gap-2 truncate">
                      <Hash size={16} className={clsx(
                        "shrink-0",
                        activeChannelId === channel.id ? "text-[#1565C0]" : unread ? "text-[#1565C0]" : "text-gray-400 group-hover:text-gray-600"
                      )} />
                      <span className={clsx("truncate", unread && activeChannelId !== channel.id && "font-bold")}>{channel.name}</span>
                    </div>
                    {unread && activeChannelId !== channel.id && (
                      <span className="shrink-0 w-2 h-2 rounded-full bg-[#1565C0]"></span>
                    )}
                  </button>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col min-w-0 bg-white">
        
        {/* Chat Header */}
        <div className="h-16 flex items-center px-6 border-b border-gray-200 bg-white z-10 shrink-0">
          <div className="flex items-center gap-2">
            <Hash size={24} className="text-gray-400" />
            <div>
              <h3 className="font-bold text-gray-900 leading-tight">
                {activeChannel?.name || 'Canal inconnu'}
              </h3>
              <p className="text-xs text-gray-500">
                {activeChannel?.type === 'global' ? 'Discussions générales du projet' : 'Discussions dédiées au module'}
              </p>
            </div>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {activeMessages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-gray-400">
              <MessageSquare size={48} className="mb-4 opacity-20" />
              <p>Aucun message dans ce canal.</p>
              <p className="text-sm">Soyez le premier à lancer la discussion !</p>
            </div>
          ) : (
            activeMessages.map((msg, idx) => {
              const isMe = msg.authorId === state.user?.id;
              const showHeader = idx === 0 || activeMessages[idx - 1].authorId !== msg.authorId || new Date(msg.timestamp).getTime() - new Date(activeMessages[idx - 1].timestamp).getTime() > 300000; // 5 min interval

              return (
                <div key={msg.id} className={clsx("flex gap-3", isMe ? "flex-row-reverse" : "flex-row")}>
                  {/* Avatar */}
                  {showHeader ? (
                    <div className={clsx("w-8 h-8 rounded-full flex justify-center items-center font-bold text-xs shrink-0 select-none", 
                      isMe ? "bg-[#1565C0] text-white" : "bg-gray-200 text-gray-700"
                    )}>
                      {getInitials(msg.authorName)}
                    </div>
                  ) : (
                    <div className="w-8 shrink-0" /> // Espacement invisible si pas de header
                  )}

                  {/* Corps du message */}
                  <div className={clsx("flex flex-col max-w-[75%]", isMe ? "items-end" : "items-start")}>
                    {showHeader && (
                      <div className="flex items-baseline gap-2 mb-1">
                        <span className="font-medium text-sm text-gray-900">{isMe ? 'Vous' : msg.authorName}</span>
                        <span className="text-xs text-gray-400">
                          {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    )}
                    <div className={clsx(
                      "px-4 py-2 rounded-2xl text-sm whitespace-pre-wrap break-words",
                      isMe 
                        ? "bg-[#1565C0] text-white rounded-tr-none" 
                        : "bg-gray-100 text-gray-800 rounded-tl-none border border-gray-200"
                    )}>
                      {msg.content}
                    </div>
                  </div>
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Message Input */}
        <div className="p-4 bg-gray-50 border-t border-gray-200 shrink-0">
          <form onSubmit={handleSend} className="flex gap-2">
            <input
              type="text"
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              placeholder={`Envoyer un message dans #${activeChannel?.name || 'ce canal'}...`}
              className="flex-1 border border-gray-300 rounded-lg px-4 py-3 outline-none focus:border-[#1565C0] focus:ring-1 focus:ring-[#1565C0] transition bg-white"
            />
            <button
              type="submit"
              disabled={!newMessage.trim()}
              className="bg-[#1565C0] text-white p-3 rounded-lg hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center shrink-0"
            >
              <Send size={20} />
            </button>
          </form>
          <div className="text-center mt-2 text-[10px] text-gray-400 uppercase tracking-widest">
            Appuyez sur Entrée pour envoyer
          </div>
        </div>

      </div>
    </div>
  );
}
