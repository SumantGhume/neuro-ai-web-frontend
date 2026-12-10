import React, { useState, useEffect } from 'react';
import { Plus, Users, RefreshCw, X, ShieldAlert, CheckCircle, Search, Key, Sliders } from 'lucide-react';
import { api } from '../../services/api.js';

export default function ClientsManager({ onSelectTab }) {
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [currencySymbol, setCurrencySymbol] = useState('₹');

  const [newClient, setNewClient] = useState({
    name: '',
    email: '',
    password: '',
    company: '',
    plan: 'free',
    initialQuota: 10000,
    rateLimitOverride: ''
  });

  const fetchClients = async () => {
    try {
      setLoading(true);
      const [res, settingsRes] = await Promise.all([
        api.admin.listClients ? api.admin.listClients() : api.admin.listTenants(),
        api.admin.getSettings().catch(() => ({ settings: { currencySymbol: '₹' } }))
      ]);

      const clientList = res.clients || res.tenants || [];
      if (res.success) {
        setClients(clientList);
      }
      if (settingsRes.success && settingsRes.settings?.currencySymbol) {
        setCurrencySymbol(settingsRes.settings.currencySymbol);
      }
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Failed to fetch clients directory.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClients();
  }, []);

  const filteredClients = clients.filter((c) => {
    const q = searchTerm.toLowerCase();
    return (
      c.company?.toLowerCase().includes(q) ||
      c.name?.toLowerCase().includes(q) ||
      c.email?.toLowerCase().includes(q)
    );
  });

  const handleCreateClient = async (e) => {
    e.preventDefault();
    if (!newClient.email || !newClient.password || !newClient.name) {
      setFeedback({ type: 'error', text: 'Name, email, and password are required.' });
      return;
    }

    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await (api.admin.createClient ? api.admin.createClient(newClient) : api.admin.createTenant(newClient));
      if (res.success) {
        setFeedback({
          type: 'success',
          text: `Client "${newClient.company || newClient.name}" created! Initial API Key: ${res.apiKey?.keyPrefix}...`
        });
        setShowAddModal(false);
        setNewClient({
          name: '',
          email: '',
          password: '',
          company: '',
          plan: 'free',
          initialQuota: 10000,
          rateLimitOverride: ''
        });
        fetchClients();
      }
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Failed to create client.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (client) => {
    try {
      const updateFn = api.admin.updateClient || api.admin.updateTenant;
      await updateFn(client.id, { isActive: !client.isActive });
      setClients((prev) =>
        prev.map((c) => (c.id === client.id ? { ...c, isActive: !c.isActive } : c))
      );
      setFeedback({
        type: 'success',
        text: `Client status updated to ${!client.isActive ? 'Active' : 'Suspended'}.`
      });
    } catch (err) {
      setFeedback({ type: 'error', text: 'Failed to update client status.' });
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Top Header Bar */}
      <div className="page-header">
        <div>
          <h1 className="page-title">
            Clients Management
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', margin: '0.2rem 0 0' }}>
            Manage client companies, API credentials, monthly token quotas, and active statuses.
          </p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="btn-accent-pill"
          style={{ padding: '0.65rem 1.25rem', fontSize: '0.85rem' }}
        >
          <Plus size={16} /> Add New Client
        </button>
      </div>

      {/* Notification banner */}
      {feedback && (
        <div
          style={{
            padding: '0.85rem 1.25rem',
            borderRadius: '14px',
            fontSize: '0.85rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: feedback.type === 'error' ? 'var(--color-coral-soft)' : 'var(--color-mint-soft)',
            color: feedback.type === 'error' ? 'var(--color-coral)' : 'var(--color-mint)',
            border: `1px solid ${feedback.type === 'error' ? '#fecaca' : '#bbf7d0'}`
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            {feedback.type === 'error' ? <ShieldAlert size={18} /> : <CheckCircle size={18} />}
            <span>{feedback.text}</span>
          </div>
          <button
            onClick={() => setFeedback(null)}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'inherit' }}
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Search and Filter Box */}
      <div className="card-floating" style={{ padding: '1rem 1.25rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', maxWidth: '420px', background: 'var(--bg-input)', borderRadius: 'var(--radius-pill)', padding: '0.45rem 1rem' }}>
          <Search size={16} color="var(--text-muted)" />
          <input
            type="text"
            placeholder="Search by company name, contact, or email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ border: 'none', background: 'transparent', outline: 'none', width: '100%', fontSize: '0.85rem', color: 'var(--text-main)' }}
          />
          {searchTerm && (
            <button type="button" onClick={() => setSearchTerm('')} aria-label="Clear filter" style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', display: 'flex' }}>
              <X size={14} />
            </button>
          )}
        </div>
      </div>

      {/* Clients Directory Table */}
      <div className="card-floating" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="table-responsive">
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
            <thead>
              <tr style={{ background: '#f8fafc', borderBottom: '1px solid var(--border-subtle)', color: 'var(--text-muted)', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                <th style={{ padding: '1rem 1.25rem' }}>Client Organization</th>
                <th style={{ padding: '1rem 1.25rem' }}>Plan Tier</th>
                <th style={{ padding: '1rem 1.25rem' }}>Role</th>
                <th style={{ padding: '1rem 1.25rem' }}>Token Quota & Usage</th>
                <th style={{ padding: '1rem 1.25rem' }}>Active Keys</th>
                <th style={{ padding: '1rem 1.25rem' }}>Revenue Collected</th>
                <th style={{ padding: '1rem 1.25rem' }}>Status</th>
                <th style={{ padding: '1rem 1.25rem', textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="8" style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.75rem' }}>
                      <RefreshCw className="animate-spin" size={18} />
                      <span>Loading clients registry...</span>
                    </div>
                  </td>
                </tr>
              ) : filteredClients.length === 0 ? (
                <tr>
                  <td colSpan="8" style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                    No client companies matched your search filter.
                  </td>
                </tr>
              ) : (
                filteredClients.map((client) => {
                  const usedPct = client.monthlyQuota > 0 ? Math.min(100, Math.round((client.creditsUsedThisMonth / client.monthlyQuota) * 100)) : 0;
                  return (
                    <tr key={client.id} style={{ borderBottom: '1px solid var(--border-subtle)', transition: 'background 0.2s' }}>
                      <td style={{ padding: '1rem 1.25rem' }}>
                        <div style={{ fontWeight: 700, color: 'var(--text-heading)' }}>
                          {client.company || client.name}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                          {client.name} • {client.email}
                        </div>
                      </td>
                      <td style={{ padding: '1rem 1.25rem' }}>
                        <span className="badge-pill badge-indigo" style={{ textTransform: 'uppercase' }}>
                          {client.plan}
                        </span>
                      </td>
                      <td style={{ padding: '1rem 1.25rem' }}>
                        <span style={{ fontSize: '0.75rem', fontWeight: 600, color: client.role === 'superadmin' ? 'var(--color-sun)' : 'var(--text-secondary)' }}>
                          {client.role === 'superadmin' ? '👑 Super Admin' : '🏢 Client'}
                        </span>
                      </td>
                      <td style={{ padding: '1rem 1.25rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', marginBottom: '0.25rem' }}>
                          <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>
                            {client.creditsRemaining?.toLocaleString()} remaining
                          </span>
                          <span style={{ color: 'var(--text-muted)' }}>{usedPct}%</span>
                        </div>
                        <div style={{ height: '6px', background: 'var(--bg-input)', borderRadius: '3px', overflow: 'hidden', width: '140px' }}>
                          <div style={{ height: '100%', width: `${usedPct}%`, background: usedPct > 85 ? 'var(--color-coral)' : 'var(--color-mint)' }} />
                        </div>
                      </td>
                      <td style={{ padding: '1rem 1.25rem' }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontWeight: 600, color: 'var(--text-main)' }}>
                          <Key size={14} color="var(--accent-indigo)" />
                          {client.activeKeys || 0}
                        </span>
                      </td>
                      <td style={{ padding: '1rem 1.25rem' }}>
                        <span style={{ fontWeight: 700, color: 'var(--text-heading)' }}>
                          {currencySymbol}{(client.totalAmountPaid || 0).toLocaleString()}
                        </span>
                      </td>
                      <td style={{ padding: '1rem 1.25rem' }}>
                        <span className={`badge-pill ${client.isActive ? 'badge-mint' : 'badge-coral'}`}>
                          {client.isActive ? 'Active' : 'Suspended'}
                        </span>
                      </td>
                      <td style={{ padding: '1rem 1.25rem', textAlign: 'right' }}>
                        <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                          <button
                            onClick={() => handleToggleStatus(client)}
                            className="btn-white-pill"
                            style={{ padding: '0.35rem 0.75rem', fontSize: '0.75rem' }}
                          >
                            {client.isActive ? 'Suspend' : 'Activate'}
                          </button>
                          <button
                            onClick={() => onSelectTab && onSelectTab('billing')}
                            className="btn-light-pill"
                            style={{ padding: '0.35rem 0.75rem', fontSize: '0.75rem' }}
                          >
                            + Credits
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add New Client Modal */}
      {showAddModal && (
        <div className="modal-overlay" onClick={() => setShowAddModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '480px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Users size={20} color="var(--accent-indigo)" />
                <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 700 }}>Provision New Client</h3>
              </div>
              <button onClick={() => setShowAddModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateClient} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.35rem' }}>Company / Organization Name</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="e.g. Apex Analytics India"
                  value={newClient.company}
                  onChange={(e) => setNewClient({ ...newClient, company: e.target.value })}
                />
              </div>

              <div className="grid-2col">
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.35rem' }}>Contact Name *</label>
                  <input
                    type="text"
                    required
                    className="input-field"
                    placeholder="e.g. Pooja Verma"
                    value={newClient.name}
                    onChange={(e) => setNewClient({ ...newClient, name: e.target.value })}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.35rem' }}>Plan Tier</label>
                  <select
                    className="input-field"
                    value={newClient.plan}
                    onChange={(e) => setNewClient({ ...newClient, plan: e.target.value })}
                  >
                    <option value="free">Free (10k credits)</option>
                    <option value="starter">Starter (50k credits)</option>
                    <option value="growth">Growth (100k credits)</option>
                    <option value="enterprise">Enterprise (250k credits)</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.35rem' }}>Client Email *</label>
                <input
                  type="email"
                  required
                  className="input-field"
                  placeholder="admin@clientcompany.com"
                  value={newClient.email}
                  onChange={(e) => setNewClient({ ...newClient, email: e.target.value })}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.35rem' }}>Account Password *</label>
                <input
                  type="password"
                  required
                  className="input-field"
                  placeholder="Set initial password (min 6 characters)"
                  value={newClient.password}
                  onChange={(e) => setNewClient({ ...newClient, password: e.target.value })}
                />
              </div>

              <div className="grid-2col">
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.35rem' }}>Initial Token Grant</label>
                  <input
                    type="number"
                    min="0"
                    className="input-field"
                    value={newClient.initialQuota}
                    onChange={(e) => setNewClient({ ...newClient, initialQuota: Number(e.target.value) })}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.35rem' }}>Custom Rate Limit (RPM)</label>
                  <input
                    type="number"
                    min="1"
                    className="input-field"
                    placeholder="Leave blank for plan default"
                    value={newClient.rateLimitOverride}
                    onChange={(e) => setNewClient({ ...newClient, rateLimitOverride: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginTop: '0.5rem', flexWrap: 'wrap' }}>
                <button type="button" onClick={() => setShowAddModal(false)} className="btn-white-pill">Cancel</button>
                <button type="submit" disabled={submitting} className="btn-dark-pill">
                  {submitting ? <RefreshCw className="animate-spin" size={16} /> : 'Create Client Workspace'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
export { ClientsManager as TenantsManager };
