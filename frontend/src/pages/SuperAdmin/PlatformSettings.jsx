import React, { useState, useEffect } from 'react';
import {
  Settings,
  Save,
  CheckCircle,
  AlertTriangle,
  RefreshCw,
  DollarSign,
  ShieldAlert,
  Bell,
  Sliders,
  Globe
} from 'lucide-react';
import { api } from '../../services/api.js';

export default function PlatformSettings() {
  const [settings, setSettings] = useState({
    platformName: 'NeuroAI Platform',
    currencySymbol: '₹',
    creditsPerCurrencyUnit: 10,
    defaultRateLimitPerMin: 30,
    allowPublicRegistration: true,
    maintenanceMode: false,
    announcement: 'Welcome to NeuroAI Multi-Tenant Gateway - Powered by MKCL AI Ecosystem'
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const fetchSettings = async () => {
    try {
      setLoading(true);
      const res = await api.admin.getSettings();
      if (res.success && res.settings) {
        setSettings(res.settings);
      }
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Failed to load platform settings.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      setFeedback(null);
      const res = await api.admin.updateSettings(settings);
      if (res.success) {
        setFeedback({ type: 'success', text: 'Platform configuration updated and saved successfully!' });
        if (res.settings) setSettings(res.settings);
      }
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Failed to save settings.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem', maxWidth: '900px' }}>
      <div>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-heading)', margin: 0, letterSpacing: '-0.02em' }}>
          Platform Settings & Customization
        </h1>
        <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', margin: '0.25rem 0 0' }}>
          Manage global rate limits, offline pricing conversion rates, and tenant registration parameters.
        </p>
      </div>

      {feedback && (
        <div
          style={{
            padding: '1rem 1.25rem',
            borderRadius: 'var(--radius-md)',
            background: feedback.type === 'success' ? '#ecfdf5' : '#fef2f2',
            color: feedback.type === 'success' ? '#065f46' : '#991b1b',
            border: `1px solid ${feedback.type === 'success' ? '#a7f3d0' : '#fecaca'}`,
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
            fontSize: '0.875rem'
          }}
        >
          {feedback.type === 'success' ? <CheckCircle size={18} /> : <AlertTriangle size={18} />}
          <span>{feedback.text}</span>
        </div>
      )}

      {loading ? (
        <div className="card-custom" style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
          Loading platform configuration...
        </div>
      ) : (
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* General Branding */}
          <div className="card-custom">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '1.25rem' }}>
              <Globe size={20} color="var(--accent-indigo)" />
              <h2 style={{ fontSize: '1.1rem', fontWeight: 700, margin: 0 }}>Branding & Identity</h2>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '1.25rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                  Platform Name
                </label>
                <input
                  type="text"
                  value={settings.platformName}
                  onChange={(e) => setSettings({ ...settings, platformName: e.target.value })}
                  style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '10px', border: '1px solid var(--border-color)', fontSize: '0.9rem' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                  Platform Announcement Banner
                </label>
                <input
                  type="text"
                  value={settings.announcement || ''}
                  onChange={(e) => setSettings({ ...settings, announcement: e.target.value })}
                  placeholder="Announcements visible to all logged-in tenants"
                  style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '10px', border: '1px solid var(--border-color)', fontSize: '0.9rem' }}
                />
              </div>
            </div>
          </div>

          {/* Currency & Token Conversion */}
          <div className="card-custom">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '1.25rem' }}>
              <DollarSign size={20} color="var(--accent-indigo)" />
              <h2 style={{ fontSize: '1.1rem', fontWeight: 700, margin: 0 }}>Token Economics & Currency</h2>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.25rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                  Currency Symbol
                </label>
                <input
                  type="text"
                  value={settings.currencySymbol}
                  onChange={(e) => setSettings({ ...settings, currencySymbol: e.target.value })}
                  style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '10px', border: '1px solid var(--border-color)', fontSize: '0.9rem' }}
                />
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>e.g. ₹ (INR), $ (USD), € (EUR)</span>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                  Exchange Rate (Credits per Currency Unit)
                </label>
                <input
                  type="number"
                  min="1"
                  value={settings.creditsPerCurrencyUnit}
                  onChange={(e) => setSettings({ ...settings, creditsPerCurrencyUnit: Number(e.target.value) })}
                  style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '10px', border: '1px solid var(--border-color)', fontSize: '0.9rem' }}
                />
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  Entering {settings.currencySymbol}1,000 offline gives {((settings.creditsPerCurrencyUnit || 10) * 1000).toLocaleString()} tokens
                </span>
              </div>
            </div>
          </div>

          {/* Rate Limiting & Security */}
          <div className="card-custom">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '1.25rem' }}>
              <Sliders size={20} color="var(--accent-indigo)" />
              <h2 style={{ fontSize: '1.1rem', fontWeight: 700, margin: 0 }}>Default Rate Limits & Access</h2>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '1.25rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                  Default Tenant Rate Limit (Requests / Minute)
                </label>
                <input
                  type="number"
                  min="5"
                  value={settings.defaultRateLimitPerMin}
                  onChange={(e) => setSettings({ ...settings, defaultRateLimitPerMin: Number(e.target.value) })}
                  style={{ width: '100%', maxWidth: '300px', padding: '0.65rem 0.85rem', borderRadius: '10px', border: '1px solid var(--border-color)', fontSize: '0.9rem' }}
                />
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block', marginTop: '0.25rem' }}>
                  Enforced via Upstash Redis sliding window. Can be overridden per tenant in the Tenants tab.
                </span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', paddingTop: '0.5rem' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={settings.allowPublicRegistration}
                    onChange={(e) => setSettings({ ...settings, allowPublicRegistration: e.target.checked })}
                    style={{ width: '18px', height: '18px', accentColor: 'var(--accent-indigo)' }}
                  />
                  <div>
                    <div style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-heading)' }}>
                      Allow Public Self-Registration
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                      When enabled, developers can register their company account from the landing page.
                    </div>
                  </div>
                </label>

                <label style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={settings.maintenanceMode}
                    onChange={(e) => setSettings({ ...settings, maintenanceMode: e.target.checked })}
                    style={{ width: '18px', height: '18px', accentColor: 'var(--color-coral)' }}
                  />
                  <div>
                    <div style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--color-coral)' }}>
                      Maintenance Mode
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                      Temporarily block public API gateway requests while keeping the Super Admin panel accessible.
                    </div>
                  </div>
                </label>
              </div>
            </div>
          </div>

          {/* Submit action */}
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button
              type="submit"
              disabled={saving}
              className="btn-dark-pill"
              style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.75rem 2rem' }}
            >
              {saving ? <RefreshCw size={16} className="animate-spin" /> : <Save size={16} />}
              {saving ? 'Saving Settings...' : 'Save Settings'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
