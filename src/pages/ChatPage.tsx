import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  Check,
  Copy,
  Edit3,
  Paperclip,
  Plus,
  RotateCcw,
  Search,
  Send,
  Square,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { DashboardShell } from '../components/DashboardShell';
import { LivingOrb, type OrbState } from '../components/LivingOrb';
import { MarkdownRenderer } from '../components/MarkdownRenderer';
import { ModelSelector } from '../components/ModelSelector';
import { useAuth } from '../context/AuthContext';
import {
  addMessage,
  createConversation,
  deleteConversation,
  listConversationMessages,
  listUserConversations,
  recordUsage,
  updateConversationMeta,
  type ConversationDoc,
  type MessageDoc,
} from '../lib/firestoreStore';
import { streamSSE } from '../lib/sseClient';
import { estimateTokens, sanitizeConversationTitle } from '../lib/zyqoraLogic';

export function ChatPage() {
  const { id: routeConvId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, preferences, getToken } = useAuth();

  const [conversations, setConversations] = useState<ConversationDoc[]>([]);
  const [activeConvId, setActiveConvId] = useState<string | null>(routeConvId || null);
  const [messages, setMessages] = useState<MessageDoc[]>([]);
  const [modelId, setModelId] = useState(preferences?.defaultModel || 'gemini-4-hydrogen');
  const [input, setInput] = useState('');
  const [historySearch, setHistorySearch] = useState('');
  const [orbState, setOrbState] = useState<OrbState>('idle');
  const [streaming, setStreaming] = useState(false);
  const [streamingContent, setStreamingContent] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [editingConvId, setEditingConvId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [editingMsgId, setEditingMsgId] = useState<string | null>(null);
  const [editMsgDraft, setEditMsgDraft] = useState('');

  // File attachment state
  const [attachmentName, setAttachmentName] = useState('');
  const [attachmentContext, setAttachmentContext] = useState('');
  const [uploadingFile, setUploadingFile] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const initialQueryHandledRef = useRef(false);

  const refreshConversations = useCallback(async () => {
    if (!user) return;
    const list = await listUserConversations(user.uid);
    setConversations(list);
  }, [user]);

  useEffect(() => {
    void refreshConversations();
  }, [refreshConversations]);

  useEffect(() => {
    setActiveConvId(routeConvId || null);
  }, [routeConvId]);

  useEffect(() => {
    if (!user || !activeConvId) {
      setMessages([]);
      return;
    }
    let active = true;
    (async () => {
      try {
        const msgs = await listConversationMessages(user.uid, activeConvId);
        if (active) setMessages(msgs);
      } catch (err) {
        console.error(err);
      }
    })();
    return () => {
      active = false;
    };
  }, [user, activeConvId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, streamingContent]);

  const sendPrompt = useCallback(
    async (promptText: string, baseHistory?: MessageDoc[]) => {
      if (!user || !promptText.trim() || streaming) return;
      if (!user.emailVerified) {
        setErrorMsg('Please verify your email address before saving conversations.');
        setOrbState('error');
        return;
      }

      setErrorMsg('');
      setStreaming(true);
      setStreamingContent('');
      setOrbState('thinking');

      let targetConvId = activeConvId;
      const cleanPrompt = promptText.trim();

      try {
        if (!targetConvId) {
          const created = await createConversation({
            uid: user.uid,
            title: sanitizeConversationTitle(cleanPrompt),
            model: modelId,
          });
          targetConvId = created.id;
          setActiveConvId(created.id);
          navigate(`/chat/${created.id}`, { replace: true });
        }

        const savedUserMsg = await addMessage({
          uid: user.uid,
          conversationId: targetConvId,
          role: 'user',
          content: cleanPrompt,
          model: modelId,
          attachmentName: attachmentName || undefined,
          tokenEstimate: estimateTokens(cleanPrompt),
        });

        const nextHistory = [...(baseHistory ?? messages), savedUserMsg];
        setMessages(nextHistory);

        const controller = new AbortController();
        abortRef.current = controller;
        const token = await getToken();

        let firstChunkReceived = false;
        let finalReply = '';
        let tokensUsed = 0;

        await streamSSE({
          url: '/api/ai/chat/stream',
          token,
          signal: controller.signal,
          body: {
            message: cleanPrompt,
            history: (baseHistory ?? messages).map((m) => ({
              role: m.role,
              content: m.content,
            })),
            modelId,
            documentContext: attachmentContext || undefined,
          },
          onChunk: (chunk) => {
            if (!firstChunkReceived) {
              firstChunkReceived = true;
              setOrbState('responding');
            }
            finalReply += chunk;
            setStreamingContent(finalReply);
          },
          onDone: (meta) => {
            tokensUsed = meta.tokensUsed || estimateTokens(finalReply);
          },
        });

        if (finalReply.trim()) {
          const savedAssistantMsg = await addMessage({
            uid: user.uid,
            conversationId: targetConvId,
            role: 'assistant',
            content: finalReply,
            model: modelId,
            tokenEstimate: estimateTokens(finalReply),
          });
          setMessages([...nextHistory, savedAssistantMsg]);
          await updateConversationMeta(targetConvId, {
            messageCount: nextHistory.length + 1,
            lastMessagePreview: finalReply.slice(0, 140),
            model: modelId,
          });
          await recordUsage({
            uid: user.uid,
            tool: 'chat',
            model: modelId,
            tokensUsed,
          });
          await refreshConversations();
        }

        setStreamingContent('');
        setOrbState('success');
        window.setTimeout(() => setOrbState('idle'), 1200);
      } catch (err: unknown) {
        if ((err as Error)?.name === 'AbortError') {
          setOrbState('idle');
        } else {
          setErrorMsg(err instanceof Error ? err.message : 'Failed to generate AI response.');
          setOrbState('error');
        }
      } finally {
        setStreaming(false);
        abortRef.current = null;
      }
    },
    [
      user,
      streaming,
      activeConvId,
      modelId,
      attachmentName,
      attachmentContext,
      messages,
      navigate,
      getToken,
      refreshConversations,
    ]
  );

  // Auto-trigger query from ?q=...
  useEffect(() => {
    const q = searchParams.get('q');
    if (q && user && !initialQueryHandledRef.current) {
      initialQueryHandledRef.current = true;
      setSearchParams({}, { replace: true });
      void sendPrompt(q, []);
    }
  }, [searchParams, setSearchParams, user, sendPrompt]);

  const handleComposerSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || streaming) return;
    const text = input;
    setInput('');
    void sendPrompt(text);
  };

  const handleStop = () => {
    abortRef.current?.abort();
    setStreaming(false);
    setOrbState('idle');
  };

  const handleRegenerate = () => {
    if (streaming || messages.length === 0) return;
    const lastUserIdx = [...messages].reverse().findIndex((m) => m.role === 'user');
    if (lastUserIdx === -1) return;
    const actualIdx = messages.length - 1 - lastUserIdx;
    const promptToRetry = messages[actualIdx].content;
    const historyPrior = messages.slice(0, actualIdx);
    void sendPrompt(promptToRetry, historyPrior);
  };

  const handleSaveUserEdit = async (msgId: string) => {
    if (!editMsgDraft.trim() || streaming) return;
    const idx = messages.findIndex((m) => m.id === msgId);
    if (idx === -1) return;
    const prior = messages.slice(0, idx);
    const updatedText = editMsgDraft.trim();
    setEditingMsgId(null);
    void sendPrompt(updatedText, prior);
  };

  const handleFileAttach = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingFile(true);
    setErrorMsg('');
    try {
      const token = await getToken();
      const form = new FormData();
      form.append('file', file);
      const res = await fetch('/api/documents/extract', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: form,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'File upload failed.');
      setAttachmentName(data.fileName);
      setAttachmentContext(data.extractedText);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not attach file.');
    } finally {
      setUploadingFile(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleCopy = async (id: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 1600);
  };

  const handleRename = async (convId: string) => {
    if (!renameDraft.trim()) {
      setEditingConvId(null);
      return;
    }
    await updateConversationMeta(convId, { title: renameDraft.trim().slice(0, 160) });
    setEditingConvId(null);
    await refreshConversations();
  };

  const handleToggleFavorite = async (conv: ConversationDoc) => {
    await updateConversationMeta(conv.id, { isFavorite: !conv.isFavorite });
    await refreshConversations();
  };

  const handleDeleteConv = async (convId: string) => {
    await deleteConversation(convId);
    if (activeConvId === convId) {
      setActiveConvId(null);
      setMessages([]);
      navigate('/chat', { replace: true });
    }
    await refreshConversations();
  };

  const filteredConvs = conversations.filter((c) =>
    c.title.toLowerCase().includes(historySearch.toLowerCase())
  );

  const orbStatusLabel: Record<OrbState, string> = {
    idle: 'Ready',
    listening: 'Attachment loaded',
    thinking: 'Thinking...',
    responding: 'Streaming response...',
    success: 'Completed',
    error: 'Attention required',
  };

  return (
    <DashboardShell
      title="ZYQORA AI Core"
      subtitle="Streaming conversational intelligence"
      headerRight={
        <div className="flex items-center gap-3">
          <ModelSelector value={modelId} onChange={setModelId} />
          <button
            type="button"
            onClick={() => {
              setActiveConvId(null);
              setMessages([]);
              navigate('/chat');
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/15 hover:border-[#00D9FF]/60 text-xs font-medium text-white cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">New Chat</span>
          </button>
        </div>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-[calc(100vh-11rem)] min-h-[540px]">
        {/* Left Conversation History Panel */}
        <aside className="hidden lg:flex lg:col-span-3 flex-col rounded-2xl border border-white/10 bg-[#080817]/80 overflow-hidden">
          <div className="p-3 border-b border-white/10">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
                placeholder="Search conversations..."
                aria-label="Search conversations"
                className="w-full pl-8 pr-3 py-2 rounded-lg bg-[#03030A] border border-white/10 focus:border-[#00D9FF] focus:outline-none text-xs text-white"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {filteredConvs.length === 0 ? (
              <p className="text-xs text-[#A1A1AA] text-center py-8 px-3">
                No saved conversations match your filter.
              </p>
            ) : (
              filteredConvs.map((conv) => {
                const isActive = conv.id === activeConvId;
                return (
                  <div
                    key={conv.id}
                    className={`group rounded-lg p-2.5 transition-colors ${
                      isActive ? 'bg-[#4C1D95]/30 border border-[#A855F7]/40' : 'hover:bg-white/5 border border-transparent'
                    }`}
                  >
                    {editingConvId === conv.id ? (
                      <div className="flex items-center gap-1.5">
                        <input
                          value={renameDraft}
                          onChange={(e) => setRenameDraft(e.target.value)}
                          onKeyDown={(e) => e.key === 'Enter' && void handleRename(conv.id)}
                          aria-label="Rename conversation"
                          className="flex-1 px-2 py-1 text-xs rounded bg-[#03030A] border border-[#00D9FF] text-white focus:outline-none"
                          autoFocus
                        />
                        <button
                          type="button"
                          onClick={() => void handleRename(conv.id)}
                          aria-label="Save title"
                          className="text-[#00D9FF] cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => navigate(`/chat/${conv.id}`)}
                          className="flex-1 text-left text-xs font-medium text-white truncate cursor-pointer"
                        >
                          {conv.title}
                        </button>
                        <div className="flex items-center gap-1 opacity-75 group-hover:opacity-100">
                          <button
                            type="button"
                            onClick={() => void handleToggleFavorite(conv)}
                            aria-label={`Favorite ${conv.title}`}
                            className="p-1 text-zinc-400 hover:text-amber-400 cursor-pointer"
                          >
                            <Star className={`w-3.5 h-3.5 ${conv.isFavorite ? 'fill-amber-400 text-amber-400' : ''}`} />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingConvId(conv.id);
                              setRenameDraft(conv.title);
                            }}
                            aria-label={`Rename ${conv.title}`}
                            className="p-1 text-zinc-400 hover:text-white cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteConv(conv.id)}
                            aria-label={`Delete ${conv.title}`}
                            className="p-1 text-zinc-400 hover:text-rose-400 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </aside>

        {/* Right Active Chat Stream & Composer */}
        <section className="lg:col-span-9 flex flex-col rounded-2xl border border-white/10 bg-[#080817]/75 overflow-hidden">
          {/* Reactive Living Orb Telemetry Bar */}
          <div className="px-5 py-2.5 border-b border-white/10 bg-[#050511] flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <LivingOrb state={orbState} size={42} interactive={false} />
              <div>
                <div className="text-xs font-medium text-white">{orbStatusLabel[orbState]}</div>
                <div className="text-[11px] text-[#A1A1AA]">
                  {streaming ? 'Real-time token stream active' : 'Holographic AI engine synchronized'}
                </div>
              </div>
            </div>

            {messages.length > 0 && !streaming && (
              <button
                type="button"
                onClick={handleRegenerate}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/10 hover:border-[#00D9FF]/50 text-xs text-[#A1A1AA] hover:text-white transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Regenerate</span>
              </button>
            )}
          </div>

          {/* Messages Viewport */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
            {messages.length === 0 && !streaming ? (
              <div className="h-full flex flex-col items-center justify-center text-center max-w-md mx-auto space-y-4 py-10">
                <LivingOrb state={orbState} size={160} interactive />
                <h2 className="font-display text-2xl font-semibold text-white">
                  Ready to think with you.
                </h2>
                <p className="text-sm text-[#A1A1AA] leading-relaxed">
                  Ask complex technical questions, draft documents, debug software, or attach a file below for grounded document analysis.
                </p>
              </div>
            ) : (
              <>
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[88%] sm:max-w-[78%] rounded-2xl px-5 py-4 ${
                        msg.role === 'user'
                          ? 'bg-[#4C1D95]/45 border border-[#A855F7]/40 text-white'
                          : 'bg-[#03030A]/90 border border-white/10 text-zinc-100'
                      }`}
                    >
                      {msg.attachmentName && (
                        <div className="text-[11px] font-mono text-[#00D9FF] mb-2">
                          Attached: {msg.attachmentName}
                        </div>
                      )}

                      {editingMsgId === msg.id ? (
                        <div className="space-y-2 min-w-[260px]">
                          <textarea
                            value={editMsgDraft}
                            onChange={(e) => setEditMsgDraft(e.target.value)}
                            rows={3}
                            className="w-full p-2 rounded-lg bg-[#03030A] border border-[#00D9FF] text-sm text-white focus:outline-none"
                          />
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setEditingMsgId(null)}
                              className="px-3 py-1 text-xs rounded border border-white/15 text-[#A1A1AA] cursor-pointer"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleSaveUserEdit(msg.id)}
                              className="px-3 py-1 text-xs rounded bg-[#A855F7] text-white cursor-pointer"
                            >
                              Save & Re-run
                            </button>
                          </div>
                        </div>
                      ) : msg.role === 'assistant' ? (
                        <MarkdownRenderer content={msg.content} />
                      ) : (
                        <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                      )}
                    </div>

                    <div className="flex items-center gap-3 mt-1.5 px-1 text-[11px] text-zinc-500">
                      <span className="tabular-nums">
                        {msg.role === 'assistant' ? msg.model || modelId : 'You'}
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleCopy(msg.id, msg.content)}
                        className="hover:text-white inline-flex items-center gap-1 cursor-pointer"
                      >
                        {copiedId === msg.id ? (
                          <Check className="w-3 h-3 text-[#00D9FF]" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                        <span>{copiedId === msg.id ? 'Copied' : 'Copy'}</span>
                      </button>
                      {msg.role === 'user' && !streaming && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingMsgId(msg.id);
                            setEditMsgDraft(msg.content);
                          }}
                          className="hover:text-white inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Edit3 className="w-3 h-3" />
                          <span>Edit</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))}

                {streaming && (
                  <div className="flex flex-col items-start">
                    <div className="max-w-[88%] sm:max-w-[78%] rounded-2xl px-5 py-4 bg-[#03030A]/90 border border-[#00D9FF]/35 text-zinc-100">
                      {streamingContent ? (
                        <MarkdownRenderer content={streamingContent} />
                      ) : (
                        <div className="text-sm text-[#00D9FF] font-mono">
                          Synthesizing response...
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Composer Area */}
          <form onSubmit={handleComposerSubmit} className="p-4 border-t border-white/10 bg-[#050511] space-y-2.5">
            {errorMsg && (
              <div className="px-3 py-2 rounded-lg border border-rose-500/40 bg-rose-500/10 text-rose-200 text-xs">
                {errorMsg}
              </div>
            )}

            {attachmentName && (
              <div className="flex items-center justify-between px-3 py-1.5 rounded-lg border border-[#00D9FF]/35 bg-[#00D9FF]/10 text-xs text-white">
                <span className="truncate">Context attached: {attachmentName}</span>
                <button
                  type="button"
                  onClick={() => {
                    setAttachmentName('');
                    setAttachmentContext('');
                  }}
                  aria-label="Remove attachment"
                  className="text-zinc-300 hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <div className="flex items-end gap-2.5">
              <input
                ref={fileInputRef}
                type="file"
                onChange={handleFileAttach}
                accept=".pdf,.docx,.txt,.csv,.md,.json,.png,.jpg,.jpeg,.webp"
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploadingFile || streaming}
                aria-label="Attach file"
                className="p-3 rounded-xl border border-white/15 bg-[#080817] hover:border-[#00D9FF]/60 text-[#A1A1AA] hover:text-white transition-colors cursor-pointer disabled:opacity-50"
              >
                <Paperclip className="w-4 h-4" />
              </button>

              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    if (input.trim() && !streaming) {
                      const text = input;
                      setInput('');
                      void sendPrompt(text);
                    }
                  }
                }}
                rows={2}
                placeholder={
                  uploadingFile
                    ? 'Extracting document text...'
                    : 'Message ZYQORA AI... (Enter to send, Shift+Enter for newline)'
                }
                aria-label="Chat message input"
                className="flex-1 px-4 py-2.5 rounded-xl bg-[#03030A] border border-white/15 focus:border-[#00D9FF] focus:outline-none text-sm text-white resize-none"
              />

              {input && !streaming && (
                <button
                  type="button"
                  onClick={() => setInput('')}
                  aria-label="Clear input"
                  className="p-3 rounded-xl border border-white/10 text-[#A1A1AA] hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}

              {streaming ? (
                <button
                  type="button"
                  onClick={handleStop}
                  aria-label="Stop generation"
                  className="px-4 py-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Square className="w-4 h-4" />
                  <span className="hidden sm:inline">Stop</span>
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={!input.trim()}
                  aria-label="Send message"
                  className="px-4 py-3 rounded-xl bg-gradient-to-r from-[#4C1D95] via-[#A855F7] to-[#2563EB] hover:brightness-110 text-white text-sm font-medium inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span className="hidden sm:inline">Send</span>
                </button>
              )}
            </div>
          </form>
        </section>
      </div>
    </DashboardShell>
  );
}
