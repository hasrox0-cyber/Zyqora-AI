import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  ArrowRight,
  ChevronDown,
  Code2,
  FileSearch,
  Globe,
  Layers,
  Lightbulb,
  Mail,
  MessageSquare,
  PenTool,
  ShieldCheck,
  Sparkles,
  BookOpen,
} from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { LivingOrb, type OrbState } from '../components/LivingOrb';
import { PLAN_LIMITS } from '../lib/zyqoraLogic';
import { useAuth } from '../context/AuthContext';

const TOOL_SHOWCASE = [
  {
    id: 'writer',
    name: 'AI Writer',
    route: '/writer',
    summary: 'Draft long-form articles, executive memos, and social campaigns with precise tone adaptation.',
    promptPreview: 'Draft a product launch briefing for an autonomous orbital logistics network.',
    icon: PenTool,
  },
  {
    id: 'coding',
    name: 'AI Coding',
    route: '/coding',
    summary: 'Generate typed modules, debug concurrency bottlenecks, and optimize multi-language architectures.',
    promptPreview: 'Implement a sliding-window rate limiter in TypeScript with O(1) eviction.',
    icon: Code2,
  },
  {
    id: 'research',
    name: 'AI Research',
    route: '/research',
    summary: 'Synthesize deep topic briefings with comparative frameworks and structured takeaways.',
    promptPreview: 'Compare solid-state electrolyte thermal stability trade-offs across 2026 architectures.',
    icon: Sparkles,
  },
  {
    id: 'translator',
    name: 'AI Translator',
    route: '/translator',
    summary: 'Auto-detect source languages and translate fluently across global technical and business idioms.',
    promptPreview: 'Translate this API SLA clause into formal Japanese preserving legal precision.',
    icon: Globe,
  },
  {
    id: 'summarizer',
    name: 'AI Summarizer',
    route: '/summarizer',
    summary: 'Condense dense transcripts and reports into executive bullet points or detailed briefs.',
    promptPreview: 'Distill a 4,000-word quarterly engineering postmortem into action items.',
    icon: Layers,
  },
  {
    id: 'study',
    name: 'AI Study',
    route: '/study',
    summary: 'Master complex subjects with intuitive explanations, structured notes, and self-checks.',
    promptPreview: 'Explain eigenvector decomposition intuitively and give 2 practice checks.',
    icon: BookOpen,
  },
  {
    id: 'email',
    name: 'Email Writer',
    route: '/email-writer',
    summary: 'Compose crisp investor updates, client proposals, and calibrated executive replies.',
    promptPreview: 'Write a concise follow-up proposing Tuesday architecture sign-off.',
    icon: Mail,
  },
  {
    id: 'ideas',
    name: 'Idea Generator',
    route: '/idea-generator',
    summary: 'Explore five-part venture concepts covering problem, mechanism, audience, and validation.',
    promptPreview: 'Generate developer tool concepts for verifiable AI supply-chain audits.',
    icon: Lightbulb,
  },
];

const FAQS = [
  {
    q: 'How does ZYQORA AI protect my prompts and uploaded documents?',
    a: 'All AI calls run strictly through server-side routes using verified authentication tokens. Your chat threads, uploaded documents, and preferences are stored in user-isolated database collections protected by strict ownership security rules.',
  },
  {
    q: 'Which intelligence models are active in the workspace?',
    a: 'ZYQORA Core (Gemini 4 Hydrogen) and ZYQORA Pulse (Gemini 3.1 Flash Lite) are active for real-time streaming chat, coding, translation, research, and multimodal document extraction. Paid-tier models remain clearly labeled.',
  },
  {
    q: 'What file formats does Document Intelligence support?',
    a: 'You can upload PDF, DOCX, TXT, CSV, Markdown, JSON, PNG, JPG, and WEBP files up to 10 MB for automated text extraction, summaries, and grounded Q&A.',
  },
  {
    q: 'Can I switch plans or export my workspace data anytime?',
    a: 'Yes. You can inspect your subscription tier, adjust preferences, export a complete JSON archive of your conversations and documents, or delete your account directly from your profile.',
  },
];

