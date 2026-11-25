import React from 'react';
import { ArrowRight, Shield, Key, Building, Zap, CheckCircle, Activity, Cpu, Lock, Server } from 'lucide-react';

export default function LandingPage({ onOpenAuth }) {
  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(180deg, #FFFFFF 0%, #F4F5F9 100%)' }}>
      {/* Top Header */}
      <header style={{ maxWidth: '1280px', margin: '0 auto', padding: '1.5rem 2rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
          <div style={{ width: '36px', height: '36px', background: 'var(--accent-gradient)', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: 'var(--shadow-pill)' }}>
            <Zap size={20} color="#ffffff" />
          </div>
          <span style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--text-heading)', letterSpacing: '-0.03em' }}>
            logoipsum<span style={{ color: 'var(--accent-indigo)' }}>•</span>
          </span>
        </div>

        <nav style={{ display: 'flex', alignItems: 'center', gap: '2rem' }}>
          <a href="#features" style={{ color: 'var(--text-secondary)', textDecoration: 'none', fontSize: '0.9rem', fontWeight: 600 }}>Features</a>
          <a href="#models" style={{ color: 'var(--text-secondary)', textDecoration: 'none', fontSize: '0.9rem', fontWeight: 600 }}>AI Models</a>
          <a href="#architecture" style={{ color: 'var(--text-secondary)', textDecoration: 'none', fontSize: '0.9rem', fontWeight: 600 }}>Architecture</a>
        </nav>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
          <button
            onClick={() => onOpenAuth('login')}
            className="btn-white-pill"
          >
            Sign In
          </button>
          <button
            onClick={() => onOpenAuth('register')}
            className="btn-dark-pill"
          >
            Register Workspace <ArrowRight size={15} />
          </button>
        </div>
      </header>

      {/* Hero Section */}
      <section style={{ maxWidth: '1200px', margin: '0 auto', padding: '4rem 2rem 5rem', textAlign: 'center' }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', background: '#ffffff', border: '1px solid #e2e8f0', padding: '0.4rem 1rem', borderRadius: 'var(--radius-pill)', boxShadow: '0 2px 6px rgba(0,0,0,0.04)', marginBottom: '1.75rem' }}>
          <span style={{ background: 'var(--accent-indigo)', color: '#fff', fontSize: '0.7rem', fontWeight: 700, padding: '0.15rem 0.5rem', borderRadius: 'var(--radius-pill)' }}>ENTERPRISE</span>
          <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
            Self-Hosted Multi-Tenant AI Gateway with Upstash Redis Rate Limiting
          </span>
        </div>

        <h1 style={{ fontSize: '3.75rem', fontWeight: 800, color: 'var(--text-heading)', letterSpacing: '-0.04em', lineHeight: 1.15, maxWidth: '920px', margin: '0 auto 1.5rem' }}>
          Production AI Gateway For Multi-Tenant Engineering Workloads
        </h1>

        <p style={{ fontSize: '1.15rem', color: 'var(--text-secondary)', maxWidth: '720px', margin: '0 auto 2.5rem', lineHeight: 1.6 }}>
          A unified, OpenAI-compatible proxy interface to access LLMs, Vision, Voice, and OCR models with real-time token metering, cryptographic scoped API keys, and offline billing management.
        </p>

        <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', marginBottom: '4.5rem' }}>
          <button
            onClick={() => onOpenAuth('register')}
            className="btn-gradient-pill"
            style={{ padding: '0.85rem 2rem', fontSize: '1rem' }}
          >
            Register Company Workspace <ArrowRight size={18} />
          </button>

          <button
            onClick={() => onOpenAuth('login')}
            className="btn-white-pill"
            style={{ padding: '0.85rem 2rem', fontSize: '1rem' }}
          >
            Sign In with Account
          </button>
        </div>

        {/* Hero Architecture Card */}
        <div className="card" style={{ padding: '2rem', border: '1px solid #e2e8f0', borderRadius: '28px', boxShadow: '0 25px 60px -15px rgba(17, 24, 39, 0.1)', background: '#ffffff', textAlign: 'left' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-light)', paddingBottom: '1.25rem', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
            <div>
              <h3 style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--text-heading)', margin: 0 }}>Gateway Architecture & Telemetry</h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', margin: '0.2rem 0 0' }}>Live verified security and proxy subsystems</p>
            </div>
            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
              <span className="badge-mint">● Upstash Redis: 60s Sliding Window</span>
              <span className="badge-indigo">OpenAI Compatible: /v1/*</span>
              <span className="badge-amber">SHA-256 Key Vault</span>
            </div>
          </div>

          {/* Architecture Highlights Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.25rem', marginBottom: '1.5rem' }}>
            <div style={{ background: '#f8f9fc', padding: '1.25rem', borderRadius: '18px', border: '1px solid var(--border-light)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--accent-indigo)', fontWeight: 700, fontSize: '0.85rem' }}>
                <Key size={16} /> Scoped Key Scopes
              </div>
              <div style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-heading)', margin: '0.5rem 0 0.25rem' }}>Fine-Grained RBAC</div>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: 0 }}>Restrict keys to LLM, Vision, Audio, or OCR</p>
            </div>

            <div style={{ background: '#f8f9fc', padding: '1.25rem', borderRadius: '18px', border: '1px solid var(--border-light)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#10b981', fontWeight: 700, fontSize: '0.85rem' }}>
                <Zap size={16} /> Sub-Millisecond Redis
              </div>
              <div style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-heading)', margin: '0.5rem 0 0.25rem' }}>Sliding Window</div>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: 0 }}>Per-client, per-model, and per-key rate limits</p>
            </div>

            <div style={{ background: '#f8f9fc', padding: '1.25rem', borderRadius: '18px', border: '1px solid var(--border-light)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#3b82f6', fontWeight: 700, fontSize: '0.85rem' }}>
                <Cpu size={16} /> Unified Proxy
              </div>
              <div style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-heading)', margin: '0.5rem 0 0.25rem' }}>/v1/chat/completions</div>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: 0 }}>Drop-in replacement for any OpenAI client SDK</p>
            </div>

            <div style={{ background: '#f8f9fc', padding: '1.25rem', borderRadius: '18px', border: '1px solid var(--border-light)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#f59e0b', fontWeight: 700, fontSize: '0.85rem' }}>
                <Building size={16} /> Offline Billing
              </div>
              <div style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-heading)', margin: '0.5rem 0 0.25rem' }}>Manual Credit Ledger</div>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: 0 }}>Record offline payments and grant tokens directly</p>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Section */}
      <section id="features" style={{ maxWidth: '1200px', margin: '0 auto', padding: '4rem 2rem' }}>
        <div style={{ textAlign: 'center', marginBottom: '3.5rem' }}>
          <h2 style={{ fontSize: '2.5rem', fontWeight: 800, color: 'var(--text-heading)' }}>Engineered For Production AI Workloads</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '1rem', marginTop: '0.5rem' }}>Security, microsecond rate limiting, and developer ergonomics.</p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.5rem' }}>
          <div className="card">
            <div style={{ width: '48px', height: '48px', borderRadius: '14px', background: 'var(--accent-soft)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1.25rem' }}>
              <Key size={24} color="#4f46e5" />
            </div>
            <h3 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '0.5rem' }}>Cryptographic API Keys</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.6 }}>
              Raw keys generated via 32-character base62 nanoid and hashed with SHA-256. Zero plaintext keys in MongoDB.
            </p>
          </div>

          <div className="card">
            <div style={{ width: '48px', height: '48px', borderRadius: '14px', background: 'var(--color-mint-soft)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1.25rem' }}>
              <Shield size={24} color="#10b981" />
            </div>
            <h3 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '0.5rem' }}>Redis Sliding Window Limiter</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.6 }}>
              Protects against burst attacks with microsecond accuracy via Upstash Redis Sorted Sets (ZSET). Fully resilient with memory fallback.
            </p>
          </div>

          <div className="card">
            <div style={{ width: '48px', height: '48px', borderRadius: '14px', background: 'var(--color-amber-soft)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1.25rem' }}>
              <Building size={24} color="#f59e0b" />
            </div>
            <h3 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '0.5rem' }}>Super Admin Multi-Tenant Portal</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.6 }}>
              Onboard companies, adjust model token costs, record offline cash/UPI payments, and allocate API credits without external payment gateways.
            </p>
          </div>
        </div>
      </section>

      {/* Models Section */}
      <section id="models" style={{ maxWidth: '1200px', margin: '0 auto', padding: '2rem 2rem 5rem' }}>
        <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
          <h2 style={{ fontSize: '2.25rem', fontWeight: 800, color: 'var(--text-heading)' }}>Multi-Modal AI Capabilities</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '1rem', marginTop: '0.5rem' }}>
            Unified gateway endpoints for text, vision, speech, and document parsing
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1.25rem' }}>
          <div className="card" style={{ borderLeft: '4px solid #4f46e5' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#4f46e5', textTransform: 'uppercase' }}>LLM Chat Completions</span>
            <h4 style={{ fontSize: '1.1rem', fontWeight: 800, margin: '0.5rem 0 0.25rem' }}>OpenAI /v1 Compatible</h4>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: 0 }}>GPT-4o, Claude 3.5, Gemini 1.5, DeepSeek, and LLaMA 3.</p>
          </div>

          <div className="card" style={{ borderLeft: '4px solid #10b981' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#10b981', textTransform: 'uppercase' }}>Vision & Face Analysis</span>
            <h4 style={{ fontSize: '1.1rem', fontWeight: 800, margin: '0.5rem 0 0.25rem' }}>DeepFace & RemBG</h4>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: 0 }}>Face verification, background removal, and object detection.</p>
          </div>

          <div className="card" style={{ borderLeft: '4px solid #f59e0b' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#f59e0b', textTransform: 'uppercase' }}>Voice & Transcription</span>
            <h4 style={{ fontSize: '1.1rem', fontWeight: 800, margin: '0.5rem 0 0.25rem' }}>Faster-Whisper</h4>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: 0 }}>High-speed multilingual speech-to-text with timestamping.</p>
          </div>

          <div className="card" style={{ borderLeft: '4px solid #9333ea' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#9333ea', textTransform: 'uppercase' }}>Document Intelligence</span>
            <h4 style={{ fontSize: '1.1rem', fontWeight: 800, margin: '0.5rem 0 0.25rem' }}>PaddleOCR & Embeddings</h4>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: 0 }}>Structured table extraction and BGE semantic embeddings.</p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer style={{ borderTop: '1px solid var(--border-light)', background: '#ffffff', padding: '3rem 2rem', textAlign: 'center' }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Zap size={20} color="#4f46e5" />
            <span style={{ fontWeight: 800 }}>logoipsum•</span>
          </div>
          <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
            © 2026 NeuroAI Multi-Tenant Gateway. All rights reserved.
          </div>
          <div style={{ display: 'flex', gap: '1.5rem' }}>
            <button onClick={() => onOpenAuth('login')} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 600 }}>Sign In</button>
            <button onClick={() => onOpenAuth('register')} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 600 }}>Register Workspace</button>
          </div>
        </div>
      </footer>
    </div>
  );
}
