import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Star, Trash2, ArrowRight } from 'lucide-react';
import { DashboardShell } from '../components/DashboardShell';
import { useAuth } from '../context/AuthContext';
import {
  deleteConversation,
  listUserConversations,
  updateConversationMeta,
  type ConversationDoc,
} from '../lib/firestoreStore';

export function LibraryPage({ favoritesOnly = false }: { favoritesOnly?: boolean }) {
  const { user } = useAuth();
  const [conversations, setConversations] = useState<ConversationDoc[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const list = await listUserConversations(user.uid);
      setConversations(list);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [user]);

  const filtered = conversations
    .filter((c) => (favoritesOnly ? c.isFavorite : true))
    .filter((c) => c.title.toLowerCase().includes(search.toLowerCase()));

  return (
    <DashboardShell
      title={favoritesOnly ? 'Favorites' : 'Conversation History'}
      subtitle={
        favoritesOnly
          ? 'Starred intelligence threads'
          : 'Search, manage, and resume past sessions'
      }
      headerRight={
        <Link
          to="/chat"
          className="px-3.5 py-1.5 rounded-lg bg-[#A855F7] text-white text-xs font-medium"
        >
          New Chat
        </Link>
      }
    >
      <div className="space-y-5">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter conversations by title..."
            aria-label="Filter conversations"
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#080817] border border-white/15 focus:border-[#00D9FF] focus:outline-none text-sm text-white"
          />
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#080817]/80 divide-y divide-white/10">
          {loading ? (
            <div className="p-8 text-sm text-[#A1A1AA]">Loading conversations...</div>
          ) : filtered.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <p className="text-sm text-[#A1A1AA]">
                {favoritesOnly
                  ? 'No favorite conversations yet. Star any chat thread to pin it here.'
                  : 'No conversations found.'}
              </p>
              <Link to="/chat" className="text-xs text-[#00D9FF] inline-block">
                Start a conversation →
              </Link>
            </div>
          ) : (
            filtered.map((conv) => (
              <div
                key={conv.id}
                className="p-4 sm:p-5 flex items-center justify-between gap-4 hover:bg-white/5 transition-colors"
              >
                <Link to={`/chat/${conv.id}`} className="flex-1 min-w-0 space-y-1">
                  <div className="text-sm font-medium text-white truncate">{conv.title}</div>
                  <div className="text-xs text-[#A1A1AA] truncate">
                    {conv.lastMessagePreview || 'No messages yet'} · {conv.model} ·{' '}
                    <span className="tabular-nums">{conv.messageCount} messages</span>
                  </div>
                </Link>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={async () => {
                      await updateConversationMeta(conv.id, { isFavorite: !conv.isFavorite });
                      await load();
                    }}
                    aria-label={`Toggle favorite for ${conv.title}`}
                    className="p-2 rounded-lg border border-white/10 text-zinc-400 hover:text-amber-400 cursor-pointer"
                  >
                    <Star className={`w-4 h-4 ${conv.isFavorite ? 'fill-amber-400 text-amber-400' : ''}`} />
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await deleteConversation(conv.id);
                      await load();
                    }}
                    aria-label={`Delete ${conv.title}`}
                    className="p-2 rounded-lg border border-white/10 text-zinc-400 hover:text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                  <Link
                    to={`/chat/${conv.id}`}
                    aria-label={`Open ${conv.title}`}
                    className="p-2 rounded-lg border border-white/10 text-[#00D9FF] hover:text-white"
                  >
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </DashboardShell>
  );
}
