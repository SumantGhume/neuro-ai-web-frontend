import React, { useState, useEffect } from 'react';
import {
  BarChart2,
  TrendingUp,
  Clock,
  Zap,
  Activity,
  Filter,
  RefreshCw,
  CheckCircle,
  AlertCircle
} from 'lucide-react';
import { api } from '../../services/api.js';

export default function UsageAnalytics() {
  const [days, setDays] = useState(7);
  const [service, setService] = useState('all');
  const [summary, setSummary] = useState(null);
  const [timeSeries, setTimeSeries] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [sumRes, seriesRes, logsRes] = await Promise.all([
        api.tenant.getUsageSummary().catch(() => ({ data: null })),
        api.tenant.getUsageTimeSeries(days).catch(() => ({ data: [] })),
        api.tenant.getUsageLogs(25, service === 'all' ? undefined : service).catch(() => ({ logs: [] }))
      ]);

      if (sumRes && sumRes.data) setSummary(sumRes.data);
      if (seriesRes && seriesRes.data) setTimeSeries(seriesRes.data);
      if (logsRes && logsRes.logs) setLogs(logsRes.logs);
    } catch (err) {
      console.error('Error fetching analytics:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [days, service]);

  const maxDailyTokens = Math.max(...timeSeries.map((d) => d.credits || 0), 10);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
      {/* Top Banner Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">
            Usage Analytics &amp; Logs
          </h1>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', margin: '0.25rem 0 0' }}>
            Inspect call volume, token burn rate, latency metrics, and historical logs.
          </p>
        </div>

        {/* Filters */}
        <div className="filter-row">
          <select
            value={service}
            onChange={(e) => setService(e.target.value)}
            style={{
              padding: '0.5rem 0.85rem',
              borderRadius: '20px',
              border: '1px solid var(--border-color)',
              background: '#ffffff',
              fontSize: '0.8rem',
              fontWeight: 600,
              color: 'var(--text-heading)'
            }}
          >
            <option value="all">All Services</option>
            <option value="llm">LLM Inferences</option>
            <option value="vision">Vision / OCR</option>
            <option value="audio">Audio / Speech</option>
          </select>

          <div style={{ display: 'flex', background: '#ffffff', border: '1px solid var(--border-color)', borderRadius: '20px', padding: '0.25rem' }}>
            {[7, 14, 30].map((d) => (
              <button
                key={d}
                onClick={() => setDays(d)}
                style={{
                  padding: '0.35rem 0.75rem',
                  borderRadius: '16px',
                  border: 'none',
                  background: days === d ? 'var(--text-heading)' : 'transparent',
                  color: days === d ? '#ffffff' : 'var(--text-secondary)',
                  fontWeight: 700,
                  fontSize: '0.75rem',
                  cursor: 'pointer'
                }}
              >
                {d}D
              </button>
            ))}
          </div>

          <button
            onClick={fetchData}
            title="Refresh Data"
            className="btn-light-pill"
            style={{ padding: '0.5rem 0.75rem' }}
          >
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* 4 Metric Tiles */}
      <div className="grid-auto-sm">
        <div className="card-custom">
          <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Total Invocations</span>
          <div style={{ fontSize: '1.85rem', fontWeight: 800, color: 'var(--text-heading)', margin: '0.5rem 0 0.25rem' }}>
            {summary?.totalRequests?.toLocaleString() || logs.length}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--color-emerald)', fontWeight: 600 }}>
            In selected period
          </div>
        </div>

        <div className="card-custom">
          <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Tokens Consumed</span>
          <div style={{ fontSize: '1.85rem', fontWeight: 800, color: 'var(--text-heading)', margin: '0.5rem 0 0.25rem' }}>
            {summary?.creditsUsed?.toLocaleString() || 0}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            Deducted from monthly quota
          </div>
        </div>

        <div className="card-custom">
          <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Average Latency</span>
          <div style={{ fontSize: '1.85rem', fontWeight: 800, color: 'var(--text-heading)', margin: '0.5rem 0 0.25rem' }}>
            {summary?.averageLatency ? `${Math.round(summary.averageLatency)}ms` : (logs.length > 0 ? `${Math.round(logs.reduce((acc, l) => acc + (l.latencyMs || 0), 0) / logs.length)}ms` : '0ms')}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
            Gateway response time
          </div>
        </div>

        <div className="card-custom">
          <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Gateway Success Rate</span>
          <div style={{ fontSize: '1.85rem', fontWeight: 800, color: '#10b981', margin: '0.5rem 0 0.25rem' }}>
            {summary?.successRate !== undefined ? `${summary.successRate}%` : (logs.length > 0 ? `${Math.round((logs.filter(l => l.statusCode < 400).length / logs.length) * 100)}%` : '100%')}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            High reliability SLA
          </div>
        </div>
      </div>

      {/* Chart: Daily Requests and Token Burn */}
      <div className="card-custom">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
          <div>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700, margin: 0 }}>Daily Consumption Trend</h2>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: '0.15rem 0 0' }}>
              Token usage per calendar day over the last {days} days
            </p>
          </div>
        </div>

        {timeSeries.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
            No usage registered in the selected window. Run a request in the playground to see live charts.
          </div>
        ) : (
          <div className="table-responsive">
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 'clamp(0.35rem, 1vw, 0.85rem)', height: '185px', padding: '1rem 0', minWidth: days > 10 ? `${days * 34}px` : '100%' }}>
              {timeSeries.map((item, idx) => {
                const heightPct = Math.max(10, Math.round(((item.credits || 0) / maxDailyTokens) * 100));
                const isToday = idx === timeSeries.length - 1;
                return (
                  <div
                    key={item.date || idx}
                    style={{
                      flex: 1,
                      minWidth: '24px',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: '0.5rem',
                      height: '100%',
                      justifyContent: 'flex-end'
                    }}
                  >
                    <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)' }}>
                      {item.credits || 0}
                    </div>
                    <div
                      style={{
                        width: '100%',
                        maxWidth: '42px',
                        height: `${heightPct}%`,
                        background: isToday ? 'var(--text-heading)' : 'var(--accent-gradient)',
                        borderRadius: '12px',
                        transition: 'height 0.3s ease'
                      }}
                    />
                    <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)', fontWeight: 600, whiteSpace: 'nowrap' }}>
                      {item.date ? item.date.slice(5) : `D${idx + 1}`}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Detailed Request Logs Table */}
      <div className="card-custom">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.5rem' }}>
          <div>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700, margin: 0 }}>Request Invocations Log</h2>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: '0.15rem 0 0' }}>
              Detailed breakdown of each API call
            </p>
          </div>
          <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)' }}>
            Showing last {logs.length} calls
          </span>
        </div>

        {logs.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '2.5rem', color: 'var(--text-muted)' }}>
            No request logs recorded yet.
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-muted)', fontSize: '0.75rem', textTransform: 'uppercase' }}>
                  <th style={{ padding: '0.75rem 1rem' }}>Timestamp</th>
                  <th style={{ padding: '0.75rem 1rem' }}>Key Used</th>
                  <th style={{ padding: '0.75rem 1rem' }}>Model / Endpoint</th>
                  <th style={{ padding: '0.75rem 1rem' }}>Service</th>
                  <th style={{ padding: '0.75rem 1rem' }}>Latency</th>
                  <th style={{ padding: '0.75rem 1rem' }}>Tokens</th>
                  <th style={{ padding: '0.75rem 1rem' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log._id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '0.85rem 1rem', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                      {new Date(log.timestamp).toLocaleString([], { dateStyle: 'short', timeStyle: 'medium' })}
                    </td>
                    <td style={{ padding: '0.85rem 1rem' }}>
                      <span style={{ fontFamily: 'monospace', fontSize: '0.75rem', background: '#f8fafc', padding: '0.2rem 0.4rem', borderRadius: '4px' }}>
                        {log.apiKeyId?.name || log.apiKeyId?.keyPrefix || 'Default'}
                      </span>
                    </td>
                    <td style={{ padding: '0.85rem 1rem', fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-heading)' }}>
                      {log.model || log.endpoint || '/v1/chat/completions'}
                    </td>
                    <td style={{ padding: '0.85rem 1rem' }}>
                      <span
                        style={{
                          fontSize: '0.7rem',
                          fontWeight: 700,
                          padding: '0.2rem 0.5rem',
                          borderRadius: '6px',
                          background: 'var(--accent-soft)',
                          color: 'var(--accent-indigo)'
                        }}
                      >
                        {log.service || 'LLM'}
                      </span>
                    </td>
                    <td style={{ padding: '0.85rem 1rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                      {log.latencyMs !== undefined ? `${log.latencyMs}ms` : '—'}
                    </td>
                    <td style={{ padding: '0.85rem 1rem', fontWeight: 700, fontSize: '0.85rem', color: 'var(--text-heading)' }}>
                      {log.creditsCharged ?? log.creditsUsed ?? 0}
                    </td>
                    <td style={{ padding: '0.85rem 1rem' }}>
                      <span
                        style={{
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          padding: '0.2rem 0.6rem',
                          borderRadius: '12px',
                          background: log.statusCode >= 200 && log.statusCode < 300 ? '#dcfce7' : '#fee2e2',
                          color: log.statusCode >= 200 && log.statusCode < 300 ? '#15803d' : '#b91c1c'
                        }}
                      >
                        {log.statusCode || 200}
                      </span>
                    </td>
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
