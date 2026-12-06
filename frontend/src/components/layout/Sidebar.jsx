import React from 'react';
import {
  Grid,
  Users,
  CreditCard,
  Cpu,
  Settings,
  Activity,
  Key,
  BarChart2,
  HelpCircle,
  LogOut,
  Zap,
  Server,
  Award,
  CheckSquare,
  X
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';

export default function Sidebar({
  activeTab,
  onSelectTab,
  onNavigateLanding,
  mobileOpen = false,
  onCloseMobile
}) {
  const { user, isSuperAdmin, logout } = useAuth();

  return (
    <aside className={`sidebar-container sidebar-desktop ${mobileOpen ? 'open' : ''}`}>
      <div>
        {/* Brand Logo + Mobile Close */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '2rem', paddingLeft: '0.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div style={{ width: '34px', height: '34px', background: 'var(--accent-gradient)', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: 'var(--shadow-pill)' }}>
              <Zap size={20} color="#ffffff" />
            </div>
            <span style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-heading)', letterSpacing: '-0.02em' }}>
              neuroai<span style={{ color: 'var(--accent-indigo)' }}>•</span>
            </span>
          </div>
          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              className="sidebar-close-btn"
              aria-label="Close navigation menu"
            >
              <X size={18} />
            </button>
          )}
        </div>

        {/* Section: MENU */}
        <div style={{ marginBottom: '2rem' }}>
          <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)', letterSpacing: '0.08em', marginBottom: '0.85rem', paddingLeft: '0.75rem' }}>
            MAIN MENU
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
            <button
              onClick={() => onSelectTab('dashboard')}
              className={`menu-item ${activeTab === 'dashboard' ? 'active' : ''}`}
            >
              <Grid size={18} /> Dashboard
            </button>

            {isSuperAdmin ? (
              <>
                <button
                  onClick={() => onSelectTab('clients')}
                  className={`menu-item ${activeTab === 'clients' || activeTab === 'tenants' ? 'active' : ''}`}
                >
                  <Users size={18} /> Clients
                </button>
                <button
                  onClick={() => onSelectTab('billing')}
                  className={`menu-item ${activeTab === 'billing' ? 'active' : ''}`}
                >
                  <CreditCard size={18} /> Manual Credits
                </button>
                <button
                  onClick={() => onSelectTab('playground')}
                  className={`menu-item ${activeTab === 'playground' ? 'active' : ''}`}
                >
                  <Activity size={18} /> Test Playground
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => onSelectTab('keys')}
                  className={`menu-item ${activeTab === 'keys' ? 'active' : ''}`}
                >
                  <Key size={18} /> API Keys
                </button>
                <button
                  onClick={() => onSelectTab('analytics')}
                  className={`menu-item ${activeTab === 'analytics' ? 'active' : ''}`}
                >
                  <BarChart2 size={18} /> Usage Analytics
                </button>
                <button
                  onClick={() => onSelectTab('playground')}
                  className={`menu-item ${activeTab === 'playground' ? 'active' : ''}`}
                >
                  <Activity size={18} /> Test Inference
                </button>
              </>
            )}
          </div>
        </div>

        {/* Section: AI INFRASTRUCTURE (Super Admin Only) */}
        {isSuperAdmin && (
          <div style={{ marginBottom: '2rem' }}>
            <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)', letterSpacing: '0.08em', marginBottom: '0.85rem', paddingLeft: '0.75rem' }}>
              AI INFRASTRUCTURE
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
              <button
                onClick={() => onSelectTab('models')}
                className={`menu-item ${activeTab === 'models' ? 'active' : ''}`}
              >
                <Cpu size={18} /> Models
              </button>
              <button
                onClick={() => onSelectTab('providers')}
                className={`menu-item ${activeTab === 'providers' ? 'active' : ''}`}
              >
                <Server size={18} /> Providers
              </button>
              <button
                onClick={() => onSelectTab('benchmarking')}
                className={`menu-item ${activeTab === 'benchmarking' ? 'active' : ''}`}
              >
                <Award size={18} /> Model Benchmarking
              </button>
              <button
                onClick={() => onSelectTab('evaluations')}
                className={`menu-item ${activeTab === 'evaluations' ? 'active' : ''}`}
              >
                <CheckSquare size={18} /> Model Evaluations
              </button>
              <button
                onClick={() => onSelectTab('ai-analytics')}
                className={`menu-item ${activeTab === 'ai-analytics' ? 'active' : ''}`}
              >
                <BarChart2 size={18} /> AI Usage Analytics
              </button>
            </div>
          </div>
        )}

        {/* Section: GENERAL */}
        <div>
          <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)', letterSpacing: '0.08em', marginBottom: '0.85rem', paddingLeft: '0.75rem' }}>
            PREFERENCES
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
            {isSuperAdmin && (
              <button
                onClick={() => onSelectTab('settings')}
                className={`menu-item ${activeTab === 'settings' ? 'active' : ''}`}
              >
                <Settings size={18} /> Platform Settings
              </button>
            )}
            <button
              onClick={onNavigateLanding}
              className="menu-item"
            >
              <HelpCircle size={18} /> Landing Page
            </button>
            <button
              onClick={logout}
              className="menu-item"
              style={{ color: 'var(--color-coral)' }}
            >
              <LogOut size={18} /> Sign Out
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Console Info Card */}
      <div style={{ background: 'var(--accent-soft)', borderRadius: '18px', padding: '1.25rem', marginTop: '1.5rem', textAlign: 'center' }}>
        <div style={{ width: '36px', height: '36px', borderRadius: '50%', background: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 0.75rem' }}>
          <Zap size={18} color="#4f46e5" />
        </div>
        <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-heading)' }}>
          {isSuperAdmin ? 'Super Admin Console' : 'Client API Gateway'}
        </div>
        <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', margin: '0.25rem 0 0.85rem' }}>
          {isSuperAdmin ? 'Full control over clients & models' : 'High speed token metering & inference'}
        </p>
        <button
          onClick={() => onSelectTab('playground')}
          className="btn-dark-pill"
          style={{ width: '100%', justifyContent: 'center', padding: '0.5rem', fontSize: '0.75rem' }}
        >
          Open Playground
        </button>
      </div>
    </aside>
  );
}
