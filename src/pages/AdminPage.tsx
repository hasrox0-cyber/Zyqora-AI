import React, { useEffect, useState } from 'react';
import { collection, doc, getDocs, limit, query, serverTimestamp, setDoc } from 'firebase/firestore';
import { DashboardShell } from '../components/DashboardShell';
import { GoogleAnalyticsSettingsCard } from '../components/GoogleAnalyticsSettingsCard';
import { useAuth } from '../context/AuthContext';
import { db } from '../lib/firebase';
import { SYSTEM_MODELS } from '../lib/zyqoraLogic';

interface AdminServerStatus {
  providerConfigured: boolean;
  activeRateBuckets: number;
  uptimeSeconds: number;
}

export function AdminPage() {
  const { getToken } = useAuth();
  const [serverStatus, setServerStatus] = useState<AdminServerStatus | null>(null);
  const [usersCount, setUsersCount] = useState(0);
  const [conversationsCount, setConversationsCount] = useState(0);
  const [usageCount, setUsageCount] = useState(0);
  const [contactCount, setContactCount] = useState(0);
  const [freeQuota, setFreeQuota] = useState(100);
  const [proQuota, setProQuota] = useState(2000);
  const [maintenance, setMaintenance] = useState(false);
  const [savedNotice, setSavedNotice] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const token = await getToken();
        const res = await fetch('/api/admin/status', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok && active) {
          setServerStatus(await res.json());
        }

        const [usersSnap, convsSnap, usageSnap, contactSnap] = await Promise.all([
          getDocs(query(collection(db, 'users'), limit(200))),
          getDocs(query(collection(db, 'conversations'), limit(200))),
          getDocs(query(collection(db, 'usage_records'), limit(500))),
          getDocs(query(collection(db, 'contact_messages'), limit(100))),
        ]);
        if (!active) return;
        setUsersCount(usersSnap.size);
        setConversationsCount(convsSnap.size);
        setUsageCount(usageSnap.size);
        setContactCount(contactSnap.size);
      } catch (err) {
        console.error('Admin load error:', err);
      }
    })();
    return () => {
      active = false;
    };
  }, [getToken]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    await setDoc(doc(db, 'admin_settings', 'global'), {
      id: 'global',
      maintenanceMode: maintenance,
      freeDailyQuota: Number(freeQuota),
      proDailyQuota: Number(proQuota),
      updatedAt: serverTimestamp(),
    });
    setSavedNotice('Global platform quotas updated.');
    window.setTimeout(() => setSavedNotice(''), 2500);
  };

  return (
    <DashboardShell title="Admin Console" subtitle="Platform telemetry, model governance, and quotas">
      <div className="space-y-8">
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-xl border border-white/10 bg-[#080817]/80 p-5">
            <div className="text-xs text-[#A1A1AA]">Registered Users</div>
            <div className="font-mono text-2xl font-semibold text-white mt-1 tabular-nums">{usersCount}</div>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#080817]/80 p-5">
            <div className="text-xs text-[#A1A1AA]">Stored Conversations</div>
            <div className="font-mono text-2xl font-semibold text-white mt-1 tabular-nums">{conversationsCount}</div>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#080817]/80 p-5">
            <div className="text-xs text-[#A1A1AA]">AI Requests Logged</div>
            <div className="font-mono text-2xl font-semibold text-white mt-1 tabular-nums">{usageCount}</div>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#080817]/80 p-5">
            <div className="text-xs text-[#A1A1AA]">Contact Submissions</div>
            <div className="font-mono text-2xl font-semibold text-white mt-1 tabular-nums">{contactCount}</div>
          </div>
        </section>

        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 rounded-2xl border border-white/10 bg-[#080817]/80 p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold text-white">Model Configuration</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-white/10 text-[#A1A1AA]">
                    <th className="py-2.5 pr-4">Model</th>
                    <th className="py-2.5 pr-4">Category</th>
                    <th className="py-2.5 pr-4">Status</th>
                    <th className="py-2.5 text-right">Free Limit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {SYSTEM_MODELS.map((m) => (
                    <tr key={m.id}>
                      <td className="py-3 pr-4 font-medium text-white">{m.name}</td>
                      <td className="py-3 pr-4 text-[#A1A1AA]">{m.category}</td>
                      <td className="py-3 pr-4">
                        <span className={m.available ? 'text-[#00D9FF]' : 'text-zinc-500'}>
                          {m.available ? 'Active' : 'Paid Key Required'}
                        </span>
                      </td>
                      <td className="py-3 text-right font-mono tabular-nums">{m.dailyLimitFree}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {serverStatus && (
              <div className="pt-3 border-t border-white/10 text-xs text-[#A1A1AA] flex flex-wrap gap-6 tabular-nums">
                <span>Provider API Key: {serverStatus.providerConfigured ? 'Configured' : 'Missing'}</span>
                <span>Server Uptime: {serverStatus.uptimeSeconds}s</span>
                <span>Active Rate Windows: {serverStatus.activeRateBuckets}</span>
              </div>
            )}
          </div>

          <form
            onSubmit={handleSaveSettings}
            className="lg:col-span-5 rounded-2xl border border-white/10 bg-[#080817]/80 p-6 space-y-4 h-fit"
          >
            <h2 className="font-display text-lg font-semibold text-white">Quota & Platform Settings</h2>
            {savedNotice && <p className="text-xs text-[#00D9FF]">{savedNotice}</p>}
            <div>
              <label htmlFor="adm-free" className="block text-xs text-[#A1A1AA] mb-1.5">
                Starter Daily Request Quota
              </label>
              <input
                id="adm-free"
                type="number"
                value={freeQuota}
                onChange={(e) => setFreeQuota(Number(e.target.value))}
                className="w-full px-3.5 py-2 rounded-lg bg-[#03030A] border border-white/15 text-sm text-white tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="adm-pro" className="block text-xs text-[#A1A1AA] mb-1.5">
                Pro Daily Request Quota
              </label>
              <input
                id="adm-pro"
                type="number"
                value={proQuota}
                onChange={(e) => setProQuota(Number(e.target.value))}
                className="w-full px-3.5 py-2 rounded-lg bg-[#03030A] border border-white/15 text-sm text-white tabular-nums"
              />
            </div>
            <label className="flex items-center gap-2.5 text-sm text-zinc-200 cursor-pointer">
              <input
                type="checkbox"
                checked={maintenance}
                onChange={(e) => setMaintenance(e.target.checked)}
                className="accent-[#A855F7]"
              />
              <span>Enable Maintenance Notice</span>
            </label>
            <button
              type="submit"
              className="w-full py-2.5 rounded-lg bg-[#A855F7] hover:bg-[#9333EA] text-white text-sm font-medium cursor-pointer"
            >
              Save Admin Settings
            </button>
          </form>
        </section>

        <section className="max-w-3xl">
          <GoogleAnalyticsSettingsCard />
        </section>
      </div>
    </DashboardShell>
  );
}
