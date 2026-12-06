import React, { useState, useEffect } from 'react';
import {
  Plus,
  Copy,
  Download,
  Trash2,
  Edit3,
  Upload,
  Play,
  Search
} from 'lucide-react';
import { api } from '../../services/api.js';

const CATEGORIES = [
  'instruction_following',
  'accuracy',
  'hallucination',
  'repetition',
  'coding',
  'structured_output',
  'reasoning',
  'long_context',
  'enterprise_workflow',
  'tool_calling',
  'safety',
  'multilingual',
  'custom'
];

const EVALUATION_METHODS = [
  'exact_match',
  'regex',
  'json_schema',
  'rule_based',
  'keyword',
  'answer_key',
  'semantic_similarity',
  'llm_judge',
  'code_execution',
  'manual'
];

const EMPTY_CASE_FORM = {
  testCode: '',
  name: '',
  category: 'instruction_following',
  subcategory: 'general',
  description: '',
  systemPrompt: '',
  userPrompt: '',
  contextDocument: '',
  expectedOutput: '',
  referenceAnswer: '',
  evaluationMethods: ['rule_based'],
  requiredOutputSchemaText: '',
  expectedCount: '',
  requireNumbered: false,
  answerKeywordsText: '',
  requiredPhrasesText: '',
  forbiddenPhrasesText: '',
  regexPattern: '',
  language: '',
  functionName: '',
  format: '',
  difficulty: 'medium',
  tagsText: '',
  enabled: true,
  requiresManualReview: false
};

