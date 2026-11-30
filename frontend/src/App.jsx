import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import AuthModal from './components/auth/AuthModal.jsx';
import DashboardLayout from './components/layout/DashboardLayout.jsx';
import LandingPage from './pages/Landing/LandingPage.jsx';

// Super Admin Pages
import AdminOverview from './pages/SuperAdmin/AdminOverview.jsx';
import ClientsManager from './pages/SuperAdmin/ClientsManager.jsx';
import ManualBilling from './pages/SuperAdmin/ManualBilling.jsx';
import ModelsPricing from './pages/SuperAdmin/ModelsPricing.jsx';
import PlatformSettings from './pages/SuperAdmin/PlatformSettings.jsx';
import ProvidersManager from './pages/SuperAdmin/ProvidersManager.jsx';
import ModelBenchmarking from './pages/SuperAdmin/ModelBenchmarking.jsx';
import ModelEvaluations from './pages/SuperAdmin/ModelEvaluations.jsx';
import AIUsageAnalytics from './pages/SuperAdmin/AIUsageAnalytics.jsx';

// Client Pages
import ClientDashboard from './pages/Client/ClientDashboard.jsx';
import ApiKeys from './pages/Client/ApiKeys.jsx';
import UsageAnalytics from './pages/Client/UsageAnalytics.jsx';
import ModelPlayground from './pages/Client/ModelPlayground.jsx';

function AppContent() {
  const { user, isAuthenticated, isSuperAdmin, isClient, loading, logout } = useAuth();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [inspectedModelKey, setInspectedModelKey] = useState(null);
  const [showLanding, setShowLanding] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState('login'); // 'login' | 'register'

  // Reset landing view when auth status changes
  useEffect(() => {
    if (!isAuthenticated) {
      setShowLanding(true);
    } else {
      setShowLanding(false);
    }
  }, [isAuthenticated]);

  const handleOpenAuth = (tab = 'login') => {
    setAuthModalTab(tab);
    setAuthModalOpen(true);
  };

  const handleAuthSuccess = () => {
    setAuthModalOpen(false);
    setShowLanding(false);
    setActiveTab('dashboard');
  };

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-app)', color: 'var(--text-secondary)', fontWeight: 600 }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
          <div style={{ width: '40px', height: '40px', border: '3px solid #e2e8f0', borderTopColor: 'var(--accent-indigo)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
          <span>Verifying authenticated session...</span>
        </div>
      </div>
    );
  }

  // If not logged in or explicitly viewing the public landing page
  if (!isAuthenticated || showLanding) {
    return (
      <>
        {isAuthenticated && (
          <div
            style={{
              background: 'var(--text-heading)',
              color: '#ffffff',
              padding: '0.6rem 1.5rem',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              fontSize: '0.85rem',
              position: 'sticky',
              top: 0,
              zIndex: 100
            }}
          >
            <span>
              Signed in as <strong>{user?.name}</strong> ({isSuperAdmin ? 'Super Admin' : 'Client'})
            </span>
            <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
              <button
                onClick={() => setShowLanding(false)}
                className="btn-light-pill"
                style={{ padding: '0.3rem 0.85rem', fontSize: '0.75rem' }}
              >
                Return to Dashboard →
              </button>
              <button
                onClick={logout}
                style={{ background: 'none', border: 'none', color: '#f87171', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 600 }}
              >
                Sign Out
              </button>
            </div>
          </div>
        )}

        <LandingPage onOpenAuth={handleOpenAuth} />

        <AuthModal
          isOpen={authModalOpen}
          onClose={() => setAuthModalOpen(false)}
          defaultTab={authModalTab}
          onSuccess={handleAuthSuccess}
        />
      </>
    );
  }

  // Render Role-Based Pages
  const renderCurrentPage = () => {
    if (isSuperAdmin) {
      switch (activeTab) {
        case 'dashboard':
          return <AdminOverview onSelectTab={setActiveTab} />;
        case 'clients':
        case 'tenants':
          return <ClientsManager onSelectTab={setActiveTab} />;
        case 'billing':
          return <ManualBilling />;
        case 'models':
          return <ModelsPricing />;
        case 'providers':
          return <ProvidersManager onSelectTab={setActiveTab} />;
        case 'benchmarking':
          return (
            <ModelBenchmarking
              onSelectTab={setActiveTab}
              onInspectModel={(modelKey) => {
                setInspectedModelKey(modelKey);
                setActiveTab('evaluations');
              }}
            />
          );
        case 'evaluations':
          return <ModelEvaluations initialModelKey={inspectedModelKey} />;
        case 'ai-analytics':
          return <AIUsageAnalytics onSelectTab={setActiveTab} />;
        case 'settings':
          return <PlatformSettings />;
        case 'playground':
          return <ModelPlayground />;
        default:
          return <AdminOverview onSelectTab={setActiveTab} />;
      }
    } else {
      // Client Pages
      switch (activeTab) {
        case 'dashboard':
          return <ClientDashboard onSelectTab={setActiveTab} />;
        case 'keys':
          return <ApiKeys />;
        case 'analytics':
          return <UsageAnalytics />;
        case 'playground':
          return <ModelPlayground />;
        default:
          return <ClientDashboard onSelectTab={setActiveTab} />;
      }
    }
  };

  return (
    <DashboardLayout
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      onNavigateLanding={() => setShowLanding(true)}
    >
      {renderCurrentPage()}
    </DashboardLayout>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
