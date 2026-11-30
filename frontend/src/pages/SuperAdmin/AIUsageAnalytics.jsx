import React, { useState, useEffect } from 'react';
import { Activity, Cpu, Clock, DollarSign, RefreshCw, Zap, TrendingUp } from 'lucide-react';
import { api } from '../../services/api.js';

export default function AIUsageAnalytics({ onSelectTab }) {
  const [adminOverview, setAdminOverview] = useState(null);
  const [benchOverview, setBenchOverview] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadAnalytics = async () => {
    try {
      setLoading(true);
      setError(null);
      const [adm, bOv, lb] = await Promise.all([
        api.admin.getOverview(),
        api.benchmarks.getOverview(),
        api.benchmarks.getLeaderboard({ profile: 'best_balanced' })
      ]);
      if (adm.success) setAdminOverview(adm.data);
      if (bOv.success) setBenchOverview(bOv.overview);
      if (lb.success) setLeaderboard(lb.leaderboard || []);
    } catch (err) {
      setError(err.message || 'Failed to load AI usage analytics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnalytics();
  }, []);

  const weekly = adminOverview?.weeklyAnalytics || [];
  const maxWeekly = Math.max(...weekly.map((w) => w.count || 0), 1);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-heading)', margin: 0 }}>
            AI Infrastructure Usage Analytics
          </h1>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', margin: '0.25rem 0 0' }}>
            Gateway traffic volume, benchmark execution telemetry, and model throughput efficiency.
          </p>
        </div>
        <button onClick={loadAnalytics} disabled={loading} className="btn-dark-pill">
          <RefreshCw size={15} className={loading ? 'animate-spin' : ''} /> Refresh Telemetry
        </button>
      </div>

      {error && (
        <div style={{ padding: '0.9rem 1.2rem', borderRadius: '12px', background: '#fef2f2', color: '#991b1b', fontSize: '0.85rem' }}>
          {error}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '1.1rem' }}>
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
            <span>Gateway API Calls</span> <Activity size={16} color="var(--accent-indigo)" />
          </div>
          <div style={{ fontSize: '2rem', fontWeight: 800, marginTop: '0.4rem' }}>
            {adminOverview?.totalApiCallsLogged ?? 0}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Live multi-tenant calls</div>
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
            <span>Benchmark Executions</span> <Cpu size={16} color="var(--accent-purple)" />
          </div>
          <div style={{ fontSize: '2rem', fontWeight: 800, marginTop: '0.4rem' }}>
            {benchOverview?.totalExecutions ?? 0}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Across {benchOverview?.totalModelsEvaluated ?? 0} models</div>
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
            <span>Avg Inference Speed</span> <Zap size={16} color="var(--color-mint)" />
          </div>
          <div style={{ fontSize: '2rem', fontWeight: 800, marginTop: '0.4rem' }}>
            {benchOverview?.avgTokensPerSec ?? 0} <span style={{ fontSize: '0.9rem', fontWeight: 600 }}>tok/s</span>
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Avg Latency: {benchOverview?.avgLatencyMs ?? 0}ms</div>
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
            <span>Benchmark Spend</span> <DollarSign size={16} color="var(--color-amber)" />
          </div>
          <div style={{ fontSize: '2rem', fontWeight: 800, marginTop: '0.4rem' }}>
            ${benchOverview?.totalBenchmarkCost ?? 0}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Configured pricing tracked</div>
        </div>
      </div>

      {/* Gateway 7-Day Volume Bar Chart */}
      <div className="card">
        <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <TrendingUp size={17} color="var(--accent-indigo)" /> 7-Day Gateway Request Volume
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: `repeat(${Math.max(1, weekly.length)}, 1fr)`, gap: '0.75rem', alignItems: 'end', height: '160px', paddingTop: '1rem' }}>
          {weekly.map((day) => {
            const pct = Math.max(6, Math.round(((day.count || 0) / maxWeekly) * 100));
            return (
              <div key={day._id || day.date} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%', justifyContent: 'flex-end', gap: '0.4rem' }}>
                <span style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-heading)' }}>{day.count || 0}</span>
                <div style={{ width: '100%', maxWidth: '48px', height: `${pct}%`, background: 'var(--accent-gradient)', borderRadius: '8px 8px 4px 4px' }} />
                <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{String(day._id || day.date || '').slice(5)}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Model Quality vs Throughput Summary */}
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.9rem' }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 700, margin: 0 }}>Evaluated Model Efficiency</h3>
          {onSelectTab && (
            <button onClick={() => onSelectTab('benchmarking')} className="btn-white-pill" style={{ fontSize: '0.78rem' }}>
              Open Full Benchmarking &rarr;
            </button>
          )}
        </div>
        {leaderboard.length === 0 ? (
          <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', padding: '1.5rem 0' }}>
            Run a benchmark suite to inspect live model quality, latency, and token consumption analytics.
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Model</th>
                  <th>Provider</th>
                  <th>Quality</th>
                  <th>Avg Latency</th>
                  <th>Throughput</th>
                  <th>Total Tokens</th>
                  <th>Reliability</th>
                </tr>
              </thead>
              <tbody>
                {leaderboard.map((m) => (
                  <tr key={m.modelKey}>
                    <td style={{ fontWeight: 700 }}>{m.modelId}</td>
                    <td>{m.providerName}</td>
                    <td><span className="badge-indigo">{m.qualityScore ?? '—'}</span></td>
                    <td>{m.avgLatencyMs}ms</td>
                    <td>{m.avgTokensPerSec} tok/s</td>
                    <td>{(m.totalTokens || 0).toLocaleString()}</td>
                    <td><span className="badge-mint">{m.reliabilityScore}%</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
