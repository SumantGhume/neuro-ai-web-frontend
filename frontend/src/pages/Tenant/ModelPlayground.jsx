import React, { useState, useEffect } from 'react';
import {
  Activity,
  Play,
  Key,
  Sliders,
  Copy,
  Check,
  Zap,
  Clock,
  Terminal,
  ShieldCheck,
  AlertTriangle,
  RefreshCw
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { api } from '../../services/api.js';

export default function ModelPlayground() {
  const { user, isSuperAdmin } = useAuth();
  const [keys, setKeys] = useState([]);
  const [selectedKey, setSelectedKey] = useState('');
  const [model, setModel] = useState('qwen2.5:3b');
  const [systemPrompt, setSystemPrompt] = useState('You are an expert AI assistant powering enterprise workflows.');
  const [userPrompt, setUserPrompt] = useState('Explain the benefits of multi-tenant AI rate limiting in two concise bullet points.');
  const [temperature, setTemperature] = useState(0.3);
  const [maxTokens, setMaxTokens] = useState(1024);

  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState(null);
  const [error, setError] = useState(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedResponse, setCopiedResponse] = useState(false);
  const [codeTab, setCodeTab] = useState('curl');
  const [discoveredModels, setDiscoveredModels] = useState([]);

  useEffect(() => {
    // Fetch user's keys cleanly for hints
    api.tenant.getKeys().then((res) => {
      if (res.success && res.keys && res.keys.length > 0) {
        setKeys(res.keys);
      }
    }).catch(() => {});

    // For admins, dynamically retrieve active models discovered from connected providers
    if (isSuperAdmin && api.providers?.listModels) {
      api.providers.listModels(false).then((res) => {
        if (res.success && Array.isArray(res.models) && res.models.length > 0) {
          setDiscoveredModels(res.models.filter((m) => m.available));
        }
      }).catch(() => {});
    }
  }, [isSuperAdmin]);

  const handleRun = async () => {
    if (!selectedKey.trim()) {
      setError('Please provide or enter an API Key (starts with neuro_live_ or neuro_test_)');
      return;
    }

    setLoading(true);
    setError(null);
    setResponse(null);

    const payload = {
      model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ],
      temperature: Number(temperature),
      max_tokens: Number(maxTokens)
    };

    try {
      const res = await api.gateway.chatCompletions(payload, selectedKey.trim());
      if (res.status >= 200 && res.status < 300) {
        setResponse(res);
      } else {
        const msg = res.data?.error?.message || res.data?.message || `Request failed with status ${res.status}`;
        setError(msg);
      }
    } catch (err) {
      setError(err.message || 'Gateway connection error.');
    } finally {
      setLoading(false);
    }
  };

  const getCurlSnippet = () => `curl -X POST "${window.location.origin}/v1/chat/completions" \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer ${selectedKey || 'neuro_live_your_key_here'}" \\
  -d '{
    "model": "${model}",
    "messages": [
      {"role": "system", "content": "${systemPrompt.replace(/"/g, '\\"')}"},
      {"role": "user", "content": "${userPrompt.replace(/"/g, '\\"')}"}
    ],
    "temperature": ${temperature},
    "max_tokens": ${maxTokens}
  }'`;

  const getPythonSnippet = () => `import requests

url = "${window.location.origin}/v1/chat/completions"
headers = {
    "Content-Type": "application/json",
    "Authorization": "Bearer ${selectedKey || 'neuro_live_your_key_here'}"
}
data = {
    "model": "${model}",
    "messages": [
        {"role": "system", "content": "${systemPrompt.replace(/"/g, '\\"')}"},
        {"role": "user", "content": "${userPrompt.replace(/"/g, '\\"')}"}
    ],
    "temperature": ${temperature},
    "max_tokens": ${maxTokens}
}

response = requests.post(url, headers=headers, json=data)
print(response.json())`;

  const getNodeSnippet = () => `const res = await fetch('${window.location.origin}/v1/chat/completions', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer ${selectedKey || 'neuro_live_your_key_here'}'
  },
  body: JSON.stringify({
    model: '${model}',
    messages: [
      { role: 'system', content: '${systemPrompt.replace(/'/g, "\\'")}' },
      { role: 'user', content: '${userPrompt.replace(/'/g, "\\'")}' }
    ],
    temperature: ${temperature},
    max_tokens: ${maxTokens}
  })
});
const data = await res.json();
console.log(data);`;

  const copyCode = (code) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
      {/* Top Banner Header */}
      <div>
        <h1 className="page-title">
          Interactive AI Gateway Playground
        </h1>
        <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', margin: '0.25rem 0 0' }}>
          Test OpenAI-compatible inference directly through the Redis rate-limited gateway proxy.
        </p>
      </div>

      {/* Main Split Console: Left Config / Prompts | Right Live Output */}
      <div className="grid-split-main">
        {/* Left Column: Input Console */}
        <div className="card-custom" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700, margin: 0 }}>Request Configuration</h2>
            <span style={{ fontSize: '0.75rem', fontWeight: 700, background: 'var(--accent-soft)', color: 'var(--accent-indigo)', padding: '0.2rem 0.6rem', borderRadius: '8px' }}>
              POST /v1/chat/completions
            </span>
          </div>

          {/* API Key Input */}
          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.35rem' }}>
              Bearer API Key *
            </label>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <input
                type="text"
                placeholder="neuro_live_... or neuro_test_..."
                value={selectedKey}
                onChange={(e) => setSelectedKey(e.target.value)}
                style={{
                  flex: 1,
                  padding: '0.65rem 0.85rem',
                  borderRadius: '10px',
                  border: '1px solid var(--border-color)',
                  fontFamily: 'monospace',
                  fontSize: '0.85rem',
                  minWidth: 0
                }}
              />
            </div>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block', marginTop: '0.25rem' }}>
              Paste the secret API key generated in the "API Keys" section.
            </span>
          </div>

          {/* Model Selector, Temperature & Max Tokens */}
          <div className="grid-3col">
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                AI Model
              </label>
              <select
                value={model}
                onChange={(e) => setModel(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.65rem 0.85rem',
                  borderRadius: '10px',
                  border: '1px solid var(--border-color)',
                  fontSize: '0.85rem',
                  fontWeight: 600
                }}
              >
                <option value="qwen2.5:3b">Qwen 2.5 3B (Local GPU)</option>
                <option value="qwen2.5:1.5b">Qwen 2.5 1.5B (Fast Local)</option>
                {discoveredModels
                  .filter((dm) => dm.modelId !== 'qwen2.5:3b' && dm.modelId !== 'qwen2.5:1.5b')
                  .map((dm) => (
                    <option key={dm.modelKey} value={dm.modelId}>
                      {dm.modelName || dm.modelId} ({dm.providerName})
                    </option>
                  ))}
                <option value="gpt-4o">OpenAI GPT-4o (Gateway Alias)</option>
                <option value="gpt-4o-mini">OpenAI GPT-4o-mini (Alias)</option>
                <option value="claude-3-5-sonnet">Claude 3.5 Sonnet (Alias)</option>
                <option value="gemini-1.5-pro">Google Gemini 1.5 Pro (Alias)</option>
                <option value="deepseek-r1">DeepSeek R1 (Reasoning)</option>
                <option value="meta-llama/llama-3-8b">Meta LLaMA 3 8B</option>
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                Temperature
              </label>
              <select
                value={temperature}
                onChange={(e) => setTemperature(Number(e.target.value))}
                style={{
                  width: '100%',
                  padding: '0.65rem 0.75rem',
                  borderRadius: '10px',
                  border: '1px solid var(--border-color)',
                  fontSize: '0.85rem',
                  fontWeight: 600
                }}
              >
                <option value={0.2}>0.2 (Exact / Factual)</option>
                <option value={0.3}>0.3 (Accurate)</option>
                <option value={0.5}>0.5 (Balanced)</option>
                <option value={0.7}>0.7 (Standard)</option>
                <option value={1.0}>1.0 (Creative)</option>
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                Max Tokens
              </label>
              <input
                type="number"
                min="16"
                max="8192"
                value={maxTokens}
                onChange={(e) => setMaxTokens(e.target.value)}
                style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '10px', border: '1px solid var(--border-color)', fontSize: '0.85rem' }}
              />
            </div>
          </div>

          {/* System Prompt */}
          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.35rem' }}>
              System Prompt
            </label>
            <textarea
              rows={2}
              value={systemPrompt}
              onChange={(e) => setSystemPrompt(e.target.value)}
              style={{
                width: '100%',
                padding: '0.65rem 0.85rem',
                borderRadius: '10px',
                border: '1px solid var(--border-color)',
                fontSize: '0.85rem',
                resize: 'vertical'
              }}
            />
          </div>

          {/* User Prompt */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem', flexWrap: 'wrap', gap: '0.4rem' }}>
              <label style={{ fontSize: '0.8rem', fontWeight: 700, margin: 0 }}>
                User Prompt <span style={{ fontWeight: 500, color: 'var(--text-muted)', fontSize: '0.72rem' }}>(Ctrl+Enter to run)</span>
              </label>
              <button
                type="button"
                onClick={() =>
                  setUserPrompt(
                    'Explain the benefits of multi-tenant AI rate limiting.\n\nRequirements:\n- Generate exactly 30 numbered points.\n- Each point must describe a technically distinct benefit.\n- Focus exclusively on benefits directly attributable to rate limiting in multi-tenant AI API gateways.\n- Include tenant fairness, RPM, TPM, concurrency, cost control, quotas, burst handling, resource protection, SLA management, monitoring and abuse prevention.\n- Avoid general SaaS benefits unless directly linked to rate limiting.\n- Do not repeat the same idea using different wording.\n- Do not make unsupported claims about security, DDoS protection, compliance or infrastructure cost.\n- Each point must be one concise sentence.\n- Output only the numbered list.'
                  )
                }
                className="btn-light-pill"
                style={{ padding: '0.2rem 0.6rem', fontSize: '0.72rem' }}
              >
                Load 30-Pt Technical Prompt
              </button>
            </div>
            <textarea
              rows={4}
              value={userPrompt}
              onChange={(e) => setUserPrompt(e.target.value)}
              onKeyDown={(e) => {
                if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && !loading) {
                  e.preventDefault();
                  handleRun();
                }
              }}
              placeholder="Ask anything..."
              style={{
                width: '100%',
                padding: '0.65rem 0.85rem',
                borderRadius: '10px',
                border: '1px solid var(--border-color)',
                fontSize: '0.85rem',
                resize: 'vertical'
              }}
            />
          </div>

          {/* Execute Button */}
          <button
            onClick={handleRun}
            disabled={loading}
            className="btn-dark-pill"
            style={{ width: '100%', justifyContent: 'center', padding: '0.75rem', fontSize: '0.9rem', gap: '0.5rem' }}
          >
            {loading ? <RefreshCw size={18} className="animate-spin" /> : <Play size={18} />}
            {loading ? 'Executing Gateway Call...' : 'Run Model Inference'}
          </button>
        </div>

        {/* Right Column: Response & Live Headers */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {/* Header Metadata Chips */}
          <div className="card-custom" style={{ padding: '1rem 1.25rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.65rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Clock size={16} color="var(--text-secondary)" />
                <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Latency:</span>
                <strong style={{ fontSize: '0.85rem' }}>{response ? `${response.latency}ms` : '—'}</strong>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Zap size={16} color="var(--accent-indigo)" />
                <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Rate Limit Left:</span>
                <strong style={{ fontSize: '0.85rem' }}>
                  {response?.rateLimitRemaining ?? '—'} / {response?.rateLimitLimit ?? '—'}
                </strong>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span
                  style={{
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    padding: '0.2rem 0.6rem',
                    borderRadius: '8px',
                    background: response ? '#dcfce7' : error ? '#fee2e2' : '#f1f5f9',
                    color: response ? '#15803d' : error ? '#b91c1c' : 'var(--text-muted)'
                  }}
                >
                  {response ? '200 OK' : error ? 'Error' : 'Ready'}
                </span>
              </div>
            </div>
          </div>

          {/* Error Banner */}
          {error && (
            <div
              style={{
                padding: '1rem',
                borderRadius: 'var(--radius-md)',
                background: '#fef2f2',
                color: '#991b1b',
                border: '1px solid #fecaca',
                fontSize: '0.85rem',
                display: 'flex',
                alignItems: 'flex-start',
                gap: '0.75rem'
              }}
            >
              <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
              <div>
                <strong>Inference Request Failed:</strong>
                <p style={{ margin: '0.25rem 0 0', fontSize: '0.8rem' }}>{error}</p>
              </div>
            </div>
          )}

          {/* Response Output */}
          <div className="card-custom" style={{ minHeight: '260px', display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', flexWrap: 'wrap', gap: '0.5rem' }}>
              <h3 style={{ fontSize: '0.95rem', fontWeight: 700, margin: 0 }}>Model Response</h3>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                {response?.data?.usage && (
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontFamily: 'monospace' }}>
                    {response.data._meta?.resolved_model ? `${response.data._meta.resolved_model} · ` : ''}
                    {response.data._meta?.tokens_per_sec ? `${response.data._meta.tokens_per_sec} tok/s · ` : ''}
                    {response.data.usage.prompt_tokens} in + {response.data.usage.completion_tokens} out ({response.data.usage.total_tokens} tokens)
                  </span>
                )}
                {response && (
                  <button
                    type="button"
                    onClick={() => {
                      const text = response.data?.choices?.[0]?.message?.content || JSON.stringify(response.data, null, 2);
                      navigator.clipboard.writeText(text);
                      setCopiedResponse(true);
                      setTimeout(() => setCopiedResponse(false), 2000);
                    }}
                    className="btn-white-pill"
                    style={{ padding: '0.2rem 0.6rem', fontSize: '0.72rem' }}
                  >
                    {copiedResponse ? <Check size={12} /> : <Copy size={12} />}
                    {copiedResponse ? 'Copied!' : 'Copy'}
                  </button>
                )}
              </div>
            </div>

            <div
              style={{
                flex: 1,
                background: 'var(--bg-app)',
                borderRadius: '12px',
                padding: '1rem',
                fontSize: '0.85rem',
                lineHeight: 1.6,
                color: 'var(--text-heading)',
                overflowY: 'auto',
                whiteSpace: 'pre-wrap',
                fontFamily: response ? 'inherit' : 'monospace'
              }}
            >
              {response ? (
                response.data?.choices?.[0]?.message?.content || JSON.stringify(response.data, null, 2)
              ) : (
                <span style={{ color: 'var(--text-muted)' }}>
                  {loading ? 'Waiting for model response...' : '// Response output will appear here after clicking "Run Model Inference".'}
                </span>
              )}
            </div>
          </div>

          {/* Code Integration Tab */}
          <div className="card-custom">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', flexWrap: 'wrap', gap: '0.5rem' }}>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                {['curl', 'python', 'node'].map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setCodeTab(tab)}
                    style={{
                      padding: '0.25rem 0.65rem',
                      borderRadius: '8px',
                      border: 'none',
                      background: codeTab === tab ? 'var(--text-heading)' : 'transparent',
                      color: codeTab === tab ? '#ffffff' : 'var(--text-secondary)',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      textTransform: 'uppercase'
                    }}
                  >
                    {tab}
                  </button>
                ))}
              </div>
              <button
                onClick={() =>
                  copyCode(
                    codeTab === 'curl' ? getCurlSnippet() : codeTab === 'python' ? getPythonSnippet() : getNodeSnippet()
                  )
                }
                className="btn-light-pill"
                style={{ padding: '0.25rem 0.65rem', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}
              >
                {copiedCode ? <Check size={13} /> : <Copy size={13} />}
                {copiedCode ? 'Copied!' : 'Copy Code'}
              </button>
            </div>

            <pre
              style={{
                background: '#0f172a',
                color: '#e2e8f0',
                padding: '0.85rem',
                borderRadius: '10px',
                fontSize: '0.75rem',
                overflowX: 'auto',
                margin: 0,
                lineHeight: 1.45
              }}
            >
              {codeTab === 'curl' ? getCurlSnippet() : codeTab === 'python' ? getPythonSnippet() : getNodeSnippet()}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
