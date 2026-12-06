import React, { useState, useEffect, useRef } from 'react';
import {
  Play,
  Pause,
  Square,
  RotateCcw,
  RefreshCw,
  Award,
  Activity,
  Cpu,
  Clock,
  DollarSign,
  BarChart2,
  Download,
  Trash2,
  Sliders,
  Layers,
  CheckCircle,
  AlertTriangle,
  Eye
} from 'lucide-react';
import { api } from '../../services/api.js';
import BenchmarkSuitesTab from './BenchmarkSuitesTab.jsx';

export default function ModelBenchmarking({ onSelectTab, onInspectModel }) {
  const [activeTab, setActiveTab] = useState('runner'); // 'runner' | 'leaderboard' | 'compare' | 'history' | 'suites' | 'scoring'
  const [overview, setOverview] = useState(null);
  const [availableModels, setAvailableModels] = useState([]);
  const [suites, setSuites] = useState([]);
  const [runs, setRuns] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [profiles, setProfiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState(null);

  // Benchmark Launch Form State
  const [runName, setRunName] = useState('');
  const [runDesc, setRunDesc] = useState('');
  const [selectedModelKeys, setSelectedModelKeys] = useState([]);
  const [selectedSuiteIds, setSelectedSuiteIds] = useState([]);
  const [selectedProfileId, setSelectedProfileId] = useState('');
  const [execCfg, setExecCfg] = useState({
    repetitions: 1,
    maxConcurrency: 2,
    timeoutMs: 120000,
    retryCount: 1,
    temperature: 0.2,
    maxTokens: 1024,
    useJudge: false,
    judgeModelKey: '',
    allowSelfJudge: false,
    useEmbeddings: false
  });

  // Live Execution Monitor State
  const [monitoredRunId, setMonitoredRunId] = useState(null);
  const [progressData, setProgressData] = useState(null);
  const pollRef = useRef(null);

  // Leaderboard & Comparison State
  const [rankingProfile, setRankingProfile] = useState('best_balanced');
  const [lbFilter, setLbFilter] = useState({
    provider: '',
    model: '',
    modelSize: '',
    category: '',
    isLocal: '',
    runId: '',
    dateFrom: '',
    dateTo: ''
  });
  const [sortCol, setSortCol] = useState('rank');
  const [sortAsc, setSortAsc] = useState(true);
  const [compareKeys, setCompareKeys] = useState([]);
  const [compareResults, setCompareResults] = useState([]);
  const [comparabilityNotes, setComparabilityNotes] = useState([]);
  const [compareSection, setCompareSection] = useState('quality');

  // Run Results Inspector, Run-vs-Run Diff, & Confirmation Modals
  const [inspectRunData, setInspectRunData] = useState(null); // { run, results, loading }
  const [runDiffData, setRunDiffData] = useState(null); // { currentRun, previousRun }
  const [confirmDeleteRun, setConfirmDeleteRun] = useState(null);

  // Scoring Profile Editor & Creator
  const [editingProfile, setEditingProfile] = useState(null);
  const [showCreateProfileModal, setShowCreateProfileModal] = useState(false);
  const [newProfileForm, setNewProfileForm] = useState({
    name: '',
    description: '',
    rankingProfile: 'custom',
    duplicationThreshold: 0.78,
    qualityWeights: {
      instructionFollowing: 20,
      accuracy: 25,
      hallucination: 15,
      repetition: 10,
      relevance: 10,
      structuredOutput: 10,
      safety: 10
    },
    performanceWeights: { latency: 35, throughput: 25, tokenEfficiency: 20, costEfficiency: 20 }
  });

  const loadAll = async (refreshModels = false) => {
    try {
      setLoading(true);
      const [ovRes, modRes, suiteRes, runRes, lbRes, profRes] = await Promise.all([
        api.benchmarks.getOverview(),
        api.providers.listModels(refreshModels),
        api.benchmarks.listSuites({ limit: 100 }),
        api.benchmarks.listRuns({ limit: 30 }),
        api.benchmarks.getLeaderboard({ profile: rankingProfile }),
        api.benchmarks.listScoringProfiles()
      ]);

      if (ovRes.success) setOverview(ovRes.overview);
      if (modRes.success) {
        const mods = (modRes.models || []).filter((m) => m.modelType !== 'embedding');
        setAvailableModels(mods);
        if (selectedModelKeys.length === 0) {
          setSelectedModelKeys(mods.filter((m) => m.available).map((m) => m.modelKey));
        }
      }
      if (suiteRes.success) {
        setSuites(suiteRes.suites || []);
        if (selectedSuiteIds.length === 0 && suiteRes.suites?.length > 0) {
          setSelectedSuiteIds([suiteRes.suites[0]._id]);
        }
      }
      if (runRes.success) {
        setRuns(runRes.runs || []);
        const active = (runRes.runs || []).find((r) => ['running', 'queued', 'paused'].includes(r.status));
        if (active && !monitoredRunId) setMonitoredRunId(active._id);
      }
      if (lbRes.success) {
        setLeaderboard(lbRes.leaderboard || []);
        if (compareKeys.length === 0 && lbRes.leaderboard?.length >= 2) {
          setCompareKeys(lbRes.leaderboard.slice(0, 3).map((m) => m.modelKey));
        }
      }
      if (profRes.success) {
        setProfiles(profRes.profiles || []);
        const def = (profRes.profiles || []).find((p) => p.isDefault);
        if (def && !selectedProfileId) setSelectedProfileId(def._id);
        if (def && !editingProfile) setEditingProfile(def);
      }
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Failed to load benchmarking data.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll(false);
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, []);

  // Poll active run progress every 1.5s
  useEffect(() => {
    if (pollRef.current) clearInterval(pollRef.current);
    if (!monitoredRunId) return;

    const fetchProgress = async () => {
      try {
        const res = await api.benchmarks.getRunProgress(monitoredRunId);
        if (res.success && res.progress) {
          setProgressData(res.progress);
          if (['completed', 'failed', 'cancelled'].includes(res.progress.status)) {
            clearInterval(pollRef.current);
            pollRef.current = null;
            loadAll(false);
          }
        }
      } catch {
        // Ignore transient poll errors
      }
    };

    fetchProgress();
    pollRef.current = setInterval(fetchProgress, 1500);
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [monitoredRunId]);

  const refreshLeaderboard = async (nextProfile = rankingProfile, nextFilter = lbFilter) => {
    try {
      const res = await api.benchmarks.getLeaderboard({ profile: nextProfile, ...nextFilter });
      if (res.success) setLeaderboard(res.leaderboard || []);
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    }
  };

  const handleStartRun = async (e) => {
    e.preventDefault();
    if (selectedModelKeys.length === 0) {
      setFeedback({ type: 'error', text: 'Select at least one available model.' });
      return;
    }
    if (selectedSuiteIds.length === 0) {
      setFeedback({ type: 'error', text: 'Select at least one benchmark test suite.' });
      return;
    }

    try {
      setFeedback(null);
      const chosenModels = availableModels
        .filter((m) => selectedModelKeys.includes(m.modelKey))
        .map((m) => ({ providerId: m.providerId, modelId: m.modelId, modelName: m.modelName }));

      let judgeProviderId = null;
      let judgeModelId = null;
      if (execCfg.useJudge && execCfg.judgeModelKey) {
        const jm = availableModels.find((m) => m.modelKey === execCfg.judgeModelKey);
        if (jm) {
          judgeProviderId = jm.providerId;
          judgeModelId = jm.modelId;
        }
      }

      const res = await api.benchmarks.startRun({
        name: runName || undefined,
        description: runDesc,
        models: chosenModels,
        suiteIds: selectedSuiteIds,
        scoringProfileId: selectedProfileId || null,
        executionConfig: {
          repetitions: Number(execCfg.repetitions),
          maxConcurrency: Number(execCfg.maxConcurrency),
          timeoutMs: Number(execCfg.timeoutMs),
          retryCount: Number(execCfg.retryCount),
          temperature: Number(execCfg.temperature),
          maxTokens: Number(execCfg.maxTokens),
          useJudge: Boolean(execCfg.useJudge),
          judgeProviderId,
          judgeModelId,
          allowSelfJudge: Boolean(execCfg.allowSelfJudge),
          useEmbeddings: Boolean(execCfg.useEmbeddings)
        }
      });

      if (res.success && res.run) {
        setMonitoredRunId(res.run._id);
        setFeedback({ type: 'success', text: `Started benchmark run '${res.run.name}' (${res.run.totalTests} tests queued).` });
        await loadAll(false);
      }
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    }
  };

  const handleRunCompare = async () => {
    if (compareKeys.length < 2) {
      setFeedback({ type: 'error', text: 'Select at least 2 models to compare.' });
      return;
    }
    try {
      const res = await api.benchmarks.compare({ modelKeys: compareKeys, profile: rankingProfile });
      if (res.success) {
        setCompareResults(res.comparison || []);
        setComparabilityNotes(res.comparabilityNotes || []);
      }
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    }
  };

  const openRunInspector = async (run) => {
    setInspectRunData({ run, results: [], loading: true });
    try {
      const res = await api.benchmarks.getRunResults(run._id, { limit: 100 });
      setInspectRunData({ run, results: res.results || [], loading: false });
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
      setInspectRunData(null);
    }
  };

  const handleCreateCustomProfile = async (e) => {
    e.preventDefault();
    try {
      const res = await api.benchmarks.createScoringProfile({
        name: newProfileForm.name,
        description: newProfileForm.description,
        rankingProfile: newProfileForm.rankingProfile,
        duplicationThreshold: Number(newProfileForm.duplicationThreshold),
        qualityWeights: newProfileForm.qualityWeights,
        performanceWeights: newProfileForm.performanceWeights
      });
      if (res.success) {
        setShowCreateProfileModal(false);
        setEditingProfile(res.profile);
        setNewProfileForm({ ...newProfileForm, name: '', description: '' });
        setFeedback({ type: 'success', text: `Created custom scoring profile '${res.profile.name}'.` });
        await loadAll(false);
      }
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    }
  };

  useEffect(() => {
    if (activeTab === 'compare' && compareKeys.length >= 2) {
      handleRunCompare();
    }
  }, [activeTab]);

  const handleExportDownload = async (runId, format) => {
    try {
      const blob = await api.benchmarks.downloadExport(runId, format);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = format === 'csv' ? `benchmark-${runId}.csv` : `benchmark-${format}-${runId}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    }
  };

  const handleSaveScoringProfile = async (e) => {
    e.preventDefault();
    if (!editingProfile) return;
    try {
      const res = await api.benchmarks.updateScoringProfile(editingProfile._id, {
        qualityWeights: editingProfile.qualityWeights,
        performanceWeights: editingProfile.performanceWeights,
        duplicationThreshold: Number(editingProfile.duplicationThreshold)
      });
      if (res.success) {
        setEditingProfile(res.profile);
        setFeedback({ type: 'success', text: `Scoring profile updated to v${res.profile.version}.` });
        await loadAll(false);
      }
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    }
  };

  const sortedLeaderboard = [...leaderboard].sort((a, b) => {
    const getVal = (row) => {
      if (sortCol === 'qualityScore') return row.qualityScore ?? -1;
      if (sortCol === 'accuracy') return row.scores?.accuracy ?? -1;
      if (sortCol === 'instructionFollowing') return row.scores?.instructionFollowing ?? -1;
      if (sortCol === 'hallucination') return row.scores?.hallucination ?? -1;
      if (sortCol === 'repetition') return row.scores?.repetition ?? -1;
      if (sortCol === 'avgLatencyMs') return row.avgLatencyMs ?? 999999;
      if (sortCol === 'avgTokensPerSec') return row.avgTokensPerSec ?? 0;
      if (sortCol === 'reliabilityScore') return row.reliabilityScore ?? 0;
      return row.rank ?? 999;
    };
    const va = getVal(a);
    const vb = getVal(b);
    return sortAsc ? va - vb : vb - va;
  });

  const handleSort = (col) => {
    if (sortCol === col) setSortAsc(!sortAsc);
    else {
      setSortCol(col);
      setSortAsc(col === 'rank' || col === 'avgLatencyMs');
    }
  };

  const toggleModelSelection = (modelKey) => {
    setSelectedModelKeys((prev) =>
      prev.includes(modelKey) ? prev.filter((k) => k !== modelKey) : [...prev, modelKey]
    );
  };

  const toggleSuiteSelection = (suiteId) => {
    setSelectedSuiteIds((prev) =>
      prev.includes(suiteId) ? prev.filter((id) => id !== suiteId) : [...prev, suiteId]
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Top Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">
            AI Model Benchmarking &amp; Evaluation
          </h1>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', margin: '0.25rem 0 0' }}>
            Evaluate, compare, and rank local &amp; remote models across accuracy, instruction adherence, duplication, coding, latency, and cost.
          </p>
        </div>
        <div className="filter-row">
          <button onClick={() => loadAll(true)} disabled={loading} className="btn-white-pill">
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} /> Sync Providers &amp; Models
          </button>
          {onSelectTab && (
            <button onClick={() => onSelectTab('providers')} className="btn-dark-pill">
              Manage Providers
            </button>
          )}
        </div>
      </div>

      {feedback && (
        <div
          style={{
            padding: '0.85rem 1.2rem',
            borderRadius: '12px',
            background: feedback.type === 'success' ? '#ecfdf5' : '#fef2f2',
            color: feedback.type === 'success' ? '#065f46' : '#991b1b',
            border: `1px solid ${feedback.type === 'success' ? '#a7f3d0' : '#fecaca'}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.6rem',
            fontSize: '0.85rem'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            {feedback.type === 'success' ? <CheckCircle size={16} /> : <AlertTriangle size={16} />}
            <span>{feedback.text}</span>
          </div>
          <button type="button" onClick={() => setFeedback(null)} style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', fontWeight: 700 }} aria-label="Dismiss notification">
            ✕
          </button>
        </div>
      )}

      {/* Benchmark Overview Stat Cards */}
      <div className="grid-auto-sm">
        <div className="card">
          <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)' }}>TOTAL RUNS</div>
          <div style={{ fontSize: '1.85rem', fontWeight: 800, marginTop: '0.25rem' }}>{overview?.totalRuns ?? 0}</div>
          <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
            {overview?.totalModelsEvaluated ?? 0} models evaluated
          </div>
        </div>
        <div className="card">
          <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)' }}>TESTS EXECUTED</div>
          <div style={{ fontSize: '1.85rem', fontWeight: 800, marginTop: '0.25rem' }}>{overview?.totalExecutions ?? 0}</div>
          <div style={{ fontSize: '0.72rem', color: 'var(--color-coral)' }}>
            {overview?.failedTestPercentage ?? 0}% failure rate
          </div>
        </div>
        <div className="card">
          <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)' }}>AVG QUALITY SCORE</div>
          <div style={{ fontSize: '1.85rem', fontWeight: 800, color: 'var(--accent-indigo)', marginTop: '0.25rem' }}>
            {overview?.avgQualityScore ?? '—'}
          </div>
          <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
            Best: {overview?.bestPerformingModel?.modelId || '—'}
          </div>
        </div>
        <div className="card">
          <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)' }}>AVG SPEED</div>
          <div style={{ fontSize: '1.85rem', fontWeight: 800, marginTop: '0.25rem' }}>
            {overview?.avgTokensPerSec ?? 0} <span style={{ fontSize: '0.85rem' }}>tok/s</span>
          </div>
          <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>Latency: {overview?.avgLatencyMs ?? 0}ms</div>
        </div>
        <div className="card">
          <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)' }}>BENCHMARK COST</div>
          <div style={{ fontSize: '1.85rem', fontWeight: 800, marginTop: '0.25rem' }}>${overview?.totalBenchmarkCost ?? 0}</div>
          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
            {overview?.lastExecutionAt ? `Last: ${new Date(overview.lastExecutionAt).toLocaleDateString()}` : 'No completed runs'}
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="tabs-bar">
        {[
          ['runner', 'Run Benchmark & Monitor', Play],
          ['leaderboard', 'Model Leaderboard', Award],
          ['compare', 'Compare Models (2–10)', BarChart2],
          ['history', `Run History (${runs.length})`, Clock],
          ['suites', `Test Suites (${suites.length})`, Layers],
          ['scoring', 'Scoring Profiles', Sliders]
        ].map(([id, label, Icon]) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            className={activeTab === id ? 'btn-dark-pill' : 'btn-white-pill'}
            style={{ fontSize: '0.82rem', padding: '0.55rem 1.15rem' }}
          >
            <Icon size={15} /> {label}
          </button>
        ))}
      </div>

      {/* ======================================================
       * TAB 1: RUN BENCHMARK & LIVE EXECUTION MONITOR
       * ====================================================== */}
      {activeTab === 'runner' && (
        <div className="grid-split-main">
          <form onSubmit={handleStartRun} className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
            <h3 style={{ fontSize: '1.05rem', fontWeight: 700, margin: 0 }}>Configure New Benchmark Run</h3>

            <div className="grid-2col">
              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700, display: 'block', marginBottom: '0.25rem' }}>Run Name</label>
                <input className="input-field" placeholder="e.g. Qwen2.5 3B vs 7B Accuracy Check" value={runName} onChange={(e) => setRunName(e.target.value)} />
              </div>
              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700, display: 'block', marginBottom: '0.25rem' }}>Scoring Profile</label>
                <select className="input-field" value={selectedProfileId} onChange={(e) => setSelectedProfileId(e.target.value)}>
                  {profiles.map((p) => (
                    <option key={p._id} value={p._id}>{p.name} (v{p.version})</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Dynamic Model Selection */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.45rem' }}>
                <label style={{ fontSize: '0.8rem', fontWeight: 700 }}>
                  1. Select Discovered Models ({selectedModelKeys.length}/{availableModels.length})
                </label>
                <div style={{ display: 'flex', gap: '0.4rem' }}>
                  <button
                    type="button"
                    onClick={() => setSelectedModelKeys(availableModels.filter((m) => m.available).map((m) => m.modelKey))}
                    className="btn-white-pill"
                    style={{ padding: '0.2rem 0.6rem', fontSize: '0.72rem' }}
                  >
                    Select Available
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedModelKeys([])}
                    className="btn-white-pill"
                    style={{ padding: '0.2rem 0.6rem', fontSize: '0.72rem' }}
                  >
                    Clear
                  </button>
                </div>
              </div>

              {availableModels.length === 0 ? (
                <div style={{ padding: '1rem', borderRadius: '10px', background: '#fffbeb', color: '#92400e', fontSize: '0.8rem' }}>
                  No chat models discovered. Start Ollama or connect a provider under <strong>Providers</strong>.
                </div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 200px), 1fr))', gap: '0.5rem', maxHeight: '210px', overflowY: 'auto' }}>
                  {availableModels.map((m) => {
                    const checked = selectedModelKeys.includes(m.modelKey);
                    return (
                      <label
                        key={m.modelKey}
                        style={{
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: '0.5rem',
                          padding: '0.6rem',
                          borderRadius: '10px',
                          border: `1.5px solid ${checked ? 'var(--accent-indigo)' : 'var(--border-light)'}`,
                          background: checked ? 'var(--accent-soft-blue)' : '#fff',
                          cursor: m.available ? 'pointer' : 'not-allowed',
                          opacity: m.available ? 1 : 0.55
                        }}
                      >
                        <input
                          type="checkbox"
                          disabled={!m.available}
                          checked={checked}
                          onChange={() => toggleModelSelection(m.modelKey)}
                          style={{ marginTop: '3px' }}
                        />
                        <div style={{ fontSize: '0.78rem' }}>
                          <div style={{ fontWeight: 700, color: 'var(--text-heading)' }}>{m.modelId}</div>
                          <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                            {m.providerName} · {m.isLocal ? 'Local' : 'Remote'}
                            {m.contextWindow ? ` · ${m.contextWindow} ctx` : ''}
                          </div>
                        </div>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Suite Selection */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.45rem' }}>
                <label style={{ fontSize: '0.8rem', fontWeight: 700 }}>
                  2. Select Benchmark Suites ({selectedSuiteIds.length}/{suites.length})
                </label>
                <div style={{ display: 'flex', gap: '0.4rem' }}>
                  <button
                    type="button"
                    onClick={() => setSelectedSuiteIds(suites.filter((s) => s.enabled).map((s) => s._id))}
                    className="btn-white-pill"
                    style={{ padding: '0.2rem 0.6rem', fontSize: '0.72rem' }}
                  >
                    Select All
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedSuiteIds([])}
                    className="btn-white-pill"
                    style={{ padding: '0.2rem 0.6rem', fontSize: '0.72rem' }}
                  >
                    Clear
                  </button>
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 200px), 1fr))', gap: '0.5rem', maxHeight: '200px', overflowY: 'auto' }}>
                {suites.filter((s) => s.enabled).map((s) => {
                  const checked = selectedSuiteIds.includes(s._id);
                  return (
                    <label
                      key={s._id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem',
                        padding: '0.55rem 0.7rem',
                        borderRadius: '10px',
                        border: `1.5px solid ${checked ? 'var(--accent-indigo)' : 'var(--border-light)'}`,
                        background: checked ? 'var(--accent-soft-blue)' : '#fff',
                        cursor: 'pointer',
                        fontSize: '0.78rem'
                      }}
                    >
                      <input type="checkbox" checked={checked} onChange={() => toggleSuiteSelection(s._id)} />
                      <div>
                        <div style={{ fontWeight: 600 }}>{s.name}</div>
                        <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{s.testCount} tests · {s.category}</div>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Execution Config */}
            <div className="grid-3col">
              <div>
                <label style={{ fontSize: '0.72rem', fontWeight: 700, display: 'block' }}>Repetitions</label>
                <input type="number" min="1" max="5" className="input-field" value={execCfg.repetitions} onChange={(e) => setExecCfg({ ...execCfg, repetitions: e.target.value })} />
              </div>
              <div>
                <label style={{ fontSize: '0.72rem', fontWeight: 700, display: 'block' }}>Temperature</label>
                <input type="number" min="0" max="2" step="0.1" className="input-field" value={execCfg.temperature} onChange={(e) => setExecCfg({ ...execCfg, temperature: e.target.value })} />
              </div>
              <div>
                <label style={{ fontSize: '0.72rem', fontWeight: 700, display: 'block' }}>Max Tokens</label>
                <input type="number" min="64" max="8192" className="input-field" value={execCfg.maxTokens} onChange={(e) => setExecCfg({ ...execCfg, maxTokens: e.target.value })} />
              </div>
              <div>
                <label style={{ fontSize: '0.72rem', fontWeight: 700, display: 'block' }}>Concurrency</label>
                <input type="number" min="1" max="8" className="input-field" value={execCfg.maxConcurrency} onChange={(e) => setExecCfg({ ...execCfg, maxConcurrency: e.target.value })} />
              </div>
              <div>
                <label style={{ fontSize: '0.72rem', fontWeight: 700, display: 'block' }}>Timeout (ms)</label>
                <input type="number" min="5000" step="5000" className="input-field" value={execCfg.timeoutMs} onChange={(e) => setExecCfg({ ...execCfg, timeoutMs: e.target.value })} />
              </div>
              <div>
                <label style={{ fontSize: '0.72rem', fontWeight: 700, display: 'block' }}>Retries</label>
                <input type="number" min="0" max="3" className="input-field" value={execCfg.retryCount} onChange={(e) => setExecCfg({ ...execCfg, retryCount: e.target.value })} />
              </div>
            </div>

            {/* Optional LLM-as-Judge & Embeddings */}
            <div style={{ padding: '0.75rem', background: 'var(--bg-card-subtle)', borderRadius: '12px', fontSize: '0.8rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 700, cursor: 'pointer' }}>
                <input type="checkbox" checked={execCfg.useJudge} onChange={(e) => setExecCfg({ ...execCfg, useJudge: e.target.checked })} />
                Enable Optional LLM-as-Judge Evaluation (Structured JSON Rubric)
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 600, cursor: 'pointer', fontSize: '0.76rem' }}>
                <input type="checkbox" checked={execCfg.useEmbeddings} onChange={(e) => setExecCfg({ ...execCfg, useEmbeddings: e.target.checked })} />
                Use Ollama Embeddings for Semantic Duplication &amp; Similarity (falls back cleanly if unavailable)
              </label>
              {execCfg.useJudge && (
                <div className="grid-2col" style={{ marginTop: '0.25rem', alignItems: 'center' }}>
                  <select className="input-field" value={execCfg.judgeModelKey} onChange={(e) => setExecCfg({ ...execCfg, judgeModelKey: e.target.value })}>
                    <option value="">Select Judge Model...</option>
                    {availableModels.filter((m) => m.available).map((m) => (
                      <option key={m.modelKey} value={m.modelKey}>{m.modelId} ({m.providerName})</option>
                    ))}
                  </select>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.74rem' }}>
                    <input type="checkbox" checked={execCfg.allowSelfJudge} onChange={(e) => setExecCfg({ ...execCfg, allowSelfJudge: e.target.checked })} />
                    Allow self-judging
                  </label>
                </div>
              )}
            </div>

            <button type="submit" className="btn-gradient-pill" style={{ justifyContent: 'center', padding: '0.8rem' }}>
              <Play size={16} /> Execute Asynchronous Benchmark Run
            </button>
          </form>

          {/* Right: Live Execution Monitor */}
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 700, margin: 0 }}>Live Execution Monitor</h3>
              {progressData && (
                <span className={progressData.status === 'completed' ? 'badge-mint' : progressData.status === 'failed' || progressData.status === 'cancelled' ? 'badge-coral' : 'badge-indigo'}>
                  {progressData.status}
                </span>
              )}
            </div>

            {!progressData ? (
              <div style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                Launch a benchmark run on the left (or click any historical run) to monitor real-time test progress, active models, ETA, and logs.
              </div>
            ) : (
              <>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                    <span>{progressData.name}</span>
                    <span>{progressData.progressPct}% ({progressData.doneCount}/{progressData.totalTests})</span>
                  </div>
                  <div style={{ height: '10px', background: '#e5e7eb', borderRadius: '99px', overflow: 'hidden' }}>
                    <div style={{ width: `${progressData.progressPct}%`, height: '100%', background: 'var(--accent-gradient)', transition: 'width 0.3s ease' }} />
                  </div>
                </div>

                <div className="grid-4col" style={{ fontSize: '0.76rem', textAlign: 'center' }}>
                  <div style={{ background: '#ecfdf5', padding: '0.5rem', borderRadius: '8px' }}>
                    <div style={{ color: '#065f46' }}>Completed</div>
                    <strong>{progressData.completedTests}</strong>
                  </div>
                  <div style={{ background: '#fef2f2', padding: '0.5rem', borderRadius: '8px' }}>
                    <div style={{ color: '#991b1b' }}>Failed</div>
                    <strong>{progressData.failedTests}</strong>
                  </div>
                  <div style={{ background: '#f8fafc', padding: '0.5rem', borderRadius: '8px' }}>
                    <div style={{ color: 'var(--text-muted)' }}>Remaining</div>
                    <strong>{progressData.remainingTests}</strong>
                  </div>
                  <div style={{ background: '#eff6ff', padding: '0.5rem', borderRadius: '8px' }}>
                    <div style={{ color: '#1d4ed8' }}>ETA</div>
                    <strong>{progressData.etaSeconds !== null ? `${progressData.etaSeconds}s` : '—'}</strong>
                  </div>
                </div>

                {progressData.currentModel && (
                  <div style={{ fontSize: '0.78rem', background: 'var(--bg-card-subtle)', padding: '0.65rem 0.85rem', borderRadius: '10px' }}>
                    <div><strong>Model:</strong> {progressData.currentModel}</div>
                    <div><strong>Test:</strong> {progressData.currentTest}</div>
                  </div>
                )}

                {['running', 'paused', 'queued'].includes(progressData.status) && (
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    {progressData.status === 'paused' ? (
                      <button onClick={() => api.benchmarks.resumeRun(monitoredRunId)} className="btn-dark-pill" style={{ padding: '0.45rem 0.9rem', fontSize: '0.78rem' }}>
                        <Play size={13} /> Resume
                      </button>
                    ) : (
                      <button onClick={() => api.benchmarks.pauseRun(monitoredRunId)} className="btn-white-pill" style={{ padding: '0.45rem 0.9rem', fontSize: '0.78rem' }}>
                        <Pause size={13} /> Pause
                      </button>
                    )}
                    <button onClick={() => api.benchmarks.cancelRun(monitoredRunId)} className="btn-white-pill" style={{ padding: '0.45rem 0.9rem', fontSize: '0.78rem', color: 'var(--color-coral)' }}>
                      <Square size={13} /> Cancel Run
                    </button>
                  </div>
                )}

                <div>
                  <div style={{ fontSize: '0.75rem', fontWeight: 700, marginBottom: '0.35rem', color: 'var(--text-secondary)' }}>Execution Logs</div>
                  <div className="code-box" style={{ maxHeight: '220px', overflowY: 'auto', fontSize: '0.72rem', lineHeight: 1.5 }}>
                    {(progressData.logs || []).length === 0 ? '// Waiting for worker logs...' : (progressData.logs || []).map((l, i) => (
                      <div key={i} style={{ color: l.level === 'error' ? '#fca5a5' : l.level === 'warn' ? '#fcd34d' : '#e2e8f0' }}>
                        [{new Date(l.timestamp).toLocaleTimeString()}] [{l.level.toUpperCase()}] {l.message}
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* ======================================================
       * TAB 2: SORTABLE MODEL LEADERBOARD
       * ====================================================== */}
      {activeTab === 'leaderboard' && (
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
            <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
              {[
                ['best_balanced', 'Best Balanced'],
                ['best_quality', 'Best Quality'],
                ['fastest', 'Fastest'],
                ['lowest_cost', 'Lowest Cost'],
                ['best_coding', 'Best Coding'],
                ['best_enterprise', 'Best Enterprise'],
                ['best_local', 'Best Local']
              ].map(([pId, pLabel]) => (
                <button
                  key={pId}
                  onClick={() => {
                    setRankingProfile(pId);
                    refreshLeaderboard(pId, lbFilter);
                  }}
                  className={rankingProfile === pId ? 'btn-gradient-pill' : 'btn-white-pill'}
                  style={{ padding: '0.35rem 0.85rem', fontSize: '0.76rem' }}
                >
                  {pLabel}
                </button>
              ))}
            </div>

            <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', alignItems: 'center' }}>
              <input
                className="input-field"
                style={{ width: '150px', padding: '0.4rem 0.6rem', fontSize: '0.76rem' }}
                placeholder="Search model..."
                value={lbFilter.model}
                onChange={(e) => {
                  const next = { ...lbFilter, model: e.target.value };
                  setLbFilter(next);
                  refreshLeaderboard(rankingProfile, next);
                }}
              />
              <select
                className="input-field"
                style={{ width: '130px', padding: '0.4rem 0.6rem', fontSize: '0.76rem' }}
                value={lbFilter.provider}
                onChange={(e) => {
                  const next = { ...lbFilter, provider: e.target.value };
                  setLbFilter(next);
                  refreshLeaderboard(rankingProfile, next);
                }}
              >
                <option value="">All Providers</option>
                <option value="ollama">Ollama</option>
                <option value="openai-compatible">OpenAI-Compat</option>
                <option value="fastapi">FastAPI</option>
              </select>
              <select
                className="input-field"
                style={{ width: '125px', padding: '0.4rem 0.6rem', fontSize: '0.76rem' }}
                value={lbFilter.modelSize}
                onChange={(e) => {
                  const next = { ...lbFilter, modelSize: e.target.value };
                  setLbFilter(next);
                  refreshLeaderboard(rankingProfile, next);
                }}
              >
                <option value="">All Sizes</option>
                <option value="small">Small (&le;4B)</option>
                <option value="medium">Medium (5–14B)</option>
                <option value="large">Large (&gt;14B)</option>
              </select>
              <select
                className="input-field"
                style={{ width: '130px', padding: '0.4rem 0.6rem', fontSize: '0.76rem' }}
                value={lbFilter.isLocal}
                onChange={(e) => {
                  const next = { ...lbFilter, isLocal: e.target.value };
                  setLbFilter(next);
                  refreshLeaderboard(rankingProfile, next);
                }}
              >
                <option value="">Local &amp; Remote</option>
                <option value="true">Local Only</option>
                <option value="false">Remote Only</option>
              </select>
              <select
                className="input-field"
                style={{ width: '155px', padding: '0.4rem 0.6rem', fontSize: '0.76rem' }}
                value={lbFilter.category}
                onChange={(e) => {
                  const next = { ...lbFilter, category: e.target.value };
                  setLbFilter(next);
                  refreshLeaderboard(rankingProfile, next);
                }}
              >
                <option value="">All Categories</option>
                <option value="instruction_following">Instruction Following</option>
                <option value="accuracy">Accuracy</option>
                <option value="hallucination">Hallucination</option>
                <option value="repetition">Repetition</option>
                <option value="coding">Coding</option>
                <option value="structured_output">Structured Output</option>
                <option value="reasoning">Reasoning</option>
                <option value="long_context">Long Context</option>
                <option value="enterprise_workflow">Enterprise Workflow</option>
                <option value="tool_calling">Tool Calling</option>
                <option value="safety">Safety</option>
                <option value="multilingual">Multilingual</option>
              </select>
              <select
                className="input-field"
                style={{ width: '155px', padding: '0.4rem 0.6rem', fontSize: '0.76rem' }}
                value={lbFilter.runId}
                onChange={(e) => {
                  const next = { ...lbFilter, runId: e.target.value };
                  setLbFilter(next);
                  refreshLeaderboard(rankingProfile, next);
                }}
              >
                <option value="">All Runs</option>
                {runs.map((r) => (
                  <option key={r._id} value={r._id}>{r.name}</option>
                ))}
              </select>
              <input
                type="date"
                title="From date"
                className="input-field"
                style={{ width: '130px', padding: '0.35rem 0.5rem', fontSize: '0.74rem' }}
                value={lbFilter.dateFrom}
                onChange={(e) => {
                  const next = { ...lbFilter, dateFrom: e.target.value };
                  setLbFilter(next);
                  refreshLeaderboard(rankingProfile, next);
                }}
              />
              <input
                type="date"
                title="To date"
                className="input-field"
                style={{ width: '130px', padding: '0.35rem 0.5rem', fontSize: '0.74rem' }}
                value={lbFilter.dateTo}
                onChange={(e) => {
                  const next = { ...lbFilter, dateTo: e.target.value };
                  setLbFilter(next);
                  refreshLeaderboard(rankingProfile, next);
                }}
              />
              {Object.values(lbFilter).some(Boolean) && (
                <button
                  type="button"
                  onClick={() => {
                    const cleared = { provider: '', model: '', modelSize: '', category: '', isLocal: '', runId: '', dateFrom: '', dateTo: '' };
                    setLbFilter(cleared);
                    refreshLeaderboard(rankingProfile, cleared);
                  }}
                  className="btn-white-pill"
                  style={{ padding: '0.35rem 0.75rem', fontSize: '0.74rem', color: 'var(--color-coral)' }}
                >
                  Clear Filters
                </button>
              )}
            </div>
          </div>

          {sortedLeaderboard.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2.5rem', color: 'var(--text-muted)' }}>
              No models benchmarked yet for this filter. Launch a benchmark run to populate the leaderboard.
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th onClick={() => handleSort('rank')} style={{ cursor: 'pointer' }}>Rank</th>
                    <th>Model / Provider</th>
                    <th onClick={() => handleSort('qualityScore')} style={{ cursor: 'pointer' }}>Quality</th>
                    <th onClick={() => handleSort('instructionFollowing')} style={{ cursor: 'pointer' }}>Instr.</th>
                    <th onClick={() => handleSort('accuracy')} style={{ cursor: 'pointer' }}>Acc.</th>
                    <th onClick={() => handleSort('hallucination')} style={{ cursor: 'pointer' }}>Halluc.</th>
                    <th onClick={() => handleSort('repetition')} style={{ cursor: 'pointer' }}>Rep.</th>
                    <th>Relev.</th>
                    <th>JSON</th>
                    <th onClick={() => handleSort('avgLatencyMs')} style={{ cursor: 'pointer' }}>Latency</th>
                    <th onClick={() => handleSort('avgTokensPerSec')} style={{ cursor: 'pointer' }}>Tok/s</th>
                    <th>Cost</th>
                    <th onClick={() => handleSort('reliabilityScore')} style={{ cursor: 'pointer' }}>Reliab.</th>
                    <th>Coverage</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {sortedLeaderboard.map((m) => (
                    <tr key={m.modelKey}>
                      <td><span className="badge-indigo">#{m.rank}</span></td>
                      <td>
                        <div style={{ fontWeight: 700, color: 'var(--text-heading)' }}>{m.modelId}</div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                          {m.providerName} · {m.isLocal ? 'Local' : 'Remote'}
                        </div>
                      </td>
                      <td>
                        <strong>{m.qualityScore ?? '—'}</strong>
                        {m.qualityStdDev !== null && m.qualityStdDev !== undefined && (
                          <div style={{ fontSize: '0.66rem', color: 'var(--text-muted)' }}>±{m.qualityStdDev} SD</div>
                        )}
                      </td>
                      <td>{m.scores?.instructionFollowing ?? '—'}</td>
                      <td>{m.scores?.accuracy ?? '—'}</td>
                      <td>{m.scores?.hallucination ?? '—'}</td>
                      <td>{m.scores?.repetition ?? '—'}</td>
                      <td>{m.scores?.relevance ?? '—'}</td>
                      <td>{m.scores?.structuredOutput ?? '—'}</td>
                      <td>
                        {m.avgLatencyMs}ms
                        {m.avgTtftMs ? <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>TTFT {m.avgTtftMs}ms</div> : null}
                      </td>
                      <td>{m.avgTokensPerSec}</td>
                      <td>{m.totalCost !== null ? `$${m.totalCost}` : 'N/A'}</td>
                      <td><span className={m.reliabilityScore >= 90 ? 'badge-mint' : 'badge-amber'}>{m.reliabilityScore}%</span></td>
                      <td>
                        <span style={{ fontSize: '0.75rem', fontWeight: 600 }}>{m.completedTests}/{m.totalTests}</span>
                        <div style={{ fontSize: '0.66rem', color: 'var(--text-muted)' }}>{m.qualityCoverage}% wt</div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '0.3rem', flexWrap: 'wrap' }}>
                          <button
                            onClick={() => onInspectModel && onInspectModel(m.modelKey)}
                            className="btn-white-pill"
                            style={{ padding: '0.25rem 0.55rem', fontSize: '0.7rem' }}
                          >
                            <Eye size={11} /> Details
                          </button>
                          <button
                            onClick={() => {
                              if (!compareKeys.includes(m.modelKey)) setCompareKeys([...compareKeys, m.modelKey].slice(0, 10));
                              setActiveTab('compare');
                            }}
                            className="btn-white-pill"
                            style={{ padding: '0.25rem 0.55rem', fontSize: '0.7rem' }}
                          >
                            Compare
                          </button>
                          <button
                            onClick={() => {
                              setSelectedModelKeys([m.modelKey]);
                              setActiveTab('runner');
                            }}
                            className="btn-white-pill"
                            style={{ padding: '0.25rem 0.55rem', fontSize: '0.7rem' }}
                            title="Run a new benchmark for this model"
                          >
                            Re-run
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ======================================================
       * TAB 3: SIDE-BY-SIDE MODEL COMPARISON (2–10 MODELS)
       * ====================================================== */}
      {activeTab === 'compare' && (
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
            <div>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 700, margin: 0 }}>Side-by-Side Model Comparison (2–10 Models)</h3>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', margin: '0.15rem 0 0' }}>
                Select evaluated models below to compare Quality, Speed, Cost, Reliability, and Task Category scores.
              </p>
            </div>
            <button onClick={handleRunCompare} className="btn-dark-pill" style={{ fontSize: '0.8rem' }}>Compare Selected ({compareKeys.length})</button>
          </div>

          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            {leaderboard.map((m) => {
              const selected = compareKeys.includes(m.modelKey);
              return (
                <button
                  key={m.modelKey}
                  onClick={() =>
                    setCompareKeys((prev) =>
                      prev.includes(m.modelKey) ? prev.filter((k) => k !== m.modelKey) : [...prev, m.modelKey].slice(0, 10)
                    )
                  }
                  className={selected ? 'btn-gradient-pill' : 'btn-white-pill'}
                  style={{ padding: '0.35rem 0.85rem', fontSize: '0.76rem' }}
                >
                  {m.modelId} ({m.providerName})
                </button>
              );
            })}
          </div>

          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
            {[
              ['quality', 'Quality Metrics'],
              ['speed', 'Speed & Throughput'],
              ['cost', 'Cost & Tokens'],
              ['reliability', 'Reliability & Repetition'],
              ['categories', 'Task Categories']
            ].map(([secId, label]) => (
              <button
                key={secId}
                onClick={() => setCompareSection(secId)}
                className={compareSection === secId ? 'btn-dark-pill' : 'btn-white-pill'}
                style={{ padding: '0.3rem 0.8rem', fontSize: '0.74rem' }}
              >
                {label}
              </button>
            ))}
          </div>

          {comparabilityNotes.length > 0 && (
            <div style={{ padding: '0.75rem 1rem', borderRadius: '10px', background: '#fffbeb', border: '1px solid #fde68a', color: '#92400e', fontSize: '0.78rem' }}>
              <strong>Fair Comparison Notes:</strong>
              <ul style={{ margin: '0.25rem 0 0 1.2rem' }}>
                {comparabilityNotes.map((note, idx) => (
                  <li key={idx}>{note}</li>
                ))}
              </ul>
            </div>
          )}

          {compareResults.length < 2 ? (
            <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
              Select at least 2 evaluated models above and click <strong>Compare Selected</strong>.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              {/* Visual Bar Chart */}
              {compareSection !== 'categories' ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem', background: 'var(--bg-card-subtle)', padding: '1rem', borderRadius: '14px' }}>
                  {compareResults.map((c) => {
                    const metricVal =
                      compareSection === 'quality'
                        ? c.qualityScore ?? 0
                        : compareSection === 'speed'
                          ? c.performanceScore ?? 0
                          : compareSection === 'cost'
                            ? c.costEfficiencyScore ?? 0
                            : c.reliabilityScore ?? 0;
                    return (
                      <div key={c.modelKey}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.25rem' }}>
                          <span>{c.modelId} ({c.providerName})</span>
                          <span>
                            {metricVal} / 100
                            {compareSection === 'quality' && c.qualityStdDev !== null && c.qualityStdDev !== undefined && ` · ±${c.qualityStdDev} SD`}
                            {compareSection === 'speed' && ` · ${c.avgLatencyMs}ms (${c.avgTokensPerSec} tok/s)`}
                            {compareSection === 'cost' && ` · ${c.totalCost !== null ? `$${c.totalCost}` : 'N/A'} (${(c.totalTokens || 0).toLocaleString()} tok)`}
                          </span>
                        </div>
                        <div style={{ height: '12px', background: '#e5e7eb', borderRadius: '99px', overflow: 'hidden' }}>
                          <div style={{ width: `${Math.min(100, metricVal)}%`, height: '100%', background: 'var(--accent-gradient)' }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div style={{ overflowX: 'auto' }}>
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Category</th>
                        {compareResults.map((c) => (
                          <th key={c.modelKey}>{c.modelId}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {[...new Set(compareResults.flatMap((c) => Object.keys(c.categoryBreakdown || {})))].map((catKey) => (
                        <tr key={catKey}>
                          <td style={{ fontWeight: 700 }}>{catKey}</td>
                          {compareResults.map((c) => {
                            const stats = c.categoryBreakdown?.[catKey];
                            return (
                              <td key={c.modelKey}>
                                {stats ? (
                                  <div>
                                    <strong>{stats.avgScore ?? '—'}</strong>{' '}
                                    <span className={stats.passRate >= 75 ? 'badge-mint' : 'badge-amber'} style={{ fontSize: '0.68rem' }}>
                                      {stats.passRate}%
                                    </span>
                                  </div>
                                ) : (
                                  'N/A'
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Comparison Matrix Table */}
              <div style={{ overflowX: 'auto' }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Model</th>
                      <th>Quality</th>
                      <th>Instr.</th>
                      <th>Accuracy</th>
                      <th>Halluc.</th>
                      <th>Repetition</th>
                      <th>Coding</th>
                      <th>Avg Latency</th>
                      <th>P95 Latency</th>
                      <th>Tok/s</th>
                      <th>Cost</th>
                      <th>Pass Rate</th>
                    </tr>
                  </thead>
                  <tbody>
                    {compareResults.map((c) => (
                      <tr key={c.modelKey}>
                        <td style={{ fontWeight: 700 }}>{c.modelId}</td>
                        <td><span className="badge-indigo">{c.qualityScore ?? '—'}</span></td>
                        <td>{c.scores?.instructionFollowing ?? '—'}</td>
                        <td>{c.scores?.accuracy ?? '—'}</td>
                        <td>{c.scores?.hallucination ?? '—'}</td>
                        <td>{c.scores?.repetition ?? '—'}</td>
                        <td>{c.scores?.coding ?? '—'}</td>
                        <td>{c.avgLatencyMs}ms</td>
                        <td>{c.p95LatencyMs}ms</td>
                        <td>{c.avgTokensPerSec}</td>
                        <td>{c.totalCost !== null ? `$${c.totalCost}` : 'N/A'}</td>
                        <td><span className="badge-mint">{c.passRate}%</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ======================================================
       * TAB 4: BENCHMARK HISTORY & EXPORTS
       * ====================================================== */}
      {activeTab === 'history' && (
        <div className="card">
          <h3 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '1rem' }}>Benchmark Run History</h3>
          {runs.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>No benchmark runs created yet.</div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Run Name</th>
                    <th>Models</th>
                    <th>Progress</th>
                    <th>Success Rate</th>
                    <th>Avg Quality</th>
                    <th>Status</th>
                    <th>Duration</th>
                    <th>Cost</th>
                    <th>Date</th>
                    <th>Actions & Exports</th>
                  </tr>
                </thead>
                <tbody>
                  {runs.map((r, idx) => {
                    const prevRun = runs.slice(idx + 1).find((pr) => pr.status === 'completed');
                    return (
                    <tr key={r._id}>
                      <td style={{ fontWeight: 700 }}>{r.name}</td>
                      <td style={{ fontSize: '0.76rem' }}>{(r.selectedModels || []).map((m) => m.modelId).join(', ')}</td>
                      <td>{r.completedTests}/{r.totalTests} ({r.failedTests} fail)</td>
                      <td><span className={(r.successRate ?? 0) >= 80 ? 'badge-mint' : 'badge-amber'}>{r.successRate ?? 0}%</span></td>
                      <td><strong>{r.avgQualityScore ?? '—'}</strong></td>
                      <td><span className={r.status === 'completed' ? 'badge-mint' : r.status === 'failed' ? 'badge-coral' : 'badge-indigo'}>{r.status}</span></td>
                      <td>{Math.round((r.durationMs || 0) / 1000)}s</td>
                      <td>${(r.totalCost || 0).toFixed(4)}</td>
                      <td style={{ fontSize: '0.75rem' }}>{new Date(r.createdAt).toLocaleString()}</td>
                      <td>
                        <div style={{ display: 'flex', gap: '0.3rem', flexWrap: 'wrap' }}>
                          <button
                            onClick={() => openRunInspector(r)}
                            className="btn-white-pill"
                            style={{ padding: '0.25rem 0.55rem', fontSize: '0.7rem' }}
                          >
                            Results
                          </button>
                          <button
                            onClick={() => {
                              setMonitoredRunId(r._id);
                              setActiveTab('runner');
                            }}
                            className="btn-white-pill"
                            style={{ padding: '0.25rem 0.55rem', fontSize: '0.7rem' }}
                          >
                            Monitor
                          </button>
                          {prevRun && (
                            <button
                              onClick={() => setRunDiffData({ currentRun: r, previousRun: prevRun })}
                              className="btn-white-pill"
                              style={{ padding: '0.25rem 0.55rem', fontSize: '0.7rem' }}
                            >
                              Diff Prev
                            </button>
                          )}
                          {(r.failedTests > 0 || r.cancelledTests > 0) && r.status !== 'running' && (
                            <button
                              onClick={async () => {
                                const res = await api.benchmarks.retryRun(r._id);
                                if (res.success) {
                                  setMonitoredRunId(r._id);
                                  setActiveTab('runner');
                                  loadAll(false);
                                }
                              }}
                              className="btn-white-pill"
                              style={{ padding: '0.25rem 0.55rem', fontSize: '0.7rem' }}
                            >
                              Retry Failed
                            </button>
                          )}
                          <button onClick={() => handleExportDownload(r._id, 'csv')} className="btn-white-pill" style={{ padding: '0.25rem 0.55rem', fontSize: '0.7rem' }}>
                            CSV
                          </button>
                          <button onClick={() => handleExportDownload(r._id, 'json')} className="btn-white-pill" style={{ padding: '0.25rem 0.55rem', fontSize: '0.7rem' }}>
                            JSON
                          </button>
                          <button onClick={() => handleExportDownload(r._id, 'report')} className="btn-white-pill" style={{ padding: '0.25rem 0.55rem', fontSize: '0.7rem' }}>
                            Report
                          </button>
                          <button
                            onClick={async () => {
                              const res = await api.benchmarks.repeatRun(r._id);
                              if (res.success) {
                                setMonitoredRunId(res.run._id);
                                setActiveTab('runner');
                                loadAll(false);
                              }
                            }}
                            className="btn-white-pill"
                            style={{ padding: '0.25rem 0.55rem', fontSize: '0.7rem' }}
                            title="Repeat run"
                          >
                            <RotateCcw size={11} />
                          </button>
                          <button
                            onClick={() => setConfirmDeleteRun(r)}
                            className="btn-white-pill"
                            style={{ padding: '0.25rem 0.5rem', fontSize: '0.7rem', color: 'var(--color-coral)' }}
                          >
                            <Trash2 size={11} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ======================================================
       * TAB 5: TEST SUITES & CASES MANAGEMENT
       * ====================================================== */}
      {activeTab === 'suites' && (
        <BenchmarkSuitesTab
          suites={suites}
          onRefreshSuites={() => loadAll(false)}
          onQuickExecuteSuite={(suiteId) => {
            setSelectedSuiteIds([suiteId]);
            setActiveTab('runner');
          }}
        />
      )}

      {/* ======================================================
       * TAB 6: SCORING PROFILES & WEIGHTS
       * ====================================================== */}
      {activeTab === 'scoring' && editingProfile && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <form onSubmit={handleSaveScoringProfile} className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem', maxWidth: '860px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
              <div>
                <h3 style={{ fontSize: '1.05rem', fontWeight: 700, margin: 0 }}>Scoring Weights & Thresholds</h3>
                <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', margin: '0.15rem 0 0' }}>
                  Configure quality &amp; performance weights with full version history.
                </p>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                <select
                  className="input-field"
                  style={{ width: '240px' }}
                  value={editingProfile._id}
                  onChange={(e) => setEditingProfile(profiles.find((p) => p._id === e.target.value))}
                >
                  {profiles.map((p) => (
                    <option key={p._id} value={p._id}>{p.name} (v{p.version})</option>
                  ))}
                </select>
                <button type="button" onClick={() => setShowCreateProfileModal(true)} className="btn-white-pill" style={{ fontSize: '0.76rem' }}>
                  + Custom Profile
                </button>
              </div>
            </div>

            <div style={{ padding: '0.75rem 1rem', borderRadius: '10px', background: '#eff6ff', color: '#1e40af', fontSize: '0.78rem' }}>
              <strong>Coverage-Aware Formula:</strong> Overall Quality Score is normalized ONLY over metrics applicable to the executed test suites (∑ weight<sub>i</sub> · score<sub>i</sub> / ∑ weight<sub>i</sub>), so models are never penalized with 0 for unevaluated categories. Quality, Performance, Cost Efficiency, and Reliability are tracked separately.
            </div>

            <div>
              <div style={{ fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.5rem' }}>Quality Dimension Weights (%)</div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '0.75rem' }}>
                {Object.entries(editingProfile.qualityWeights || {}).map(([k, val]) => (
                  <div key={k}>
                    <label style={{ fontSize: '0.74rem', fontWeight: 600, display: 'block', marginBottom: '0.2rem' }}>{k} (%)</label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      className="input-field"
                      value={val}
                      onChange={(e) =>
                        setEditingProfile({
                          ...editingProfile,
                          qualityWeights: { ...editingProfile.qualityWeights, [k]: Number(e.target.value) }
                        })
                      }
                    />
                  </div>
                ))}
              </div>
            </div>

            <div>
              <div style={{ fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.5rem' }}>Performance Score Weights &amp; Threshold</div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '0.75rem' }}>
                {Object.entries(editingProfile.performanceWeights || { latency: 35, throughput: 25, tokenEfficiency: 20, costEfficiency: 20 }).map(([k, val]) => (
                  <div key={k}>
                    <label style={{ fontSize: '0.74rem', fontWeight: 600, display: 'block', marginBottom: '0.2rem' }}>{k} (%)</label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      className="input-field"
                      value={val}
                      onChange={(e) =>
                        setEditingProfile({
                          ...editingProfile,
                          performanceWeights: { ...(editingProfile.performanceWeights || {}), [k]: Number(e.target.value) }
                        })
                      }
                    />
                  </div>
                ))}
                <div>
                  <label style={{ fontSize: '0.74rem', fontWeight: 600, display: 'block', marginBottom: '0.2rem' }}>Duplication Threshold (0.5–0.99)</label>
                  <input
                    type="number"
                    min="0.5"
                    max="0.99"
                    step="0.01"
                    className="input-field"
                    value={editingProfile.duplicationThreshold}
                    onChange={(e) => setEditingProfile({ ...editingProfile, duplicationThreshold: e.target.value })}
                  />
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                Current Version: v{editingProfile.version} ({(editingProfile.versionHistory || []).length} archived version(s))
              </span>
              <button type="submit" className="btn-dark-pill">Save Profile Version</button>
            </div>
          </form>

          {(editingProfile.versionHistory || []).length > 0 && (
            <div className="card" style={{ maxWidth: '860px' }}>
              <h4 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: '0.75rem' }}>Profile Version History</h4>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Version</th>
                    <th>Dup Threshold</th>
                    <th>Quality Weights</th>
                    <th>Updated At</th>
                  </tr>
                </thead>
                <tbody>
                  {[...(editingProfile.versionHistory || [])].reverse().map((vh, idx) => (
                    <tr key={idx}>
                      <td><span className="badge-indigo">v{vh.version}</span></td>
                      <td>{vh.duplicationThreshold ?? '0.78'}</td>
                      <td style={{ fontSize: '0.74rem' }}>
                        {Object.entries(vh.qualityWeights || {}).map(([k, w]) => `${k}: ${w}%`).join(' · ')}
                      </td>
                      <td style={{ fontSize: '0.74rem' }}>{vh.updatedAt ? new Date(vh.updatedAt).toLocaleString() : 'Seeded'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Run Results Inspector Modal */}
      {inspectRunData && (
        <div className="modal-overlay" onClick={() => setInspectRunData(null)}>
          <div className="modal-content" style={{ maxWidth: '860px', maxHeight: '88vh', overflowY: 'auto' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ fontSize: '1.15rem', fontWeight: 800, margin: 0 }}>Run Results — {inspectRunData.run.name}</h3>
              <button onClick={() => setInspectRunData(null)} className="btn-white-pill" style={{ padding: '0.3rem 0.8rem', fontSize: '0.76rem' }}>Close</button>
            </div>
            {inspectRunData.loading ? (
              <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>Loading executions...</div>
            ) : (
              <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Code</th>
                    <th>Model</th>
                    <th>Status</th>
                    <th>Quality</th>
                    <th>Assessment</th>
                    <th>Latency</th>
                    <th>Dup / Overlaps</th>
                  </tr>
                </thead>
                <tbody>
                  {inspectRunData.results.map((ex) => (
                    <tr key={ex._id}>
                      <td><strong>{ex.testCode}</strong></td>
                      <td>{ex.modelId}</td>
                      <td>
                        <span className={ex.passed ? 'badge-mint' : 'badge-coral'}>
                          {ex.passed ? 'PASS' : ex.failureType || ex.status}
                        </span>
                      </td>
                      <td>{ex.qualityScore ?? '—'}</td>
                      <td>
                        {ex.diagnosticSummary?.overallAssessment ? (
                          <span className={ex.diagnosticSummary.overallAssessment === 'Strong' ? 'badge-mint' : ex.diagnosticSummary.overallAssessment === 'Moderate' ? 'badge-amber' : 'badge-coral'}>
                            {ex.diagnosticSummary.overallAssessment}
                          </span>
                        ) : '—'}
                      </td>
                      <td>{ex.latencyMs}ms</td>
                      <td>
                        {ex.duplicationReport?.duplicateRate ?? 0}% dup
                        {(ex.duplicationReport?.semanticOverlaps || 0) > 0 && ` / ${ex.duplicationReport.semanticOverlaps} ovlp`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Run Diff Modal */}
      {runDiffData && (
        <div className="modal-overlay" onClick={() => setRunDiffData(null)}>
          <div className="modal-content" style={{ maxWidth: '720px' }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 800, marginBottom: '0.75rem' }}>Compare Run vs Previous Run</h3>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
              Current: <strong>{runDiffData.currentRun.name}</strong> vs Previous: <strong>{runDiffData.previousRun.name}</strong>
            </div>
            <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Metric</th>
                  <th>Previous Run</th>
                  <th>Current Run</th>
                  <th>Delta</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Avg Quality Score</td>
                  <td>{runDiffData.previousRun.avgQualityScore ?? '—'}</td>
                  <td>{runDiffData.currentRun.avgQualityScore ?? '—'}</td>
                  <td>
                    {runDiffData.currentRun.avgQualityScore !== null && runDiffData.previousRun.avgQualityScore !== null
                      ? `${(runDiffData.currentRun.avgQualityScore - runDiffData.previousRun.avgQualityScore).toFixed(1)}`
                      : '—'}
                  </td>
                </tr>
                <tr>
                  <td>Success Rate</td>
                  <td>{runDiffData.previousRun.successRate ?? 0}%</td>
                  <td>{runDiffData.currentRun.successRate ?? 0}%</td>
                  <td>{((runDiffData.currentRun.successRate ?? 0) - (runDiffData.previousRun.successRate ?? 0)).toFixed(1)}%</td>
                </tr>
                <tr>
                  <td>Total Cost</td>
                  <td>${(runDiffData.previousRun.totalCost || 0).toFixed(4)}</td>
                  <td>${(runDiffData.currentRun.totalCost || 0).toFixed(4)}</td>
                  <td>${((runDiffData.currentRun.totalCost || 0) - (runDiffData.previousRun.totalCost || 0)).toFixed(4)}</td>
                </tr>
              </tbody>
            </table>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1rem' }}>
              <button onClick={() => setRunDiffData(null)} className="btn-dark-pill">Close</button>
            </div>
          </div>
        </div>
      )}

      {/* Create Custom Scoring Profile Modal */}
      {showCreateProfileModal && (
        <div className="modal-overlay" onClick={() => setShowCreateProfileModal(false)}>
          <div className="modal-content" style={{ maxWidth: '540px' }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 800, marginBottom: '0.85rem' }}>Create Custom Scoring Profile</h3>
            <form onSubmit={handleCreateCustomProfile} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <input className="input-field" required placeholder="Profile Name * (e.g. SAP Enterprise Strict)" value={newProfileForm.name} onChange={(e) => setNewProfileForm({ ...newProfileForm, name: e.target.value })} />
              <input className="input-field" placeholder="Description" value={newProfileForm.description} onChange={(e) => setNewProfileForm({ ...newProfileForm, description: e.target.value })} />
              <select className="input-field" value={newProfileForm.rankingProfile} onChange={(e) => setNewProfileForm({ ...newProfileForm, rankingProfile: e.target.value })}>
                <option value="custom">Custom Composite</option>
                <option value="best_quality">Best Quality</option>
                <option value="fastest">Fastest</option>
                <option value="lowest_cost">Lowest Cost</option>
                <option value="best_coding">Best Coding</option>
                <option value="best_enterprise">Best Enterprise</option>
                <option value="best_local">Best Local</option>
              </select>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '0.5rem' }}>
                <button type="button" onClick={() => setShowCreateProfileModal(false)} className="btn-white-pill">Cancel</button>
                <button type="submit" className="btn-dark-pill">Create Profile</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirm Delete Run Modal */}
      {confirmDeleteRun && (
        <div className="modal-overlay" onClick={() => setConfirmDeleteRun(null)}>
          <div className="modal-content" style={{ maxWidth: '420px' }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 800, marginBottom: '0.5rem' }}>Delete Benchmark Run</h3>
            <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginBottom: '1.1rem' }}>
              Delete run '{confirmDeleteRun.name}' and all its execution records?
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
              <button onClick={() => setConfirmDeleteRun(null)} className="btn-white-pill">Cancel</button>
              <button
                onClick={async () => {
                  await api.benchmarks.deleteRun(confirmDeleteRun._id);
                  setConfirmDeleteRun(null);
                  loadAll(false);
                }}
                className="btn-dark-pill"
                style={{ background: '#dc2626' }}
              >
                Delete Run
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
