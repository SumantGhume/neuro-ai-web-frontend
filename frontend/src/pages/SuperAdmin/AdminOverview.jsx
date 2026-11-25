import React, { useState, useEffect } from 'react';
import {
  ArrowUpRight,
  CheckCircle,
  Building,
  Key,
  Activity,
  DollarSign,
  Zap,
  Server,
  RefreshCw,
  Plus,
  ShieldCheck
} from 'lucide-react';
import { api } from '../../services/api.js';

export default function AdminOverview({ onSelectTab }) {
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchOverview = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await api.admin.getAdminOverview();
      if (res.success && res.data) {
        setOverview(res.data);
      }
    } catch (err) {
      setError(err.message || 'Failed to load platform overview.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOverview();
  }, []);

  const currencySymbol = overview?.currencySymbol || '₹';
  const totalTenants = overview?.totalTenants ?? 0;
  const activeTenants = overview?.activeTenants ?? 0;
  const totalCalls = overview?.totalApiCallsLogged ?? 0;
  const activeKeys = overview?.activeApiKeys ?? 0;
  const revenue = overview?.totalRevenueCollected ?? 0;
  const creditsAllocated = overview?.totalCreditsAllocated ?? 0;
  const weeklyAnalytics = overview?.weeklyAnalytics || [];
  const recentTenants = overview?.recentTenants || [];
  const planDist = overview?.planDistribution || { free: 0, starter: 0, growth: 0, enterprise: 0 };

  const maxWeeklyCalls = Math.max(...weeklyAnalytics.map((w) => w.count || 0), 1);

  // Calculate plan percentages
  const totalPlanClients = (planDist.free || 0) + (planDist.starter || 0) + (planDist.growth || 0) + (planDist.enterprise || 0);
  const freePct = totalPlanClients > 0 ? Math.round(((planDist.free || 0) / totalPlanClients) * 100) : 100;
  const starterPct = totalPlanClients > 0 ? Math.round(((planDist.starter || 0) / totalPlanClients) * 100) : 0;
  const growthPct = totalPlanClients > 0 ? Math.round(((planDist.growth || 0) / totalPlanClients) * 100) : 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Top Controls Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-heading)', margin: 0, letterSpacing: '-0.02em' }}>
            Platform Overview & Operations
          </h1>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: '0.2rem 0 0' }}>
            Live telemetry, client onboarding directory, and token ledger metrics.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button
            onClick={() => onSelectTab && onSelectTab('tenants')}
            className="btn-light-pill"
            style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.8rem' }}
          >
            <Plus size={15} /> Add New Client
          </button>
          <button
            onClick={fetchOverview}
            disabled={loading}
            className="btn-dark-pill"
            style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.8rem' }}
          >
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
            Refresh Data
          </button>
        </div>
      </div>

      {error && (
        <div style={{ padding: '0.85rem 1.25rem', background: '#fee2e2', border: '1px solid #fecaca', borderRadius: '12px', color: '#b91c1c', fontSize: '0.85rem' }}>
          {error}
        </div>
      )}

      {/* 4 Stat Cards in a Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '1.25rem' }}>
        {/* Card 1: Total Tenants */}
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: 'var(--text-secondary)', fontSize: '0.85rem', fontWeight: 600 }}>
            <span>Total Clients / Tenants</span>
            <Building size={16} color="var(--accent-indigo)" />
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginTop: '0.5rem' }}>
            <span style={{ fontSize: '2.25rem', fontWeight: 800, color: 'var(--text-heading)' }}>
              {totalTenants}
            </span>
            <div style={{ width: '56px', height: '24px', background: 'linear-gradient(to top, rgba(16, 185, 129, 0.2), transparent)', borderRadius: '4px', borderBottom: '2px solid #10b981' }} />
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
            {activeTenants} Active • {overview?.inactiveTenants || 0} Inactive
          </div>
        </div>

        {/* Card 2: Active API Keys */}
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: 'var(--text-secondary)', fontSize: '0.85rem', fontWeight: 600 }}>
            <span>Active Gateway Keys</span>
            <Key size={16} color="#9333ea" />
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginTop: '0.5rem' }}>
            <span style={{ fontSize: '2.25rem', fontWeight: 800, color: 'var(--text-heading)' }}>
              {activeKeys}
            </span>
            <div style={{ width: '56px', height: '24px', background: 'linear-gradient(to top, rgba(16, 185, 129, 0.2), transparent)', borderRadius: '4px', borderBottom: '2px solid #10b981' }} />
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
            SHA-256 hashed credentials
          </div>
        </div>

        {/* Card 3: Total API Invocations */}
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: 'var(--text-secondary)', fontSize: '0.85rem', fontWeight: 600 }}>
            <span>Total API Calls Metred</span>
            <Activity size={16} color="#3b82f6" />
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginTop: '0.5rem' }}>
            <span style={{ fontSize: '2.25rem', fontWeight: 800, color: 'var(--text-heading)' }}>
              {totalCalls.toLocaleString()}
            </span>
            <div style={{ width: '56px', height: '24px', background: 'linear-gradient(to top, rgba(59, 130, 246, 0.2), transparent)', borderRadius: '4px', borderBottom: '2px solid #3b82f6' }} />
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
            Rate-limited via Upstash Redis
          </div>
        </div>

        {/* Card 4: Total Revenue */}
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: 'var(--text-secondary)', fontSize: '0.85rem', fontWeight: 600 }}>
            <span>Offline Revenue Collected</span>
            <DollarSign size={16} color="#10b981" />
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginTop: '0.5rem' }}>
            <span style={{ fontSize: '2.25rem', fontWeight: 800, color: '#10b981' }}>
              {currencySymbol}{revenue.toLocaleString()}
            </span>
            <div style={{ width: '56px', height: '24px', background: 'linear-gradient(to top, rgba(16, 185, 129, 0.2), transparent)', borderRadius: '4px', borderBottom: '2px solid #10b981' }} />
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
            {creditsAllocated.toLocaleString()} tokens allocated
          </div>
        </div>
      </div>

      {/* Middle Section: Weekly Requests Chart + Infrastructure Status */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1.3fr', gap: '1.25rem' }}>
        {/* Weekly Invocations Bar Chart */}
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
            <div>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-heading)', margin: 0 }}>
                Weekly Request Volume
              </h3>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                Aggregated daily API calls across all clients
              </span>
            </div>
            <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--accent-indigo)' }}>
              Last 7 Days
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'flex-end', gap: '1rem', height: '170px', justifyContent: 'space-between', padding: '0 0.5rem' }}>
            {weeklyAnalytics.map((item, idx) => {
              const heightPct = Math.max(8, Math.round(((item.count || 0) / maxWeeklyCalls) * 100));
              const isToday = idx === weeklyAnalytics.length - 1;
              return (
                <div key={item.date || idx} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%', justifyContent: 'flex-end', gap: '0.5rem' }}>
                  <span style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)' }}>
                    {item.count || 0}
                  </span>
                  <div
                    style={{
                      width: '100%',
                      maxWidth: '38px',
                      height: `${heightPct}%`,
                      background: isToday ? '#111827' : 'var(--accent-gradient)',
                      borderRadius: '16px',
                      display: 'flex',
                      alignItems: 'flex-start',
                      justifyContent: 'center',
                      paddingTop: '5px',
                      transition: 'all 0.3s ease'
                    }}
                  >
                    {isToday && <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#10b981' }} />}
                  </div>
                  <span style={{ fontSize: '0.75rem', color: isToday ? 'var(--text-heading)' : 'var(--text-muted)', fontWeight: isToday ? 800 : 600 }}>
                    {item.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Infrastructure & Gateway Status */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-heading)', margin: 0 }}>
                System Architecture
              </h3>
              <ShieldCheck size={18} color="#10b981" />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.6rem 0.75rem', background: 'var(--bg-app)', borderRadius: '10px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Server size={16} color="var(--accent-indigo)" />
                  <span style={{ fontSize: '0.8rem', fontWeight: 600 }}>MongoDB Atlas</span>
                </div>
                <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#10b981' }}>● Connected</span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.6rem 0.75rem', background: 'var(--bg-app)', borderRadius: '10px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Zap size={16} color="#ef4444" />
                  <span style={{ fontSize: '0.8rem', fontWeight: 600 }}>Upstash Redis</span>
                </div>
                <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#10b981' }}>● Rate Limiter 60s</span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.6rem 0.75rem', background: 'var(--bg-app)', borderRadius: '10px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Activity size={16} color="#3b82f6" />
                  <span style={{ fontSize: '0.8rem', fontWeight: 600 }}>API Gateway Proxy</span>
                </div>
                <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#3b82f6' }}>/v1/* OpenAI Ready</span>
              </div>
            </div>
          </div>

          <div style={{ paddingTop: '1rem', borderTop: '1px solid var(--border-light)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Public Gateway</span>
            <span className="badge-mint">Operational</span>
          </div>
        </div>
      </div>

      {/* Bottom Row: Plan Distribution and Real Client Roster */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 2fr', gap: '1.25rem' }}>
        {/* Plan Breakdown Card */}
        <div className="card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ width: '130px', height: '130px', borderRadius: '50%', border: '12px solid #4f46e5', borderBottomColor: '#10b981', borderLeftColor: '#f59e0b', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
            <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Revenue</span>
            <span style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--text-heading)' }}>
              {currencySymbol}{revenue.toLocaleString()}
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', fontSize: '0.8rem' }}>
            <div>
              <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.7rem' }}>Free Tier</span>
              <strong style={{ color: '#4f46e5' }}>{planDist.free || 0} Clients ({freePct}%)</strong>
            </div>
            <div>
              <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.7rem' }}>Starter Tier</span>
              <strong style={{ color: '#10b981' }}>{planDist.starter || 0} Clients ({starterPct}%)</strong>
            </div>
            <div>
              <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.7rem' }}>Growth / Enterprise</span>
              <strong style={{ color: '#f59e0b' }}>{(planDist.growth || 0) + (planDist.enterprise || 0)} Clients ({growthPct}%)</strong>
            </div>
          </div>
        </div>

        {/* Real Clients / Tenants Roster */}
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
            <div>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-heading)', margin: 0 }}>
                Recent Registered Clients
              </h3>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                Real companies and developers on the platform
              </span>
            </div>
            <button
              onClick={() => onSelectTab && onSelectTab('tenants')}
              className="btn-light-pill"
              style={{ padding: '0.25rem 0.75rem', fontSize: '0.75rem' }}
            >
              View All Directory →
            </button>
          </div>

          {recentTenants.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2rem 1rem', color: 'var(--text-muted)' }}>
              <Building size={28} style={{ margin: '0 auto 0.5rem', opacity: 0.3 }} />
              <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>No clients onboarded yet</div>
              <p style={{ fontSize: '0.8rem', margin: '0.25rem 0 1rem' }}>
                Add your first tenant to start allocating tokens and generating API keys.
              </p>
              <button
                onClick={() => onSelectTab && onSelectTab('tenants')}
                className="btn-dark-pill"
                style={{ fontSize: '0.75rem', padding: '0.4rem 1rem' }}
              >
                + Onboard First Client
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              {recentTenants.map((client) => (
                <div key={client._id || client.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid #f1f5f9' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <div style={{ width: '36px', height: '36px', borderRadius: '50%', background: 'var(--accent-soft)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent-indigo)', fontWeight: 800 }}>
                      {client.name ? client.name.charAt(0).toUpperCase() : 'C'}
                    </div>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.85rem', color: 'var(--text-heading)' }}>
                        {client.company || client.name}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        {client.email}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <span style={{ fontSize: '0.7rem', fontWeight: 700, padding: '0.2rem 0.55rem', borderRadius: '8px', background: '#f1f5f9', color: 'var(--text-heading)', textTransform: 'uppercase' }}>
                      {client.plan || 'Free'}
                    </span>
                    <span
                      style={{
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        padding: '0.2rem 0.6rem',
                        borderRadius: '12px',
                        background: client.isActive !== false ? '#dcfce7' : '#fee2e2',
                        color: client.isActive !== false ? '#15803d' : '#b91c1c'
                      }}
                    >
                      {client.isActive !== false ? 'Active' : 'Disabled'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
