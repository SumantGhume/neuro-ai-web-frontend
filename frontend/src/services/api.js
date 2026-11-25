const API_BASE = ''; // Proxied via Vite to http://localhost:5000

async function request(endpoint, options = {}) {
  const token = localStorage.getItem('neuro_token');

  const headers = {
    'Content-Type': 'application/json',
    ...(token && { Authorization: `Bearer ${token}` }),
    ...options.headers
  };

  const config = {
    ...options,
    headers
  };

  if (config.body && typeof config.body === 'object' && !(config.body instanceof FormData)) {
    config.body = JSON.stringify(config.body);
  }

  const response = await fetch(`${API_BASE}${endpoint}`, config);

  if (response.status === 401 && !endpoint.includes('/api/auth/login')) {
    // Session expired or invalid
    localStorage.removeItem('neuro_token');
    window.dispatchEvent(new Event('neuro_auth_expired'));
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const errorMsg = data?.error?.message || data?.message || `Request failed with status ${response.status}`;
    const error = new Error(errorMsg);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

export const api = {
  // Auth endpoints
  auth: {
    login: (credentials) => request('/api/auth/login', { method: 'POST', body: credentials }),
    register: (userData) => request('/api/auth/register', { method: 'POST', body: userData }),
    getMe: () => request('/api/auth/me'),
    updateProfile: (profile) => request('/api/auth/profile', { method: 'PUT', body: profile })
  },

  // Super Admin operations
  admin: {
    getOverview: () => request('/api/admin/overview'),
    listClients: () => request('/api/admin/clients'),
    createClient: (clientData) => request('/api/admin/clients', { method: 'POST', body: clientData }),
    updateClient: (id, updates) => request(`/api/admin/clients/${id}`, { method: 'PATCH', body: updates }),
    addClientCredits: (id, creditData) => request(`/api/admin/clients/${id}/add-credits`, { method: 'POST', body: creditData }),
    addClientKey: (id, keyData) => request(`/api/admin/clients/${id}/keys`, { method: 'POST', body: keyData }),
    
    // Backward-compatible aliases
    listTenants: () => request('/api/admin/tenants'),
    createTenant: (tenantData) => request('/api/admin/tenants', { method: 'POST', body: tenantData }),
    updateTenant: (id, updates) => request(`/api/admin/tenants/${id}`, { method: 'PATCH', body: updates }),
    addCredits: (id, creditData) => request(`/api/admin/tenants/${id}/add-credits`, { method: 'POST', body: creditData }),
    addTenantKey: (id, keyData) => request(`/api/admin/tenants/${id}/keys`, { method: 'POST', body: keyData }),

    getModels: () => request('/api/admin/models'),
    updateModels: (models) => request('/api/admin/models', { method: 'PUT', body: { models } }),
    getSettings: () => request('/api/admin/settings'),
    updateSettings: (settings) => request('/api/admin/settings', { method: 'PUT', body: settings }),
    getTransactions: () => request('/api/admin/transactions')
  },

  // Client operations (formerly tenant operations)
  client: {
    getKeys: () => request('/api/keys'),
    createKey: (keyData) => request('/api/keys', { method: 'POST', body: keyData }),
    revokeKey: (id) => request(`/api/keys/${id}/revoke`, { method: 'PATCH' }),
    rotateKey: (id) => request(`/api/keys/${id}/rotate`, { method: 'POST' }),
    deleteKey: (id) => request(`/api/keys/${id}`, { method: 'DELETE' }),
    getUsageSummary: () => request('/api/usage/summary'),
    getUsageTimeSeries: (days = 7) => request(`/api/usage/time-series?days=${days}`),
    getUsageLogs: (limit = 20, service) => request(`/api/usage/logs?limit=${limit}${service ? `&service=${service}` : ''}`),
    getPlans: () => request('/api/plans'),
    upgradePlan: (planName) => request('/api/plans/upgrade', { method: 'POST', body: { planName } })
  },

  // Backward-compatible tenant alias
  tenant: {
    getKeys: () => request('/api/keys'),
    createKey: (keyData) => request('/api/keys', { method: 'POST', body: keyData }),
    revokeKey: (id) => request(`/api/keys/${id}/revoke`, { method: 'PATCH' }),
    rotateKey: (id) => request(`/api/keys/${id}/rotate`, { method: 'POST' }),
    deleteKey: (id) => request(`/api/keys/${id}`, { method: 'DELETE' }),
    getUsageSummary: () => request('/api/usage/summary'),
    getUsageTimeSeries: (days = 7) => request(`/api/usage/time-series?days=${days}`),
    getUsageLogs: (limit = 20, service) => request(`/api/usage/logs?limit=${limit}${service ? `&service=${service}` : ''}`),
    getPlans: () => request('/api/plans'),
    upgradePlan: (planName) => request('/api/plans/upgrade', { method: 'POST', body: { planName } })
  },

  // Gateway inference execution (Playground)
  gateway: {
    chatCompletions: async (payload, apiKey) => {
      const headers = {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`
      };
      const startTime = performance.now();
      const res = await fetch(`${API_BASE}/v1/chat/completions`, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload)
      });
      const latency = Math.round(performance.now() - startTime);
      const data = await res.json().catch(() => ({}));
      return {
        status: res.status,
        latency,
        rateLimitLimit: res.headers.get('X-RateLimit-Limit'),
        rateLimitRemaining: res.headers.get('X-RateLimit-Remaining'),
        data
      };
    }
  }
};
export default api;
