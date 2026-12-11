import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Mail, Shield, LifeBuoy } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { PLAN_LIMITS } from '../lib/zyqoraLogic';
import { submitContactMessage } from '../lib/firestoreStore';
import { useAuth } from '../context/AuthContext';

export function PricingPage() {
  const [cycle, setCycle] = useState<'monthly' | 'yearly'>('monthly');
  const { user } = useAuth();

  return (
    <div className="min-h-screen text-white flex flex-col">
      <Navbar />
      <main className="relative z-10 flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 pt-28 pb-20">
        <div className="text-center max-w-2xl mx-auto space-y-4 mb-12">
          <p className="text-xs font-medium tracking-[0.18em] text-[#00D9FF] uppercase">Pricing</p>
          <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight">
            Intelligence plans designed for clarity.
          </h1>
          <p className="text-sm sm:text-base text-[#A1A1AA]">
            Begin with generous daily access on Starter, or scale throughput and document batch capacity with Pro and Ultimate.
          </p>
          <div className="inline-flex items-center gap-1 p-1 rounded-lg border border-white/10 bg-[#080817]">
            <button
              type="button"
              onClick={() => setCycle('monthly')}
              className={`px-4 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                cycle === 'monthly' ? 'bg-[#A855F7] text-white' : 'text-[#A1A1AA]'
              }`}
            >
              Monthly Billing
            </button>
            <button
              type="button"
              onClick={() => setCycle('yearly')}
              className={`px-4 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                cycle === 'yearly' ? 'bg-[#A855F7] text-white' : 'text-[#A1A1AA]'
              }`}
            >
              Yearly Billing (-20%)
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">
          {(['free', 'pro', 'ultimate'] as const).map((tierKey) => {
            const tier = PLAN_LIMITS[tierKey];
            const price = cycle === 'monthly' ? tier.monthlyPrice : tier.yearlyPrice;
            return (
              <div
                key={tierKey}
                className={`rounded-2xl border p-8 flex flex-col justify-between bg-[#080817]/85 ${
                  tierKey === 'pro' ? 'border-[#A855F7] zyqora-gradient-border' : 'border-white/10'
                }`}
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-2xl font-semibold">{tier.name}</h2>
                    <span className="text-xs font-mono text-[#00D9FF] tabular-nums">
                      {tier.dailyRequests.toLocaleString()}/day
                    </span>
                  </div>
                  <div className="flex items-baseline gap-1">
                    <span className="font-display text-4xl font-bold tabular-nums">${price}</span>
                    <span className="text-sm text-[#A1A1AA]">/ month</span>
                  </div>
                  <ul className="space-y-2.5 text-sm text-[#A1A1AA] pt-2">
                    {tier.features.map((f) => (
                      <li key={f}>· {f}</li>
                    ))}
                  </ul>
                </div>
                <Link
                  to={user ? '/subscription' : '/signup'}
                  className="mt-8 block text-center py-2.5 px-4 rounded-lg bg-gradient-to-r from-[#4C1D95] to-[#2563EB] hover:brightness-110 text-white text-sm font-medium transition-all"
                >
                  {user ? 'Manage Plan in Workspace' : `Get Started with ${tier.name}`}
                </Link>
              </div>
            );
          })}
        </div>
      </main>
      <Footer />
    </div>
  );
}

