import React, { useState, useEffect } from 'react';
import { Zap, X, RefreshCw, AlertCircle, Eye, EyeOff } from 'lucide-react';
import { useAuth, validators } from '../../context/AuthContext.jsx';

export default function AuthModal({ isOpen, onClose, initialTab = 'login', defaultTab, onSuccess }) {
  const { login, register } = useAuth();
  const [tab, setTab] = useState(defaultTab || initialTab); // 'login' or 'register'

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    company: ''
  });

  const [formErrors, setFormErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [generalError, setGeneralError] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    setTab(defaultTab || initialTab);
  }, [defaultTab, initialTab, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleInputChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (formErrors[field]) {
      setFormErrors((prev) => ({ ...prev, [field]: '' }));
    }
    setGeneralError('');
  };

  // Quick fill helper for testing
  const handleQuickFill = (email, password) => {
    setTab('login');
    setFormData((prev) => ({
      ...prev,
      email,
      password
    }));
    setFormErrors({});
    setGeneralError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setGeneralError('');
    setFormErrors({});

    // Client-side strict validation
    if (tab === 'login') {
      const errors = validators.validateLogin(formData.email, formData.password);
      if (Object.keys(errors).length > 0) {
        setFormErrors(errors);
        return;
      }
    } else {
      const errors = validators.validateRegister(formData);
      if (Object.keys(errors).length > 0) {
        setFormErrors(errors);
        return;
      }
    }

    setLoading(true);
    try {
      if (tab === 'login') {
        const loggedInUser = await login(formData.email, formData.password);
        onClose();
        if (onSuccess) onSuccess(loggedInUser);
      } else {
        const result = await register(formData);
        onClose();
        if (onSuccess) onSuccess(result.user, result.initialApiKey);
      }
    } catch (err) {
      setGeneralError(err.message || 'Authentication failed. Please check credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        {/* Modal Top Bar */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <div style={{ width: '34px', height: '34px', background: 'var(--accent-gradient)', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Zap size={18} color="#ffffff" />
            </div>
            <span style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-heading)' }}>
              neuroai<span style={{ color: 'var(--accent-indigo)' }}>•</span>
            </span>
          </div>
          <button
            onClick={onClose}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}
          >
            <X size={20} />
          </button>
        </div>

        {/* Tab Switcher Pills */}
        <div style={{ display: 'flex', background: 'var(--bg-input)', borderRadius: 'var(--radius-pill)', padding: '0.25rem', marginBottom: '1.25rem' }}>
          <button
            type="button"
            onClick={() => { setTab('login'); setGeneralError(''); setFormErrors({}); }}
            style={{
              flex: 1,
              padding: '0.55rem',
              borderRadius: 'var(--radius-pill)',
              fontWeight: 600,
              fontSize: '0.85rem',
              background: tab === 'login' ? '#ffffff' : 'transparent',
              color: tab === 'login' ? 'var(--text-main)' : 'var(--text-muted)',
              border: 'none',
              cursor: 'pointer',
              boxShadow: tab === 'login' ? 'var(--shadow-sm)' : 'none'
            }}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => { setTab('register'); setGeneralError(''); setFormErrors({}); }}
            style={{
              flex: 1,
              padding: '0.55rem',
              borderRadius: 'var(--radius-pill)',
              fontWeight: 600,
              fontSize: '0.85rem',
              background: tab === 'register' ? '#ffffff' : 'transparent',
              color: tab === 'register' ? 'var(--text-main)' : 'var(--text-muted)',
              border: 'none',
              cursor: 'pointer',
              boxShadow: tab === 'register' ? 'var(--shadow-sm)' : 'none'
            }}
          >
            Register Client
          </button>
        </div>

        {/* Quick Demo Sign In Pills */}
        {tab === 'login' && (
          <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '0.65rem 0.85rem', marginBottom: '1.25rem' }}>
            <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              <Zap size={12} color="var(--accent-indigo)" /> Quick Test Sign In:
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => handleQuickFill('admin@neuroai.dev', 'Admin@123456')}
                style={{
                  flex: 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.35rem',
                  padding: '0.4rem 0.6rem',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  background: '#ffffff',
                  border: '1px solid #cbd5e1',
                  borderRadius: '8px',
                  color: 'var(--text-heading)',
                  cursor: 'pointer'
                }}
              >
                👑 Super Admin
              </button>
              <button
                type="button"
                onClick={() => handleQuickFill('client@neuroai.dev', 'Client@123456')}
                style={{
                  flex: 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.35rem',
                  padding: '0.4rem 0.6rem',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  background: '#ffffff',
                  border: '1px solid #cbd5e1',
                  borderRadius: '8px',
                  color: 'var(--text-heading)',
                  cursor: 'pointer'
                }}
              >
                🏢 Client User
              </button>
            </div>
          </div>
        )}

        {/* General Error Banner */}
        {generalError && (
          <div style={{ padding: '0.75rem 1rem', background: 'var(--color-coral-soft)', border: '1px solid #fecaca', borderRadius: '12px', color: 'var(--color-coral)', fontSize: '0.85rem', marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <AlertCircle size={16} />
            <span>{generalError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {tab === 'register' && (
            <>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>Full Name *</label>
                <input
                  type="text"
                  className="input-field"
                  style={{ borderColor: formErrors.name ? 'var(--color-coral)' : '' }}
                  placeholder="e.g. Ramesh Kulkarni"
                  value={formData.name}
                  onChange={(e) => handleInputChange('name', e.target.value)}
                />
                {formErrors.name && (
                  <span style={{ fontSize: '0.725rem', color: 'var(--color-coral)', marginTop: '0.2rem', display: 'block' }}>{formErrors.name}</span>
                )}
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>Company / Organization Name</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="e.g. Leo Computers Pune"
                  value={formData.company}
                  onChange={(e) => handleInputChange('company', e.target.value)}
                />
              </div>
            </>
          )}

          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>Email Address *</label>
            <input
              type="email"
              className="input-field"
              style={{ borderColor: formErrors.email ? 'var(--color-coral)' : '' }}
              placeholder="name@company.com"
              value={formData.email}
              onChange={(e) => handleInputChange('email', e.target.value)}
            />
            {formErrors.email && (
              <span style={{ fontSize: '0.725rem', color: 'var(--color-coral)', marginTop: '0.2rem', display: 'block' }}>{formErrors.email}</span>
            )}
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>Password *</label>
            <div style={{ position: 'relative' }}>
              <input
                type={showPassword ? 'text' : 'password'}
                className="input-field"
                style={{ borderColor: formErrors.password ? 'var(--color-coral)' : '', paddingRight: '2.5rem' }}
                placeholder="••••••••"
                value={formData.password}
                onChange={(e) => handleInputChange('password', e.target.value)}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                style={{ position: 'absolute', right: '0.75rem', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', display: 'flex' }}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {formErrors.password && (
              <span style={{ fontSize: '0.725rem', color: 'var(--color-coral)', marginTop: '0.2rem', display: 'block' }}>{formErrors.password}</span>
            )}
          </div>

          {tab === 'register' && (
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>Confirm Password *</label>
              <input
                type="password"
                className="input-field"
                style={{ borderColor: formErrors.confirmPassword ? 'var(--color-coral)' : '' }}
                placeholder="••••••••"
                value={formData.confirmPassword}
                onChange={(e) => handleInputChange('confirmPassword', e.target.value)}
              />
              {formErrors.confirmPassword && (
                <span style={{ fontSize: '0.725rem', color: 'var(--color-coral)', marginTop: '0.2rem', display: 'block' }}>{formErrors.confirmPassword}</span>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="btn-dark-pill"
            style={{ width: '100%', justifyContent: 'center', marginTop: '0.5rem', padding: '0.75rem' }}
          >
            {loading ? <RefreshCw className="animate-spin" size={18} /> : (tab === 'register' ? 'Register Client Account' : 'Sign In to Dashboard')}
          </button>
        </form>
      </div>
    </div>
  );
}
