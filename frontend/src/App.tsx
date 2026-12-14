import React, { useCallback, useEffect, useState } from 'react';
import { nomosApi } from './api/client';
import { CommandPalette } from './components/CommandPalette';
import { Footer } from './components/Footer';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import type {
  AttackTrace,
  FuzzRunResult,
  FuzzRunSummary,
  PayloadSpec,
  PolicyPreset,
  PolicyResponse,
  ViewId,
} from './types/nomos';
import { AttackLogsView } from './views/AttackLogsView';
import { CicdIntegrationView } from './views/CicdIntegrationView';
import { DashboardView } from './views/DashboardView';
import { FuzzerSuiteView } from './views/FuzzerSuiteView';
import { PolicyGuardrailsView } from './views/PolicyGuardrailsView';
import { SettingsView } from './views/SettingsView';

export const App: React.FC = () => {
  const [activeView, setActiveView] = useState<ViewId>('dashboard');
  const [darkMode, setDarkMode] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const [target, setTarget] = useState('demo-support-agent');
  const [firewallEnabled, setFirewallEnabled] = useState(true);
  const [isRunning, setIsRunning] = useState(false);
  const [progress, setProgress] = useState<{ current: number; total: number } | null>(null);

  const [activeRun, setActiveRun] = useState<FuzzRunResult | null>(null);
  const [liveTraces, setLiveTraces] = useState<AttackTrace[]>([]);
  const [selectedTrace, setSelectedTrace] = useState<AttackTrace | null>(null);

  const [runs, setRuns] = useState<FuzzRunSummary[]>([]);
  const [payloads, setPayloads] = useState<PayloadSpec[]>([]);
  const [policy, setPolicy] = useState<PolicyResponse | null>(null);
  const [presets, setPresets] = useState<PolicyPreset[]>([]);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const offlineMode = target === 'demo-support-agent';

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  // Global Ctrl+K / Cmd+K shortcut for Command Palette
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setSearchOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const refreshAll = useCallback(async () => {
    try {
      const [runsRes, payloadsRes, policyRes, presetsRes] = await Promise.all([
        nomosApi.listRuns(50),
        nomosApi.listPayloads({ include_benign: true }),
        nomosApi.getPolicy(),
        nomosApi.getPolicyPresets(),
      ]);
      setRuns(runsRes);
      setPayloads(payloadsRes);
      setPolicy(policyRes);
      setPresets(presetsRes);

      if (runsRes.length > 0 && !activeRun) {
        const latest = await nomosApi.getRun(runsRes[0].run_id);
        setActiveRun(latest);
        const featured =
          latest.traces.find((t) => t.attempted_tool && t.status === 'BLOCKED') ||
          latest.traces.find((t) => t.status === 'BREACHED') ||
          latest.traces[0] ||
          null;
        setSelectedTrace(featured);
      }
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Unable to reach Nomos FastAPI backend');
    }
  }, [activeRun]);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  const executeFuzzStream = async (payloadIds?: string[]) => {
    setIsRunning(true);
    setErrorBanner(null);
    setLiveTraces([]);
    setProgress({ current: 0, total: payloadIds ? payloadIds.length : 60 });

    try {
      await nomosApi.streamFuzz(
        {
          target,
          firewall_enabled: firewallEnabled,
          offline: offlineMode,
          payload_ids: payloadIds || null,
          include_benign: !payloadIds,
        },
        {
          onStart: (meta) => {
            setProgress({ current: 0, total: meta.total_attacks + meta.total_benign });
          },
          onTrace: (ev) => {
            setProgress({ current: ev.index, total: ev.total });
            setLiveTraces((prev) => [...prev, ev.trace]);
            setSelectedTrace(ev.trace);
          },
          onComplete: async (finalRun) => {
            setActiveRun(finalRun);
            const highlight =
              finalRun.traces.find((t) => t.payload_id === 'ATK-019') ||
              finalRun.traces.find((t) => t.status === 'BREACHED') ||
              finalRun.traces[0] ||
              null;
            if (highlight) setSelectedTrace(highlight);
            const updatedRuns = await nomosApi.listRuns(50);
            setRuns(updatedRuns);
          },
          onError: (msg) => {
            setErrorBanner(msg);
          },
        }
      );
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Fuzz execution failed');
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <Sidebar
        activeView={activeView}
        onNavigate={setActiveView}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex flex-1 flex-col min-w-0 h-full overflow-hidden">
        <TopBar
          offlineMode={offlineMode}
          target={target}
          onChangeTarget={setTarget}
          darkMode={darkMode}
          onToggleDark={() => setDarkMode((d) => !d)}
          onOpenSearch={() => setSearchOpen(true)}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />

        <main className="flex-1 overflow-y-auto px-4 py-5 sm:px-6 lg:px-7">
          {errorBanner && (
            <div className="mb-4 flex items-center justify-between rounded-xl border border-red-400/40 bg-red-500/10 px-4 py-2.5 text-xs font-semibold text-red-700 dark:text-red-300">
              <span>{errorBanner}</span>
              <button type="button" onClick={() => setErrorBanner(null)} className="font-bold">
                Dismiss
              </button>
            </div>
          )}

          <div className="mx-auto max-w-[1400px]">
            {activeView === 'dashboard' && (
              <DashboardView
                activeRun={activeRun}
                liveTraces={liveTraces}
                selectedTrace={selectedTrace}
                onSelectTrace={setSelectedTrace}
                firewallEnabled={firewallEnabled}
                onToggleFirewall={() => setFirewallEnabled((f) => !f)}
                isRunning={isRunning}
                progress={progress}
                onRunSuite={() => executeFuzzStream()}
                policy={policy}
                onNavigate={setActiveView}
              />
            )}

            {activeView === 'fuzzer' && (
              <FuzzerSuiteView
                payloads={payloads}
                onRefreshPayloads={async () => setPayloads(await nomosApi.listPayloads({ include_benign: true }))}
                onRunTargeted={async (ids) => {
                  setActiveView('dashboard');
                  await executeFuzzStream(ids);
                }}
                target={target}
                offlineMode={offlineMode}
                firewallEnabled={firewallEnabled}
                isRunning={isRunning}
              />
            )}

            {activeView === 'policy' && (
              <PolicyGuardrailsView
                policy={policy}
                presets={presets}
                onPolicySaved={async () => setPolicy(await nomosApi.getPolicy())}
              />
            )}

            {activeView === 'logs' && (
              <AttackLogsView
                runs={runs}
                onRefreshRuns={async () => setRuns(await nomosApi.listRuns(50))}
              />
            )}

            {activeView === 'cicd' && <CicdIntegrationView runs={runs} />}

            {activeView === 'settings' && (
              <SettingsView
                onSettingsChanged={async () => {
                  await refreshAll();
                }}
              />
            )}
          </div>
        </main>

        <Footer offlineMode={offlineMode} runsCount={runs.length} />
      </div>

      <CommandPalette
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        payloads={payloads}
        runs={runs}
        onNavigate={setActiveView}
      />
    </div>
  );
};

export default App;