export default function BenchmarkSuitesTab({ suites, onRefreshSuites, onQuickExecuteSuite }) {
  const [selectedSuite, setSelectedSuite] = useState(null);
  const [testCases, setTestCases] = useState([]);
  const [search, setSearch] = useState('');
  const [difficultyFilter, setDifficultyFilter] = useState('');
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 10;

  const [showSuiteModal, setShowSuiteModal] = useState(false);
  const [showCaseModal, setShowCaseModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [confirmTarget, setConfirmTarget] = useState(null); // { title, message, onConfirm }
  const [editingSuite, setEditingSuite] = useState(null);
  const [editingCase, setEditingCase] = useState(null);
  const [importJsonText, setImportJsonText] = useState('');
  const [feedback, setFeedback] = useState(null);

  const [suiteForm, setSuiteForm] = useState({ name: '', category: 'custom', description: '', tagsText: '', enabled: true });
  const [caseForm, setCaseForm] = useState(EMPTY_CASE_FORM);

  const loadSuiteCases = async (suite) => {
    setSelectedSuite(suite);
    setPage(1);
    try {
      const res = await api.benchmarks.getSuite(suite._id);
      if (res.success) setTestCases(res.testCases || []);
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    }
  };

  useEffect(() => {
    if (suites.length > 0 && !selectedSuite) {
      loadSuiteCases(suites[0]);
    }
  }, [suites]);

  const handleSaveSuite = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        name: suiteForm.name,
        category: suiteForm.category,
        description: suiteForm.description,
        enabled: suiteForm.enabled,
        tags: suiteForm.tagsText.split(',').map((t) => t.trim()).filter(Boolean)
      };
      if (editingSuite) {
        await api.benchmarks.updateSuite(editingSuite._id, payload);
        setFeedback({ type: 'success', text: `Updated suite '${suiteForm.name}'.` });
      } else {
        await api.benchmarks.createSuite(payload);
        setFeedback({ type: 'success', text: `Created suite '${suiteForm.name}'.` });
      }
      setShowSuiteModal(false);
      await onRefreshSuites();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    }
  };

  const handleDuplicate = async (suite) => {
    try {
      await api.benchmarks.duplicateSuite(suite._id);
      setFeedback({ type: 'success', text: `Duplicated '${suite.name}'.` });
      await onRefreshSuites();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    }
  };

  const handleToggleEnabled = async (suite) => {
    try {
      await api.benchmarks.updateSuite(suite._id, { enabled: !suite.enabled });
      await onRefreshSuites();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    }
  };

  const requestDeleteSuite = (suite) => {
    setConfirmTarget({
      title: 'Delete Test Suite',
      message: `Delete suite '${suite.name}' and all ${suite.testCount} test case(s)? This cannot be undone.`,
      onConfirm: async () => {
        try {
          await api.benchmarks.deleteSuite(suite._id);
          if (selectedSuite?._id === suite._id) {
            setSelectedSuite(null);
            setTestCases([]);
          }
          setConfirmTarget(null);
          await onRefreshSuites();
        } catch (err) {
          setFeedback({ type: 'error', text: err.message });
          setConfirmTarget(null);
        }
      }
    });
  };

  const handleExportSuite = async (suite) => {
    try {
      const res = await api.benchmarks.getSuite(suite._id);
      const blob = new Blob([JSON.stringify(res, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${suite.slug || 'suite'}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    }
  };

  const handleImportCases = async (e) => {
    e.preventDefault();
    if (!selectedSuite) return;
    try {
      const parsed = JSON.parse(importJsonText);
      const arr = Array.isArray(parsed) ? parsed : parsed.testCases;
      if (!Array.isArray(arr)) throw new Error('Expected JSON array of test cases or { testCases: [...] }');
      const res = await api.benchmarks.importCases(selectedSuite._id, arr);
      setShowImportModal(false);
      setImportJsonText('');
      setFeedback({ type: 'success', text: `Imported ${res.importedCount} test case(s).` });
      await onRefreshSuites();
      await loadSuiteCases(selectedSuite);
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    }
  };

  const openAddCase = () => {
    setEditingCase(null);
    setCaseForm({
      ...EMPTY_CASE_FORM,
      category: selectedSuite?.category === 'custom' ? 'instruction_following' : selectedSuite?.category || 'instruction_following'
    });
    setShowCaseModal(true);
  };

  const openEditCase = (tc) => {
    setEditingCase(tc);
    const cfg = tc.evaluationConfig || {};
    setCaseForm({
      testCode: tc.testCode || '',
      name: tc.name || '',
      category: tc.category || 'instruction_following',
      subcategory: tc.subcategory || 'general',
      description: tc.description || '',
      systemPrompt: tc.systemPrompt || '',
      userPrompt: tc.userPrompt || '',
      contextDocument: tc.contextDocument || '',
      expectedOutput: tc.expectedOutput || '',
      referenceAnswer: tc.referenceAnswer || '',
      evaluationMethods: Array.isArray(tc.evaluationMethods) && tc.evaluationMethods.length > 0 ? tc.evaluationMethods : ['rule_based'],
      requiredOutputSchemaText: tc.requiredOutputSchema ? JSON.stringify(tc.requiredOutputSchema, null, 2) : '',
      expectedCount: cfg.expectedCount ?? '',
      requireNumbered: Boolean(cfg.requireNumbered),
      answerKeywordsText: Array.isArray(cfg.answerKeywords) ? cfg.answerKeywords.join(', ') : '',
      requiredPhrasesText: Array.isArray(cfg.requiredPhrases) ? cfg.requiredPhrases.join(', ') : '',
      forbiddenPhrasesText: Array.isArray(cfg.forbiddenPhrases) ? cfg.forbiddenPhrases.join(', ') : '',
      regexPattern: cfg.regexPattern || '',
      language: cfg.language || '',
      functionName: cfg.functionName || '',
      format: cfg.format || '',
      difficulty: tc.difficulty || 'medium',
      tagsText: Array.isArray(tc.tags) ? tc.tags.join(', ') : '',
      enabled: tc.enabled !== false,
      requiresManualReview: Boolean(tc.requiresManualReview)
    });
    setShowCaseModal(true);
  };

  const handleSaveCase = async (e) => {
    e.preventDefault();
    if (!selectedSuite) return;
    try {
      let parsedSchema = null;
      if (caseForm.requiredOutputSchemaText.trim()) {
        parsedSchema = JSON.parse(caseForm.requiredOutputSchemaText);
      }

      const evalConfig = { ...(editingCase?.evaluationConfig || {}) };
      if (caseForm.expectedCount !== '') evalConfig.expectedCount = Number(caseForm.expectedCount);
      else delete evalConfig.expectedCount;
      evalConfig.requireNumbered = Boolean(caseForm.requireNumbered);

      const kwArr = caseForm.answerKeywordsText.split(',').map((s) => s.trim()).filter(Boolean);
      if (kwArr.length > 0) evalConfig.answerKeywords = kwArr;
      else delete evalConfig.answerKeywords;

      const reqArr = caseForm.requiredPhrasesText.split(',').map((s) => s.trim()).filter(Boolean);
      if (reqArr.length > 0) evalConfig.requiredPhrases = reqArr;
      else delete evalConfig.requiredPhrases;

      const forbArr = caseForm.forbiddenPhrasesText.split(',').map((s) => s.trim()).filter(Boolean);
      if (forbArr.length > 0) evalConfig.forbiddenPhrases = forbArr;
      else delete evalConfig.forbiddenPhrases;

      if (caseForm.regexPattern.trim()) evalConfig.regexPattern = caseForm.regexPattern.trim();
      else delete evalConfig.regexPattern;
      if (caseForm.language.trim()) evalConfig.language = caseForm.language.trim();
      else delete evalConfig.language;
      if (caseForm.functionName.trim()) evalConfig.functionName = caseForm.functionName.trim();
      else delete evalConfig.functionName;
      if (caseForm.format.trim()) evalConfig.format = caseForm.format.trim();
      else delete evalConfig.format;

      const payload = {
        suiteId: selectedSuite._id,
        ...(caseForm.testCode.trim() ? { testCode: caseForm.testCode.trim() } : {}),
        name: caseForm.name.trim(),
        category: caseForm.category,
        subcategory: caseForm.subcategory.trim() || 'general',
        description: caseForm.description,
        systemPrompt: caseForm.systemPrompt,
        userPrompt: caseForm.userPrompt,
        contextDocument: caseForm.contextDocument,
        expectedOutput: caseForm.expectedOutput,
        referenceAnswer: caseForm.referenceAnswer,
        evaluationMethods: caseForm.evaluationMethods.length > 0 ? caseForm.evaluationMethods : ['rule_based'],
        evaluationConfig: evalConfig,
        requiredOutputSchema: parsedSchema,
        difficulty: caseForm.difficulty,
        tags: caseForm.tagsText.split(',').map((s) => s.trim()).filter(Boolean),
        enabled: Boolean(caseForm.enabled),
        requiresManualReview: Boolean(caseForm.requiresManualReview)
      };

      if (editingCase) {
        await api.benchmarks.updateTestCase(editingCase._id, payload);
        setFeedback({ type: 'success', text: `Updated test case '${payload.name}'.` });
      } else {
        await api.benchmarks.createTestCase(payload);
        setFeedback({ type: 'success', text: `Added test case '${payload.name}'.` });
      }
      setShowCaseModal(false);
      await onRefreshSuites();
      await loadSuiteCases(selectedSuite);
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    }
  };

  const requestDeleteCase = (tc) => {
    setConfirmTarget({
      title: 'Delete Test Case',
      message: `Remove test case '${tc.testCode} — ${tc.name}'?`,
      onConfirm: async () => {
        try {
          await api.benchmarks.deleteTestCase(tc._id);
          setConfirmTarget(null);
          await onRefreshSuites();
          if (selectedSuite) await loadSuiteCases(selectedSuite);
        } catch (err) {
          setFeedback({ type: 'error', text: err.message });
          setConfirmTarget(null);
        }
      }
    });
  };

  const toggleEvalMethod = (method) => {
    setCaseForm((prev) => ({
      ...prev,
      evaluationMethods: prev.evaluationMethods.includes(method)
        ? prev.evaluationMethods.filter((m) => m !== method)
        : [...prev.evaluationMethods, method]
    }));
  };

  const filteredCases = testCases.filter((tc) => {
    if (difficultyFilter && tc.difficulty !== difficultyFilter) return false;
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      tc.name.toLowerCase().includes(q) ||
      tc.testCode?.toLowerCase().includes(q) ||
      tc.userPrompt?.toLowerCase().includes(q)
    );
  });

  const totalPages = Math.max(1, Math.ceil(filteredCases.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedCases = filteredCases.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {feedback && (
        <div
          style={{
            padding: '0.75rem 1rem',
            borderRadius: '10px',
            background: feedback.type === 'success' ? '#ecfdf5' : '#fef2f2',
            color: feedback.type === 'success' ? '#065f46' : '#991b1b',
            fontSize: '0.84rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '0.75rem'
          }}
        >
          <span>{feedback.text}</span>
          <button type="button" onClick={() => setFeedback(null)} style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', fontWeight: 700 }}>✕</button>
        </div>
      )}

      <div className="grid-split-main">
        {/* Left: Suites List */}
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 700, margin: 0 }}>Test Suites ({suites.length})</h3>
            <button
              onClick={() => {
                setEditingSuite(null);
                setSuiteForm({ name: '', category: 'custom', description: '', tagsText: '', enabled: true });
                setShowSuiteModal(true);
              }}
              className="btn-dark-pill"
              style={{ padding: '0.4rem 0.9rem', fontSize: '0.78rem' }}
            >
              <Plus size={14} /> New Suite
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', maxHeight: '640px', overflowY: 'auto' }}>
            {suites.map((s) => {
              const active = selectedSuite?._id === s._id;
              return (
                <div
                  key={s._id}
                  onClick={() => loadSuiteCases(s)}
                  style={{
                    padding: '0.85rem',
                    borderRadius: '12px',
                    border: `1.5px solid ${active ? 'var(--accent-indigo)' : 'var(--border-light)'}`,
                    background: active ? 'var(--accent-soft-blue)' : '#ffffff',
                    cursor: 'pointer'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                    <strong style={{ fontSize: '0.88rem', color: 'var(--text-heading)' }}>{s.name}</strong>
                    <span className={s.enabled ? 'badge-mint' : 'badge-coral'} style={{ fontSize: '0.68rem' }}>
                      {s.testCount} tests
                    </span>
                  </div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                    {s.category} · v{s.version || 1} {s.lastExecutedAt ? `· Last run ${new Date(s.lastExecutedAt).toLocaleDateString()}` : ''}
                  </div>
                  <div style={{ display: 'flex', gap: '0.35rem', marginTop: '0.6rem', flexWrap: 'wrap' }} onClick={(e) => e.stopPropagation()}>
                    <button onClick={() => onQuickExecuteSuite(s._id)} className="btn-gradient-pill" style={{ padding: '0.25rem 0.65rem', fontSize: '0.7rem' }}>
                      <Play size={11} /> Execute
                    </button>
                    <button
                      onClick={() => {
                        setEditingSuite(s);
                        setSuiteForm({
                          name: s.name,
                          category: s.category,
                          description: s.description || '',
                          tagsText: Array.isArray(s.tags) ? s.tags.join(', ') : '',
                          enabled: s.enabled
                        });
                        setShowSuiteModal(true);
                      }}
                      className="btn-white-pill"
                      style={{ padding: '0.25rem 0.55rem', fontSize: '0.7rem' }}
                      title="Edit Suite"
                    >
                      <Edit3 size={11} />
                    </button>
                    <button onClick={() => handleDuplicate(s)} className="btn-white-pill" style={{ padding: '0.25rem 0.55rem', fontSize: '0.7rem' }} title="Duplicate">
                      <Copy size={11} />
                    </button>
                    <button onClick={() => handleExportSuite(s)} className="btn-white-pill" style={{ padding: '0.25rem 0.55rem', fontSize: '0.7rem' }} title="Export JSON">
                      <Download size={11} />
                    </button>
                    <button onClick={() => handleToggleEnabled(s)} className="btn-white-pill" style={{ padding: '0.25rem 0.55rem', fontSize: '0.7rem' }}>
                      {s.enabled ? 'Disable' : 'Enable'}
                    </button>
                    {!s.isSystemDefault && (
                      <button onClick={() => requestDeleteSuite(s)} className="btn-white-pill" style={{ padding: '0.25rem 0.55rem', fontSize: '0.7rem', color: 'var(--color-coral)' }} title="Delete">
                        <Trash2 size={11} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Test Cases inside Selected Suite */}
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '1rem' }}>
            <div>
              <h3 style={{ fontSize: '1rem', fontWeight: 700, margin: 0 }}>
                {selectedSuite ? `${selectedSuite.name} (${filteredCases.length})` : 'Select a Test Suite'}
              </h3>
              {selectedSuite && <p style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', margin: '0.15rem 0 0' }}>{selectedSuite.description}</p>}
            </div>

            {selectedSuite && (
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button onClick={() => setShowImportModal(true)} className="btn-white-pill" style={{ padding: '0.4rem 0.8rem', fontSize: '0.76rem' }}>
                  <Upload size={13} /> Import JSON
                </button>
                <button onClick={openAddCase} className="btn-dark-pill" style={{ padding: '0.4rem 0.85rem', fontSize: '0.76rem' }}>
                  <Plus size={13} /> Add Case
                </button>
              </div>
            )}
          </div>

          <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.85rem', flexWrap: 'wrap' }}>
            <div style={{ position: 'relative', flex: '1 1 220px' }}>
              <Search size={15} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input
                className="search-input"
                style={{ maxWidth: '100%' }}
                placeholder="Search test code, name, or prompt..."
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              />
            </div>
            <select
              className="input-field"
              style={{ width: '130px', fontSize: '0.78rem' }}
              value={difficultyFilter}
              onChange={(e) => { setDifficultyFilter(e.target.value); setPage(1); }}
            >
              <option value="">All Levels</option>
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', maxHeight: '500px', overflowY: 'auto' }}>
            {pagedCases.length === 0 ? (
              <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                No test cases match the current filter.
              </div>
            ) : (
              pagedCases.map((tc) => (
                <div key={tc._id} style={{ padding: '0.8rem', border: '1px solid var(--border-light)', borderRadius: '10px', background: 'var(--bg-card-subtle)', opacity: tc.enabled === false ? 0.6 : 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                    <div>
                      <span className="badge-indigo" style={{ fontSize: '0.68rem' }}>{tc.testCode}</span>{' '}
                      <strong style={{ fontSize: '0.85rem', marginLeft: '0.35rem' }}>{tc.name}</strong>
                      {tc.enabled === false && <span className="badge-coral" style={{ fontSize: '0.65rem', marginLeft: '0.4rem' }}>Disabled</span>}
                    </div>
                    <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
                      <span className="badge-amber" style={{ fontSize: '0.68rem' }}>{tc.difficulty}</span>
                      <button onClick={() => openEditCase(tc)} style={{ background: 'none', border: 'none', color: 'var(--accent-indigo)', cursor: 'pointer' }} title="Edit test case">
                        <Edit3 size={14} />
                      </button>
                      <button onClick={() => requestDeleteCase(tc)} style={{ background: 'none', border: 'none', color: 'var(--color-coral)', cursor: 'pointer' }} title="Delete test case">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                  <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', margin: '0.4rem 0 0' }}>{tc.userPrompt}</p>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '0.35rem' }}>
                    Evaluators: {(tc.evaluationMethods || []).join(', ')} {tc.requiresManualReview ? ' · Manual review flag' : ''}
                  </div>
                </div>
              ))
            )}
          </div>

          {totalPages > 1 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.85rem', fontSize: '0.78rem' }}>
              <span style={{ color: 'var(--text-muted)' }}>
                Page {safePage} of {totalPages} ({filteredCases.length} cases)
              </span>
              <div style={{ display: 'flex', gap: '0.4rem' }}>
                <button disabled={safePage <= 1} onClick={() => setPage(safePage - 1)} className="btn-white-pill" style={{ padding: '0.25rem 0.7rem', fontSize: '0.74rem' }}>
                  Previous
                </button>
                <button disabled={safePage >= totalPages} onClick={() => setPage(safePage + 1)} className="btn-white-pill" style={{ padding: '0.25rem 0.7rem', fontSize: '0.74rem' }}>
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Create/Edit Suite Modal */}
      {showSuiteModal && (
        <div className="modal-overlay" onClick={() => setShowSuiteModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 800, marginBottom: '0.9rem' }}>
              {editingSuite ? 'Edit Benchmark Suite' : 'Create Benchmark Suite'}
            </h3>
            <form onSubmit={handleSaveSuite} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700, display: 'block', marginBottom: '0.25rem' }}>Suite Name *</label>
                <input className="input-field" required value={suiteForm.name} onChange={(e) => setSuiteForm({ ...suiteForm, name: e.target.value })} />
              </div>
              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700, display: 'block', marginBottom: '0.25rem' }}>Category</label>
                <select className="input-field" value={suiteForm.category} onChange={(e) => setSuiteForm({ ...suiteForm, category: e.target.value })}>
                  {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700, display: 'block', marginBottom: '0.25rem' }}>Description</label>
                <textarea rows={3} className="input-field" value={suiteForm.description} onChange={(e) => setSuiteForm({ ...suiteForm, description: e.target.value })} />
              </div>
              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700, display: 'block', marginBottom: '0.25rem' }}>Tags (comma-separated)</label>
                <input className="input-field" value={suiteForm.tagsText} onChange={(e) => setSuiteForm({ ...suiteForm, tagsText: e.target.value })} placeholder="sap, production, enterprise" />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
                <button type="button" onClick={() => setShowSuiteModal(false)} className="btn-white-pill">Cancel</button>
                <button type="submit" className="btn-dark-pill">Save Suite</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add / Edit Test Case Modal */}
      {showCaseModal && (
        <div className="modal-overlay" onClick={() => setShowCaseModal(false)}>
          <div className="modal-content" style={{ maxWidth: '640px', maxHeight: '90vh', overflowY: 'auto' }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 800, marginBottom: '0.9rem' }}>
              {editingCase ? `Edit Test Case — ${editingCase.testCode}` : 'Add Custom Test Case'}
            </h3>
            <form onSubmit={handleSaveCase} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div className="grid-2col">
                <input className="input-field" placeholder="Test Code (auto)" value={caseForm.testCode} onChange={(e) => setCaseForm({ ...caseForm, testCode: e.target.value })} />
                <input className="input-field" required placeholder="Test Name *" value={caseForm.name} onChange={(e) => setCaseForm({ ...caseForm, name: e.target.value })} />
              </div>

              <div className="grid-3col">
                <select className="input-field" value={caseForm.category} onChange={(e) => setCaseForm({ ...caseForm, category: e.target.value })}>
                  {CATEGORIES.filter((c) => c !== 'custom').map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
                <input className="input-field" placeholder="Subcategory" value={caseForm.subcategory} onChange={(e) => setCaseForm({ ...caseForm, subcategory: e.target.value })} />
                <select className="input-field" value={caseForm.difficulty} onChange={(e) => setCaseForm({ ...caseForm, difficulty: e.target.value })}>
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                </select>
              </div>

              <textarea rows={2} className="input-field" placeholder="System Prompt (optional)" value={caseForm.systemPrompt} onChange={(e) => setCaseForm({ ...caseForm, systemPrompt: e.target.value })} />
              <textarea rows={3} className="input-field" required placeholder="User Prompt *" value={caseForm.userPrompt} onChange={(e) => setCaseForm({ ...caseForm, userPrompt: e.target.value })} />
              <textarea rows={2} className="input-field" placeholder="Context Document (optional, for Long Context / RAG)" value={caseForm.contextDocument} onChange={(e) => setCaseForm({ ...caseForm, contextDocument: e.target.value })} />

              <div className="grid-2col">
                <input className="input-field" placeholder="Expected Exact Output (optional)" value={caseForm.expectedOutput} onChange={(e) => setCaseForm({ ...caseForm, expectedOutput: e.target.value })} />
                <input className="input-field" placeholder="Reference Answer (optional)" value={caseForm.referenceAnswer} onChange={(e) => setCaseForm({ ...caseForm, referenceAnswer: e.target.value })} />
              </div>

              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 700, display: 'block', marginBottom: '0.35rem' }}>Evaluation Methods</label>
                <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                  {EVALUATION_METHODS.map((m) => {
                    const active = caseForm.evaluationMethods.includes(m);
                    return (
                      <button
                        type="button"
                        key={m}
                        onClick={() => toggleEvalMethod(m)}
                        className={active ? 'btn-dark-pill' : 'btn-white-pill'}
                        style={{ padding: '0.2rem 0.55rem', fontSize: '0.7rem' }}
                      >
                        {m}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid-2col">
                <input type="number" className="input-field" placeholder="Exact Item Count (e.g. 15)" value={caseForm.expectedCount} onChange={(e) => setCaseForm({ ...caseForm, expectedCount: e.target.value })} />
                <input className="input-field" placeholder="Regex Pattern (optional)" value={caseForm.regexPattern} onChange={(e) => setCaseForm({ ...caseForm, regexPattern: e.target.value })} />
                <input className="input-field" placeholder="Answer Keywords (comma-separated)" value={caseForm.answerKeywordsText} onChange={(e) => setCaseForm({ ...caseForm, answerKeywordsText: e.target.value })} />
                <input className="input-field" placeholder="Forbidden Phrases (comma-separated)" value={caseForm.forbiddenPhrasesText} onChange={(e) => setCaseForm({ ...caseForm, forbiddenPhrasesText: e.target.value })} />
              </div>

              <textarea rows={2} className="input-field" placeholder='Required Output JSON Schema (optional JSON, e.g. {"required":["id"]})' value={caseForm.requiredOutputSchemaText} onChange={(e) => setCaseForm({ ...caseForm, requiredOutputSchemaText: e.target.value })} />

              <div style={{ display: 'flex', gap: '1rem', fontSize: '0.8rem', alignItems: 'center', flexWrap: 'wrap' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                  <input type="checkbox" checked={caseForm.requireNumbered} onChange={(e) => setCaseForm({ ...caseForm, requireNumbered: e.target.checked })} />
                  Sequential Numbering
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                  <input type="checkbox" checked={caseForm.requiresManualReview} onChange={(e) => setCaseForm({ ...caseForm, requiresManualReview: e.target.checked })} />
                  Manual Review Recommended
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                  <input type="checkbox" checked={caseForm.enabled} onChange={(e) => setCaseForm({ ...caseForm, enabled: e.target.checked })} />
                  Enabled
                </label>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
                <button type="button" onClick={() => setShowCaseModal(false)} className="btn-white-pill">Cancel</button>
                <button type="submit" className="btn-dark-pill">{editingCase ? 'Update Case' : 'Add Test Case'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Import JSON Modal */}
      {showImportModal && (
        <div className="modal-overlay" onClick={() => setShowImportModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 800, marginBottom: '0.6rem' }}>Import Test Cases (JSON)</h3>
            <form onSubmit={handleImportCases} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <textarea
                rows={8}
                className="input-field"
                required
                placeholder='[{"name": "Custom Test", "userPrompt": "Explain...", "referenceAnswer": "..."}]'
                value={importJsonText}
                onChange={(e) => setImportJsonText(e.target.value)}
              />
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
                <button type="button" onClick={() => setShowImportModal(false)} className="btn-white-pill">Cancel</button>
                <button type="submit" className="btn-dark-pill">Import Cases</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Styled Confirmation Dialog */}
      {confirmTarget && (
        <div className="modal-overlay" onClick={() => setConfirmTarget(null)}>
          <div className="modal-content" style={{ maxWidth: '420px' }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 800, marginBottom: '0.5rem' }}>{confirmTarget.title}</h3>
            <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginBottom: '1.1rem' }}>{confirmTarget.message}</p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
              <button onClick={() => setConfirmTarget(null)} className="btn-white-pill">Cancel</button>
              <button onClick={confirmTarget.onConfirm} className="btn-dark-pill" style={{ background: '#dc2626' }}>Confirm Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
