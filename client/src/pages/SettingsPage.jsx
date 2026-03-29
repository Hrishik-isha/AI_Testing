import { useState, useEffect } from 'react';
import {
  getLlmConnections, saveLlmConnection, testLlmConnection, deleteLlmConnection,
  getConnections, deleteConnection, saveJiraConnection, testJiraConnection
} from '../api';

const PROVIDERS = [
  { id: 'ollama', name: 'Ollama (Local)', requiresApiKey: false, defaultBaseUrl: 'http://localhost:11434', placeholder: 'llama3' },
  { id: 'groq', name: 'GROQ', requiresApiKey: true, defaultBaseUrl: 'https://api.groq.com/openai/v1', placeholder: 'llama-3.3-70b-versatile' },
  { id: 'grok', name: 'Grok (xAI)', requiresApiKey: true, defaultBaseUrl: 'https://api.x.ai/v1', placeholder: 'grok-3' }
];

function SettingsPage() {
  // LLM state
  const [llmConnections, setLlmConnections] = useState([]);
  const [llmForm, setLlmForm] = useState({ id: null, name: '', provider: 'ollama', baseUrl: '', apiKey: '', model: '', isDefault: true });
  const [llmTestResult, setLlmTestResult] = useState(null);
  const [llmLoading, setLlmLoading] = useState(false);
  const [llmSaving, setLlmSaving] = useState(false);
  const [showLlmForm, setShowLlmForm] = useState(false);

  // Jira state
  const [jiraConnections, setJiraConnections] = useState([]);
  const [showJiraForm, setShowJiraForm] = useState(false);
  const [jiraForm, setJiraForm] = useState({ id: null, name: '', url: '', email: '', apiToken: '' });
  const [jiraTestResult, setJiraTestResult] = useState(null);
  const [jiraLoading, setJiraLoading] = useState(false);
  const [jiraSaving, setJiraSaving] = useState(false);

  // Save All state
  const [saveAllMsg, setSaveAllMsg] = useState(null);

  useEffect(() => {
    loadAll();
  }, []);

  async function loadAll() {
    try {
      const [llmRes, jiraRes] = await Promise.all([
        getLlmConnections(),
        getConnections('jira')
      ]);
      setLlmConnections(llmRes.data);
      setJiraConnections(jiraRes.data);
    } catch (e) {
      console.error('Failed to load connections:', e);
    }
  }

  // ── LLM handlers ──
  const selectedProvider = PROVIDERS.find(p => p.id === llmForm.provider) || PROVIDERS[0];

  async function handleLlmTest() {
    setLlmLoading(true);
    setLlmTestResult(null);
    try {
      const res = await testLlmConnection({
        provider: llmForm.provider,
        config: {
          baseUrl: llmForm.baseUrl || selectedProvider.defaultBaseUrl,
          apiKey: llmForm.apiKey,
          model: llmForm.model
        }
      });
      setLlmTestResult(res.data);
    } catch (e) {
      setLlmTestResult({ success: false, message: e.response?.data?.error || e.message });
    }
    setLlmLoading(false);
  }

  async function handleLlmSave() {
    setLlmSaving(true);
    try {
      const res = await saveLlmConnection({
        id: llmForm.id,
        name: llmForm.name,
        provider: llmForm.provider,
        baseUrl: llmForm.baseUrl || selectedProvider.defaultBaseUrl,
        apiKey: llmForm.apiKey,
        model: llmForm.model,
        isDefault: llmForm.isDefault
      });
      if (llmForm.id) {
        setLlmConnections(prev => prev.map(c => c.id === llmForm.id ? res.data : c));
      } else {
        setLlmConnections(prev => [res.data, ...prev]);
      }
      setShowLlmForm(false);
      setLlmForm({ id: null, name: '', provider: 'ollama', baseUrl: '', apiKey: '', model: '', isDefault: true });
      setLlmTestResult(null);
    } catch (e) {
      setLlmTestResult({ success: false, message: e.response?.data?.error || e.message });
    }
    setLlmSaving(false);
  }

  function handleEditLlm(conn) {
    setLlmForm({
      id: conn.id,
      name: conn.name,
      provider: conn.provider,
      baseUrl: conn.config?.baseUrl || '',
      apiKey: conn.config?.apiKey || '',
      model: conn.config?.model || '',
      isDefault: conn.isDefault || false
    });
    setShowLlmForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleDeleteLlm(id) {
    try {
      await deleteLlmConnection(id);
      setLlmConnections(prev => prev.filter(c => c.id !== id));
    } catch (e) {
      console.error('Delete failed:', e);
    }
  }

  // ── Jira handlers ──
  async function handleJiraTest() {
    setJiraLoading(true);
    setJiraTestResult(null);
    try {
      const res = await testJiraConnection({
        url: jiraForm.url,
        email: jiraForm.email,
        apiToken: jiraForm.apiToken
      });
      setJiraTestResult(res.data);
    } catch (e) {
      setJiraTestResult({ success: false, message: e.response?.data?.error || e.message });
    }
    setJiraLoading(false);
  }

  async function handleJiraSave() {
    setJiraSaving(true);
    try {
      const res = await saveJiraConnection({
        id: jiraForm.id,
        name: jiraForm.name,
        url: jiraForm.url,
        email: jiraForm.email,
        apiToken: jiraForm.apiToken
      });
      if (jiraForm.id) {
        setJiraConnections(prev => prev.map(c => c.id === jiraForm.id ? res.data : c));
      } else {
        setJiraConnections(prev => [res.data, ...prev]);
      }
      setShowJiraForm(false);
      setJiraForm({ id: null, name: '', url: '', email: '', apiToken: '' });
      setJiraTestResult(null);
    } catch (e) {
      setJiraTestResult({ success: false, message: e.response?.data?.error || e.message });
    }
    setJiraSaving(false);
  }

  function handleEditJira(conn) {
    setJiraForm({
      id: conn.id,
      name: conn.name,
      url: conn.config?.url || '',
      email: conn.config?.email || '',
      apiToken: conn.config?.apiToken || ''
    });
    setShowJiraForm(true);
  }

  async function handleDeleteJira(id) {
    try {
      await deleteConnection(id);
      setJiraConnections(prev => prev.filter(c => c.id !== id));
    } catch (e) {
      console.error('Delete failed:', e);
    }
  }

  function handleSaveAll() {
    setSaveAllMsg({ type: 'success', text: `All connections saved! ${jiraConnections.length} Jira + ${llmConnections.length} LLM connections stored.` });
    setTimeout(() => setSaveAllMsg(null), 4000);
  }

  return (
    <div>
      <div className="page-header">
        <div className="page-header-left">
          <div className="page-header-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4"/></svg>
          </div>
          <div>
            <h1>Settings</h1>
            <p>Manage your connections and preferences</p>
          </div>
        </div>
        <button className="btn btn-primary" onClick={handleSaveAll}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17,21 17,13 7,13 7,21"/><polyline points="7,3 7,8 15,8"/></svg>
          Save All Connections
        </button>
      </div>

      {saveAllMsg && <div className={`alert ${saveAllMsg.type}`}>{saveAllMsg.text}</div>}

      {/* ── LLM Connections ── */}
      <div className="card" style={{ marginBottom: 24 }}>
        <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <h2>LLM Connections</h2>
            <p>Configure AI/LLM providers for test plan generation</p>
          </div>
          {!showLlmForm && (
            <button className="btn btn-secondary" onClick={() => setShowLlmForm(true)}>
              + Add LLM Connection
            </button>
          )}
        </div>

        {/* Existing LLM connections */}
        {llmConnections.length > 0 && (
          <div style={{ marginBottom: showLlmForm ? 20 : 0 }}>
            {llmConnections.map(conn => (
              <div key={conn.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', background: 'var(--gray-50)', borderRadius: 'var(--radius-md)', marginBottom: 8 }}>
                <div>
                  <strong style={{ fontSize: 14 }}>{conn.name}</strong>
                  <span style={{ fontSize: 12, color: 'var(--gray-500)', marginLeft: 8 }}>
                    {conn.provider.toUpperCase()}{conn.config?.model ? ` — ${conn.config.model}` : ''}
                  </span>
                  {conn.isDefault && <span className="status-badge info" style={{ marginLeft: 8, fontSize: 10 }}>Default</span>}
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <span className={`status-badge ${conn.status === 'connected' ? 'success' : conn.status === 'error' ? 'error' : 'warning'}`}>
                    {conn.status}
                  </span>
                  <button className="btn btn-secondary btn-sm" onClick={() => handleEditLlm(conn)}>Edit</button>
                  <button className="btn btn-danger btn-sm" onClick={() => handleDeleteLlm(conn.id)}>Delete</button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* New/Edit LLM form */}
        {showLlmForm && (
          <div style={{ borderTop: llmConnections.length > 0 ? '1px solid var(--gray-200)' : 'none', paddingTop: llmConnections.length > 0 ? 20 : 0 }}>
            <h3 style={{ marginBottom: 16 }}>{llmForm.id ? 'Edit LLM Connection' : 'New LLM Connection'}</h3>
            <div className="form-group">
              <label className="form-label">Connection Name</label>
              <input className="form-input" placeholder="e.g., Local Ollama, GROQ Cloud" value={llmForm.name} onChange={e => setLlmForm(p => ({ ...p, name: e.target.value }))} />
            </div>

            <div className="form-group">
              <label className="form-label">Provider</label>
              <select className="form-select" value={llmForm.provider} onChange={e => setLlmForm(p => ({ ...p, provider: e.target.value, baseUrl: '', apiKey: '' }))}>
                {PROVIDERS.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Base URL</label>
              <input className="form-input" placeholder={selectedProvider.defaultBaseUrl} value={llmForm.baseUrl} onChange={e => setLlmForm(p => ({ ...p, baseUrl: e.target.value }))} />
              <span className="form-hint">Leave empty for default: {selectedProvider.defaultBaseUrl}</span>
            </div>

            {selectedProvider.requiresApiKey && (
              <div className="form-group">
                <label className="form-label">API Key <span className="required">*</span></label>
                <input className="form-input" type="password" placeholder={llmForm.id && !llmForm.apiKey ? '(Unchanged)' : 'Your API key'} value={llmForm.apiKey} onChange={e => setLlmForm(p => ({ ...p, apiKey: e.target.value }))} />
              </div>
            )}

            <div className="form-group">
              <label className="form-label">Model</label>
              <input className="form-input" placeholder={selectedProvider.placeholder} value={llmForm.model} onChange={e => setLlmForm(p => ({ ...p, model: e.target.value }))} />
            </div>

            <div className="form-group" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <input type="checkbox" id="isDefault" checked={llmForm.isDefault} onChange={e => setLlmForm(p => ({ ...p, isDefault: e.target.checked }))} style={{ width: 16, height: 16, accentColor: 'var(--primary-500)' }} />
              <label htmlFor="isDefault" style={{ fontSize: 13, fontWeight: 500, cursor: 'pointer' }}>Set as default LLM connection</label>
            </div>

            {llmTestResult && (
              <div className={`alert ${llmTestResult.success ? 'success' : 'error'}`}>
                {llmTestResult.success ? '✓' : '✕'} {llmTestResult.message}
                {llmTestResult.models?.length > 0 && (
                  <div style={{ marginTop: 6, fontSize: 11, opacity: 0.8 }}>
                    Available models: {llmTestResult.models.slice(0, 8).join(', ')}{llmTestResult.models.length > 8 ? '...' : ''}
                  </div>
                )}
              </div>
            )}

            <div style={{ display: 'flex', gap: 10 }}>
              <button className="btn btn-secondary" onClick={handleLlmTest} disabled={llmLoading || (!llmForm.provider)}>
                {llmLoading ? <span className="spinner" /> : null}
                Test Connection
              </button>
              <button className="btn btn-primary" onClick={handleLlmSave} disabled={llmSaving || !llmForm.name || !llmForm.provider}>
                {llmSaving ? <span className="spinner" /> : null}
                Save Connection
              </button>
              <button className="btn btn-secondary" onClick={() => { setShowLlmForm(false); setLlmForm({ id: null, name: '', provider: 'ollama', baseUrl: '', apiKey: '', model: '', isDefault: true }); setLlmTestResult(null); }}>Cancel</button>
            </div>
          </div>
        )}
      </div>

      {/* ── Jira Connections ── */}
      <div className="card">
        <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <h2>Jira Connections</h2>
            <p>Manage your saved Jira connections</p>
          </div>
          {!showJiraForm && (
            <button className="btn btn-secondary" onClick={() => setShowJiraForm(true)}>
              + Add Jira Connection
            </button>
          )}
        </div>

        {/* Existing Jira connections */}
        {jiraConnections.length > 0 && (
          <div style={{ marginBottom: showJiraForm ? 20 : 0 }}>
            {jiraConnections.map(conn => (
              <div key={conn.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', background: 'var(--gray-50)', borderRadius: 'var(--radius-md)', marginBottom: 8 }}>
                <div>
                  <strong style={{ fontSize: 14 }}>{conn.name}</strong>
                  <span style={{ fontSize: 12, color: 'var(--gray-500)', marginLeft: 8 }}>{conn.config?.url}</span>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <span className={`status-badge ${conn.status === 'connected' ? 'success' : 'warning'}`}>{conn.status}</span>
                  <button className="btn btn-secondary btn-sm" onClick={() => handleEditJira(conn)}>Edit</button>
                  <button className="btn btn-danger btn-sm" onClick={() => handleDeleteJira(conn.id)}>Delete</button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* New/Edit Jira form */}
        {showJiraForm && (
          <div style={{ borderTop: jiraConnections.length > 0 ? '1px solid var(--gray-200)' : 'none', paddingTop: jiraConnections.length > 0 ? 20 : 0 }}>
            <h3 style={{ marginBottom: 16 }}>{jiraForm.id ? 'Edit Jira Connection' : 'New Jira Connection'}</h3>
            <div className="form-group">
              <label className="form-label">Connection Name <span className="required">*</span></label>
              <input className="form-input" placeholder="e.g., VWO Production" value={jiraForm.name} onChange={e => setJiraForm(p => ({ ...p, name: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Jira URL <span className="required">*</span></label>
              <input className="form-input" placeholder="https://yourcompany.atlassian.net" value={jiraForm.url} onChange={e => setJiraForm(p => ({ ...p, url: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Jira Email <span className="required">*</span></label>
              <input className="form-input" type="email" placeholder="your-email@company.com" value={jiraForm.email} onChange={e => setJiraForm(p => ({ ...p, email: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">API Token <span className="required">*</span></label>
              <input className="form-input" type="password" placeholder={jiraForm.id && !jiraForm.apiToken ? '(Unchanged)' : 'Your Jira API token'} value={jiraForm.apiToken} onChange={e => setJiraForm(p => ({ ...p, apiToken: e.target.value }))} />
            </div>

            {jiraTestResult && (
              <div className={`alert ${jiraTestResult.success ? 'success' : 'error'}`}>
                {jiraTestResult.success ? '✓' : '✕'} {jiraTestResult.message}
              </div>
            )}

            <div style={{ display: 'flex', gap: 10 }}>
              <button className="btn btn-secondary" onClick={handleJiraTest} disabled={jiraLoading || !jiraForm.url || !jiraForm.email || !jiraForm.apiToken}>
                {jiraLoading ? <span className="spinner" /> : null}
                Test Connection
              </button>
              <button className="btn btn-primary" onClick={handleJiraSave} disabled={jiraSaving || !jiraForm.name || !jiraForm.url || !jiraForm.email || !jiraForm.apiToken}>
                {jiraSaving ? <span className="spinner" /> : null}
                Save Connection
              </button>
              <button className="btn btn-secondary" onClick={() => { setShowJiraForm(false); setJiraForm({ id: null, name: '', url: '', email: '', apiToken: '' }); setJiraTestResult(null); }}>Cancel</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default SettingsPage;