export function LandingPage() {
  const { user } = useAuth();
  const [orbState, setOrbState] = useState<OrbState>('idle');
  const [activeToolId, setActiveToolId] = useState<string>('writer');
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const selectedTool = TOOL_SHOWCASE.find((t) => t.id === activeToolId) || TOOL_SHOWCASE[0];

  const orbModes: Array<{ label: string; mode: OrbState; caption: string }> = [
    { label: 'AI THINKING', mode: 'thinking', caption: 'Multi-step reasoning active' },
    { label: 'INTELLIGENCE ACTIVE', mode: 'responding', caption: 'Streaming synthesis ready' },
    { label: 'READY TO ASSIST', mode: 'idle', caption: 'Click orb to pulse field' },
  ];

  return (
    <div className="relative min-h-screen text-white overflow-x-hidden">
      <Navbar />

      {/* HERO SECTION */}
      <section className="relative pt-28 pb-20 lg:pt-36 lg:pb-28 px-4 sm:px-6 overflow-hidden">
        {/* Generated atmospheric backdrop image */}
        <div className="absolute inset-0 pointer-events-none z-0">
          <img
            src="/src/assets/images/hero_neural_backdrop_1796245321981.jpg"
            alt=""
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover opacity-25"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#03030A]/70 via-[#03030A]/75 to-[#03030A]" />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-7 space-y-7"
          >
            <p className="text-xs font-medium tracking-[0.2em] text-[#00D9FF] uppercase">
              Beyond Imagination · Intelligence Without Limits
            </p>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.08] text-balance">
              MEET THE FUTURE OF INTELLIGENCE.
            </h1>
            <p className="text-base sm:text-lg text-[#A1A1AA] max-w-2xl leading-relaxed">
              One intelligent universe. Endless possibilities. Experience the next generation of artificial intelligence with ZYQORA.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                to={user ? '/dashboard' : '/signup'}
                className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-xl font-display text-sm font-semibold tracking-wide text-white bg-gradient-to-r from-[#4C1D95] via-[#A855F7] to-[#2563EB] hover:brightness-110 transition-all shadow-[0_0_32px_rgba(168,85,247,0.38)] whitespace-nowrap shrink-0"
              >
                <span>{user ? 'OPEN WORKSPACE' : 'START FOR FREE'}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <a
                href="#features"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl font-display text-sm font-semibold tracking-wide text-white border border-white/15 bg-[#080817]/70 hover:border-[#00D9FF]/60 transition-colors whitespace-nowrap shrink-0"
              >
                EXPLORE ZYQORA
              </a>
            </div>
          </motion.div>

          {/* Interactive 3D Living AI Orb Stage */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-5 relative flex flex-col items-center justify-center"
          >
            <div className="relative flex items-center justify-center w-[280px] h-[280px] sm:w-[440px] sm:h-[440px]">
              <div
                className="absolute inset-8 rounded-full blur-3xl opacity-45 pointer-events-none"
                style={{ background: 'radial-gradient(circle, rgba(168,85,247,0.45), rgba(0,217,255,0.22), transparent 70%)' }}
              />
              <LivingOrb
                state={orbState}
                size={310}
                interactive
                className="!w-[270px] !h-[270px] sm:!w-[310px] sm:!h-[310px]"
              />

              {/* Interactive Floating Intelligence Mode Selectors */}
              <button
                type="button"
                onClick={() => setOrbState('thinking')}
                className={`hidden sm:block absolute top-1 -left-4 text-left px-3.5 py-2 rounded-xl border backdrop-blur-md transition-all cursor-pointer z-10 ${
                  orbState === 'thinking'
                    ? 'border-[#A855F7] bg-[#080817]/95 text-white'
                    : 'border-white/10 bg-[#080817]/85 text-[#A1A1AA] hover:text-white'
                }`}
              >
                <div className="font-mono text-[11px] font-semibold tracking-wider text-[#A855F7]">
                  AI THINKING
                </div>
                <div className="text-xs text-zinc-300">{orbModes[0].caption}</div>
              </button>

              <button
                type="button"
                onClick={() => setOrbState('responding')}
                className={`hidden sm:block absolute top-1/2 -translate-y-1/2 -right-6 text-left px-3.5 py-2 rounded-xl border backdrop-blur-md transition-all cursor-pointer z-10 ${
                  orbState === 'responding'
                    ? 'border-[#00D9FF] bg-[#080817]/95 text-white'
                    : 'border-white/10 bg-[#080817]/85 text-[#A1A1AA] hover:text-white'
                }`}
              >
                <div className="font-mono text-[11px] font-semibold tracking-wider text-[#00D9FF]">
                  INTELLIGENCE ACTIVE
                </div>
                <div className="text-xs text-zinc-300">{orbModes[1].caption}</div>
              </button>

              <button
                type="button"
                onClick={() => setOrbState('idle')}
                className={`hidden sm:block absolute bottom-1 left-2 text-left px-3.5 py-2 rounded-xl border backdrop-blur-md transition-all cursor-pointer z-10 ${
                  orbState === 'idle'
                    ? 'border-[#2563EB] bg-[#080817]/95 text-white'
                    : 'border-white/10 bg-[#080817]/85 text-[#A1A1AA] hover:text-white'
                }`}
              >
                <div className="font-mono text-[11px] font-semibold tracking-wider text-[#2563EB]">
                  READY TO ASSIST
                </div>
                <div className="text-xs text-zinc-300">{orbModes[2].caption}</div>
              </button>
            </div>

            {/* Mobile orb mode switcher */}
            <div className="flex sm:hidden items-center gap-2 mt-4">
              {orbModes.map((m) => (
                <button
                  key={m.mode}
                  type="button"
                  onClick={() => setOrbState(m.mode)}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-mono border transition-colors ${
                    orbState === m.mode
                      ? 'border-[#00D9FF] bg-[#080817] text-white'
                      : 'border-white/10 text-[#A1A1AA]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </motion.div>
        </div>

        {/* 4-column Architectural Metrics Strip */}
        <div className="relative z-10 max-w-7xl mx-auto mt-16 pt-10 border-t border-white/10 grid grid-cols-2 lg:grid-cols-4 gap-8">
          <div>
            <div className="font-mono text-2xl sm:text-3xl font-semibold text-white tabular-nums">&lt; 180 ms</div>
            <p className="text-sm text-[#A1A1AA] mt-1">Streaming first-token latency via edge SSE</p>
          </div>
          <div>
            <div className="font-mono text-2xl sm:text-3xl font-semibold text-white tabular-nums">8 Studios</div>
            <p className="text-sm text-[#A1A1AA] mt-1">Specialized creation, code & research suites</p>
          </div>
          <div>
            <div className="font-mono text-2xl sm:text-3xl font-semibold text-white tabular-nums">10 MB</div>
            <p className="text-sm text-[#A1A1AA] mt-1">PDF, DOCX, CSV & image intelligence parsing</p>
          </div>
          <div>
            <div className="font-mono text-2xl sm:text-3xl font-semibold text-white tabular-nums">Zero-Trust</div>
            <p className="text-sm text-[#A1A1AA] mt-1">User-isolated persistence & server-only keys</p>
          </div>
        </div>
      </section>

      {/* CORE CAPABILITIES BENTO GRID */}
      <section id="features" className="relative z-10 py-20 px-4 sm:px-6 max-w-7xl mx-auto">
        <div className="max-w-2xl mb-12">
          <p className="text-xs font-medium tracking-[0.18em] text-[#A855F7] uppercase mb-2">
            Core Architecture
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-balance">
            Built for deep work, continuous context, and real production speed.
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Marquee Card 1 */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.45 }}
            className="lg:col-span-2 rounded-2xl border border-white/10 bg-[#080817]/80 p-8 flex flex-col justify-between zyqora-gradient-border"
          >
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 text-xs text-[#00D9FF] font-medium">
                <MessageSquare className="w-4 h-4" />
                <span>01. Real-Time Streaming Intelligence</span>
              </div>
              <h3 className="font-display text-2xl font-semibold text-white">
                Conversational AI synced to a living holographic orb.
              </h3>
              <p className="text-sm text-[#A1A1AA] leading-relaxed max-w-xl">
                Every prompt activates multi-turn context retention, token-level SSE streaming, editable user messages, syntax-highlighted code blocks, and persistent conversation history with favorites and instant search.
              </p>
            </div>
            <div className="mt-8 pt-6 border-t border-white/10 flex flex-wrap items-center justify-between gap-4 text-xs text-[#A1A1AA]">
              <span>Context window retention · Markdown & GFM tables · Stop & regenerate</span>
              <Link to="/chat" className="text-[#00D9FF] hover:text-white inline-flex items-center gap-1.5 font-medium">
                <span>Launch Chat</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </motion.div>

          {/* Marquee Card 2 with Generated Visual */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.45, delay: 0.08 }}
            className="rounded-2xl border border-white/10 bg-[#080817]/80 overflow-hidden flex flex-col"
          >
            <div className="h-44 overflow-hidden bg-[#050511]">
              <img
                src="/src/assets/images/tool_document_matrix_1796245321875.jpg"
                alt="Document Intelligence optical extraction layers"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-6 space-y-3 flex-1 flex flex-col justify-between">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-2 text-xs text-[#A855F7] font-medium">
                  <FileSearch className="w-4 h-4" />
                  <span>02. Document Intelligence</span>
                </div>
                <h3 className="font-display text-xl font-semibold text-white">
                  Upload PDFs, DOCX, CSV & images.
                </h3>
                <p className="text-sm text-[#A1A1AA] leading-relaxed">
                  Server-side extraction pairs with retrieval-ranked chunk Q&A so every answer cites exact document sections.
                </p>
              </div>
              <Link to="/files" className="text-xs text-[#00D9FF] hover:text-white inline-flex items-center gap-1.5 font-medium pt-2">
                <span>Open Document Hub</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </motion.div>

          {/* Marquee Card 3 with Generated Visual */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.45, delay: 0.12 }}
            className="rounded-2xl border border-white/10 bg-[#080817]/80 overflow-hidden flex flex-col"
          >
            <div className="h-44 overflow-hidden bg-[#050511]">
              <img
                src="/src/assets/images/tool_code_architecture_1796245322538.jpg"
                alt="Precision software engineering pathways"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-6 space-y-3 flex-1 flex flex-col justify-between">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-2 text-xs text-[#00D9FF] font-medium">
                  <Code2 className="w-4 h-4" />
                  <span>03. Engineering Suite</span>
                </div>
                <h3 className="font-display text-xl font-semibold text-white">
                  Generate, debug & optimize code.
                </h3>
                <p className="text-sm text-[#A1A1AA] leading-relaxed">
                  Dedicated programming studio for TypeScript, Python, Rust, SQL, and Go with clean fenced exports.
                </p>
              </div>
              <Link to="/coding" className="text-xs text-[#00D9FF] hover:text-white inline-flex items-center gap-1.5 font-medium pt-2">
                <span>Open Coding Studio</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </motion.div>

          {/* Marquee Card 4 */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.45, delay: 0.16 }}
            className="lg:col-span-2 rounded-2xl border border-white/10 bg-[#080817]/80 p-8 flex flex-col justify-between"
          >
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 text-xs text-[#A855F7] font-medium">
                <ShieldCheck className="w-4 h-4" />
                <span>04. Enterprise-Grade Isolation & Governance</span>
              </div>
              <h3 className="font-display text-2xl font-semibold text-white">
                Private user isolation, usage telemetry, and admin controls.
              </h3>
              <p className="text-sm text-[#A1A1AA] leading-relaxed max-w-2xl">
                Every user account maintains isolated conversation storage, granular workspace preferences, real-time request tracking, one-click JSON data export, and role-based administrative oversight.
              </p>
            </div>
            <div className="mt-8 pt-6 border-t border-white/10 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs text-[#A1A1AA]">
              <div>Server-only API credentials</div>
              <div>Per-user rate limiting & quotas</div>
              <div>Strict document ownership rules</div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* AI TOOLS SHOWCASE */}
      <section id="tools" className="relative z-10 py-20 px-4 sm:px-6 max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div className="max-w-xl">
            <p className="text-xs font-medium tracking-[0.18em] text-[#00D9FF] uppercase mb-2">
              Specialized Ecosystem
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight">
              Eight purpose-built AI studios.
            </h2>
          </div>
          <Link
            to="/explore"
            className="text-sm font-medium text-[#00D9FF] hover:text-white inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <span>View All Studios</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-5 grid grid-cols-2 gap-3">
            {TOOL_SHOWCASE.map((tool) => {
              const Icon = tool.icon;
              const active = tool.id === activeToolId;
              return (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => setActiveToolId(tool.id)}
                  className={`p-4 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-3 ${
                    active
                      ? 'border-[#A855F7] bg-[#4C1D95]/25 text-white'
                      : 'border-white/10 bg-[#080817]/70 text-[#A1A1AA] hover:text-white hover:border-white/25'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#00D9FF]' : 'text-[#A855F7]'}`} />
                  <span className="text-sm font-medium truncate">{tool.name}</span>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-7 rounded-2xl border border-white/10 bg-[#080817]/90 p-8 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="text-xs font-mono text-[#00D9FF]">STUDIO PREVIEW · {selectedTool.name.toUpperCase()}</div>
              <h3 className="font-display text-2xl font-semibold text-white">{selectedTool.name}</h3>
              <p className="text-sm text-[#A1A1AA] leading-relaxed">{selectedTool.summary}</p>
              <div className="mt-4 p-4 rounded-xl border border-white/10 bg-[#03030A]">
                <div className="text-xs text-zinc-500 mb-1.5">Example Prompt</div>
                <p className="font-mono text-xs sm:text-sm text-zinc-200">{selectedTool.promptPreview}</p>
              </div>
            </div>

            <div className="pt-6 mt-6 border-t border-white/10 flex items-center justify-between">
              <span className="text-xs text-[#A1A1AA]">Powered by live streaming inference</span>
              <Link
                to={selectedTool.route}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#A855F7] hover:bg-[#9333EA] text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0"
              >
                <span>Open {selectedTool.name}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="relative z-10 py-20 px-4 sm:px-6 max-w-7xl mx-auto">
        <div className="max-w-2xl mb-12">
          <p className="text-xs font-medium tracking-[0.18em] text-[#A855F7] uppercase mb-2">
            Workflow
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight">
            From first prompt to verified deliverable in three steps.
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              num: '01.',
              title: 'Authenticate Securely',
              body: 'Sign in with Google or email credentials to initialize your encrypted personal workspace, preferences, and plan quota.',
            },
            {
              num: '02.',
              title: 'Select Studio or Engine',
              body: 'Switch seamlessly between conversational chat, 8 specialized studios, or Document Intelligence powered by Gemini 4 Hydrogen.',
            },
            {
              num: '03.',
              title: 'Stream, Refine & Export',
              body: 'Watch responses stream token-by-token, regenerate or edit turns in place, favorite key threads, and export your data anytime.',
            },
          ].map((step) => (
            <div key={step.num} className="rounded-2xl border border-white/10 bg-[#080817]/75 p-7 space-y-3">
              <div className="font-mono text-sm text-[#00D9FF]">{step.num}</div>
              <h3 className="font-display text-xl font-semibold text-white">{step.title}</h3>
              <p className="text-sm text-[#A1A1AA] leading-relaxed">{step.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* PRICING PREVIEW */}
      <section className="relative z-10 py-20 px-4 sm:px-6 max-w-7xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-10">
          <div>
            <p className="text-xs font-medium tracking-[0.18em] text-[#00D9FF] uppercase mb-2">
              Plans & Capacity
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight">
              Transparent tiers scaled to your ambition.
            </h2>
          </div>

          <div className="inline-flex items-center gap-1 p-1 rounded-lg border border-white/10 bg-[#080817]">
            <button
              type="button"
              onClick={() => setBillingCycle('monthly')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                billingCycle === 'monthly' ? 'bg-[#A855F7] text-white' : 'text-[#A1A1AA] hover:text-white'
              }`}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setBillingCycle('yearly')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                billingCycle === 'yearly' ? 'bg-[#A855F7] text-white' : 'text-[#A1A1AA] hover:text-white'
              }`}
            >
              Yearly (Save 20%)
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {(['free', 'pro', 'ultimate'] as const).map((key) => {
            const tier = PLAN_LIMITS[key];
            const price = billingCycle === 'monthly' ? tier.monthlyPrice : tier.yearlyPrice;
            const featured = key === 'pro';
            return (
              <div
                key={key}
                className={`rounded-2xl p-8 flex flex-col justify-between border ${
                  featured
                    ? 'border-[#A855F7]/70 bg-[#080817] zyqora-gradient-border'
                    : 'border-white/10 bg-[#080817]/75'
                }`}
              >
                <div className="space-y-5">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-xl font-semibold text-white">{tier.name}</h3>
                    <span className="text-xs text-[#00D9FF] font-mono tabular-nums">
                      {tier.dailyRequests.toLocaleString()} req/day
                    </span>
                  </div>
                  <div className="flex items-baseline gap-1">
                    <span className="font-display text-4xl font-bold text-white tabular-nums">${price}</span>
                    <span className="text-sm text-[#A1A1AA]">/ month</span>
                  </div>
                  <ul className="space-y-2.5 text-sm text-[#A1A1AA] pt-2">
                    {tier.features.map((f) => (
                      <li key={f} className="leading-relaxed">· {f}</li>
                    ))}
                  </ul>
                </div>

                <Link
                  to={user ? '/subscription' : '/signup'}
                  className={`mt-8 block text-center py-2.5 px-4 rounded-lg text-sm font-medium transition-colors ${
                    featured
                      ? 'bg-gradient-to-r from-[#4C1D95] via-[#A855F7] to-[#2563EB] text-white hover:brightness-110'
                      : 'border border-white/15 text-white hover:border-[#00D9FF]/60'
                  }`}
                >
                  {key === 'free' ? 'Start Free' : `Choose ${tier.name}`}
                </Link>
              </div>
            );
          })}
        </div>
      </section>

      {/* SAMPLE TESTIMONIALS (explicitly labeled as sample content) */}
      <section className="relative z-10 py-20 px-4 sm:px-6 max-w-7xl mx-auto">
        <div className="max-w-2xl mb-10">
          <p className="text-xs font-medium tracking-[0.18em] text-[#A855F7] uppercase mb-2">
            Illustrative Sample Scenarios
          </p>
          <h2 className="font-display text-3xl font-semibold tracking-tight">
            How teams envision ZYQORA workflows.
          </h2>
          <p className="text-xs text-[#A1A1AA] mt-2">
            Sample customer scenarios below represent target use cases until live customer testimonials are published.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-2xl border border-white/10 bg-[#080817]/80 p-7 flex flex-col sm:flex-row gap-5 items-start">
            <img
              src="/src/assets/images/avatar_sample_researcher_1796245322889.jpg"
              alt="Sample Researcher Profile"
              referrerPolicy="no-referrer"
              className="w-16 h-16 rounded-xl object-cover shrink-0 border border-white/10"
            />
            <div className="space-y-2">
              <p className="text-sm text-zinc-200 leading-relaxed">
                “Replacing scattered chat tabs and manual PDF reading with ZYQORA Document Intelligence cut our weekly technical brief turnaround from 4 hours to under 25 minutes.”
              </p>
              <div className="text-xs text-[#A1A1AA]">
                Dr. Elena Vance · Principal Systems Analyst (Sample Profile)
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#080817]/80 p-7 flex flex-col justify-between space-y-4">
            <p className="text-sm text-zinc-200 leading-relaxed">
              “Having AI Coding, Research, and Translator share one unified workspace with persistent history makes cross-timezone engineering handoffs effortless.”
            </p>
            <div className="text-xs text-[#A1A1AA]">
              Marcus Chen · Staff Platform Architect (Sample Profile)
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="relative z-10 py-20 px-4 sm:px-6 max-w-4xl mx-auto">
        <h2 className="font-display text-3xl font-semibold tracking-tight text-center mb-10">
          Frequently Asked Questions
        </h2>
        <div className="space-y-3">
          {FAQS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={item.q} className="rounded-xl border border-white/10 bg-[#080817]/80 overflow-hidden">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="w-full px-6 py-4 flex items-center justify-between gap-4 text-left text-sm sm:text-base font-medium text-white hover:bg-white/5 transition-colors cursor-pointer"
                >
                  <span>{item.q}</span>
                  <ChevronDown className={`w-4 h-4 text-[#A1A1AA] shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                </button>
                {isOpen && (
                  <div className="px-6 pb-5 text-sm text-[#A1A1AA] leading-relaxed border-t border-white/5 pt-3">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="relative z-10 py-20 px-4 sm:px-6 max-w-5xl mx-auto">
        <div className="rounded-2xl border border-white/15 bg-[#080817]/90 p-10 sm:p-14 text-center space-y-6 zyqora-gradient-border">
          <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-balance">
            Step inside the ZYQORA intelligence universe.
          </h2>
          <p className="text-sm sm:text-base text-[#A1A1AA] max-w-xl mx-auto">
            Create your free workspace in seconds and start streaming real AI responses, document analysis, and multi-studio workflows.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <Link
              to={user ? '/dashboard' : '/signup'}
              className="px-7 py-3.5 rounded-xl font-display text-sm font-semibold text-white bg-gradient-to-r from-[#4C1D95] via-[#A855F7] to-[#2563EB] hover:brightness-110 transition-all"
            >
              {user ? 'Open Your Dashboard' : 'Create Free Account'}
            </Link>
            <Link
              to="/contact"
              className="px-6 py-3.5 rounded-xl font-display text-sm font-semibold text-white border border-white/15 hover:border-[#00D9FF]/60 transition-colors"
            >
              Contact Team
            </Link>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
