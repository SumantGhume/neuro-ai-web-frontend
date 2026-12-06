import React, { useState, useEffect } from 'react';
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
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleSelectTab = (tabId) => {
    setMobileMenuOpen(false);
    if (onSelectTab) onSelectTab(tabId);
  };

  return (
    <div className="app-shell">
      {/* Mobile Backdrop Overlay */}
      <div
        className={`sidebar-backdrop ${mobileMenuOpen ? 'open' : ''}`}
        onClick={() => setMobileMenuOpen(false)}
        aria-hidden="true"
      />

      {/* Responsive Sidebar (Sticky Desktop / Slide-out Drawer Mobile) */}
      <Sidebar
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        onNavigateLanding={() => {
          setMobileMenuOpen(false);
          if (onNavigateLanding) onNavigateLanding();
        }}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      {/* Main Container */}
      <div className="app-main">
        {/* Top Header */}
        <Header
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onSelectTab={handleSelectTab}
        />

        {/* Title & Actions Bar */}
        {(title || actions) && (
          <div className="page-header">
            <div>
              {title && <h1 className="page-title">{title}</h1>}
              {subtitle && (
                <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>{subtitle}</p>
              )}
            </div>
            {actions && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                {actions}
              </div>
            )}
          </div>
        )}

        {/* Dynamic Page Content */}
        <main style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '1.25rem', minWidth: 0 }}>
          {children}
        </main>
      </div>
    </div>
  );
}
