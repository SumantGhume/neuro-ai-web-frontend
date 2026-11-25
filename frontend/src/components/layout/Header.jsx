import React from 'react';
import { Search, Mail, Bell } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';

export default function Header({ searchPlaceholder = 'Search anything...', onSearch }) {
  const { user } = useAuth();

  return (
    <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem' }}>
      {/* Search bar matching the reference image */}
      <div style={{ position: 'relative', flex: 1, maxWidth: '420px' }}>
        <Search size={18} color="#9ca3af" style={{ position: 'absolute', left: '1.1rem', top: '50%', transform: 'translateY(-50%)' }} />
        <input
          type="text"
          placeholder={searchPlaceholder}
          className="search-input"
          onChange={(e) => onSearch && onSearch(e.target.value)}
        />
      </div>

      {/* Right Icons & User Capsule */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
        <button
          style={{ width: '42px', height: '42px', borderRadius: '50%', background: '#ffffff', border: '1px solid var(--border-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', boxShadow: 'var(--shadow-sm)' }}
          title="Messages"
        >
          <Mail size={18} color="#4b5563" />
        </button>
        
        <button
          style={{ width: '42px', height: '42px', borderRadius: '50%', background: '#ffffff', border: '1px solid var(--border-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', boxShadow: 'var(--shadow-sm)', position: 'relative' }}
          title="Notifications"
        >
          <Bell size={18} color="#4b5563" />
          <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#ef4444', position: 'absolute', top: '10px', right: '11px' }} />
        </button>

        {/* User Capsule */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', background: '#ffffff', padding: '0.35rem 0.85rem 0.35rem 0.45rem', borderRadius: 'var(--radius-pill)', border: '1px solid var(--border-light)', boxShadow: 'var(--shadow-sm)' }}>
          <div style={{ width: '36px', height: '36px', borderRadius: '50%', background: 'linear-gradient(135deg, #a78bfa, #f472b6)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 700, fontSize: '0.9rem' }}>
            {user?.name?.charAt(0)?.toUpperCase() || 'U'}
          </div>
          <div>
            <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-heading)', lineHeight: 1.2 }}>
              {user?.name || 'Authorized User'}
            </div>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
              {user?.email || 'user@neuroai.dev'}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
