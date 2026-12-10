import React, { useState, useEffect } from 'react';
import {
  Key,
  Plus,
  Copy,
  Check,
  AlertTriangle,
  RotateCw,
  Trash2,
  CheckCircle,
  X
} from 'lucide-react';
import { api } from '../../services/api.js';

export default function ApiKeys() {
  const [keys, setKeys] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createdKeyData, setCreatedKeyData] = useState(null);
  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [confirmAction, setConfirmAction] = useState(null);

  const [formData, setFormData] = useState({
    name: '',
    environment: 'live',
    scopes: ['*'],
    rateLimitOverride: ''
  });

  const fetchKeys = async () => {
    try {
      setLoading(true);
      const res = await api.tenant.getKeys();
      if (res.success && res.keys) {
        setKeys(res.keys);
      }
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Failed to fetch API keys.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchKeys();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      const payload = {
        name: formData.name.trim() || undefined,
        environment: formData.environment,
        scopes: formData.scopes,
        rateLimitOverride: formData.rateLimitOverride ? Number(formData.rateLimitOverride) : undefined
      };

      const res = await api.tenant.createKey(payload);
      if (res.success && res.rawKey) {
        setCreatedKeyData(res);
        setShowCreateModal(false);
        setFormData({ name: '', environment: 'live', scopes: ['*'], rateLimitOverride: '' });
        fetchKeys();
      }
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Failed to create API key.' });
    } finally {
      setLoading(false);
    }
  };

  const handleRevoke = (id) => {
    setConfirmAction({
      title: 'Revoke API Key',
      message: 'Are you sure you want to revoke this API key? Requests using it will immediately fail.',
      confirmLabel: 'Revoke Key',
      onConfirm: async () => {
        setConfirmAction(null);
        try {
          await api.tenant.revokeKey(id);
          setFeedback({ type: 'success', text: 'API key revoked.' });
          fetchKeys();
        } catch (err) {
          setFeedback({ type: 'error', text: err.message || 'Failed to revoke key.' });
        }
      }
    });
  };

  const handleRotate = (id) => {
    setConfirmAction({
      title: 'Rotate Secret Key',
      message: 'Rotating this key will generate a new secret and immediately invalidate the current key. Continue?',
      confirmLabel: 'Rotate Key',
      onConfirm: async () => {
        setConfirmAction(null);
        try {
          const res = await api.tenant.rotateKey(id);
          if (res.success && res.rawKey) {
            setCreatedKeyData(res);
            fetchKeys();
          }
        } catch (err) {
          setFeedback({ type: 'error', text: err.message || 'Failed to rotate key.' });
        }
      }
    });
  };

  const handleDelete = (id) => {
    setConfirmAction({
      title: 'Delete API Key Record',
      message: 'Permanently delete this API key record? This action cannot be undone.',
      confirmLabel: 'Delete Record',
      onConfirm: async () => {
        setConfirmAction(null);
        try {
          await api.tenant.deleteKey(id);
          setFeedback({ type: 'success', text: 'API key deleted.' });
          fetchKeys();
        } catch (err) {
          setFeedback({ type: 'error', text: err.message || 'Failed to delete key.' });
        }
      }
    });
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const toggleScope = (scope) => {
    if (scope === '*') {
      setFormData({ ...formData, scopes: ['*'] });
      return;
    }
    let current = formData.scopes.filter((s) => s !== '*');
    if (current.includes(scope)) {
      current = current.filter((s) => s !== scope);
    } else {
      current.push(scope);
    }
    if (current.length === 0) current = ['*'];
    setFormData({ ...formData, scopes: current });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
      {/* Top Banner Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">
            API Keys &amp; Authentication
          </h1>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', margin: '0.25rem 0 0' }}>
            Generate scoped API credentials for your applications, microservices, and client workloads.
          </p>
        </div>

        <button
          onClick={() => setShowCreateModal(true)}
          className="btn-dark-pill"
          style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
        >
          <Plus size={16} /> Create New API Key
        </button>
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

      {/* Keys List */}
      <div className="card-custom">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.5rem' }}>
          <div>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700, margin: 0 }}>Active Credentials</h2>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: '0.15rem 0 0' }}>
              Secret keys are hashed using SHA-256 and never stored in plain text.
            </p>
          </div>
          <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)' }}>
            {keys.length} Keys
          </span>
        </div>

        {loading && keys.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
            Loading API keys...
          </div>
        ) : keys.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
            <Key size={32} style={{ margin: '0 auto 0.75rem', opacity: 0.3 }} />
            <div style={{ fontWeight: 600 }}>No API keys yet</div>
            <p style={{ fontSize: '0.8rem', margin: '0.25rem 0 1rem' }}>
              Create an API key to connect your application to NeuroAI Gateway.
            </p>
            <button
              onClick={() => setShowCreateModal(true)}
              className="btn-dark-pill"
              style={{ fontSize: '0.8rem', padding: '0.5rem 1.25rem' }}
            >
              Generate First Key
            </button>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-muted)', fontSize: '0.75rem', textTransform: 'uppercase' }}>
                  <th style={{ padding: '0.75rem 1rem' }}>Name & Prefix</th>
                  <th style={{ padding: '0.75rem 1rem' }}>Environment</th>
                  <th style={{ padding: '0.75rem 1rem' }}>Scopes</th>
                  <th style={{ padding: '0.75rem 1rem' }}>Rate Limit</th>
                  <th style={{ padding: '0.75rem 1rem' }}>Created</th>
                  <th style={{ padding: '0.75rem 1rem' }}>Status</th>
                  <th style={{ padding: '0.75rem 1rem', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {keys.map((k) => (
                  <tr key={k._id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '1rem' }}>
                      <div style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--text-heading)' }}>
                        {k.name}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.2rem' }}>
                        <code style={{ fontSize: '0.75rem', background: '#f1f5f9', padding: '0.2rem 0.4rem', borderRadius: '4px' }}>
                          {k.keyPrefix}...
                        </code>
                        <button
                          onClick={() => copyToClipboard(k.keyPrefix)}
                          title="Copy Prefix"
                          style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}
                        >
                          <Copy size={13} />
                        </button>
                      </div>
                    </td>
                    <td style={{ padding: '1rem' }}>
                      <span
                        style={{
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          padding: '0.2rem 0.6rem',
                          borderRadius: '8px',
                          textTransform: 'uppercase',
                          background: k.environment === 'live' ? '#ecfdf5' : '#fef3c7',
                          color: k.environment === 'live' ? '#059669' : '#d97706'
                        }}
                      >
                        {k.environment}
                      </span>
                    </td>
                    <td style={{ padding: '1rem' }}>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem' }}>
                        {(k.scopes || ['*']).map((s) => (
                          <span
                            key={s}
                            style={{
                              fontSize: '0.7rem',
                              fontWeight: 600,
                              background: '#f1f5f9',
                              color: 'var(--text-heading)',
                              padding: '0.15rem 0.45rem',
                              borderRadius: '4px'
                            }}
                          >
                            {s === '*' ? 'Full Access (*)' : s}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td style={{ padding: '1rem', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                      {k.rateLimitOverride ? `${k.rateLimitOverride} req/min` : 'Platform Default'}
                    </td>
                    <td style={{ padding: '1rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      {new Date(k.createdAt).toLocaleDateString()}
                    </td>
                    <td style={{ padding: '1rem' }}>
                      <span
                        style={{
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          padding: '0.2rem 0.6rem',
                          borderRadius: '12px',
                          background: k.status === 'active' ? '#dcfce7' : '#fee2e2',
                          color: k.status === 'active' ? '#15803d' : '#b91c1c'
                        }}
                      >
                        {k.status}
                      </span>
                    </td>
                    <td style={{ padding: '1rem', textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: '0.5rem' }}>
                        {k.status === 'active' && (
                          <>
                            <button
                              onClick={() => handleRotate(k._id)}
                              title="Rotate Secret Key"
                              style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '0.35rem 0.5rem', cursor: 'pointer', color: 'var(--text-secondary)' }}
                            >
                              <RotateCw size={14} />
                            </button>
                            <button
                              onClick={() => handleRevoke(k._id)}
                              title="Revoke Key"
                              style={{ background: '#fff1f2', border: '1px solid #fecdd3', borderRadius: '8px', padding: '0.35rem 0.5rem', cursor: 'pointer', color: '#e11d48' }}
                            >
                              Revoke
                            </button>
                          </>
                        )}
                        <button
                          onClick={() => handleDelete(k._id)}
                          title="Delete Key Record"
                          style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8' }}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal: Create API Key */}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal-content" style={{ maxWidth: '520px' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 800, margin: 0 }}>
                Generate API Key
              </h2>
              <button type="button" onClick={() => setShowCreateModal(false)} aria-label="Close modal" style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                  Key Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. Production Backend, Mobile App, OCR Microservice"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '10px', border: '1px solid var(--border-color)', fontSize: '0.85rem' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                  Environment
                </label>
                <div className="grid-2col">
                  {['live', 'test'].map((env) => (
                    <button
                      key={env}
                      type="button"
                      onClick={() => setFormData({ ...formData, environment: env })}
                      style={{
                        padding: '0.65rem',
                        borderRadius: '10px',
                        border: formData.environment === env ? '2px solid var(--accent-indigo)' : '1px solid var(--border-color)',
                        background: formData.environment === env ? 'var(--accent-soft)' : '#ffffff',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        fontSize: '0.8rem',
                        cursor: 'pointer',
                        color: formData.environment === env ? 'var(--accent-indigo)' : 'var(--text-secondary)'
                      }}
                    >
                      {env} Key
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                  Service Scopes
                </label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                  {['*', 'llm', 'vision', 'audio', 'ocr', 'nlp'].map((scope) => {
                    const isSelected = formData.scopes.includes(scope);
                    return (
                      <button
                        key={scope}
                        type="button"
                        onClick={() => toggleScope(scope)}
                        style={{
                          padding: '0.35rem 0.75rem',
                          borderRadius: '8px',
                          border: isSelected ? '1px solid var(--accent-indigo)' : '1px solid var(--border-color)',
                          background: isSelected ? 'var(--accent-indigo)' : '#f8fafc',
                          color: isSelected ? '#ffffff' : 'var(--text-secondary)',
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          cursor: 'pointer'
                        }}
                      >
                        {scope === '*' ? 'Full Access (*)' : scope.toUpperCase()}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                  Custom Rate Limit (Requests / Min)
                </label>
                <input
                  type="number"
                  min="1"
                  placeholder="Leave empty for tenant default"
                  value={formData.rateLimitOverride}
                  onChange={(e) => setFormData({ ...formData, rateLimitOverride: e.target.value })}
                  style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '10px', border: '1px solid var(--border-color)', fontSize: '0.85rem' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1rem' }}>
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="btn-light-pill"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-dark-pill"
                >
                  Generate Key
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Secret Key Reveal (Shown ONLY ONCE) */}
      {createdKeyData && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '540px' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
              <div style={{ width: '36px', height: '36px', borderRadius: '50%', background: '#dcfce7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <CheckCircle size={20} color="#16a34a" />
              </div>
              <div>
                <h2 style={{ fontSize: '1.25rem', fontWeight: 800, margin: 0 }}>API Key Created Successfully</h2>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: '0.15rem 0 0' }}>
                  Please copy and securely store this key now.
                </p>
              </div>
            </div>

            <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '10px', padding: '0.85rem 1rem', marginBottom: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#991b1b', fontWeight: 700, fontSize: '0.85rem' }}>
                <AlertTriangle size={16} /> Important Security Notice
              </div>
              <p style={{ fontSize: '0.75rem', color: '#b91c1c', margin: '0.35rem 0 0' }}>
                You will not be able to view this raw key again. If you lose it, you will need to rotate the key.
              </p>
            </div>

            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>
                Your Secret API Key:
              </label>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  background: 'var(--bg-app)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '10px',
                  padding: '0.65rem 0.85rem',
                  gap: '0.75rem'
                }}
              >
                <code style={{ fontSize: '0.85rem', fontFamily: 'monospace', fontWeight: 700, wordBreak: 'break-all', flex: 1 }}>
                  {createdKeyData.rawKey}
                </code>
                <button
                  type="button"
                  onClick={() => copyToClipboard(createdKeyData.rawKey)}
                  className="btn-dark-pill"
                  style={{ padding: '0.4rem 0.85rem', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}
                >
                  {copied ? <Check size={14} /> : <Copy size={14} />}
                  {copied ? 'Copied!' : 'Copy'}
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button
                type="button"
                onClick={() => setCreatedKeyData(null)}
                className="btn-dark-pill"
                style={{ padding: '0.65rem 1.5rem' }}
              >
                I Have Safely Saved My Key
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Action Modal */}
      {confirmAction && (
        <div className="modal-overlay" onClick={() => setConfirmAction(null)}>
          <div className="modal-content" style={{ maxWidth: '420px' }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 800, marginBottom: '0.5rem' }}>{confirmAction.title}</h3>
            <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginBottom: '1.25rem' }}>
              {confirmAction.message}
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', flexWrap: 'wrap' }}>
              <button type="button" onClick={() => setConfirmAction(null)} className="btn-white-pill">Cancel</button>
              <button type="button" onClick={confirmAction.onConfirm} className="btn-dark-pill" style={{ background: '#dc2626' }}>
                {confirmAction.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
