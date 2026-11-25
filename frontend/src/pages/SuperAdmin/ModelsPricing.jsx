import React, { useState, useEffect } from 'react';
import {
  Cpu,
  Plus,
  Save,
  CheckCircle,
  AlertTriangle,
  ToggleLeft,
  ToggleRight,
  RefreshCw,
  Sliders,
  DollarSign,
  Zap
} from 'lucide-react';
import { api } from '../../services/api.js';

export default function ModelsPricing() {
  const [models, setModels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);

  const [newModel, setNewModel] = useState({
    modelId: '',
    name: '',
    service: 'llm',
    creditCost: 1,
    pricingUnit: 'per call / token',
    rateLimitPerMin: 60,
    enabled: true
  });

  const fetchModels = async () => {
    try {
      setLoading(true);
      const res = await api.admin.getModels();
      if (res.success && res.models) {
        setModels(res.models);
      }
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Failed to load AI models.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchModels();
  }, []);

  const handleToggle = (index) => {
    const updated = [...models];
    updated[index].enabled = !updated[index].enabled;
    setModels(updated);
  };

  const handleFieldChange = (index, field, value) => {
    const updated = [...models];
    updated[index][field] = value;
    setModels(updated);
  };

  const handleSaveAll = async () => {
    try {
      setSaving(true);
      setFeedback(null);
      const res = await api.admin.updateModels(models);
      if (res.success) {
        setFeedback({ type: 'success', text: 'AI models pricing and limits updated successfully.' });
        if (res.models) setModels(res.models);
      }
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Failed to update models.' });
    } finally {
      setSaving(false);
    }
  };

  const handleAddModel = () => {
    if (!newModel.modelId.trim() || !newModel.name.trim()) {
      alert('Model ID and Name are required.');
      return;
    }
    setModels([
      ...models,
      {
        ...newModel,
        creditCost: Number(newModel.creditCost) || 1,
        rateLimitPerMin: Number(newModel.rateLimitPerMin) || 60
      }
    ]);
    setShowAddModal(false);
    setNewModel({
      modelId: '',
      name: '',
      service: 'llm',
      creditCost: 1,
      pricingUnit: 'per call / token',
      rateLimitPerMin: 60,
      enabled: true
    });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
      {/* Top Banner Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-heading)', margin: 0, letterSpacing: '-0.02em' }}>
            AI Models & Token Pricing
          </h1>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', margin: '0.25rem 0 0' }}>
            Configure credit cost per inference, rate limits, and enable/disable models dynamically.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button
            onClick={() => setShowAddModal(true)}
            className="btn-light-pill"
            style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
          >
            <Plus size={16} /> Add Custom Model
          </button>
          <button
            onClick={handleSaveAll}
            disabled={saving}
            className="btn-dark-pill"
            style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
          >
            {saving ? <RefreshCw size={16} className="animate-spin" /> : <Save size={16} />}
            {saving ? 'Saving...' : 'Save Configuration'}
          </button>
        </div>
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

      {/* Models Catalog Table */}
      <div className="card-custom">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
          <div>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700, margin: 0 }}>Active Model Matrix</h2>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: '0.15rem 0 0' }}>
              Every API call through the Gateway deducts credits based on these values.
            </p>
          </div>
          <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)' }}>
            {models.length} Models Configured
          </span>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
            Loading model catalog...
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-muted)', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  <th style={{ padding: '0.75rem 1rem' }}>Model & ID</th>
                  <th style={{ padding: '0.75rem 1rem' }}>Service Category</th>
                  <th style={{ padding: '0.75rem 1rem' }}>Credit Cost</th>
                  <th style={{ padding: '0.75rem 1rem' }}>Pricing Unit</th>
                  <th style={{ padding: '0.75rem 1rem' }}>Rate Limit (RPM)</th>
                  <th style={{ padding: '0.75rem 1rem', textAlign: 'center' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {models.map((m, idx) => (
                  <tr key={m.modelId || idx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '1rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: 'var(--accent-soft)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <Cpu size={18} color="var(--accent-indigo)" />
                        </div>
                        <div>
                          <div style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--text-heading)' }}>
                            {m.name}
                          </div>
                          <div style={{ fontSize: '0.75rem', fontFamily: 'monospace', color: 'var(--text-muted)' }}>
                            {m.modelId}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td style={{ padding: '1rem' }}>
                      <span
                        style={{
                          padding: '0.3rem 0.65rem',
                          borderRadius: '8px',
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          textTransform: 'uppercase',
                          background: m.service === 'llm' ? '#eef2ff' : m.service === 'vision' ? '#ecfdf5' : '#fdf4ff',
                          color: m.service === 'llm' ? '#4338ca' : m.service === 'vision' ? '#047857' : '#a21caf'
                        }}
                      >
                        {m.service}
                      </span>
                    </td>
                    <td style={{ padding: '1rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <input
                          type="number"
                          min="0"
                          step="1"
                          value={m.creditCost}
                          onChange={(e) => handleFieldChange(idx, 'creditCost', Number(e.target.value))}
                          style={{
                            width: '80px',
                            padding: '0.4rem 0.6rem',
                            border: '1px solid var(--border-color)',
                            borderRadius: '8px',
                            fontWeight: 700,
                            fontSize: '0.85rem'
                          }}
                        />
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>credits</span>
                      </div>
                    </td>
                    <td style={{ padding: '1rem', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                      <input
                        type="text"
                        value={m.pricingUnit || 'per call / token'}
                        onChange={(e) => handleFieldChange(idx, 'pricingUnit', e.target.value)}
                        style={{
                          padding: '0.4rem 0.6rem',
                          border: '1px solid var(--border-color)',
                          borderRadius: '8px',
                          fontSize: '0.8rem',
                          width: '140px'
                        }}
                      />
                    </td>
                    <td style={{ padding: '1rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        <input
                          type="number"
                          min="1"
                          value={m.rateLimitPerMin || 60}
                          onChange={(e) => handleFieldChange(idx, 'rateLimitPerMin', Number(e.target.value))}
                          style={{
                            width: '75px',
                            padding: '0.4rem 0.6rem',
                            border: '1px solid var(--border-color)',
                            borderRadius: '8px',
                            fontWeight: 700,
                            fontSize: '0.85rem'
                          }}
                        />
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>req/min</span>
                      </div>
                    </td>
                    <td style={{ padding: '1rem', textAlign: 'center' }}>
                      <button
                        onClick={() => handleToggle(idx)}
                        style={{
                          background: 'none',
                          border: 'none',
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.4rem',
                          color: m.enabled ? '#10b981' : '#94a3b8',
                          fontWeight: 700,
                          fontSize: '0.85rem'
                        }}
                      >
                        {m.enabled ? <ToggleRight size={28} /> : <ToggleLeft size={28} />}
                        <span>{m.enabled ? 'Active' : 'Disabled'}</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Custom Model Modal */}
      {showAddModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.45)',
            backdropFilter: 'blur(6px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '1rem'
          }}
        >
          <div
            className="card-custom"
            style={{
              width: '100%',
              maxWidth: '520px',
              padding: '2rem',
              boxShadow: 'var(--shadow-hover)'
            }}
          >
            <h2 style={{ fontSize: '1.25rem', fontWeight: 800, margin: '0 0 1.25rem' }}>
              Add New Model to Catalog
            </h2>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                  Model ID (System Identifier) *
                </label>
                <input
                  type="text"
                  placeholder="e.g. meta-llama/llama-3-8b"
                  value={newModel.modelId}
                  onChange={(e) => setNewModel({ ...newModel, modelId: e.target.value })}
                  style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '10px', border: '1px solid var(--border-color)', fontSize: '0.85rem' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                  Display Name *
                </label>
                <input
                  type="text"
                  placeholder="e.g. Llama 3 8B Instruct"
                  value={newModel.name}
                  onChange={(e) => setNewModel({ ...newModel, name: e.target.value })}
                  style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '10px', border: '1px solid var(--border-color)', fontSize: '0.85rem' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                    Category
                  </label>
                  <select
                    value={newModel.service}
                    onChange={(e) => setNewModel({ ...newModel, service: e.target.value })}
                    style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '10px', border: '1px solid var(--border-color)', fontSize: '0.85rem' }}
                  >
                    <option value="llm">LLM (Language)</option>
                    <option value="vision">Vision / OCR</option>
                    <option value="audio">Audio / Speech</option>
                    <option value="ocr">OCR</option>
                    <option value="nlp">NLP Specialist</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                    Credit Cost
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={newModel.creditCost}
                    onChange={(e) => setNewModel({ ...newModel, creditCost: e.target.value })}
                    style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '10px', border: '1px solid var(--border-color)', fontSize: '0.85rem' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                  Default Rate Limit (Requests / Min)
                </label>
                <input
                  type="number"
                  min="1"
                  value={newModel.rateLimitPerMin}
                  onChange={(e) => setNewModel({ ...newModel, rateLimitPerMin: e.target.value })}
                  style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '10px', border: '1px solid var(--border-color)', fontSize: '0.85rem' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1rem' }}>
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="btn-light-pill"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleAddModel}
                  className="btn-dark-pill"
                >
                  Add Model
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
