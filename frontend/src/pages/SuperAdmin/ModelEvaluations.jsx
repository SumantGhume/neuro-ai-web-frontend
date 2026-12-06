import React, { useState, useEffect } from 'react';
import {
  CheckCircle,
  XCircle,
  AlertTriangle,
  Copy,
  RefreshCw,
  Edit3,
  Clock,
  Cpu,
  FileText,
  ShieldAlert
} from 'lucide-react';
import { api } from '../../services/api.js';

export default function ModelEvaluations({ initialModelKey = null }) {
  const [leaderboard, setLeaderboard] = useState([]);
  const [selectedModelKey, setSelectedModelKey] = useState(initialModelKey || '');
  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeSection, setActiveSection] = useState('failed'); // 'failed' | 'repetition' | 'samples' | 'history'
  const [failureFilter, setFailureFilter] = useState('');
  const [reviewTarget, setReviewTarget] = useState(null);
  const [reviewForm, setReviewForm] = useState({ overrideScore: 80, passed: true, notes: '' });
  const [feedback, setFeedback] = useState(null);

  const loadLeaderboard = async () => {
    try {
      const res = await api.benchmarks.getLeaderboard({ profile: 'best_balanced' });
      if (res.success && res.leaderboard?.length > 0) {
        setLeaderboard(res.leaderboard);
        if (!selectedModelKey) {
          setSelectedModelKey(res.leaderboard[0].modelKey);
        }
      } else {
        setLoading(false);
      }
    } catch {
      setLoading(false);
    }
  };

  const loadModelDetails = async (key) => {
    if (!key) return;
    try {
      setLoading(true);
      const res = await api.benchmarks.getModelDetails(key);
      if (res.success) {
        setDetails(res);
      }
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLeaderboard();
  }, []);

  useEffect(() => {
    if (initialModelKey) {
      setSelectedModelKey(initialModelKey);
    }
  }, [initialModelKey]);

  useEffect(() => {
    if (selectedModelKey) {
      loadModelDetails(selectedModelKey);
    }
  }, [selectedModelKey]);

  const openManualReview = (ex) => {
    setReviewTarget(ex);
    setReviewForm({
      overrideScore: ex.qualityScore ?? 80,
      passed: Boolean(ex.passed),
      notes: ex.manualReview?.notes || ''
    });
  };

  const submitManualReview = async (e) => {
    e.preventDefault();
    if (!reviewTarget) return;
    try {
      await api.benchmarks.overrideReview(reviewTarget._id, {
        overrideScore: Number(reviewForm.overrideScore),
        passed: Boolean(reviewForm.passed),
        notes: reviewForm.notes
      });
      setReviewTarget(null);
      setFeedback({ type: 'success', text: 'Manual review saved and run summaries updated.' });
      await loadModelDetails(selectedModelKey);
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    }
  };

  const m = details?.model;
  const failedList = (details?.failedTests || []).filter(
    (f) => !failureFilter || f.failureType === failureFilter
  );
  const failureTypes = [...new Set((details?.failedTests || []).map((f) => f.failureType).filter(Boolean))];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">
            Model Evaluations &amp; Diagnostics
          </h1>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', margin: '0.25rem 0 0' }}>
            Category breakdowns, repetition findings, failed test root-cause inspector, and manual human review overrides.
          </p>
        </div>

        <div className="filter-row" style={{ flex: '0 1 auto' }}>
          <select
            className="input-field"
            style={{ minWidth: '210px', maxWidth: '300px', fontWeight: 600 }}
            value={selectedModelKey}
            onChange={(e) => setSelectedModelKey(e.target.value)}
          >
            {leaderboard.length === 0 && <option value="">No evaluated models yet</option>}
            {leaderboard.map((item) => (
              <option key={item.modelKey} value={item.modelKey}>
                {item.modelId} ({item.providerName})
              </option>
            ))}
          </select>
          <button onClick={() => loadModelDetails(selectedModelKey)} className="btn-white-pill" aria-label="Refresh evaluation details">
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {feedback && (
        <div
          style={{
            padding: '0.85rem 1.2rem',
            borderRadius: '12px',
            background: feedback.type === 'success' ? '#ecfdf5' : '#fef2f2',
            color: feedback.type === 'success' ? '#065f46' : '#991b1b',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '0.5rem',
            fontSize: '0.85rem'
          }}
        >
          <span>{feedback.text}</span>
          <button type="button" onClick={() => setFeedback(null)} style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', fontWeight: 700 }}>✕</button>
        </div>
      )}

      {!m ? (
        <div className="card" style={{ textAlign: 'center', padding: '3rem 1.5rem', color: 'var(--text-muted)' }}>
          <Cpu size={32} style={{ margin: '0 auto 0.75rem', opacity: 0.5 }} />
          <div style={{ fontWeight: 700, color: 'var(--text-heading)', marginBottom: '0.35rem' }}>
            No Evaluation Data Available Yet
          </div>
          <div>Run a benchmark from <strong>Model Benchmarking</strong> to inspect detailed per-model evaluations, repetition findings, and failed tests.</div>
        </div>
      ) : (
        <>
          {/* Model Identity & Summary KPI Row */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(185px, 1fr))', gap: '1rem' }}>
            <div className="card">
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>QUALITY SCORE</div>
              <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--accent-indigo)' }}>
                {m.qualityScore ?? '—'}
              </div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
                Coverage: {m.qualityCoverage}%{m.qualityStdDev !== null && m.qualityStdDev !== undefined ? ` · SD ±${m.qualityStdDev}` : ''}
              </div>
            </div>
            <div className="card">
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>PASS / RELIABILITY</div>
              <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--color-mint)' }}>
                {m.passRate}%
              </div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
                {m.passedTests}/{m.completedTests} passed ({m.reliabilityScore}% uptime)
              </div>
            </div>
            <div className="card">
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>LATENCY / SPEED</div>
              <div style={{ fontSize: '2rem', fontWeight: 800 }}>
                {m.avgLatencyMs}ms
              </div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
                P50 {m.medianLatencyMs ?? '—'}ms · P95 {m.p95LatencyMs ?? '—'}ms{m.p99LatencyMs ? ` · P99 ${m.p99LatencyMs}ms` : ''}
              </div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
                {m.avgTokensPerSec} tok/s {m.avgTtftMs ? `· TTFT ${m.avgTtftMs}ms` : ''}
              </div>
            </div>
            <div className="card">
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>TOKENS & COST</div>
              <div style={{ fontSize: '1.65rem', fontWeight: 800 }}>
                {m.totalCost !== null ? `$${m.totalCost}` : 'N/A'}
              </div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
                {(m.totalTokens || 0).toLocaleString()} tok ({m.promptTokens || 0} in / {m.completionTokens || 0} out)
              </div>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                Source: {m.tokenAccuracyStatus || 'estimated'}
                {m.costPerSuccessfulTest !== null ? ` · $${m.costPerSuccessfulTest}/pass` : ''}
              </div>
            </div>
            <div className="card">
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>DUPLICATION RATE</div>
              <div style={{ fontSize: '2rem', fontWeight: 800, color: m.avgDuplicateRate > 15 ? 'var(--color-coral)' : 'var(--text-heading)' }}>
                {m.avgDuplicateRate}%
              </div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
                Repetition score: {m.scores?.repetition ?? '—'}
              </div>
            </div>
          </div>

          {/* Per-Category Breakdown */}
          {m.categoryBreakdown && Object.keys(m.categoryBreakdown).length > 0 && (
            <div className="card">
              <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '0.85rem' }}>Task Category Breakdown</h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: '0.75rem' }}>
                {Object.entries(m.categoryBreakdown).map(([catKey, stats]) => (
                  <div key={catKey} style={{ padding: '0.75rem', border: '1px solid var(--border-light)', borderRadius: '12px' }}>
                    <div style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--text-heading)' }}>{catKey}</div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.3rem', fontSize: '0.78rem' }}>
                      <span>Avg: <strong>{stats.avgScore ?? '—'}</strong></span>
                      <span className={stats.passRate >= 75 ? 'badge-mint' : 'badge-amber'} style={{ fontSize: '0.68rem' }}>
                        {stats.passed}/{stats.count} ({stats.passRate}%)
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Category-Level Score Matrix */}
          <div className="card">
            <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '1rem' }}>Category & Dimension Scores</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '0.85rem' }}>
              {[
                ['Instruction', m.scores?.instructionFollowing],
                ['Accuracy', m.scores?.accuracy],
                ['Hallucination', m.scores?.hallucination],
                ['Repetition', m.scores?.repetition],
                ['Relevance', m.scores?.relevance],
                ['JSON / Struct', m.scores?.structuredOutput],
                ['Coding', m.scores?.coding],
                ['Safety', m.scores?.safety]
              ].map(([label, val]) => (
                <div key={label} style={{ padding: '0.75rem', background: 'var(--bg-card-subtle)', borderRadius: '12px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', fontWeight: 600 }}>
                    <span>{label}</span>
                    <strong>{val !== null && val !== undefined ? `${val}` : 'N/A'}</strong>
                  </div>
                  <div style={{ height: '6px', background: '#e5e7eb', borderRadius: '99px', marginTop: '0.4rem', overflow: 'hidden' }}>
                    <div
                      style={{
                        width: `${val || 0}%`,
                        height: '100%',
                        background: val >= 80 ? '#10b981' : val >= 60 ? '#6366f1' : '#ef4444'
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Sub-tabs for Diagnostics */}
          <div className="tabs-bar">
            {[
              ['failed', `Failed Test Analysis (${details?.failedTests?.length || 0})`],
              ['passed', `Passed Tests (${details?.passedTests?.length || 0})`],
              ['repetition', `Repetition Findings (${details?.repetitionFindings?.length || 0})`],
              ['samples', `Response Samples (${details?.samples?.length || 0})`],
              ['history', `Run History (${details?.history?.length || 0})`]
            ].map(([id, label]) => (
              <button
                key={id}
                onClick={() => setActiveSection(id)}
                className={activeSection === id ? 'btn-dark-pill' : 'btn-white-pill'}
                style={{ fontSize: '0.8rem', padding: '0.5rem 1.1rem' }}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Passed Tests Tab */}
          {activeSection === 'passed' && (
            <div className="card">
              <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '1rem' }}>Passed Executions</h3>
              {(details?.passedTests || []).length === 0 ? (
                <div style={{ color: 'var(--text-muted)', padding: '1rem 0' }}>No passed tests recorded yet.</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {details.passedTests.map((p) => (
                    <div key={p._id} style={{ padding: '0.85rem', border: '1px solid #a7f3d0', background: '#f0fdf4', borderRadius: '12px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                        <div>
                          <span className="badge-mint">PASS</span>{' '}
                          <strong style={{ marginLeft: '0.4rem' }}>{p.testCode} — {p.testCaseName}</strong>
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginLeft: '0.4rem' }}>({p.category})</span>
                          {p.manualReview?.overridden && <span className="badge-amber" style={{ marginLeft: '0.4rem' }}>Manual Override</span>}
                        </div>
                        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', fontSize: '0.76rem' }}>
                          <strong>Quality: {p.qualityScore ?? '—'}</strong>
                          <span>{p.latencyMs}ms · {p.tokensPerSec} tok/s</span>
                          <button onClick={() => openManualReview(p)} className="btn-white-pill" style={{ padding: '0.25rem 0.65rem', fontSize: '0.72rem' }}>
                            <Edit3 size={11} /> Override
                          </button>
                        </div>
                      </div>
                      {p.manualReview?.notes && (
                        <div style={{ fontSize: '0.76rem', color: '#065f46', marginTop: '0.35rem' }}>
                          <strong>Review Note:</strong> {p.manualReview.notes}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Failed Test Analysis */}
          {activeSection === 'failed' && (
            <div className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                <h3 style={{ fontSize: '1rem', fontWeight: 700, margin: 0 }}>Failed Tests Inspector</h3>
                <select
                  className="input-field"
                  style={{ width: '220px' }}
                  value={failureFilter}
                  onChange={(e) => setFailureFilter(e.target.value)}
                >
                  <option value="">All Failure Types</option>
                  {failureTypes.map((ft) => (
                    <option key={ft} value={ft}>{ft}</option>
                  ))}
                </select>
              </div>

              {failedList.length === 0 ? (
                <div style={{ color: 'var(--color-mint)', fontWeight: 600, padding: '1.5rem 0' }}>
                  No failed tests recorded for this filter.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  {failedList.map((f) => (
                    <div key={f._id} style={{ border: '1px solid #fecaca', background: '#fffafa', borderRadius: '14px', padding: '1rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                        <div>
                          <span className="badge-coral">{f.failureType || f.status}</span>{' '}
                          <strong style={{ marginLeft: '0.4rem' }}>{f.testCode} — {f.testCaseName}</strong>
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginLeft: '0.5rem' }}>({f.category})</span>
                        </div>
                        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                            {f.latencyMs}ms · {f.totalTokens} tok ({f.tokenSource})
                          </span>
                          <button onClick={() => openManualReview(f)} className="btn-white-pill" style={{ padding: '0.3rem 0.7rem', fontSize: '0.74rem' }}>
                            <Edit3 size={12} /> Manual Review
                          </button>
                        </div>
                      </div>

                      <div style={{ fontSize: '0.8rem', marginTop: '0.65rem' }}>
                        <strong>Prompt:</strong> <span style={{ color: 'var(--text-secondary)' }}>{f.prompt}</span>
                      </div>
                      {f.referenceAnswer && (
                        <div style={{ fontSize: '0.8rem', marginTop: '0.35rem' }}>
                          <strong>Expected / Reference:</strong> <span style={{ color: '#065f46' }}>{f.referenceAnswer}</span>
                        </div>
                      )}
                      {f.errorMessage ? (
                        <div style={{ fontSize: '0.8rem', color: '#b91c1c', marginTop: '0.35rem' }}>
                          <strong>Error:</strong> {f.errorMessage}
                        </div>
                      ) : (
                        <div className="code-box" style={{ marginTop: '0.5rem', maxHeight: '140px', overflowY: 'auto', fontSize: '0.75rem' }}>
                          {f.response}
                        </div>
                      )}
                      {f.evaluations?.some((ev) => ev.issues?.length > 0) && (
                        <ul style={{ margin: '0.5rem 0 0 1.25rem', fontSize: '0.78rem', color: '#b91c1c' }}>
                          {f.evaluations.flatMap((ev) => ev.issues || []).map((iss, idx) => (
                            <li key={idx}>{iss}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Repetition Findings */}
          {activeSection === 'repetition' && (
            <div className="card">
              <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '1rem' }}>Response Duplication &amp; Conceptual Overlap Report</h3>
              {(details?.repetitionFindings || []).length === 0 ? (
                <div style={{ color: 'var(--color-mint)', fontWeight: 600 }}>Zero repeated items or conceptual overlaps detected across evaluated tests.</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  {details.repetitionFindings.map((rf) => (
                    <div key={rf.executionId} style={{ padding: '1rem', border: '1px solid var(--border-subtle)', borderRadius: '12px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                        <strong>{rf.testCaseName}</strong>
                        <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                          <span className={rf.status === 'FAIL' ? 'badge-coral' : rf.status === 'WARN' ? 'badge-amber' : 'badge-mint'}>
                            {rf.status || 'WARN'}
                          </span>
                          <span className="badge-coral">Exact/Near Dup: {rf.duplicateRate}% ({rf.uniqueItems}/{rf.totalItems} unique)</span>
                          {(rf.semanticOverlaps || 0) > 0 && (
                            <span className="badge-amber">
                              Semantic Overlaps: {rf.semanticOverlaps} (Est. {rf.distinctConceptEstimate}/{rf.totalItems} distinct concepts)
                            </span>
                          )}
                        </div>
                      </div>

                      {rf.conceptClusters?.length > 0 && (
                        <div style={{ marginTop: '0.55rem', display: 'flex', gap: '0.4rem', flexWrap: 'wrap', fontSize: '0.74rem' }}>
                          {rf.conceptClusters.map((cc, idx) => (
                            <span key={idx} className="badge-indigo" style={{ fontSize: '0.7rem' }}>
                              Cluster "{cc.concept}": {cc.count} items (#{cc.items.join(', #')})
                            </span>
                          ))}
                        </div>
                      )}

                      <div style={{ marginTop: '0.6rem', display: 'flex', flexDirection: 'column', gap: '0.4rem', fontSize: '0.8rem' }}>
                        {rf.repeatedGroups?.map((g, i) => (
                          <div key={`exact-${i}`} style={{ background: '#fef2f2', padding: '0.5rem 0.75rem', borderRadius: '8px' }}>
                            <strong>Item {g.duplicateIndex} repeats Item {g.originalIndex}</strong> (similarity {g.similarity}, {g.matchType}):
                            <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>"{g.duplicatePreview}..."</div>
                          </div>
                        ))}
                        {rf.semanticOverlapGroups?.map((g, i) => (
                          <div key={`sem-${i}`} style={{ background: '#fffbeb', padding: '0.5rem 0.75rem', borderRadius: '8px' }}>
                            <strong>Item {g.overlapIndex} conceptually overlaps Item {g.originalIndex}</strong> (cluster: {g.conceptCluster}, sim {g.similarity}):
                            <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>"{g.overlapPreview}..."</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Response Samples */}
          {activeSection === 'samples' && (
            <div className="card">
              <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '1rem' }}>Recent Response Samples &amp; Automated Diagnostic Scorecard</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {(details?.samples || []).map((s) => (
                  <div key={s._id} style={{ padding: '1rem', border: '1px solid var(--border-light)', borderRadius: '12px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                      <div>
                        <span className={s.passed ? 'badge-mint' : 'badge-coral'}>{s.passed ? 'PASS' : 'FAIL'}</span>{' '}
                        <strong style={{ marginLeft: '0.4rem' }}>{s.testCaseName}</strong>
                        {s.diagnosticSummary?.overallAssessment && (
                          <span className={s.diagnosticSummary.overallAssessment === 'Strong' ? 'badge-mint' : s.diagnosticSummary.overallAssessment === 'Moderate' ? 'badge-amber' : 'badge-coral'} style={{ marginLeft: '0.4rem' }}>
                            {s.diagnosticSummary.overallAssessment}
                          </span>
                        )}
                        {s.manualReview?.overridden && <span className="badge-amber" style={{ marginLeft: '0.4rem' }}>Manually Reviewed</span>}
                      </div>
                      <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                        <span style={{ fontSize: '0.78rem', fontWeight: 700 }}>Quality: {s.qualityScore ?? '—'}</span>
                        <button onClick={() => openManualReview(s)} className="btn-white-pill" style={{ padding: '0.3rem 0.7rem', fontSize: '0.74rem' }}>
                          <Edit3 size={12} /> Review / Override
                        </button>
                      </div>
                    </div>
                    {s.diagnosticSummary && (
                      <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', marginTop: '0.5rem', fontSize: '0.72rem' }}>
                        {s.diagnosticSummary.instructionFollowing?.status !== 'N/A' && (
                          <span className={s.diagnosticSummary.instructionFollowing.status === 'PASS' ? 'badge-mint' : 'badge-amber'}>
                            Instruction: {s.diagnosticSummary.instructionFollowing.status}
                          </span>
                        )}
                        <span className={s.diagnosticSummary.repetition?.status === 'PASS' ? 'badge-mint' : s.diagnosticSummary.repetition?.status === 'WARN' ? 'badge-amber' : 'badge-coral'}>
                          Repetition: {s.diagnosticSummary.repetition?.status} ({s.diagnosticSummary.repetition?.semanticOverlaps || 0} overlaps)
                        </span>
                        <span className={s.diagnosticSummary.topicRelevance?.status === 'PASS' ? 'badge-mint' : 'badge-amber'}>
                          Relevance: {s.diagnosticSummary.topicRelevance?.status} ({s.diagnosticSummary.topicRelevance?.score ?? '—'})
                        </span>
                        {s.diagnosticSummary.technicalAccuracy?.reviewRequired && (
                          <span className="badge-amber">REVIEW REQUIRED</span>
                        )}
                      </div>
                    )}
                    {s.diagnosticSummary?.topicRelevance?.missingConcepts?.length > 0 && (
                      <div style={{ marginTop: '0.45rem', fontSize: '0.74rem', color: '#92400e', background: '#fffbeb', padding: '0.4rem 0.65rem', borderRadius: '8px' }}>
                        <strong>Missing Concepts:</strong> {s.diagnosticSummary.topicRelevance.missingConcepts.join(', ')}
                      </div>
                    )}
                    <div className="code-box" style={{ marginTop: '0.6rem', maxHeight: '160px', overflowY: 'auto', fontSize: '0.78rem', whiteSpace: 'pre-wrap' }}>
                      {s.response}
                    </div>
                    {s.judgeResult && !s.judgeResult.skipped && !s.judgeResult.error && (
                      <div style={{ marginTop: '0.5rem', fontSize: '0.76rem', color: 'var(--text-secondary)', background: '#f8fafc', padding: '0.5rem 0.75rem', borderRadius: '8px' }}>
                        <span className="badge-indigo" style={{ fontSize: '0.65rem', marginRight: '0.4rem' }}>Automated Judge Assessment</span>
                        <strong>{s.judgeResult.judgeModelId} ({s.judgeResult.judgePromptVersion || 'v1.0'}):</strong> {s.judgeResult.reason}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Run History */}
          {activeSection === 'history' && (
            <div className="card">
              <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '1rem' }}>Benchmark Run History</h3>
              <div className="table-responsive">
                <table className="data-table">
                <thead>
                  <tr>
                    <th>Run Name</th>
                    <th>Status</th>
                    <th>Completed</th>
                    <th>Duration</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {(details?.history || []).map((h) => (
                    <tr key={h._id}>
                      <td style={{ fontWeight: 600 }}>{h.name}</td>
                      <td><span className="badge-indigo">{h.status}</span></td>
                      <td>{h.completedTests}/{h.totalTests}</td>
                      <td>{Math.round((h.durationMs || 0) / 1000)}s</td>
                      <td>{new Date(h.createdAt).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {/* Manual Review Override Modal */}
      {reviewTarget && (
        <div className="modal-overlay" onClick={() => setReviewTarget(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 800, marginBottom: '0.75rem' }}>
              Manual Evaluation Override — {reviewTarget.testCaseName}
            </h3>
            <form onSubmit={submitManualReview} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 700, display: 'block', marginBottom: '0.25rem' }}>Override Quality Score (0–100)</label>
                <input type="number" min="0" max="100" className="input-field" value={reviewForm.overrideScore} onChange={(e) => setReviewForm({ ...reviewForm, overrideScore: e.target.value })} />
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <input type="checkbox" id="revPass" checked={reviewForm.passed} onChange={(e) => setReviewForm({ ...reviewForm, passed: e.target.checked })} />
                <label htmlFor="revPass" style={{ fontSize: '0.85rem', fontWeight: 600 }}>Mark Test Passed</label>
              </div>
              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 700, display: 'block', marginBottom: '0.25rem' }}>Reviewer Notes</label>
                <textarea rows={3} className="input-field" value={reviewForm.notes} onChange={(e) => setReviewForm({ ...reviewForm, notes: e.target.value })} placeholder="Document manual hallucination or enterprise review verification..." />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
                <button type="button" onClick={() => setReviewTarget(null)} className="btn-white-pill">Cancel</button>
                <button type="submit" className="btn-dark-pill">Save Review</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
