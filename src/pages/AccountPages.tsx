import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Download, Trash2, CheckCircle2 } from 'lucide-react';
import { DashboardShell } from '../components/DashboardShell';
import { GoogleAnalyticsSettingsCard } from '../components/GoogleAnalyticsSettingsCard';
import { useAuth } from '../context/AuthContext';
import {
  exportAllUserData,
  updateUserPreferences,
  updateUserProfile,
  updateUserSubscription,
} from '../lib/firestoreStore';
import { PLAN_LIMITS, SYSTEM_MODELS } from '../lib/zyqoraLogic';

export function ProfilePage() {
  const { user, profile, subscription, refreshAccount, sendResetEmail, deleteAccount, logout } =
    useAuth();
  const navigate = useNavigate();

  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [photoURL, setPhotoURL] = useState(profile?.photoURL || '');
  const [statusMsg, setStatusMsg] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName || '');
      setPhotoURL(profile.photoURL || '');
    }
  }, [profile]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !displayName.trim()) return;
    setSaving(true);
    setStatusMsg('');
    try {
      await updateUserProfile(user.uid, {
        displayName: displayName.trim(),
        ...(photoURL.trim() ? { photoURL: photoURL.trim() } : {}),
      });
      await refreshAccount();
      setStatusMsg('Profile updated.');
    } finally {
      setSaving(false);
    }
  };

  const handleExport = async () => {
    if (!user) return;
    const payload = await exportAllUserData(user.uid);
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `zyqora-export-${user.uid.slice(0, 8)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDeleteAccount = async () => {
    if (!window.confirm('Delete your ZYQORA authentication account? This action is permanent.')) {
      return;
    }
    try {
      await deleteAccount();
      navigate('/');
    } catch (err: unknown) {
      setStatusMsg(
        err instanceof Error
          ? err.message
          : 'Please sign in again recently before deleting your account.'
      );
    }
  };

  return (
    <DashboardShell title="Profile" subtitle="Account identity, export, and security">
      <div className="max-w-3xl space-y-6">
        {statusMsg && (
          <div className="p-3.5 rounded-xl border border-[#00D9FF]/40 bg-[#00D9FF]/10 text-xs text-white flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#00D9FF]" />
            <span>{statusMsg}</span>
          </div>
        )}

        <form onSubmit={handleSave} className="rounded-2xl border border-white/10 bg-[#080817]/80 p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-white">Account Information</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="prof-name" className="block text-xs text-[#A1A1AA] mb-1.5">
                Display Name
              </label>
              <input
                id="prof-name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#03030A] border border-white/15 text-sm text-white"
              />
            </div>
            <div>
              <label htmlFor="prof-email" className="block text-xs text-[#A1A1AA] mb-1.5">
                Email Address
              </label>
              <input
                id="prof-email"
                value={user?.email || ''}
                disabled
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#03030A]/60 border border-white/10 text-sm text-zinc-400"
              />
            </div>
          </div>
          <div>
            <label htmlFor="prof-avatar" className="block text-xs text-[#A1A1AA] mb-1.5">
              Avatar Image URL (optional)
            </label>
            <input
              id="prof-avatar"
              value={photoURL}
              onChange={(e) => setPhotoURL(e.target.value)}
              placeholder="https://..."
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#03030A] border border-white/15 text-sm text-white"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <div className="text-xs text-[#A1A1AA]">
              Plan: <span className="text-white uppercase font-mono">{subscription?.plan || 'free'}</span> · Role:{' '}
              <span className="text-white uppercase font-mono">{profile?.role || 'user'}</span>
            </div>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-lg bg-[#A855F7] hover:bg-[#9333EA] text-white text-sm font-medium cursor-pointer"
            >
              {saving ? 'Saving...' : 'Save Profile'}
            </button>
          </div>
        </form>

        <div className="rounded-2xl border border-white/10 bg-[#080817]/80 p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-white">Security & Data Controls</h2>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={async () => {
                if (user?.email) {
                  await sendResetEmail(user.email);
                  setStatusMsg(`Password reset email sent to ${user.email}.`);
                }
              }}
              className="px-4 py-2 rounded-lg border border-white/15 hover:border-[#00D9FF]/60 text-xs font-medium text-white cursor-pointer"
            >
              Send Password Reset Email
            </button>
            <button
              type="button"
              onClick={() => void handleExport()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-white/15 hover:border-[#00D9FF]/60 text-xs font-medium text-white cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Personal Data (JSON)</span>
            </button>
            <button
              type="button"
              onClick={async () => {
                await logout();
                navigate('/');
              }}
              className="px-4 py-2 rounded-lg border border-white/15 text-xs font-medium text-[#A1A1AA] hover:text-white cursor-pointer"
            >
              Logout
            </button>
            <button
              type="button"
              onClick={() => void handleDeleteAccount()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-rose-500/40 text-xs font-medium text-rose-300 hover:bg-rose-500/15 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete Account</span>
            </button>
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}

export function SettingsPage() {
  const { user, preferences, isAdmin, refreshAccount } = useAuth();
  const [language, setLanguage] = useState(preferences?.language || 'English (US)');
  const [timezone, setTimezone] = useState(preferences?.timezone || 'UTC');
  const [defaultModel, setDefaultModel] = useState(preferences?.defaultModel || 'gemini-4-hydrogen');
  const [theme, setTheme] = useState<'obsidian' | 'cosmic-purple'>(preferences?.theme || 'obsidian');
  const [animationIntensity, setAnimationIntensity] = useState<'full' | 'balanced' | 'minimal'>(
    preferences?.animationIntensity || 'full'
  );
  const [reducedMotion, setReducedMotion] = useState(Boolean(preferences?.reducedMotion));
  const [responseTone, setResponseTone] = useState(preferences?.responseTone || 'balanced');
  const [emailNotifications, setEmailNotifications] = useState(
    preferences?.emailNotifications ?? true
  );
  const [productAnnouncements, setProductAnnouncements] = useState(
    preferences?.productAnnouncements ?? true
  );
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (preferences) {
      setLanguage(preferences.language || 'English (US)');
      setTimezone(preferences.timezone || 'UTC');
      setDefaultModel(preferences.defaultModel || 'gemini-4-hydrogen');
      setTheme(preferences.theme || 'obsidian');
      setAnimationIntensity(preferences.animationIntensity || 'full');
      setReducedMotion(Boolean(preferences.reducedMotion));
      setResponseTone(preferences.responseTone || 'balanced');
      setEmailNotifications(preferences.emailNotifications ?? true);
      setProductAnnouncements(preferences.productAnnouncements ?? true);
    }
  }, [preferences]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    await updateUserPreferences(user.uid, {
      language,
      timezone,
      defaultModel,
      theme,
      animationIntensity,
      reducedMotion,
      responseTone,
      emailNotifications,
      productAnnouncements,
    });
    await refreshAccount();
    setSaved(true);
    window.setTimeout(() => setSaved(false), 2000);
  };

  return (
    <DashboardShell title="Settings Center" subtitle="General, appearance, AI, and notification controls">
      <div className="max-w-3xl space-y-6">
        <form onSubmit={handleSave} className="space-y-6">
        {saved && (
          <div className="p-3.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 text-xs text-emerald-200">
            Workspace settings saved.
          </div>
        )}

        <section className="rounded-2xl border border-white/10 bg-[#080817]/80 p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-white">General & AI Defaults</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="set-lang" className="block text-xs text-[#A1A1AA] mb-1.5">Language</label>
              <select
                id="set-lang"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg bg-[#03030A] border border-white/15 text-sm text-white"
              >
                <option value="English (US)">English (US)</option>
                <option value="English (UK)">English (UK)</option>
                <option value="Spanish">Spanish</option>
                <option value="French">French</option>
                <option value="Japanese">Japanese</option>
              </select>
            </div>
            <div>
              <label htmlFor="set-tz" className="block text-xs text-[#A1A1AA] mb-1.5">Timezone</label>
              <input
                id="set-tz"
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg bg-[#03030A] border border-white/15 text-sm text-white"
              />
            </div>
            <div>
              <label htmlFor="set-model" className="block text-xs text-[#A1A1AA] mb-1.5">Default Model</label>
              <select
                id="set-model"
                value={defaultModel}
                onChange={(e) => setDefaultModel(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg bg-[#03030A] border border-white/15 text-sm text-white"
              >
                {SYSTEM_MODELS.filter((m) => m.available).map((m) => (
                  <option key={m.id} value={m.id}>{m.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="set-tone" className="block text-xs text-[#A1A1AA] mb-1.5">Response Tone</label>
              <select
                id="set-tone"
                value={responseTone}
                onChange={(e) => setResponseTone(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg bg-[#03030A] border border-white/15 text-sm text-white"
              >
                <option value="balanced">Balanced</option>
                <option value="concise">Concise</option>
                <option value="detailed">Detailed Technical</option>
              </select>
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-white/10 bg-[#080817]/80 p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-white">Appearance & Motion</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="set-theme" className="block text-xs text-[#A1A1AA] mb-1.5">Surface Theme</label>
              <select
                id="set-theme"
                value={theme}
                onChange={(e) => setTheme(e.target.value as 'obsidian' | 'cosmic-purple')}
                className="w-full px-3 py-2.5 rounded-lg bg-[#03030A] border border-white/15 text-sm text-white"
              >
                <option value="obsidian">Obsidian Midnight (#03030A)</option>
                <option value="cosmic-purple">Cosmic Deep Violet</option>
              </select>
            </div>
            <div>
              <label htmlFor="set-anim" className="block text-xs text-[#A1A1AA] mb-1.5">Animation Intensity</label>
              <select
                id="set-anim"
                value={animationIntensity}
                onChange={(e) =>
                  setAnimationIntensity(e.target.value as 'full' | 'balanced' | 'minimal')
                }
                className="w-full px-3 py-2.5 rounded-lg bg-[#03030A] border border-white/15 text-sm text-white"
              >
                <option value="full">Full Experience</option>
                <option value="balanced">Balanced</option>
                <option value="minimal">Minimal</option>
              </select>
            </div>
          </div>

          <label className="flex items-center gap-2.5 text-sm text-zinc-200 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={reducedMotion}
              onChange={(e) => setReducedMotion(e.target.checked)}
              className="accent-[#A855F7]"
            />
            <span>Enable Reduced Motion Accessibility</span>
          </label>
        </section>

        <section className="rounded-2xl border border-white/10 bg-[#080817]/80 p-6 space-y-3">
          <h2 className="font-display text-lg font-semibold text-white">Notifications</h2>
          <label className="flex items-center gap-2.5 text-sm text-zinc-200 cursor-pointer">
            <input
              type="checkbox"
              checked={emailNotifications}
              onChange={(e) => setEmailNotifications(e.target.checked)}
              className="accent-[#A855F7]"
            />
            <span>Email account & security alerts</span>
          </label>
          <label className="flex items-center gap-2.5 text-sm text-zinc-200 cursor-pointer">
            <input
              type="checkbox"
              checked={productAnnouncements}
              onChange={(e) => setProductAnnouncements(e.target.checked)}
              className="accent-[#A855F7]"
            />
            <span>Product updates and new intelligence releases</span>
          </label>
        </section>

        <button
          type="submit"
          className="px-6 py-2.5 rounded-lg bg-gradient-to-r from-[#4C1D95] to-[#2563EB] hover:brightness-110 text-white text-sm font-medium cursor-pointer"
        >
          Save Preferences
        </button>
        </form>

        {isAdmin && <GoogleAnalyticsSettingsCard />}
      </div>
    </DashboardShell>
  );
}

export function SubscriptionPage() {
  const { user, subscription, refreshAccount } = useAuth();
  const [cycle, setCycle] = useState<'monthly' | 'yearly'>(subscription?.billingCycle || 'monthly');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (subscription?.billingCycle) {
      setCycle(subscription.billingCycle);
    }
  }, [subscription?.billingCycle]);

  const handleSelectPlan = async (plan: 'free' | 'pro' | 'ultimate') => {
    if (!user) return;
    const dailyLimit = PLAN_LIMITS[plan].dailyRequests;
    await updateUserSubscription(user.uid, {
      plan,
      billingCycle: cycle,
      dailyLimit,
    });
    await refreshAccount();
    setNotice(
      plan === 'free'
        ? 'Plan updated to Starter (Free).'
        : `Workspace tier preview updated to ${PLAN_LIMITS[plan].name}. Connect payment merchant credentials before collecting live billing charges.`
    );
  };

  return (
    <DashboardShell title="Subscription & Billing" subtitle="Manage your plan tier and daily quota">
      <div className="space-y-6">
        {notice && (
          <div className="p-4 rounded-xl border border-[#00D9FF]/40 bg-[#00D9FF]/10 text-xs text-white">
            {notice}
          </div>
        )}

        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="text-sm text-[#A1A1AA]">
            Current Active Tier:{' '}
            <span className="text-white font-semibold uppercase font-mono">
              {subscription?.plan || 'free'}
            </span>{' '}
            · Daily Quota:{' '}
            <span className="text-white font-mono tabular-nums">
              {subscription?.dailyLimit || 100} requests
            </span>
          </div>

          <div className="inline-flex items-center gap-1 p-1 rounded-lg border border-white/10 bg-[#080817]">
            <button
              type="button"
              onClick={() => setCycle('monthly')}
              className={`px-3 py-1.5 text-xs rounded-md cursor-pointer ${
                cycle === 'monthly' ? 'bg-[#A855F7] text-white' : 'text-[#A1A1AA]'
              }`}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setCycle('yearly')}
              className={`px-3 py-1.5 text-xs rounded-md cursor-pointer ${
                cycle === 'yearly' ? 'bg-[#A855F7] text-white' : 'text-[#A1A1AA]'
              }`}
            >
              Yearly
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {(['free', 'pro', 'ultimate'] as const).map((tierKey) => {
            const tier = PLAN_LIMITS[tierKey];
            const isCurrent = (subscription?.plan || 'free') === tierKey;
            const price = cycle === 'monthly' ? tier.monthlyPrice : tier.yearlyPrice;
            return (
              <div
                key={tierKey}
                className={`rounded-2xl border p-6 flex flex-col justify-between bg-[#080817]/80 ${
                  isCurrent ? 'border-[#00D9FF]' : 'border-white/10'
                }`}
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-xl font-semibold">{tier.name}</h2>
                    {isCurrent && <span className="text-xs font-mono text-[#00D9FF]">Current</span>}
                  </div>
                  <div className="font-display text-3xl font-bold tabular-nums">
                    ${price}
                    <span className="text-sm font-normal text-[#A1A1AA]"> / mo</span>
                  </div>
                  <ul className="space-y-2 text-xs text-[#A1A1AA]">
                    {tier.features.map((f) => (
                      <li key={f}>· {f}</li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => void handleSelectPlan(tierKey)}
                  disabled={isCurrent}
                  className={`mt-6 w-full py-2.5 rounded-lg text-xs font-medium cursor-pointer ${
                    isCurrent
                      ? 'bg-white/10 text-zinc-400 cursor-default'
                      : 'bg-gradient-to-r from-[#4C1D95] to-[#2563EB] text-white hover:brightness-110'
                  }`}
                >
                  {isCurrent ? 'Active Plan' : `Switch to ${tier.name}`}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </DashboardShell>
  );
}
