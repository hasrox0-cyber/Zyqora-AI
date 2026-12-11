import React, { useEffect, useState } from 'react';
import { AlertTriangle, Sparkles, Lock, Copy, Check } from 'lucide-react';
import { DashboardShell } from '../components/DashboardShell';
import { MarkdownRenderer } from '../components/MarkdownRenderer';
import { useAuth } from '../context/AuthContext';
import {
  listGeneratedImages,
  saveGeneratedImageSession,
  type GeneratedImageDoc,
} from '../lib/firestoreStore';

export function ImageStudioPage() {
  const { user, getToken } = useAuth();
  const [prompt, setPrompt] = useState('');
  const [style, setStyle] = useState('Cinematic');
  const [aspectRatio, setAspectRatio] = useState('16:9');
  const [quality, setQuality] = useState('Standard');
  const [busy, setBusy] = useState(false);
  const [enhancedResult, setEnhancedResult] = useState('');
  const [unavailableMsg, setUnavailableMsg] = useState('');
  const [sessions, setSessions] = useState<GeneratedImageDoc[]>([]);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!user) return;
    listGeneratedImages(user.uid).then(setSessions).catch(console.error);
  }, [user]);

  const handleEnhancePrompt = async () => {
    if (!prompt.trim() || !user || busy) return;
    setBusy(true);
    setUnavailableMsg('');
    try {
      const token = await getToken();
      const res = await fetch('/api/ai/image', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          mode: 'enhance-prompt',
          prompt: prompt.trim(),
          style,
          aspectRatio,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Prompt enhancement failed.');
      setEnhancedResult(data.enhancedPrompt);
      if (user.emailVerified) {
        await saveGeneratedImageSession({
          uid: user.uid,
          prompt: prompt.trim(),
          enhancedPrompt: data.enhancedPrompt,
          style,
          aspectRatio,
          status: 'prompt-only',
        });
        const updated = await listGeneratedImages(user.uid);
        setSessions(updated);
      }
    } catch (err: unknown) {
      setUnavailableMsg(err instanceof Error ? err.message : 'Request failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleGenerateRaster = async () => {
    if (!prompt.trim() || !user || busy) return;
    setBusy(true);
    setUnavailableMsg('');
    try {
      const token = await getToken();
      const res = await fetch('/api/ai/image', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          mode: 'generate',
          prompt: prompt.trim(),
          style,
          aspectRatio,
          quality,
        }),
      });
      const data = await res.json();
      if (!data.available) {
        setUnavailableMsg(data.message);
      }
    } catch (err: unknown) {
      setUnavailableMsg(err instanceof Error ? err.message : 'Image generation unavailable.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <DashboardShell
      title="AI Image Studio"
      subtitle="Visual prompt engineering and raster capability status"
    >
      <div className="space-y-6">
        <div className="p-4 rounded-xl border border-amber-500/35 bg-amber-500/10 flex items-start gap-3 text-sm text-amber-100">
          <Lock className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
          <div>
            <span className="font-medium">Raster Image Generation Requires Paid API Key:</span>{' '}
            Direct raster synthesis models (`gemini-3.1-flash-lite-image` / `gemini-nano-banana-2.1`) are currently unavailable because a paid key was not configured. You can use <span className="text-white font-medium">Enhance Visual Prompt</span> with Gemini 4 Hydrogen and save production-ready art direction prompts below.
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 rounded-2xl border border-white/10 bg-[#080817]/80 p-6 space-y-4">
            <div>
              <label htmlFor="img-prompt" className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
                Visual Concept Prompt
              </label>
              <textarea
                id="img-prompt"
                rows={5}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Describe your scene, subject, lighting, and atmosphere..."
                className="w-full px-3.5 py-3 rounded-xl bg-[#03030A] border border-white/15 focus:border-[#00D9FF] focus:outline-none text-sm text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="img-style" className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
                  Style
                </label>
                <select
                  id="img-style"
                  value={style}
                  onChange={(e) => setStyle(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#03030A] border border-white/15 text-sm text-white"
                >
                  {['Cinematic', 'Architectural', 'Photorealistic', 'Technical Isometric', 'Editorial'].map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="img-ratio" className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
                  Aspect Ratio
                </label>
                <select
                  id="img-ratio"
                  value={aspectRatio}
                  onChange={(e) => setAspectRatio(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#03030A] border border-white/15 text-sm text-white"
                >
                  {['16:9', '1:1', '4:3', '3:4', '9:16'].map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="img-quality" className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
                Quality Preset
              </label>
              <select
                id="img-quality"
                value={quality}
                onChange={(e) => setQuality(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#03030A] border border-white/15 text-sm text-white"
              >
                <option value="Standard">Standard (1K)</option>
                <option value="High">High (2K - Paid Key)</option>
              </select>
            </div>

            {unavailableMsg && (
              <div className="p-3 rounded-lg border border-rose-500/35 bg-rose-500/10 text-xs text-rose-200 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
                <span>{unavailableMsg}</span>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              <button
                type="button"
                disabled={busy || !prompt.trim()}
                onClick={() => void handleEnhancePrompt()}
                className="flex-1 py-2.5 px-4 rounded-lg bg-gradient-to-r from-[#4C1D95] via-[#A855F7] to-[#2563EB] hover:brightness-110 text-white text-sm font-medium inline-flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>{busy ? 'Working...' : 'Enhance Prompt'}</span>
              </button>
              <button
                type="button"
                disabled={busy || !prompt.trim()}
                onClick={() => void handleGenerateRaster()}
                className="py-2.5 px-4 rounded-lg border border-white/15 hover:border-white/30 text-xs font-medium text-[#A1A1AA] hover:text-white cursor-pointer disabled:opacity-50"
              >
                Generate Raster
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 rounded-2xl border border-white/10 bg-[#080817]/80 p-6 flex flex-col justify-between space-y-6">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-semibold text-white">Enhanced Prompt Blueprint</h2>
                {enhancedResult && (
                  <button
                    type="button"
                    onClick={async () => {
                      await navigator.clipboard.writeText(enhancedResult);
                      setCopied(true);
                      window.setTimeout(() => setCopied(false), 1600);
                    }}
                    className="inline-flex items-center gap-1.5 text-xs text-[#00D9FF] cursor-pointer"
                  >
                    {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied ? 'Copied' : 'Copy'}</span>
                  </button>
                )}
              </div>
              {enhancedResult ? (
                <MarkdownRenderer content={enhancedResult} />
              ) : (
                <p className="text-sm text-[#A1A1AA] py-8">
                  Enter a visual concept and click Enhance Prompt to build a calibrated lighting, lens, and composition prompt stored in your workspace history.
                </p>
              )}
            </div>

            {sessions.length > 0 && (
              <div className="pt-5 border-t border-white/10 space-y-3">
                <h3 className="text-xs font-mono uppercase tracking-wider text-[#A1A1AA]">
                  Saved Prompt Sessions
                </h3>
                <div className="space-y-2 max-h-56 overflow-y-auto">
                  {sessions.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        setPrompt(s.prompt);
                        setEnhancedResult(s.enhancedPrompt || '');
                      }}
                      className="w-full text-left p-3 rounded-xl border border-white/10 bg-[#03030A]/70 hover:border-[#A855F7]/50 transition-colors cursor-pointer"
                    >
                      <div className="text-xs font-medium text-white truncate">{s.prompt}</div>
                      <div className="text-[11px] text-[#A1A1AA] mt-0.5">
                        {s.style} · {s.aspectRatio} · {s.status}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
