import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Check,
  Code2,
  Copy,
  FileSearch,
  Globe,
  Image as ImageIcon,
  Layers,
  Lightbulb,
  Mail,
  PenTool,
  Send,
  Sparkles,
  Square,
} from 'lucide-react';
import { DashboardShell } from '../components/DashboardShell';
import { MarkdownRenderer } from '../components/MarkdownRenderer';
import { ModelSelector } from '../components/ModelSelector';
import { useAuth } from '../context/AuthContext';
import { streamSSE } from '../lib/sseClient';
import { recordUsage } from '../lib/firestoreStore';
import { estimateTokens, type ToolKey } from '../lib/zyqoraLogic';

interface ToolConfig {
  key: ToolKey;
  title: string;
  subtitle: string;
  placeholder: string;
  controls: Array<{
    name: string;
    label: string;
    options: string[];
    defaultValue: string;
  }>;
}

const TOOL_CONFIGS: Record<Exclude<ToolKey, 'image-prompt'>, ToolConfig> = {
  writer: {
    key: 'writer',
    title: 'AI Writer',
    subtitle: 'Generate articles, blogs, marketing copy, and refined rewrites',
    placeholder: 'Describe your topic, audience, and key points to cover...',
    controls: [
      {
        name: 'format',
        label: 'Format',
        options: ['Blog Article', 'Technical Whitepaper', 'Social Thread', 'Rewrite & Polish'],
        defaultValue: 'Blog Article',
      },
      {
        name: 'tone',
        label: 'Tone',
        options: ['Authoritative', 'Conversational', 'Editorial', 'Persuasive'],
        defaultValue: 'Authoritative',
      },
    ],
  },
  coding: {
    key: 'coding',
    title: 'AI Coding Assistant',
    subtitle: 'Generate, explain, debug, and optimize software across languages',
    placeholder: 'Paste code to debug/explain, or describe the module you want engineered...',
    controls: [
      {
        name: 'language',
        label: 'Language',
        options: ['TypeScript', 'Python', 'Rust', 'Go', 'SQL', 'JavaScript'],
        defaultValue: 'TypeScript',
      },
      {
        name: 'mode',
        label: 'Mode',
        options: ['Generate Code', 'Debug & Fix', 'Explain Architecture', 'Optimize Performance'],
        defaultValue: 'Generate Code',
      },
    ],
  },
  translator: {
    key: 'translator',
    title: 'AI Translator',
    subtitle: 'Translate accurately with automatic source language detection',
    placeholder: 'Paste text to translate...',
    controls: [
      {
        name: 'sourceLang',
        label: 'Source',
        options: ['Auto-detect', 'English', 'Spanish', 'French', 'German', 'Japanese', 'Arabic'],
        defaultValue: 'Auto-detect',
      },
      {
        name: 'targetLang',
        label: 'Target Language',
        options: ['Spanish', 'French', 'German', 'Japanese', 'Mandarin Chinese', 'Portuguese', 'English'],
        defaultValue: 'Spanish',
      },
    ],
  },
  summarizer: {
    key: 'summarizer',
    title: 'AI Summarizer',
    subtitle: 'Distill long reports, transcripts, and notes into actionable clarity',
    placeholder: 'Paste long-form text or notes to summarize...',
    controls: [
      {
        name: 'style',
        label: 'Summary Format',
        options: ['Key Bullet Points', 'Executive Short Summary', 'Detailed Section Breakdown'],
        defaultValue: 'Key Bullet Points',
      },
    ],
  },
  research: {
    key: 'research',
    title: 'AI Research Assistant',
    subtitle: 'Structured multi-perspective synthesis for complex topics',
    placeholder: 'Enter your research question or topic to investigate...',
    controls: [
      {
        name: 'depth',
        label: 'Depth',
        options: ['Comprehensive Briefing', 'Comparative Analysis', 'Rapid Overview'],
        defaultValue: 'Comprehensive Briefing',
      },
    ],
  },
  study: {
    key: 'study',
    title: 'AI Study Assistant',
    subtitle: 'Concept breakdowns, structured study notes, and self-test questions',
    placeholder: 'Enter a concept, formula, or subject you want to master...',
    controls: [
      {
        name: 'mode',
        label: 'Study Mode',
        options: ['Concept Breakdown', 'Structured Study Notes', 'Practice Quiz'],
        defaultValue: 'Concept Breakdown',
      },
      {
        name: 'level',
        label: 'Level',
        options: ['Beginner', 'Intermediate', 'Graduate / Advanced'],
        defaultValue: 'Intermediate',
      },
    ],
  },
  email: {
    key: 'email',
    title: 'AI Email Writer',
    subtitle: 'Craft crisp outreach, client updates, and calibrated replies',
    placeholder: 'Describe the context, recipient, or paste the email you are replying to...',
    controls: [
      {
        name: 'tone',
        label: 'Email Tone',
        options: ['Executive & Concise', 'Warm & Collaborative', 'Formal Client Reply', 'Follow-Up Nudge'],
        defaultValue: 'Executive & Concise',
      },
    ],
  },
  ideas: {
    key: 'ideas',
    title: 'AI Idea Generator',
    subtitle: 'Brainstorm venture concepts, product mechanisms, and growth experiments',
    placeholder: 'Describe the problem space, industry, or constraints...',
    controls: [
      {
        name: 'domain',
        label: 'Domain',
        options: ['Technology Product', 'B2B SaaS', 'Creative Campaign', 'Open-Source Tooling'],
        defaultValue: 'Technology Product',
      },
    ],
  },
};

