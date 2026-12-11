import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Code2,
  FileSearch,
  Globe,
  Layers,
  Lightbulb,
  Mail,
  MessageSquare,
  PenTool,
  Send,
  Sparkles,
  BookOpen,
} from 'lucide-react';
import { DashboardShell } from '../components/DashboardShell';
import { LivingOrb } from '../components/LivingOrb';
import { useAuth } from '../context/AuthContext';
import {
  listUserConversations,
  listUserFiles,
  listUserUsage,
  type ConversationDoc,
} from '../lib/firestoreStore';

const SUGGESTED_PROMPTS = [
  'Architect a resilient TypeScript webhook queue with exponential backoff',
  'Draft an executive Q4 product strategy briefing in 5 concise sections',
  'Explain transformer attention scaling laws with intuitive mathematical examples',
  'Generate 5 B2B workflow automation concepts for climate supply chains',
];

const QUICK_TOOLS = [
  { name: 'AI Chat', to: '/chat', icon: MessageSquare, desc: 'Streaming assistant' },
  { name: 'AI Writer', to: '/writer', icon: PenTool, desc: 'Articles & copy' },
  { name: 'AI Coding', to: '/coding', icon: Code2, desc: 'Code & debugging' },
  { name: 'AI Research', to: '/research', icon: Sparkles, desc: 'Deep briefings' },
  { name: 'AI Translator', to: '/translator', icon: Globe, desc: 'Nuanced translation' },
  { name: 'AI Summarizer', to: '/summarizer', icon: Layers, desc: 'Distill long text' },
  { name: 'AI Study', to: '/study', icon: BookOpen, desc: 'Interactive tutoring' },
  { name: 'Email Writer', to: '/email-writer', icon: Mail, desc: 'Executive emails' },
  { name: 'Idea Generator', to: '/idea-generator', icon: Lightbulb, desc: 'Venture concepts' },
  { name: 'Document Hub', to: '/files', icon: FileSearch, desc: 'Analyze PDF & DOCX' },
];

