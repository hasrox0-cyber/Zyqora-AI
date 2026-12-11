import React, { useEffect, useState } from 'react';
import { BarChart3, CheckCircle2, AlertCircle } from 'lucide-react';
import { getPublicAnalyticsConfig, savePublicAnalyticsConfig } from '../lib/firestoreStore';
import { validateGoogleAnalyticsId } from '../lib/zyqoraLogic';

export function GoogleAnalyticsSettingsCard() {
  const [measurementId, setMeasurementId] = useState('');
  const [enabled, setEnabled] = useState(true);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      const cfg = await getPublicAnalyticsConfig();
      if (!active) return;
      if (cfg) {
        setMeasurementId(cfg.measurementId || '');
        setEnabled(Boolean(cfg.enabled));
      }
      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');

    const check = validateGoogleAnalyticsId(measurementId);
    if (!check.valid) {
      setError(check.error || 'Invalid Measurement ID.');
      return;
    }

    setSaving(true);
    try {
      const saved = await savePublicAnalyticsConfig({
        measurementId: check.normalized,
        enabled: Boolean(enabled && check.normalized),
      });
      setMeasurementId(saved.measurementId);
      setEnabled(saved.enabled);
      window.dispatchEvent(new Event('zyqora:analytics-updated'));
      setNotice(
        saved.enabled && saved.measurementId
          ? `Google Analytics (${saved.measurementId}) saved and activated.`
          : 'Google Analytics disabled.'
      );
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Could not save Google Analytics settings.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSave}
      className="rounded-2xl border border-white/10 bg-[#080817]/80 p-6 space-y-4"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-[#00D9FF]" />
            <h2 className="font-display text-lg font-semibold text-white">
              Google Analytics (GA4)
            </h2>
          </div>
          <p className="text-xs text-[#A1A1AA]">
            Enter your Google Analytics 4 Measurement ID (for example,{' '}
            <span className="font-mono text-zinc-300">G-XXXXXXXXXX</span>) to enable site-wide
            page-view tracking across all routes.
          </p>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-lg border border-rose-500/40 bg-rose-500/10 text-xs text-rose-200 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {notice && (
        <div className="p-3 rounded-lg border border-[#00D9FF]/40 bg-[#00D9FF]/10 text-xs text-white flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#00D9FF] shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      <div className="space-y-3">
        <div>
          <label htmlFor="ga-measurement-id" className="block text-xs text-[#A1A1AA] mb-1.5">
            GA4 Measurement ID
          </label>
          <input
            id="ga-measurement-id"
            type="text"
            value={measurementId}
            onChange={(e) => setMeasurementId(e.target.value)}
            placeholder="G-XXXXXXXXXX"
            disabled={loading || saving}
            maxLength={24}
            className="w-full px-3.5 py-2.5 rounded-lg bg-[#03030A] border border-white/15 text-sm font-mono text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#00D9FF]"
          />
        </div>

        <label className="flex items-center gap-2.5 text-sm text-zinc-200 cursor-pointer">
          <input
            type="checkbox"
            checked={enabled}
            onChange={(e) => setEnabled(e.target.checked)}
            disabled={loading || saving}
            className="accent-[#A855F7]"
          />
          <span>Enable Google Analytics page-view tracking</span>
        </label>
      </div>

      <button
        type="submit"
        disabled={loading || saving}
        className="px-5 py-2 rounded-lg bg-[#A855F7] hover:bg-[#9333EA] disabled:opacity-60 text-white text-sm font-medium transition-colors cursor-pointer"
      >
        {saving ? 'Saving...' : 'Save Analytics ID'}
      </button>
    </form>
  );
}
