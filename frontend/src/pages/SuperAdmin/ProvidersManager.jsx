import React, { useState, useEffect } from 'react';
import {
  Server,
  Plus,
  RefreshCw,
  CheckCircle,
  XCircle,
  Trash2,
  Key,
  Cpu,
  Globe,
  HardDrive,
  AlertTriangle,
  Edit3
} from 'lucide-react';
import { api } from '../../services/api.js';

export default function ProvidersManager({ onSelectTab }) {
  const [providers, setProviders] = useState([]);
  const [models, setModels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [probingId, setProbingId] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [editingProvider, setEditingProvider] = useState(null);
  const [confirmDeleteProvider, setConfirmDeleteProvider] = useState(null);

  const [form, setForm] = useState({
    name: '',
    type: 'openai-compatible',
    baseUrl: '',
    apiKey: '',
    isLocal: false,
    maxConcurrency: 2,
    timeoutMs: 120000,
    currency: 'USD',
    defaultInputCostPer1M: '',
    defaultOutputCostPer1M: '',
    hardwareHourlyCost: '',
    manualModelsText: ''
  });

  const loadData = async (refresh = false) => {
    try {
      setLoading(true);
      setFeedback(null);
      const res = await api.providers.list(refresh);
      if (res.success) {
        setProviders(res.providers || []);
        setModels(res.models || []);
      }
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Failed to load AI providers.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(true);
  }, []);

  const handleProbe = async (id) => {
    try {
      setProbingId(id);
      const res = await api.providers.discover(id);
      if (res.success) {
        await loadData(false);
        setFeedback({
          type: res.provider.status === 'online' ? 'success' : 'error',
          text:
            res.provider.status === 'online'
              ? `Discovered ${res.provider.configuredModels?.length || 0} model(s) from ${res.provider.name}.`
              : `${res.provider.name} is offline: ${res.provider.lastError || 'Unreachable'}`
        });
      }
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    } finally {
      setProbingId(null);
    }
  };

  const openAddModal = () => {
    setEditingProvider(null);
    setForm({
      name: '',
      type: 'openai-compatible',
      baseUrl: 'https://api.openai.com/v1',
      apiKey: '',
      isLocal: false,
      maxConcurrency: 2,
      timeoutMs: 120000,
      currency: 'USD',
      defaultInputCostPer1M: '',
      defaultOutputCostPer1M: '',
      hardwareHourlyCost: '',
      manualModelsText: ''
    });
    setShowModal(true);
  };

  const openEditModal = (p) => {
    setEditingProvider(p);
    setForm({
      name: p.name,
      type: p.type,
      baseUrl: p.baseUrl,
      apiKey: '',
      isLocal: p.isLocal,
      maxConcurrency: p.maxConcurrency || 1,
      timeoutMs: p.timeoutMs || 120000,
      currency: p.currency || 'USD',
      defaultInputCostPer1M: p.defaultInputCostPer1M ?? '',
      defaultOutputCostPer1M: p.defaultOutputCostPer1M ?? '',
      hardwareHourlyCost: p.hardwareHourlyCost ?? '',
      manualModelsText: (p.configuredModels || []).map((m) => m.modelId).join(', ')
    });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const manualModels = form.manualModelsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .map((modelId) => ({
          modelId,
          name: modelId,
          isLocal: form.isLocal,
          available: true
        }));

      const payload = {
        name: form.name,
        type: form.type,
        baseUrl: form.baseUrl,
        ...(form.apiKey.trim() && { apiKey: form.apiKey.trim() }),
        isLocal: form.isLocal,
        maxConcurrency: Number(form.maxConcurrency) || 1,
        timeoutMs: Number(form.timeoutMs) || 120000,
        currency: form.currency,
        defaultInputCostPer1M: form.defaultInputCostPer1M === '' ? null : Number(form.defaultInputCostPer1M),
        defaultOutputCostPer1M: form.defaultOutputCostPer1M === '' ? null : Number(form.defaultOutputCostPer1M),
        hardwareHourlyCost: form.hardwareHourlyCost === '' ? null : Number(form.hardwareHourlyCost),
        ...(manualModels.length > 0 && { configuredModels: manualModels })
      };

      if (editingProvider) {
        await api.providers.update(editingProvider._id, payload);
        setFeedback({ type: 'success', text: `Updated provider '${form.name}'.` });
      } else {
        await api.providers.create(payload);
        setFeedback({ type: 'success', text: `Added provider '${form.name}'.` });
      }
      setShowModal(false);
      await loadData(false);
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    }
  };

  const handleDelete = (p) => {
    setConfirmDeleteProvider(p);
  };

  const confirmRemoveProvider = async () => {
    if (!confirmDeleteProvider) return;
    try {
      await api.providers.remove(confirmDeleteProvider._id);
      setFeedback({ type: 'success', text: `Removed provider '${confirmDeleteProvider.name}'.` });
      setConfirmDeleteProvider(null);
      await loadData(false);
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
      setConfirmDeleteProvider(null);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-heading)', margin: 0 }}>
            AI Providers & Dynamic Model Discovery
          </h1>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', margin: '0.25rem 0 0' }}>
            Manage Ollama, OpenAI-compatible APIs, credentials (encrypted at rest), concurrency limits, and live model inventory.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button onClick={() => loadData(true)} disabled={loading} className="btn-white-pill">
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} /> Probe All Providers
          </button>
          <button onClick={openAddModal} className="btn-dark-pill">
            <Plus size={15} /> Connect Provider
          </button>
        </div>
      </div>

      {feedback && (
        <div
          style={{
            padding: '0.9rem 1.2rem',
            borderRadius: '14px',
            background: feedback.type === 'success' ? '#ecfdf5' : '#fef2f2',
            color: feedback.type === 'success' ? '#065f46' : '#991b1b',
            border: `1px solid ${feedback.type === 'success' ? '#a7f3d0' : '#fecaca'}`,
            display: 'flex',
            alignItems: 'center',
            gap: '0.65rem',
            fontSize: '0.85rem'
          }}
        >
          {feedback.type === 'success' ? <CheckCircle size={17} /> : <AlertTriangle size={17} />}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Provider Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '1.25rem' }}>
        {providers.map((p) => (
          <div key={p._id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem' }}>
              <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                <div style={{ width: '40px', height: '40px', borderRadius: '12px', background: 'var(--accent-soft)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {p.isLocal ? <HardDrive size={19} color="#4f46e5" /> : <Globe size={19} color="#4f46e5" />}
                </div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--text-heading)' }}>{p.name}</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontFamily: 'monospace' }}>
                    {p.type} · {p.baseUrl}
                  </div>
                </div>
              </div>
              <span className={p.status === 'online' ? 'badge-mint' : 'badge-coral'}>
                {p.status === 'online' ? <CheckCircle size={12} /> : <XCircle size={12} />}
                {p.status}
              </span>
            </div>

            {p.lastError && (
              <div style={{ fontSize: '0.78rem', color: '#b91c1c', background: '#fef2f2', padding: '0.5rem 0.75rem', borderRadius: '8px' }}>
                {p.lastError}
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.5rem', fontSize: '0.78rem', background: 'var(--bg-card-subtle)', padding: '0.7rem', borderRadius: '10px' }}>
              <div>
                <div style={{ color: 'var(--text-muted)' }}>Models</div>
                <strong style={{ color: 'var(--text-heading)' }}>{p.configuredModels?.length || 0}</strong>
              </div>
              <div>
                <div style={{ color: 'var(--text-muted)' }}>Concurrency</div>
                <strong style={{ color: 'var(--text-heading)' }}>{p.maxConcurrency} max</strong>
              </div>
              <div>
                <div style={{ color: 'var(--text-muted)' }}>Credentials</div>
                <strong style={{ color: 'var(--text-heading)', fontFamily: 'monospace' }}>
                  {p.apiKeyMask || (p.isLocal ? 'Local Auth' : 'None')}
                </strong>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', paddingTop: '0.25rem' }}>
              <button
                onClick={() => handleProbe(p._id)}
                disabled={probingId === p._id}
                className="btn-white-pill"
                style={{ padding: '0.45rem 0.9rem', fontSize: '0.78rem' }}
              >
                <RefreshCw size={13} className={probingId === p._id ? 'animate-spin' : ''} />
                Discover Models
              </button>
              <div style={{ display: 'flex', gap: '0.4rem' }}>
                <button onClick={() => openEditModal(p)} className="btn-white-pill" style={{ padding: '0.45rem 0.75rem', fontSize: '0.78rem' }}>
                  <Edit3 size={13} /> Edit
                </button>
                <button onClick={() => handleDelete(p)} className="btn-white-pill" style={{ padding: '0.45rem 0.7rem', color: 'var(--color-coral)' }}>
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Dynamically Discovered Models Table */}
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
          <div>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700, margin: 0 }}>Discovered Models Inventory ({models.length})</h2>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: '0.15rem 0 0' }}>
              Live models retrieved from configured providers — ready for benchmarking.
            </p>
          </div>
          {onSelectTab && (
            <button onClick={() => onSelectTab('benchmarking')} className="btn-gradient-pill" style={{ fontSize: '0.8rem' }}>
              Benchmark These Models &rarr;
            </button>
          )}
        </div>

        {models.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '2.5rem 1rem', color: 'var(--text-muted)', fontSize: '0.875rem' }}>
            No active models discovered yet. Ensure Ollama is running (`ollama pull qwen2.5:3b`) or connect an OpenAI-compatible provider, then click <strong>Probe All Providers</strong>.
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Model ID</th>
                  <th>Provider</th>
                  <th>Location</th>
                  <th>Type / Size</th>
                  <th>Context Window</th>
                  <th>Pricing / Cost</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {models.map((m) => (
                  <tr key={m.modelKey}>
                    <td>
                      <div style={{ fontWeight: 700, color: 'var(--text-heading)' }}>{m.modelName}</div>
                      <div style={{ fontSize: '0.72rem', fontFamily: 'monospace', color: 'var(--text-muted)' }}>{m.modelId}</div>
                    </td>
                    <td>{m.providerName}</td>
                    <td>
                      <span className={m.isLocal ? 'badge-indigo' : 'badge-amber'}>
                        {m.isLocal ? 'Local' : 'Remote'}
                      </span>
                    </td>
                    <td>
                      {m.modelType} {m.parameterSize ? `(${m.parameterSize})` : ''}
                    </td>
                    <td>{m.contextWindow ? m.contextWindow.toLocaleString() : 'Unknown'}</td>
                    <td>
                      {m.inputCostPer1M !== null
                        ? `${m.currency} ${m.inputCostPer1M}/${m.outputCostPer1M} per 1M`
                        : 'Unavailable / Local'}
                    </td>
                    <td>
                      <span className={m.available ? 'badge-mint' : 'badge-coral'}>
                        {m.available ? 'Available' : 'Unavailable'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Provider Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-content" style={{ maxWidth: '580px', maxHeight: '90vh', overflowY: 'auto' }} onClick={(e) => e.stopPropagation()}>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '1rem' }}>
              {editingProvider ? `Configure ${editingProvider.name}` : 'Connect AI Provider'}
            </h2>
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: 700, display: 'block', marginBottom: '0.25rem' }}>Provider Name *</label>
                  <input className="input-field" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. OpenAI / Groq / Local Ollama" />
                </div>
                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: 700, display: 'block', marginBottom: '0.25rem' }}>Provider Type *</label>
                  <select
                    className="input-field"
                    disabled={Boolean(editingProvider)}
                    value={form.type}
                    onChange={(e) => setForm({ ...form, type: e.target.value, isLocal: e.target.value === 'ollama' })}
                  >
                    <option value="ollama">Ollama (Local/LAN)</option>
                    <option value="openai-compatible">OpenAI-Compatible API</option>
                    <option value="fastapi">NeuroAI FastAPI</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700, display: 'block', marginBottom: '0.25rem' }}>Base URL *</label>
                <input className="input-field" required value={form.baseUrl} onChange={(e) => setForm({ ...form, baseUrl: e.target.value })} placeholder="http://127.0.0.1:11434 or https://api.openai.com/v1" />
              </div>

              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700, display: 'block', marginBottom: '0.25rem' }}>
                  <Key size={12} style={{ verticalAlign: 'middle' }} /> API Key / Internal Secret {editingProvider && '(leave blank to keep existing)'}
                </label>
                <input type="password" className="input-field" value={form.apiKey} onChange={(e) => setForm({ ...form, apiKey: e.target.value })} placeholder="Encrypted via AES-256-GCM before saving" />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: 700, display: 'block', marginBottom: '0.25rem' }}>Max Concurrency</label>
                  <input type="number" min="1" max="32" className="input-field" value={form.maxConcurrency} onChange={(e) => setForm({ ...form, maxConcurrency: e.target.value })} />
                </div>
                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: 700, display: 'block', marginBottom: '0.25rem' }}>Timeout (ms)</label>
                  <input type="number" min="5000" step="1000" className="input-field" value={form.timeoutMs} onChange={(e) => setForm({ ...form, timeoutMs: e.target.value })} />
                </div>
                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: 700, display: 'block', marginBottom: '0.25rem' }}>Currency</label>
                  <input className="input-field" value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })} />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, display: 'block', marginBottom: '0.25rem' }}>Input $/1M Tokens</label>
                  <input type="number" step="0.01" className="input-field" value={form.defaultInputCostPer1M} onChange={(e) => setForm({ ...form, defaultInputCostPer1M: e.target.value })} placeholder="Optional" />
                </div>
                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, display: 'block', marginBottom: '0.25rem' }}>Output $/1M Tokens</label>
                  <input type="number" step="0.01" className="input-field" value={form.defaultOutputCostPer1M} onChange={(e) => setForm({ ...form, defaultOutputCostPer1M: e.target.value })} placeholder="Optional" />
                </div>
                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, display: 'block', marginBottom: '0.25rem' }}>Local Hardware $/hr</label>
                  <input type="number" step="0.01" className="input-field" value={form.hardwareHourlyCost} onChange={(e) => setForm({ ...form, hardwareHourlyCost: e.target.value })} placeholder="Optional" />
                </div>
              </div>

              {form.type !== 'ollama' && (
                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: 700, display: 'block', marginBottom: '0.25rem' }}>
                    Manual Model IDs (comma-separated fallback if /models unavailable)
                  </label>
                  <input className="input-field" value={form.manualModelsText} onChange={(e) => setForm({ ...form, manualModelsText: e.target.value })} placeholder="gpt-4o-mini, deepseek-chat" />
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
                <button type="button" onClick={() => setShowModal(false)} className="btn-white-pill">Cancel</button>
                <button type="submit" className="btn-dark-pill">Save Provider</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {confirmDeleteProvider && (
        <div className="modal-overlay" onClick={() => setConfirmDeleteProvider(null)}>
          <div className="modal-content" style={{ maxWidth: '420px' }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 800, marginBottom: '0.5rem' }}>Remove AI Provider</h3>
            <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginBottom: '1.1rem' }}>
              Remove provider '{confirmDeleteProvider.name}'? Historical benchmark runs will preserve snapshot metadata.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
              <button onClick={() => setConfirmDeleteProvider(null)} className="btn-white-pill">Cancel</button>
              <button onClick={confirmRemoveProvider} className="btn-dark-pill" style={{ background: '#dc2626' }}>Remove Provider</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