export function AIToolStudio({ toolKey }: { toolKey: Exclude<ToolKey, 'image-prompt'> }) {
  const cfg = TOOL_CONFIGS[toolKey];
  const { user, preferences, getToken } = useAuth();

  const [modelId, setModelId] = useState(preferences?.defaultModel || 'gemini-4-hydrogen');
  const [options, setOptions] = useState<Record<string, string>>(() =>
    Object.fromEntries(cfg.controls.map((c) => [c.name, c.defaultValue]))
  );
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');
  const [running, setRunning] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [copied, setCopied] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const handleRun = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || running || !user) return;
    setRunning(true);
    setOutput('');
    setErrorMsg('');

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const token = await getToken();
      let accumulated = '';
      let tokensUsed = 0;

      await streamSSE({
        url: '/api/ai/tool/stream',
        token,
        signal: controller.signal,
        body: {
          tool: cfg.key,
          input: input.trim(),
          options,
          modelId,
        },
        onChunk: (chunk) => {
          accumulated += chunk;
          setOutput(accumulated);
        },
        onDone: (meta) => {
          tokensUsed = meta.tokensUsed || estimateTokens(accumulated);
        },
      });

      await recordUsage({
        uid: user.uid,
        tool: cfg.key,
        model: modelId,
        tokensUsed,
      });
    } catch (err: unknown) {
      if ((err as Error)?.name !== 'AbortError') {
        setErrorMsg(err instanceof Error ? err.message : 'Failed to run tool.');
      }
    } finally {
      setRunning(false);
      abortRef.current = null;
    }
  };

  const handleCopy = async () => {
    if (!output) return;
    await navigator.clipboard.writeText(output);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  return (
    <DashboardShell
      title={cfg.title}
      subtitle={cfg.subtitle}
      headerRight={<ModelSelector value={modelId} onChange={setModelId} />}
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleRun}
          className="lg:col-span-5 rounded-2xl border border-white/10 bg-[#080817]/80 p-6 space-y-5 h-fit"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4">
            {cfg.controls.map((ctrl) => (
              <div key={ctrl.name}>
                <label
                  htmlFor={`tool-${ctrl.name}`}
                  className="block text-xs font-medium text-[#A1A1AA] mb-1.5"
                >
                  {ctrl.label}
                </label>
                <select
                  id={`tool-${ctrl.name}`}
                  value={options[ctrl.name] ?? ctrl.defaultValue}
                  onChange={(e) =>
                    setOptions((prev) => ({ ...prev, [ctrl.name]: e.target.value }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#03030A] border border-white/15 focus:border-[#00D9FF] focus:outline-none text-sm text-white"
                >
                  {ctrl.options.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>

          <div>
            <label htmlFor="tool-input" className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
              Input Prompt
            </label>
            <textarea
              id="tool-input"
              rows={8}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={cfg.placeholder}
              required
              className="w-full px-3.5 py-3 rounded-xl bg-[#03030A] border border-white/15 focus:border-[#00D9FF] focus:outline-none text-sm text-white"
            />
          </div>

          {errorMsg && (
            <div className="p-3 rounded-lg border border-rose-500/40 bg-rose-500/10 text-xs text-rose-200">
              {errorMsg}
            </div>
          )}

          <div className="flex items-center gap-3">
            {running ? (
              <button
                type="button"
                onClick={() => abortRef.current?.abort()}
                className="flex-1 py-2.5 px-4 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-sm font-medium inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Square className="w-4 h-4" />
                <span>Stop</span>
              </button>
            ) : (
              <button
                type="submit"
                disabled={!input.trim()}
                className="flex-1 py-2.5 px-4 rounded-lg bg-gradient-to-r from-[#4C1D95] via-[#A855F7] to-[#2563EB] hover:brightness-110 text-white text-sm font-medium inline-flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>Generate Output</span>
              </button>
            )}
          </div>
        </form>

        <section className="lg:col-span-7 rounded-2xl border border-white/10 bg-[#080817]/80 flex flex-col min-h-[460px]">
          <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
            <span className="text-xs font-mono text-[#00D9FF] uppercase tracking-wider">
              {running ? 'Streaming Output' : 'Generated Result'}
            </span>
            {output && (
              <button
                type="button"
                onClick={() => void handleCopy()}
                className="inline-flex items-center gap-1.5 text-xs text-[#A1A1AA] hover:text-white cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-[#00D9FF]" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy Output'}</span>
              </button>
            )}
          </div>
          <div className="p-6 flex-1 overflow-y-auto">
            {output ? (
              <MarkdownRenderer content={output} />
            ) : (
              <div className="h-full flex items-center justify-center text-sm text-[#A1A1AA] text-center max-w-sm mx-auto">
                Configure your options on the left and submit a prompt to stream real-time results from {cfg.title}.
              </div>
            )}
          </div>
        </section>
      </div>
    </DashboardShell>
  );
}

export function ExplorePage() {
  const catalog = [
    { name: 'AI Writer', to: '/writer', desc: 'Articles, blogs, social content & tone rewriting', icon: PenTool },
    { name: 'AI Coding Assistant', to: '/coding', desc: 'Code generation, debugging, and optimization', icon: Code2 },
    { name: 'AI Research Assistant', to: '/research', desc: 'Structured topic briefings & comparative analysis', icon: Sparkles },
    { name: 'AI Translator', to: '/translator', desc: 'Auto-detection & fluent multi-language translation', icon: Globe },
    { name: 'AI Summarizer', to: '/summarizer', desc: 'Executive bullet points & detailed synthesis', icon: Layers },
    { name: 'AI Study Assistant', to: '/study', desc: 'Concept breakdowns, notes, and self-checks', icon: BookOpen },
    { name: 'AI Email Writer', to: '/email-writer', desc: 'Executive emails & calibrated replies', icon: Mail },
    { name: 'AI Idea Generator', to: '/idea-generator', desc: 'Business & product brainstorming matrices', icon: Lightbulb },
    { name: 'Document Intelligence', to: '/files', desc: 'PDF, DOCX, CSV & image extraction + Q&A', icon: FileSearch },
    { name: 'AI Image Studio', to: '/image-generator', desc: 'Visual prompt engineering & generation status', icon: ImageIcon },
  ];

  return (
    <DashboardShell title="Explore AI" subtitle="All ZYQORA intelligence studios">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {catalog.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.name}
              to={item.to}
              className="rounded-2xl border border-white/10 bg-[#080817]/80 hover:border-[#A855F7]/60 p-6 flex flex-col justify-between transition-colors space-y-5"
            >
              <div className="space-y-3">
                <Icon className="w-5 h-5 text-[#00D9FF]" />
                <h2 className="font-display text-lg font-semibold text-white">{item.name}</h2>
                <p className="text-sm text-[#A1A1AA] leading-relaxed">{item.desc}</p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#00D9FF]">
                <span>Open Studio</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </Link>
          );
        })}
      </div>
    </DashboardShell>
  );
}
