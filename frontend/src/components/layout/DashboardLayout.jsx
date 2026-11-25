import React from 'react';
import Sidebar from './Sidebar.jsx';
import Header from './Header.jsx';

export default function DashboardLayout({
  activeTab,
  onSelectTab,
  onNavigateLanding,
  title,
  subtitle,
  actions,
  children
}) {
  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-app)', padding: '1.25rem', display: 'flex', gap: '1.5rem' }}>
      {/* Floating Sidebar */}
      <Sidebar
        activeTab={activeTab}
        onSelectTab={onSelectTab}
        onNavigateLanding={onNavigateLanding}
      />

      {/* Main Container */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '1.5rem', minWidth: 0 }}>
        {/* Top Header */}
        <Header />

        {/* Title & Actions Bar */}
        {(title || actions) && (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
            <div>
              {title && (
                <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-heading)', letterSpacing: '-0.03em' }}>
                  {title}
                </h1>
              )}
              {subtitle && (
                <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                  {subtitle}
                </p>
              )}
            </div>
            {actions && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                {actions}
              </div>
            )}
          </div>
        )}

        {/* Dynamic Page Content */}
        <main style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {children}
        </main>
      </div>
    </div>
  );
}
