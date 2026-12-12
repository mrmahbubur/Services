import React, { useState, useEffect, useCallback } from 'react';
import {
  Zap,
  Megaphone,
  Play,
  RefreshCw,
  Pause,
  Plus,
  ExternalLink,
  CheckCircle2,
  BarChart3,
  RotateCcw,
  Trash2,
  ShieldCheck,
  Activity,
} from 'lucide-react';
import { SponsorAdCampaign, ActionEngineRunReport } from '../types/automation';
import { useApp } from '../context/AppContext';
import { GA_MEASUREMENT_ID, GTM_CONTAINER_ID } from '../utils/analytics';

interface ActionEngineState {
  executionMode: 'live';
  adsRunMode: 'live';
  testModesRemaining: number;
  killSwitch: boolean;
  aiReady: boolean;
  geminiModel: string;
  gaMeasurementId: string;
  gtmContainerId: string;
  queues: {
    quotePendingOrders: number;
    onHoldOrders: number;
    pendingPayments: number;
    queuedJobs: number;
    ownerReviewJobs: number;
  };
  adsSummary: {
    totalAds: number;
    activeAds: number;
    totalImpressions: number;
    totalClicks: number;
  };
  lastRunReport: ActionEngineRunReport | null;
}

export const ActionAdsConsole: React.FC = () => {
  const { runActionEngine, refreshAdminData, showToast, theme } = useApp();
  const isDark = theme === 'dark';

  const [engineState, setEngineState] = useState<ActionEngineState | null>(null);
  const [ads, setAds] = useState<SponsorAdCampaign[]>([]);
  const [loading, setLoading] = useState(false);
  const [runningEngine, setRunningEngine] = useState(false);

  const [showAddForm, setShowAddForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState('Partner Network');
  const [newDescription, setNewDescription] = useState('');
  const [newCtaLabel, setNewCtaLabel] = useState('Visit Sponsor');
  const [newUrl, setNewUrl] = useState('https://');
  const [newPlacement, setNewPlacement] = useState<'free_tools' | 'about' | 'footer'>('free_tools');
  const [savingAd, setSavingAd] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [stateRes, adsRes] = await Promise.all([
        fetch('/api/admin/action-engine/state'),
        fetch('/api/admin/ads'),
      ]);
      if (stateRes.ok) {
        setEngineState(await stateRes.json());
      }
      if (adsRes.ok) {
        const adsData = await adsRes.json();
        setAds(Array.isArray(adsData.ads) ? adsData.ads : []);
      }
    } catch {
      // Leave previous state visible
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleRunEngineCycle = async () => {
    setRunningEngine(true);
    try {
      await runActionEngine();
      await loadData();
    } finally {
      setRunningEngine(false);
    }
  };

  const handleToggleAdStatus = async (ad: SponsorAdCampaign) => {
    const nextStatus = ad.status === 'active' ? 'paused' : 'active';
    try {
      const res = await fetch(`/api/admin/ads/${ad.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        showToast('Ad Update Failed', d.error || 'Could not update campaign.', 'error');
        return;
      }
      showToast('Campaign Updated', `${ad.id} is now ${nextStatus.toUpperCase()} in live run mode.`, 'success');
      await loadData();
    } catch (err: any) {
      showToast('Network Error', err?.message || 'Failed to update campaign.', 'error');
    }
  };

  const handleResetAdCounters = async (adId: string) => {
    try {
      const res = await fetch(`/api/admin/ads/${adId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resetCounters: true }),
      });
      if (res.ok) {
        showToast('Counters Reset', `Live impression and click counters cleared for ${adId}.`, 'info');
        await loadData();
      }
    } catch {
      // ignore
    }
  };

  const handleDeleteAd = async (adId: string) => {
    try {
      const res = await fetch(`/api/admin/ads/${adId}`, { method: 'DELETE' });
      if (res.ok) {
        showToast('Ad Removed', `${adId} removed from live placements.`, 'info');
        await loadData();
      }
    } catch {
      // ignore
    }
  };

  const handleCreateAd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newUrl.trim().startsWith('http')) {
      showToast('Invalid Input', 'Please provide a title and valid https:// URL.', 'warning');
      return;
    }
    setSavingAd(true);
    try {
      const res = await fetch('/api/admin/ads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newTitle.trim(),
          category: newCategory.trim() || 'Partner Network',
          description: newDescription.trim(),
          ctaLabel: newCtaLabel.trim() || 'Visit Sponsor',
          url: newUrl.trim(),
          placement: newPlacement,
          status: 'active',
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast('Create Failed', data.error || 'Could not create ad campaign.', 'error');
        return;
      }
      showToast('Live Ad Published', `${data.ad?.id} is now serving in RUN MODE.`, 'success');
      setNewTitle('');
      setNewDescription('');
      setNewUrl('https://');
      setShowAddForm(false);
      await loadData();
      await refreshAdminData();
    } catch (err: any) {
      showToast('Network Error', err?.message || 'Failed to publish ad.', 'error');
    } finally {
      setSavingAd(false);
    }
  };

  const totalImpressions = ads.reduce((sum, a) => sum + (a.impressions || 0), 0);
  const totalClicks = ads.reduce((sum, a) => sum + (a.clicks || 0), 0);
  const overallCtr = totalImpressions > 0 ? ((totalClicks / totalImpressions) * 100).toFixed(2) : '0.00';

  return (
    <div className="space-y-6">
      {/* Top Hero Banner */}
      <div className={`p-6 rounded-2xl border flex flex-col lg:flex-row items-start lg:items-center justify-between gap-5 ${isDark ? 'bg-[#111B2E] border-[#22314D]' : 'bg-white border-slate-200 shadow-sm'}`}>
        <div className="space-y-1.5">
          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-heading font-extrabold text-lg text-inherit">
                  Live Action & Ads Run Engine
                </h2>
                <span className="px-2.5 py-0.5 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 font-mono text-[10px] font-bold uppercase">
                  RUN MODE: LIVE · 0 TEST MODES
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Real-time fulfilment, payment reconciliation, GA4 ({GA_MEASUREMENT_ID}) & GTM ({GTM_CONTAINER_ID}), and sponsored partner ads in live production.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={loadData}
            disabled={loading}
            className={`px-3.5 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 ${
              isDark ? 'border-slate-700 bg-slate-900 text-slate-300 hover:text-white' : 'border-slate-300 bg-white text-slate-700'
            }`}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh State</span>
          </button>

          <button
            type="button"
            onClick={handleRunEngineCycle}
            disabled={runningEngine || engineState?.killSwitch}
            className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-bold text-xs flex items-center gap-2 shadow-lg shadow-emerald-500/20"
          >
            <Play className={`w-3.5 h-3.5 ${runningEngine ? 'animate-pulse' : ''}`} />
            <span>{runningEngine ? 'Executing Action Engine...' : 'Run Full Action Engine Cycle'}</span>
          </button>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        <div className={`p-4 rounded-xl border ${isDark ? 'bg-[#111B2E] border-[#22314D]' : 'bg-white border-slate-200'}`}>
          <span className="text-slate-400 text-[10px] uppercase font-bold tracking-wider block">Queued / Waiting Jobs</span>
          <span className="text-xl font-heading font-extrabold text-cyan-400 mt-1 block">
            {engineState?.queues.queuedJobs ?? 0}
          </span>
          <span className="text-[10px] text-slate-500">{engineState?.queues.ownerReviewJobs ?? 0} in Owner QA Review</span>
        </div>

        <div className={`p-4 rounded-xl border ${isDark ? 'bg-[#111B2E] border-[#22314D]' : 'bg-white border-slate-200'}`}>
          <span className="text-slate-400 text-[10px] uppercase font-bold tracking-wider block">Pending Payments</span>
          <span className="text-xl font-heading font-extrabold text-amber-400 mt-1 block">
            {engineState?.queues.pendingPayments ?? 0}
          </span>
          <span className="text-[10px] text-slate-500">{engineState?.queues.onHoldOrders ?? 0} orders on hold</span>
        </div>

        <div className={`p-4 rounded-xl border ${isDark ? 'bg-[#111B2E] border-[#22314D]' : 'bg-white border-slate-200'}`}>
          <span className="text-slate-400 text-[10px] uppercase font-bold tracking-wider block">Live Ads Performance</span>
          <span className="text-xl font-heading font-extrabold text-emerald-400 mt-1 block">
            {totalImpressions.toLocaleString()} Impr
          </span>
          <span className="text-[10px] text-slate-500">{totalClicks.toLocaleString()} Clicks · {overallCtr}% CTR</span>
        </div>

        <div className={`p-4 rounded-xl border ${isDark ? 'bg-[#111B2E] border-[#22314D]' : 'bg-white border-slate-200'}`}>
          <span className="text-slate-400 text-[10px] uppercase font-bold tracking-wider block">Tag & AI Telemetry</span>
          <span className="text-xl font-heading font-extrabold text-[#6D4AE8] dark:text-[#A78BFA] mt-1 block">
            {ads.filter((a) => a.status === 'active').length} / {ads.length} Live
          </span>
          <span className="text-[10px] text-slate-500">
            AI: {engineState?.aiReady ? engineState.geminiModel : 'Key Unset'} · GA4 Active
          </span>
        </div>
      </div>

      {/* Last Execution Report */}
      {engineState?.lastRunReport && (
        <div className="p-4 rounded-2xl border border-emerald-500/30 bg-emerald-500/5 text-xs space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-bold text-emerald-300">
              <Activity className="w-4 h-4" />
              <span>Last Live Action Engine Run: {engineState.lastRunReport.runId}</span>
            </div>
            <span className="font-mono text-[11px] text-slate-400">
              {new Date(engineState.lastRunReport.executedAt).toLocaleString()}
            </span>
          </div>
          <p className="text-slate-300">{engineState.lastRunReport.summary}</p>
        </div>
      )}

      {/* Sponsored Ads Management (100% Run Mode) */}
      <div className={`p-6 rounded-2xl border space-y-4 ${isDark ? 'bg-[#111B2E] border-[#22314D]' : 'bg-white border-slate-200 shadow-sm'}`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800/60">
          <div className="flex items-center gap-2.5">
            <Megaphone className="w-5 h-5 text-[#0E7C86] dark:text-[#2CC4CF]" />
            <div>
              <h3 className="font-heading font-bold text-base text-inherit">
                Sponsored Partner Ads (Run Mode Only)
              </h3>
              <p className="text-xs text-slate-400">
                Real-time impression & click telemetry persisted on server and dispatched to Google Analytics ({GA_MEASUREMENT_ID}).
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowAddForm(!showAddForm)}
            className="px-3.5 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 self-start sm:self-center"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{showAddForm ? 'Close Form' : 'Add Live Ad Campaign'}</span>
          </button>
        </div>

        {showAddForm && (
          <form onSubmit={handleCreateAd} className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-3 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-slate-400 mb-1">Ad Title *</label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Cloud Partner Offer"
                  className="w-full rounded-lg px-3 py-2 bg-slate-900 border border-slate-700 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Category</label>
                <input
                  type="text"
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  className="w-full rounded-lg px-3 py-2 bg-slate-900 border border-slate-700 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Placement</label>
                <select
                  value={newPlacement}
                  onChange={(e: any) => setNewPlacement(e.target.value)}
                  className="w-full rounded-lg px-3 py-2 bg-slate-900 border border-slate-700 text-white"
                >
                  <option value="free_tools">Free Tools Hub</option>
                  <option value="about">About & Support</option>
                  <option value="footer">Site-wide Footer</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-slate-400 mb-1">Destination URL (https://) *</label>
                <input
                  type="url"
                  required
                  value={newUrl}
                  onChange={(e) => setNewUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full rounded-lg px-3 py-2 bg-slate-900 border border-slate-700 text-white font-mono"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">CTA Button Label</label>
                <input
                  type="text"
                  value={newCtaLabel}
                  onChange={(e) => setNewCtaLabel(e.target.value)}
                  className="w-full rounded-lg px-3 py-2 bg-slate-900 border border-slate-700 text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-slate-400 mb-1">Short Ad Description</label>
              <input
                type="text"
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
                placeholder="Featured sponsor link keeping public diagnostics free."
                className="w-full rounded-lg px-3 py-2 bg-slate-900 border border-slate-700 text-white"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="submit"
                disabled={savingAd}
                className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-bold"
              >
                {savingAd ? 'Publishing...' : 'Publish in Live Run Mode'}
              </button>
            </div>
          </form>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="text-[10px] uppercase font-mono text-slate-400 border-b border-slate-800">
              <tr>
                <th className="py-2.5 pr-3">ID & Placement</th>
                <th className="py-2.5 pr-3">Campaign</th>
                <th className="py-2.5 pr-3">Mode / Status</th>
                <th className="py-2.5 pr-3 text-right">Impressions</th>
                <th className="py-2.5 pr-3 text-right">Clicks</th>
                <th className="py-2.5 pr-3 text-right">CTR</th>
                <th className="py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {ads.map((ad) => {
                const ctr = ad.impressions > 0 ? ((ad.clicks / ad.impressions) * 100).toFixed(2) : '0.00';
                return (
                  <tr key={ad.id} className="hover:bg-slate-900/40">
                    <td className="py-3 pr-3 font-mono">
                      <div className="font-bold text-cyan-400">{ad.id}</div>
                      <div className="text-[10px] text-slate-500">{ad.placement}</div>
                    </td>
                    <td className="py-3 pr-3">
                      <div className="font-semibold text-white">{ad.title}</div>
                      <a
                        href={ad.url}
                        target="_blank"
                        rel="sponsored noopener noreferrer"
                        className="text-[10px] font-mono text-slate-400 hover:text-cyan-400 inline-flex items-center gap-1"
                      >
                        <span>{ad.url}</span>
                        <ExternalLink className="w-2.5 h-2.5" />
                      </a>
                    </td>
                    <td className="py-3 pr-3">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded font-mono text-[10px] font-bold border ${
                          ad.status === 'active'
                            ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                            : 'bg-amber-500/10 text-amber-300 border-amber-500/30'
                        }`}
                      >
                        <ShieldCheck className="w-3 h-3" />
                        <span>{ad.status === 'active' ? 'LIVE RUN' : 'PAUSED'}</span>
                      </span>
                    </td>
                    <td className="py-3 pr-3 text-right font-mono font-bold text-slate-200">
                      {(ad.impressions || 0).toLocaleString()}
                    </td>
                    <td className="py-3 pr-3 text-right font-mono font-bold text-emerald-400">
                      {(ad.clicks || 0).toLocaleString()}
                    </td>
                    <td className="py-3 pr-3 text-right font-mono text-cyan-300">{ctr}%</td>
                    <td className="py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleToggleAdStatus(ad)}
                          className="p-1.5 rounded-lg border border-slate-700 hover:bg-slate-800 text-slate-300"
                          title={ad.status === 'active' ? 'Pause campaign' : 'Activate live campaign'}
                        >
                          {ad.status === 'active' ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 text-emerald-400" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleResetAdCounters(ad.id)}
                          className="p-1.5 rounded-lg border border-slate-700 hover:bg-slate-800 text-slate-400"
                          title="Reset impression & click counters"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                        {!ad.id.startsWith('SP-0') && ad.id !== 'SP-10' && (
                          <button
                            type="button"
                            onClick={() => handleDeleteAd(ad.id)}
                            className="p-1.5 rounded-lg border border-rose-500/30 hover:bg-rose-500/10 text-rose-400"
                            title="Delete ad"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-400">
          <span className="flex items-center gap-1.5">
            <BarChart3 className="w-3.5 h-3.5 text-cyan-400" />
            <span>GA4 Measurement ID: <strong className="text-cyan-300">{GA_MEASUREMENT_ID}</strong> · Container: <strong className="text-cyan-300">{GTM_CONTAINER_ID}</strong></span>
          </span>
          <span className="flex items-center gap-1 text-emerald-400">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Events: ad_impression, ad_click, page_view, generate_lead, add_payment_info</span>
          </span>
        </div>
      </div>
    </div>
  );
};
