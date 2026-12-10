import React, { useState, useEffect } from 'react';
import {
  Key,
  Activity,
  Zap,
  TrendingUp,
  Clock,
  ArrowUpRight,
  Plus,
  Copy,
  Check
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { api } from '../../services/api.js';

export default function ClientDashboard({ onSelectTab }) {
  const { user } = useAuth();
  const [summary, setSummary] = useState(null);
  const [recentLogs, setRecentLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [copiedCurl, setCopiedCurl] = useState(false);

  const curlSnippet = `curl -X POST ${window.location.origin}/v1/chat/completions \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer YOUR_API_KEY" \\
  -d '{
    "model": "qwen2.5:3b",
    "messages": [{"role": "user", "content": "Analyze our Q3 sales performance."}]
  }'`;

  const handleCopyCurl = () => {
    navigator.clipboard.writeText(curlSnippet);
    setCopiedCurl(true);
    setTimeout(() => setCopiedCurl(false), 2000);
  };

  const loadData = async () => {
    try {
      setLoading(true);
      const clientApi = api.client || api.tenant;
      const [sumRes, logsRes] = await Promise.all([
        clientApi.getUsageSummary().catch(() => ({ data: null })),
        clientApi.getUsageLogs(5).catch(() => ({ logs: [] }))
      ]);

      if (sumRes && sumRes.data) {
        setSummary(sumRes.data);
      }
      if (logsRes && logsRes.logs) {
        setRecentLogs(logsRes.logs);
      }
    } catch (err) {
      console.error('Failed to load client dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const quota = summary?.quota || user?.monthlyQuota || 10000;
  const used = summary?.creditsUsed || user?.creditsUsedThisMonth || 0;
  const remaining = Math.max(0, quota - used);
  const percentUsed = Math.min(100, Math.round((used / (quota || 1)) * 100));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
      {/* Top Banner Header */}
      <div className="page-header">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem', flexWrap: 'wrap' }}>
            <h1 className="page-title">
              Welcome back, {user?.name || 'Developer'}
            </h1>
            <span
              style={{
                fontSize: '0.75rem',
                fontWeight: 700,
                padding: '0.2rem 0.6rem',
                borderRadius: '12px',
                background: 'var(--accent-soft)',
                color: 'var(--accent-indigo)',
                textTransform: 'uppercase'
              }}
            >
              {user?.plan || 'Free'} Tier
            </span>
          </div>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', margin: 0 }}>
            {user?.company ? `${user.company} • ` : ''}Client AI Gateway Console & API Key Controls
          </p>
        </div>

        <div className="filter-row">
          <button
            onClick={() => onSelectTab('keys')}
            className="btn-accent-pill"
            style={{ padding: '0.65rem 1.25rem', fontSize: '0.85rem' }}
          >
            <Plus size={16} /> New API Key
          </button>
          <button
            onClick={() => onSelectTab('playground')}
            className="btn-dark-pill"
            style={{ padding: '0.65rem 1.25rem', fontSize: '0.85rem' }}
          >
            <Activity size={16} /> Test Playground
          </button>
        </div>
      </div>

      {/* Metric Cards Row */}
      <div className="grid-auto-md">
        {/* Token Credits Card */}
        <div className="card-floating" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Remaining Credits</span>
              <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: 'var(--color-mint-soft)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Zap size={16} color="var(--color-mint)" />
              </div>
            </div>
            <div style={{ fontSize: '1.85rem', fontWeight: 800, color: 'var(--text-heading)', marginBottom: '0.5rem' }}>
              {remaining.toLocaleString()}
            </div>
          </div>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>
              <span>Monthly Quota: {quota.toLocaleString()}</span>
              <span>{percentUsed}% used</span>
            </div>
            <div style={{ height: '6px', background: 'var(--bg-input)', borderRadius: '3px', overflow: 'hidden' }}>
              <div
                style={{
                  height: '100%',
                  width: `${percentUsed}%`,
                  background: percentUsed > 85 ? 'var(--color-coral)' : 'var(--color-mint)',
                  borderRadius: '3px',
                  transition: 'width 0.3s'
                }}
              />
            </div>
          </div>
        </div>

        {/* 30-Day API Calls */}
        <div className="card-floating" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)' }}>30-Day Total Requests</span>
            <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: 'var(--accent-soft)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <TrendingUp size={16} color="var(--accent-indigo)" />
            </div>
          </div>
          <div style={{ fontSize: '1.85rem', fontWeight: 800, color: 'var(--text-heading)', marginBottom: '0.5rem' }}>
            {summary?.totalRequests !== undefined ? summary.totalRequests.toLocaleString() : (loading ? '...' : 0)}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
            Tokens Metered: <strong>{summary?.creditsConsumed?.toLocaleString() || 0}</strong>
          </div>
        </div>

        {/* Average Latency */}
        <div className="card-floating" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Average Latency</span>
            <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: 'var(--color-sun-soft)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Clock size={16} color="var(--color-sun)" />
            </div>
          </div>
          <div style={{ fontSize: '1.85rem', fontWeight: 800, color: 'var(--text-heading)', marginBottom: '0.5rem' }}>
            {summary?.averageLatency !== undefined ? `${summary.averageLatency} ms` : (loading ? '...' : '0 ms')}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
            Success Rate: <strong>{summary?.successRate ?? 100}%</strong>
          </div>
        </div>

        {/* Active Keys Count */}
        <div className="card-floating" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Active API Keys</span>
            <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: 'var(--accent-soft)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Key size={16} color="var(--accent-indigo)" />
            </div>
          </div>
          <div style={{ fontSize: '1.85rem', fontWeight: 800, color: 'var(--text-heading)', marginBottom: '0.5rem' }}>
            {summary?.activeKeysCount !== undefined ? summary.activeKeysCount : (loading ? '...' : 1)}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
            Status: <span style={{ color: 'var(--color-mint)', fontWeight: 600 }}>Active & Ready</span>
          </div>
        </div>
      </div>

      {/* Integration Code Snippet */}
      <div className="card-floating" style={{ padding: '1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.75rem' }}>
          <div>
            <h3 style={{ fontSize: '1.05rem', fontWeight: 700, margin: 0, color: 'var(--text-heading)' }}>
              Quick AI Integration (OpenAI-Compatible)
            </h3>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: '0.2rem 0 0' }}>
              Point any standard OpenAI SDK or curl to your self-hosted NeuroAI gateway:
            </p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
            <span className="badge-pill badge-indigo">Standard HTTP/REST</span>
            <button
              type="button"
              onClick={handleCopyCurl}
              className="btn-white-pill"
              style={{ padding: '0.35rem 0.75rem', fontSize: '0.75rem' }}
            >
              {copiedCurl ? <Check size={13} /> : <Copy size={13} />}
              {copiedCurl ? 'Copied!' : 'Copy cURL'}
            </button>
          </div>
        </div>

        <pre
          style={{
            background: '#0f172a',
            color: '#e2e8f0',
            padding: '1.15rem',
            borderRadius: '12px',
            fontSize: '0.825rem',
            fontFamily: 'monospace',
            overflowX: 'auto',
            margin: 0
          }}
        >
          {curlSnippet}
        </pre>
      </div>

      {/* Recent API Call Logs */}
      <div className="card-floating" style={{ padding: '1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
          <h3 style={{ fontSize: '1.05rem', fontWeight: 700, margin: 0, color: 'var(--text-heading)' }}>
            Live Inference Telemetry
          </h3>
          <button
            onClick={() => onSelectTab('analytics')}
            className="btn-white-pill"
            style={{ padding: '0.4rem 0.85rem', fontSize: '0.75rem' }}
          >
            View Full Analytics <ArrowUpRight size={14} />
          </button>
        </div>

        <div className="table-responsive">
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.825rem' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-subtle)', color: 'var(--text-muted)' }}>
                <th style={{ padding: '0.75rem 0.5rem' }}>Endpoint</th>
                <th style={{ padding: '0.75rem 0.5rem' }}>Model / Service</th>
                <th style={{ padding: '0.75rem 0.5rem' }}>Status</th>
                <th style={{ padding: '0.75rem 0.5rem' }}>Latency</th>
                <th style={{ padding: '0.75rem 0.5rem' }}>Credits</th>
                <th style={{ padding: '0.75rem 0.5rem' }}>Timestamp</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="6" style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                    Loading real-time telemetry...
                  </td>
                </tr>
              ) : recentLogs.length === 0 ? (
                <tr>
                  <td colSpan="6" style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                    No inference calls recorded yet. Open Test Playground to make your first call!
                  </td>
                </tr>
              ) : (
                recentLogs.map((log) => (
                  <tr key={log._id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                    <td style={{ padding: '0.75rem 0.5rem', fontFamily: 'monospace', fontWeight: 600 }}>
                      {log.endpoint}
                    </td>
                    <td style={{ padding: '0.75rem 0.5rem' }}>
                      <span className="badge-pill badge-indigo">
                        {log.model || log.service}
                      </span>
                    </td>
                    <td style={{ padding: '0.75rem 0.5rem' }}>
                      <span className={`badge-pill ${log.statusCode === 200 ? 'badge-mint' : 'badge-coral'}`}>
                        {log.statusCode}
                      </span>
                    </td>
                    <td style={{ padding: '0.75rem 0.5rem', color: 'var(--text-secondary)' }}>
                      {log.latencyMs} ms
                    </td>
                    <td style={{ padding: '0.75rem 0.5rem', fontWeight: 600, color: 'var(--color-coral)' }}>
                      -{log.creditsUsed}
                    </td>
                    <td style={{ padding: '0.75rem 0.5rem', color: 'var(--text-muted)' }}>
                      {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
export { ClientDashboard as TenantDashboard };
