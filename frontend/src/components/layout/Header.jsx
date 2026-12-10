import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Search, Menu, Play, Activity, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';

const ADMIN_ROUTES = [
  { id: 'dashboard', label: 'Dashboard Overview', keywords: 'home metrics revenue clients' },
  { id: 'clients', label: 'Clients & Tenants', keywords: 'users accounts suspend tenants' },
  { id: 'billing', label: 'Manual Credits & Billing', keywords: 'invoices payments quota credits' },
  { id: 'models', label: 'Models & Pricing', keywords: 'pricing matrix model credits' },
  { id: 'providers', label: 'AI Providers & Discovery', keywords: 'ollama openai fastapi keys discovery' },
  { id: 'benchmarking', label: 'Model Benchmarking', keywords: 'runs leaderboard compare suites scoring' },
  { id: 'evaluations', label: 'Model Evaluations', keywords: 'failures repetition overlap review' },
  { id: 'ai-analytics', label: 'AI Usage Analytics', keywords: 'throughput latency telemetry stats' },
  { id: 'playground', label: 'Test Playground', keywords: 'inference prompt chat completions' },
  { id: 'settings', label: 'Platform Settings', keywords: 'config system maintenance' }
];

const CLIENT_ROUTES = [
  { id: 'dashboard', label: 'Dashboard Overview', keywords: 'home credits balance' },
  { id: 'keys', label: 'API Keys', keywords: 'tokens secret revoke scope' },
  { id: 'analytics', label: 'Usage Analytics', keywords: 'charts latency tokens logs' },
  { id: 'playground', label: 'Test Inference Playground', keywords: 'prompt chat completions' }
];

export default function Header({ searchPlaceholder = 'Quick jump (press /)...', onSearch, onOpenMobileMenu, onSelectTab }) {
  const { user, isSuperAdmin } = useAuth();
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => {
    const handleKey = (e) => {
      const tag = document.activeElement?.tagName;
      if (e.key === '/' && tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  const routes = isSuperAdmin ? ADMIN_ROUTES : CLIENT_ROUTES;
  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return routes.filter(
      (r) => r.label.toLowerCase().includes(q) || r.keywords.includes(q)
    );
  }, [query, routes]);

  const jumpTo = (id) => {
    setQuery('');
    setFocused(false);
    if (onSelectTab) onSelectTab(id);
  };

  return (
    <header className="header-bar">
      {/* Left: Mobile Drawer Toggle + Quick Jump Search */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flex: 1, minWidth: 0 }}>
        {onOpenMobileMenu && (
          <button
            onClick={onOpenMobileMenu}
            className="mobile-menu-btn"
            aria-label="Open navigation menu"
          >
            <Menu size={20} />
          </button>
        )}

        <div style={{ position: 'relative', flex: 1, maxWidth: '420px', minWidth: 0 }}>
          <Search size={17} color="#9ca3af" style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
          <input
            ref={inputRef}
            type="text"
            placeholder={searchPlaceholder}
            aria-label="Quick jump to section"
            className="search-input"
            value={query}
            onFocus={() => setFocused(true)}
            onBlur={() => setTimeout(() => setFocused(false), 180)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && matches.length > 0) {
                jumpTo(matches[0].id);
              } else if (e.key === 'Escape') {
                setQuery('');
                setFocused(false);
                inputRef.current?.blur();
              }
            }}
            onChange={(e) => {
              setQuery(e.target.value);
              if (onSearch) onSearch(e.target.value);
            }}
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              style={{ position: 'absolute', right: '0.85rem', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', display: 'flex' }}
            >
              <X size={14} />
            </button>
          )}

          {focused && query.trim() && (
            <div
              style={{
                position: 'absolute',
                top: 'calc(100% + 6px)',
                left: 0,
                right: 0,
                background: '#ffffff',
                border: '1px solid var(--border-light)',
                borderRadius: '14px',
                boxShadow: 'var(--shadow-card-hover)',
                zIndex: 300,
                overflow: 'hidden'
              }}
            >
              {matches.length === 0 ? (
                <div style={{ padding: '0.75rem 1rem', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                  No matching workspace views
                </div>
              ) : (
                matches.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onMouseDown={() => jumpTo(item.id)}
                    style={{
                      width: '100%',
                      padding: '0.65rem 1rem',
                      textAlign: 'left',
                      background: 'transparent',
                      border: 'none',
                      borderBottom: '1px solid var(--border-light)',
                      cursor: 'pointer',
                      fontSize: '0.84rem',
                      fontWeight: 600,
                      color: 'var(--text-heading)'
                    }}
                  >
                    {item.label}
                  </button>
                ))
              )}
            </div>
          )}
        </div>
      </div>

      {/* Right Quick Shortcuts & User Capsule */}
      <div className="header-actions">
        {isSuperAdmin && onSelectTab && (
          <button
            onClick={() => onSelectTab('benchmarking')}
            className="header-icon-btn"
            title="Open Model Benchmarking"
            aria-label="Open Model Benchmarking"
          >
            <Play size={17} color="#4f46e5" />
          </button>
        )}

        {onSelectTab && (
          <button
            onClick={() => onSelectTab('playground')}
            className="header-icon-btn"
            title="Open Test Playground"
            aria-label="Open Test Playground"
          >
            <Activity size={17} color="#4b5563" />
          </button>
        )}

        {/* User Capsule */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.65rem',
            background: '#ffffff',
            padding: '0.35rem 0.75rem 0.35rem 0.4rem',
            borderRadius: 'var(--radius-pill)',
            border: '1px solid var(--border-light)',
            boxShadow: 'var(--shadow-sm)'
          }}
        >
          <div style={{ width: '34px', height: '34px', borderRadius: '50%', background: 'linear-gradient(135deg, #a78bfa, #f472b6)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 700, fontSize: '0.85rem', flexShrink: 0 }}>
            {user?.name?.charAt(0)?.toUpperCase() || 'U'}
          </div>
          <div className="header-user-meta">
            <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-heading)', lineHeight: 1.2 }}>
              {user?.name || 'Authorized User'}
            </div>
            <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>
              {user?.email || 'user@neuroai.dev'}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
