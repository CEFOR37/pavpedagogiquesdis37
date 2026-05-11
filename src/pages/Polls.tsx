import React, { useState } from 'react';
import { useAppContext } from '../context';
import { BarChart, CheckCircle2, Clock, Plus, Trash2, X, UserX } from 'lucide-react';
import { Poll } from '../types';
import clsx from 'clsx';
import { TEAM_MEMBERS } from '../mockData';

// TEAM_MEMBERS provient de mockData

export function Polls() {
  const { state, dispatch } = useAppContext();
  const [isCreating, setIsCreating] = useState(false);
  const [pollToDelete, setPollToDelete] = useState<string | null>(null);
  const [newQuestion, setNewQuestion] = useState('');
  const [newOptions, setNewOptions] = useState(['', '']);

  const handleAddOption = () => setNewOptions([...newOptions, '']);
  const handleRemoveOption = (index: number) => {
    setNewOptions(newOptions.filter((_, i) => i !== index));
  };
  const handleOptionChange = (index: number, value: string) => {
    const updated = [...newOptions];
    updated[index] = value;
    setNewOptions(updated);
  };

  const handleCreatePoll = (e: React.FormEvent) => {
    e.preventDefault();
    const validOptions = newOptions.filter(o => o.trim() !== '');
    if (!newQuestion.trim() || validOptions.length < 2 || !state.user) return;

    const newPoll: Poll = {
      id: `poll-${Date.now()}`,
      question: newQuestion.trim(),
      authorId: state.user.id,
      authorName: state.user.name,
      createdAt: new Date().toISOString(),
      status: 'active',
      options: validOptions.map((opt, i) => ({
        id: `opt-${Date.now()}-${i}`,
        text: opt,
        voterIds: []
      }))
    };

    dispatch({ type: 'ADD_POLL', payload: newPoll });
    setIsCreating(false);
    setNewQuestion('');
    setNewOptions(['', '']);
  };

  const handleVote = (pollId: string, optionId: string) => {
    if (!state.user) return;
    dispatch({ 
      type: 'VOTE_POLL', 
      payload: { pollId, optionId, userId: state.user.id } 
    });
  };

  const handleClosePoll = (pollId: string) => {
    dispatch({ type: 'CLOSE_POLL', payload: pollId });
  };

  const confirmDeletePoll = () => {
    if (pollToDelete) {
      dispatch({ type: 'DELETE_POLL', payload: pollToDelete });
      setPollToDelete(null);
    }
  };

  const currentUserId = state.user?.id || '';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center bg-white p-6 rounded-xl shadow-sm border border-gray-200">
        <div>
          <h2 className="text-2xl font-bold font-title text-gray-900 flex items-center gap-2">
            <BarChart className="text-[#1565C0]" />
            Sondages
          </h2>
          <p className="text-gray-500 mt-1">Prenez des décisions collectives rapidement et efficacement.</p>
        </div>
        <button
          onClick={() => setIsCreating(true)}
          className="bg-[#1565C0] text-white px-4 py-2 rounded-lg font-medium hover:bg-blue-700 transition flex items-center gap-2"
        >
          <Plus size={20} />
          <span>Nouveau Sondage</span>
        </button>
      </div>

      {/* Create Poll Modal */}
      {isCreating && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg overflow-hidden">
            <div className="flex justify-between items-center p-6 border-b border-gray-100">
              <h3 className="text-xl font-bold font-title text-gray-900">Créer un sondage</h3>
              <button onClick={() => setIsCreating(false)} className="text-gray-400 hover:text-gray-600 transition">
                <X size={24} />
              </button>
            </div>
            <form onSubmit={handleCreatePoll} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Question</label>
                <input
                  type="text"
                  required
                  value={newQuestion}
                  onChange={(e) => setNewQuestion(e.target.value)}
                  placeholder="Posez votre question..."
                  className="w-full border border-gray-300 rounded-lg p-2.5 focus:border-[#1565C0] focus:ring-1 focus:ring-[#1565C0] outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Options de réponse</label>
                <div className="space-y-2">
                  {newOptions.map((opt, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        type="text"
                        required={idx < 2} // Require at least 2 options
                        value={opt}
                        onChange={(e) => handleOptionChange(idx, e.target.value)}
                        placeholder={`Option ${idx + 1}`}
                        className="flex-1 border border-gray-300 rounded-lg p-2.5 focus:border-[#1565C0] focus:ring-1 focus:ring-[#1565C0] outline-none"
                      />
                      {newOptions.length > 2 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveOption(idx)}
                          className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition"
                        >
                          <Trash2 size={20} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
                {newOptions.length < 10 && (
                  <button
                    type="button"
                    onClick={handleAddOption}
                    className="mt-3 text-sm text-[#1565C0] font-medium hover:underline flex items-center gap-1"
                  >
                    <Plus size={16} /> Ajouter une option
                  </button>
                )}
              </div>
              <div className="pt-4 flex justify-end gap-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setIsCreating(false)}
                  className="px-4 py-2 text-gray-600 font-medium hover:bg-gray-100 rounded-lg transition"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={!newQuestion.trim() || newOptions.filter(o => o.trim() !== '').length < 2}
                  className="px-4 py-2 bg-[#1565C0] text-white font-medium rounded-lg hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Publier
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Polls Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {state.polls.length === 0 ? (
          <div className="col-span-full bg-white p-12 rounded-xl border border-gray-200 text-center flex flex-col items-center">
            <BarChart size={48} className="text-gray-300 mb-4" />
            <h3 className="text-lg font-bold text-gray-900 mb-2">Aucun sondage actif</h3>
            <p className="text-gray-500 max-w-md">Créez un sondage pour recueillir l'avis de votre équipe sur le projet.</p>
          </div>
        ) : (
          state.polls.map(poll => {
            const totalVotes = poll.options.reduce((sum, opt) => sum + opt.voterIds.length, 0);
            const userVotedOptionId = poll.options.find(o => o.voterIds.includes(currentUserId))?.id;
            const hasVoted = !!userVotedOptionId;
            const isClosed = poll.status === 'closed';
            const showResults = hasVoted || isClosed;
            const isAuthor = poll.authorId === currentUserId;

            const allVoters = poll.options.flatMap(o => o.voterIds);
            const missingVoters = TEAM_MEMBERS.filter(member => !allVoters.includes(member.id));

            return (
              <div key={poll.id} className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 flex flex-col">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <span className={clsx(
                      "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium mb-3",
                      isClosed ? "bg-gray-100 text-gray-700" : "bg-green-100 text-green-700"
                    )}>
                      {isClosed ? <CheckCircle2 size={14} /> : <Clock size={14} />}
                      {isClosed ? 'Clôturé' : 'En cours'}
                    </span>
                    <h3 className="text-lg font-bold text-gray-900 leading-tight mb-2">{poll.question}</h3>
                    <div className="text-sm text-gray-500">
                      Par <span className="font-medium">{poll.authorName}</span> • {new Date(poll.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                </div>

                <div className="space-y-3 mt-2 flex-1">
                  {poll.options.map(opt => {
                    const votes = opt.voterIds.length;
                    const percentage = totalVotes > 0 ? Math.round((votes / totalVotes) * 100) : 0;
                    const isSelected = userVotedOptionId === opt.id;

                    return (
                      <div key={opt.id} className="relative">
                        {!showResults ? (
                          // Vote Mode
                          <button
                            onClick={() => handleVote(poll.id, opt.id)}
                            className="w-full text-left p-3 rounded-lg border-2 border-gray-200 hover:border-[#1565C0] hover:bg-blue-50 transition"
                          >
                            <span className="font-medium text-gray-800">{opt.text}</span>
                          </button>
                        ) : (
                          // Results Mode
                          <div className={clsx(
                            "relative overflow-hidden p-3 rounded-lg border",
                            isSelected ? "border-[#1565C0] bg-blue-50" : "border-gray-200 bg-gray-50"
                          )}>
                            {/* Progress bar background */}
                            <div 
                              className={clsx(
                                "absolute left-0 top-0 bottom-0 opacity-20",
                                isSelected ? "bg-[#1565C0]" : "bg-gray-400"
                              )}
                              style={{ width: `${percentage}%` }}
                            />
                            
                            <div className="relative z-10 flex justify-between items-center">
                              <span className={clsx("font-medium block truncate pr-4", isSelected ? "text-[#1565C0]" : "text-gray-800")}>
                                {opt.text} {isSelected && " ✓"}
                              </span>
                              <span className="text-sm font-bold text-gray-600 whitespace-nowrap">
                                {percentage}% ({votes})
                              </span>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Liste des non-répondants */}
                <div className="mt-5 bg-gray-50 rounded-lg p-3 border border-gray-100 text-sm">
                  <div className="flex items-center gap-2 text-gray-700 font-medium mb-1">
                     <UserX size={16} className="text-gray-400" />
                     En attente de réponse ({missingVoters.length})
                  </div>
                  {missingVoters.length > 0 ? (
                    <p className="text-gray-500">
                       {missingVoters.map(v => v.name).join(', ')}
                    </p>
                  ) : (
                    <p className="text-green-600 font-medium">Tout le monde a répondu !</p>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-4">
                  <span className="text-sm text-gray-500 font-medium">
                    {totalVotes} vote{totalVotes !== 1 && 's'} au total
                  </span>
                  
                  <div className="flex gap-2">
                    {!isClosed && isAuthor && (
                      <button
                        onClick={() => handleClosePoll(poll.id)}
                        className="text-sm font-medium text-orange-600 hover:bg-orange-50 px-3 py-1.5 rounded-lg transition"
                      >
                        Clôturer
                      </button>
                    )}
                    {isClosed && (
                      <button
                        onClick={() => setPollToDelete(poll.id)}
                        className="text-sm font-medium text-red-600 hover:bg-red-50 px-2 py-1.5 rounded-lg transition flex items-center gap-1"
                        title="Supprimer définitivement"
                      >
                        <Trash2 size={16} />
                        <span className="hidden sm:inline">Supprimer</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {pollToDelete && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-sm overflow-hidden p-6 text-center">
            <Trash2 size={48} className="text-red-500 mx-auto mb-4" />
            <h3 className="text-xl font-bold font-title text-gray-900 mb-2">Supprimer le sondage ?</h3>
            <p className="text-gray-500 text-sm mb-6">Cette action est définitive et effacera tous les votes associés. Elle ne peut pas être annulée.</p>
            <div className="flex gap-3 justify-center">
              <button 
                onClick={() => setPollToDelete(null)}
                className="px-4 py-2 text-gray-600 font-medium hover:bg-gray-100 rounded-lg transition w-full"
              >
                Annuler
              </button>
              <button 
                onClick={confirmDeletePoll}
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