export function AboutPage() {
  return (
    <div className="min-h-screen text-white flex flex-col">
      <Navbar />
      <main className="relative z-10 flex-1 max-w-4xl mx-auto w-full px-4 sm:px-6 pt-28 pb-20 space-y-10">
        <div className="space-y-4">
          <p className="text-xs font-medium tracking-[0.18em] text-[#A855F7] uppercase">About ZYQORA AI</p>
          <h1 className="font-display text-4xl font-bold tracking-tight">
            Engineering a calmer, faster intelligence workspace.
          </h1>
          <p className="text-base text-[#A1A1AA] leading-relaxed">
            ZYQORA AI unifies conversational reasoning, specialized creation tools, and document intelligence into a single coherent architecture. Rather than fragmenting workflows across disconnected tabs, ZYQORA pairs low-latency streaming models with persistent user-isolated cloud memory.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-2xl border border-white/10 bg-[#080817]/80 p-7 space-y-2">
            <h2 className="font-display text-xl font-semibold">Security by Design</h2>
            <p className="text-sm text-[#A1A1AA] leading-relaxed">
              Model credentials remain strictly server-side, user records enforce strict document ownership rules, and uploaded documents are validated before parsing.
            </p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-[#080817]/80 p-7 space-y-2">
            <h2 className="font-display text-xl font-semibold">Built for Precision</h2>
            <p className="text-sm text-[#A1A1AA] leading-relaxed">
              Every studio—from AI Coding to Document Intelligence—configures tailored system constraints and structured Markdown rendering for immediate utility.
            </p>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}

export function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState<'idle' | 'submitting' | 'sent' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !subject.trim() || !message.trim()) {
      setStatus('error');
      setErrorMsg('Please complete all required fields.');
      return;
    }
    setStatus('submitting');
    setErrorMsg('');
    try {
      await submitContactMessage({ name, email, subject, message });
      setStatus('sent');
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch (err: unknown) {
      setStatus('error');
      setErrorMsg(err instanceof Error ? err.message : 'Could not send message.');
    }
  };

  return (
    <div className="min-h-screen text-white flex flex-col">
      <Navbar />
      <main className="relative z-10 flex-1 max-w-3xl mx-auto w-full px-4 sm:px-6 pt-28 pb-20">
        <div className="space-y-3 mb-8">
          <p className="text-xs font-medium tracking-[0.18em] text-[#00D9FF] uppercase">Contact</p>
          <h1 className="font-display text-4xl font-bold tracking-tight">Get in touch with ZYQORA AI.</h1>
          <p className="text-sm text-[#A1A1AA]">
            Reach out for enterprise inquiries, partnership proposals, or technical feedback.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="rounded-2xl border border-white/10 bg-[#080817]/85 p-8 space-y-5">
          {status === 'sent' && (
            <div className="p-4 rounded-xl border border-emerald-500/40 bg-emerald-500/10 text-emerald-300 text-sm flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Your message has been delivered to our team.</span>
            </div>
          )}
          {status === 'error' && (
            <div className="p-4 rounded-xl border border-rose-500/40 bg-rose-500/10 text-rose-300 text-sm">
              {errorMsg}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="contact-name" className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
                Full Name
              </label>
              <input
                id="contact-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#03030A] border border-white/15 focus:border-[#00D9FF] focus:outline-none text-sm text-white"
              />
            </div>
            <div>
              <label htmlFor="contact-email" className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
                Email Address
              </label>
              <input
                id="contact-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#03030A] border border-white/15 focus:border-[#00D9FF] focus:outline-none text-sm text-white"
              />
            </div>
          </div>

          <div>
            <label htmlFor="contact-subject" className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
              Subject
            </label>
            <input
              id="contact-subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              required
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#03030A] border border-white/15 focus:border-[#00D9FF] focus:outline-none text-sm text-white"
            />
          </div>

          <div>
            <label htmlFor="contact-message" className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
              Message
            </label>
            <textarea
              id="contact-message"
              rows={5}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              required
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#03030A] border border-white/15 focus:border-[#00D9FF] focus:outline-none text-sm text-white"
            />
          </div>

          <button
            type="submit"
            disabled={status === 'submitting'}
            className="px-6 py-2.5 rounded-lg bg-gradient-to-r from-[#4C1D95] to-[#2563EB] hover:brightness-110 text-white text-sm font-medium transition-all disabled:opacity-50 cursor-pointer"
          >
            {status === 'submitting' ? 'Sending...' : 'Send Message'}
          </button>
        </form>
      </main>
      <Footer />
    </div>
  );
}

export function SupportPage() {
  return (
    <div className="min-h-screen text-white flex flex-col">
      <Navbar />
      <main className="relative z-10 flex-1 max-w-4xl mx-auto w-full px-4 sm:px-6 pt-28 pb-20 space-y-8">
        <div className="space-y-3">
          <p className="text-xs font-medium tracking-[0.18em] text-[#00D9FF] uppercase">Support</p>
          <h1 className="font-display text-4xl font-bold tracking-tight">ZYQORA Help & Diagnostics</h1>
          <p className="text-sm text-[#A1A1AA]">
            Guidance for account security, document uploads, and model configurations.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="rounded-2xl border border-white/10 bg-[#080817]/80 p-6 space-y-2">
            <Shield className="w-5 h-5 text-[#A855F7]" />
            <h2 className="font-display text-lg font-semibold">Account Recovery</h2>
            <p className="text-sm text-[#A1A1AA]">Use the password reset or email verification tools from the Login page.</p>
            <Link to="/forgot-password" className="text-xs text-[#00D9FF] inline-block pt-1">Reset Password →</Link>
          </div>
          <div className="rounded-2xl border border-white/10 bg-[#080817]/80 p-6 space-y-2">
            <LifeBuoy className="w-5 h-5 text-[#00D9FF]" />
            <h2 className="font-display text-lg font-semibold">Document Parsing</h2>
            <p className="text-sm text-[#A1A1AA]">Supports PDF, DOCX, TXT, CSV, MD, JSON, and standard images up to 10 MB.</p>
            <Link to="/files" className="text-xs text-[#00D9FF] inline-block pt-1">Document Hub →</Link>
          </div>
          <div className="rounded-2xl border border-white/10 bg-[#080817]/80 p-6 space-y-2">
            <Mail className="w-5 h-5 text-[#2563EB]" />
            <h2 className="font-display text-lg font-semibold">Direct Contact</h2>
            <p className="text-sm text-[#A1A1AA]">Send a direct inquiry to our engineering support team anytime.</p>
            <Link to="/contact" className="text-xs text-[#00D9FF] inline-block pt-1">Open Contact Form →</Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}

export function PrivacyPage() {
  return (
    <div className="min-h-screen text-white flex flex-col">
      <Navbar />
      <main className="relative z-10 flex-1 max-w-3xl mx-auto w-full px-4 sm:px-6 pt-28 pb-20 space-y-6">
        <h1 className="font-display text-4xl font-bold tracking-tight">Privacy Policy</h1>
        <p className="text-sm text-[#A1A1AA]">Effective Date: December 2, 2026</p>
        <div className="space-y-4 text-sm text-zinc-300 leading-relaxed">
          <p>ZYQORA AI stores only the account details, conversation threads, preferences, and uploaded document extractions you explicitly create within your authenticated workspace.</p>
          <p>Access to your database records is restricted to your authenticated user identity via Firebase Authentication and strict server-verified ownership rules.</p>
          <p>You may export your complete personal dataset in JSON format or permanently delete your account from the Profile and Settings sections at any time.</p>
        </div>
      </main>
      <Footer />
    </div>
  );
}

export function TermsPage() {
  return (
    <div className="min-h-screen text-white flex flex-col">
      <Navbar />
      <main className="relative z-10 flex-1 max-w-3xl mx-auto w-full px-4 sm:px-6 pt-28 pb-20 space-y-6">
        <h1 className="font-display text-4xl font-bold tracking-tight">Terms of Service</h1>
        <p className="text-sm text-[#A1A1AA]">Effective Date: December 2, 2026</p>
        <div className="space-y-4 text-sm text-zinc-300 leading-relaxed">
          <p>By creating an account or using ZYQORA AI, you agree to comply with applicable laws, respect daily usage rate limits, and refrain from uploading unlawful or unauthorized files.</p>
          <p>AI-generated outputs may contain inaccuracies and should be independently reviewed for critical engineering, legal, medical, or financial decisions.</p>
        </div>
      </main>
      <Footer />
    </div>
  );
}