export function DashboardOverview() {
  const { user, profile, subscription } = useAuth();
  const navigate = useNavigate();
  const [prompt, setPrompt] = useState('');
  const [conversations, setConversations] = useState<ConversationDoc[]>([]);
  const [usageCount, setUsageCount] = useState(0);
  const [tokenTotal, setTokenTotal] = useState(0);
  const [fileCount, setFileCount] = useState(0);
  const [loadingData, setLoadingData] = useState(true);

  useEffect(() => {
    if (!user) return;
    let active = true;
    (async () => {
      try {
        const [convs, usage, files] = await Promise.all([
          listUserConversations(user.uid),
          listUserUsage(user.uid),
          listUserFiles(user.uid),
        ]);
        if (!active) return;
        setConversations(convs.slice(0, 5));
        setUsageCount(usage.length);
        setTokenTotal(usage.reduce((sum, u) => sum + (u.tokensUsed || 0), 0));
        setFileCount(files.length);
      } catch (err) {
        console.error(err);
      } finally {
        if (active) setLoadingData(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [user]);

  const handleQuickPrompt = (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) return;
    navigate(`/chat?q=${encodeURIComponent(prompt.trim())}`);
  };

  return (
    <DashboardShell
      title="Overview"
      subtitle="Your intelligence universe"
      headerRight={
        <Link
          to="/chat"
          className="px-3.5 py-1.5 rounded-lg bg-[#A855F7] hover:bg-[#9333EA] text-xs font-medium text-white transition-colors whitespace-nowrap shrink-0"
        >
          New Chat
        </Link>
      }
    >
      <div className="space-y-8">
        {/* Hero Banner + Living Orb + Instant Prompt */}
        <section className="rounded-2xl border border-white/10 bg-[#080817]/85 p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center zyqora-gradient-border">
          <div className="lg:col-span-8 space-y-5">
            <div>
              <p className="text-xs font-mono uppercase tracking-[0.2em] text-[#00D9FF] mb-1.5">
                Your Intelligence Universe
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
                Welcome back{profile?.displayName ? `, ${profile.displayName}` : ''}. What would you like to create today?
              </h2>
            </div>

            <form onSubmit={handleQuickPrompt} className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Ask ZYQORA AI anything or launch a task..."
                aria-label="Quick AI prompt"
                className="flex-1 px-4 py-3 rounded-xl bg-[#03030A] border border-white/15 focus:border-[#00D9FF] focus:outline-none text-sm text-white"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-[#4C1D95] via-[#A855F7] to-[#2563EB] hover:brightness-110 text-sm font-medium text-white whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Start Prompt</span>
                <Send className="w-4 h-4" />
              </button>
            </form>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              {SUGGESTED_PROMPTS.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => navigate(`/chat?q=${encodeURIComponent(item)}`)}
                  className="text-left px-3.5 py-2.5 rounded-lg border border-white/10 bg-[#03030A]/70 hover:border-[#A855F7]/60 text-xs text-[#A1A1AA] hover:text-white transition-colors cursor-pointer line-clamp-2"
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-4 flex flex-col items-center justify-center">
            <LivingOrb state="idle" size={210} interactive />
          </div>
        </section>

        {/* Usage & Plan Metrics Strip */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-xl border border-white/10 bg-[#080817]/75 p-5">
            <div className="text-xs text-[#A1A1AA]">Active Plan</div>
            <div className="font-display text-2xl font-semibold text-white mt-1 capitalize">
              {subscription?.plan || 'free'}
            </div>
            <Link to="/subscription" className="text-xs text-[#00D9FF] hover:text-white mt-2 inline-block">
              Manage Plan →
            </Link>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#080817]/75 p-5">
            <div className="text-xs text-[#A1A1AA]">AI Requests Logged</div>
            <div className="font-mono text-2xl font-semibold text-white mt-1 tabular-nums">
              {loadingData ? '—' : usageCount}
            </div>
            <div className="text-xs text-zinc-500 mt-2 tabular-nums">
              Daily cap: {subscription?.dailyLimit || 100}
            </div>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#080817]/75 p-5">
            <div className="text-xs text-[#A1A1AA]">Estimated Tokens</div>
            <div className="font-mono text-2xl font-semibold text-white mt-1 tabular-nums">
              {loadingData ? '—' : tokenTotal.toLocaleString()}
            </div>
            <div className="text-xs text-zinc-500 mt-2">Across chat & studios</div>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#080817]/75 p-5">
            <div className="text-xs text-[#A1A1AA]">Saved Documents</div>
            <div className="font-mono text-2xl font-semibold text-white mt-1 tabular-nums">
              {loadingData ? '—' : fileCount}
            </div>
            <Link to="/files" className="text-xs text-[#00D9FF] hover:text-white mt-2 inline-block">
              Upload Document →
            </Link>
          </div>
        </section>

        {/* Studios Grid & Recent Conversations */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold text-white">AI Tools Grid</h3>
              <Link to="/explore" className="text-xs text-[#00D9FF] hover:text-white">
                Explore All →
              </Link>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {QUICK_TOOLS.map((tool) => {
                const Icon = tool.icon;
                return (
                  <Link
                    key={tool.name}
                    to={tool.to}
                    className="rounded-xl border border-white/10 bg-[#080817]/75 hover:border-[#A855F7]/60 p-4 transition-colors space-y-1.5"
                  >
                    <Icon className="w-4 h-4 text-[#00D9FF]" />
                    <div className="text-sm font-medium text-white">{tool.name}</div>
                    <div className="text-xs text-[#A1A1AA]">{tool.desc}</div>
                  </Link>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold text-white">Recent Conversations</h3>
              <Link to="/history" className="text-xs text-[#00D9FF] hover:text-white">
                View History →
              </Link>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#080817]/75 divide-y divide-white/10">
              {loadingData ? (
                <div className="p-6 text-sm text-[#A1A1AA]">Loading recent threads...</div>
              ) : conversations.length === 0 ? (
                <div className="p-6 text-center space-y-3">
                  <p className="text-sm text-[#A1A1AA]">No conversations yet.</p>
                  <Link
                    to="/chat"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#00D9FF] hover:text-white"
                  >
                    <span>Start your first conversation</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              ) : (
                conversations.map((conv) => (
                  <Link
                    key={conv.id}
                    to={`/chat/${conv.id}`}
                    className="block p-4 hover:bg-white/5 transition-colors space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-white truncate">{conv.title}</span>
                      <span className="text-[11px] font-mono text-[#A1A1AA] shrink-0 tabular-nums">
                        {conv.messageCount} msgs
                      </span>
                    </div>
                    <p className="text-xs text-[#A1A1AA] truncate">
                      {conv.lastMessagePreview || 'Empty conversation'}
                    </p>
                  </Link>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
