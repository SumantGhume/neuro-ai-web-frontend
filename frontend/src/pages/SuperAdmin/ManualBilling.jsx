import React, { useState, useEffect } from 'react';
import { CreditCard, RefreshCw, CheckCircle, AlertCircle, FileText, DollarSign, Building } from 'lucide-react';
import { api } from '../../services/api.js';

export default function ManualBilling() {
  const [tenants, setTenants] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const [currencySymbol, setCurrencySymbol] = useState('₹');
  const [conversionRate, setConversionRate] = useState(10);

  const [selectedTenantId, setSelectedTenantId] = useState('');
  const [amount, setAmount] = useState(1000);
  const [credits, setCredits] = useState(10000);
  const [paymentMode, setPaymentMode] = useState('cash');
  const [note, setNote] = useState('Manual Payment Allocation');
  const [refNo, setRefNo] = useState('');

  const loadData = async () => {
    try {
      setLoading(true);
      const [tenantsRes, txRes, settingsRes] = await Promise.all([
        api.admin.listTenants(),
        api.admin.getTransactions(),
        api.admin.getSettings().catch(() => ({ settings: { currencySymbol: '₹', creditsPerCurrencyUnit: 10 } }))
      ]);

      if (tenantsRes.success && tenantsRes.tenants) {
        setTenants(tenantsRes.tenants);
        if (tenantsRes.tenants.length > 0 && !selectedTenantId) {
          setSelectedTenantId(tenantsRes.tenants[0].id || tenantsRes.tenants[0]._id);
        }
      }

      if (txRes.success && txRes.transactions) {
        setTransactions(txRes.transactions);
      }

      if (settingsRes.success && settingsRes.settings) {
        const sym = settingsRes.settings.currencySymbol || '₹';
        const rate = settingsRes.settings.creditsPerCurrencyUnit || 10;
        setCurrencySymbol(sym);
        setConversionRate(rate);
        setCredits(1000 * rate);
      }
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Failed to load billing ledger.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAmountChange = (val) => {
    const num = Number(val);
    setAmount(num);
    setCredits(num * conversionRate);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedTenantId) {
      setFeedback({ type: 'error', text: 'Please select a client company to credit.' });
      return;
    }

    setSubmitting(true);
    setFeedback(null);

    try {
      const res = await api.admin.addCredits(selectedTenantId, {
        amount,
        credits,
        paymentMode,
        note,
        referenceNumber: refNo
      });

      setFeedback({ type: 'success', text: res.message || 'Tokens successfully allocated to client quota!' });
      setRefNo('');
      loadData();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Failed to record payment.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <div>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-heading)', margin: 0, letterSpacing: '-0.02em' }}>
          Manual Billing & Token Allocation
        </h1>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: '0.2rem 0 0' }}>
          Record offline client payments (Cash, Bank Wire, UPI) and immediately allocate tokens to their workspace.
        </p>
      </div>

      {feedback && (
        <div
          style={{
            padding: '0.85rem 1.25rem',
            borderRadius: '12px',
            background: feedback.type === 'success' ? '#ecfdf5' : '#fef2f2',
            color: feedback.type === 'success' ? '#065f46' : '#991b1b',
            border: `1px solid ${feedback.type === 'success' ? '#a7f3d0' : '#fecaca'}`,
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            fontSize: '0.85rem'
          }}
        >
          {feedback.type === 'success' ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
          <span>{feedback.text}</span>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(340px, 420px) 1fr', gap: '1.5rem', alignItems: 'start' }}>
        {/* Allocation Form Card */}
        <div className="card">
          <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--text-heading)', marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <CreditCard size={18} color="var(--accent-indigo)" /> Record Payment & Grant Tokens
          </h3>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>
                Select Client Workspace *
              </label>
              {loading && tenants.length === 0 ? (
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Loading clients...</div>
              ) : tenants.length === 0 ? (
                <div style={{ fontSize: '0.8rem', color: 'var(--color-coral)' }}>No clients found. Onboard a client first.</div>
              ) : (
                <select
                  value={selectedTenantId}
                  onChange={(e) => setSelectedTenantId(e.target.value)}
                  className="input-field"
                  style={{ fontWeight: 600 }}
                  required
                >
                  {tenants.map((t) => (
                    <option key={t.id || t._id} value={t.id || t._id}>
                      {t.company || t.name} ({t.email})
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>
                  Amount Received ({currencySymbol}) *
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  className="input-field"
                  value={amount}
                  onChange={(e) => handleAmountChange(e.target.value)}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>
                  Tokens to Credit *
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  className="input-field"
                  value={credits}
                  onChange={(e) => setCredits(Number(e.target.value))}
                />
              </div>
            </div>

            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', background: 'var(--bg-app)', padding: '0.5rem 0.75rem', borderRadius: '8px' }}>
              ℹ Platform Rate: 1 {currencySymbol} = {conversionRate} Tokens ({currencySymbol}{amount} = {credits.toLocaleString()} tokens)
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>
                  Payment Mode
                </label>
                <select
                  value={paymentMode}
                  onChange={(e) => setPaymentMode(e.target.value)}
                  className="input-field"
                >
                  <option value="cash">Cash In Hand</option>
                  <option value="bank_transfer">Bank Wire / NEFT</option>
                  <option value="upi">UPI / QR Code</option>
                  <option value="cheque">Cheque</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>
                  Reference / UTR ID
                </label>
                <input
                  type="text"
                  placeholder="e.g. UTR-9823419"
                  className="input-field"
                  value={refNo}
                  onChange={(e) => setRefNo(e.target.value)}
                />
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>
                Internal Admin Note
              </label>
              <input
                type="text"
                placeholder="e.g. Annual renewal payment received"
                className="input-field"
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>

            <button
              type="submit"
              disabled={submitting || tenants.length === 0}
              className="btn-dark-pill"
              style={{ width: '100%', justifyContent: 'center', marginTop: '0.5rem', padding: '0.75rem' }}
            >
              {submitting ? <RefreshCw className="animate-spin" size={16} /> : `Credit ${credits.toLocaleString()} Tokens`}
            </button>
          </form>
        </div>

        {/* Audit Ledger Card */}
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '1.25rem 1.5rem', borderBottom: '1px solid var(--border-light)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--text-heading)', margin: 0 }}>
                Historical Payment Ledger
              </h3>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                Audit trail of offline transactions and quota increases
              </span>
            </div>
            <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-muted)' }}>
              {transactions.length} Records
            </span>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Timestamp</th>
                  <th>Client Company</th>
                  <th>Amount</th>
                  <th>Tokens Added</th>
                  <th>Mode & Ref</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={5} style={{ textAlign: 'center', padding: '2.5rem', color: 'var(--text-muted)' }}>
                      Loading payment records...
                    </td>
                  </tr>
                ) : transactions.length > 0 ? (
                  transactions.map((tx) => (
                    <tr key={tx._id}>
                      <td style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                        {new Date(tx.createdAt).toLocaleDateString()} {new Date(tx.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </td>
                      <td>
                        <div style={{ fontWeight: 700, color: 'var(--text-heading)' }}>
                          {tx.vendorId?.company || tx.vendorId?.name || 'Client'}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                          {tx.vendorId?.email}
                        </div>
                      </td>
                      <td style={{ fontWeight: 800, color: '#10b981' }}>
                        {currencySymbol}{(tx.amount || 0).toLocaleString()}
                      </td>
                      <td style={{ fontWeight: 700, color: 'var(--text-heading)' }}>
                        +{(tx.creditsAdded || 0).toLocaleString()}
                      </td>
                      <td>
                        <span style={{ textTransform: 'uppercase', fontSize: '0.7rem', fontWeight: 700, padding: '0.2rem 0.5rem', borderRadius: '6px', background: '#f1f5f9' }}>
                          {tx.paymentMode || 'Cash'}
                        </span>
                        {tx.referenceNumber && (
                          <div style={{ fontSize: '0.7rem', fontFamily: 'monospace', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                            {tx.referenceNumber}
                          </div>
                        )}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
                      No manual payments recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
