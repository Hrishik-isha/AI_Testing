import { useState, useEffect } from 'react';
import { saveJiraConnection, testJiraConnection, getConnections } from '../api';

const CONNECTORS = [
  { id: 'jira', name: 'Jira', status: 'available', icon: '🔷', desc: 'Import requirements and user stories from Atlassian Jira', features: ['Requirements import', 'User stories', 'Acceptance criteria'] },
  { id: 'testrail', name: 'TestRail', status: 'coming-soon', icon: '🧪', desc: 'Import existing test cases and test suites from TestRail', features: ['Test cases', 'Test suites', 'Test runs'] },
  { id: 'zephyr', name: 'Zephyr', status: 'coming-soon', icon: '⚡', desc: 'Sync test cases from Zephyr Scale or Zephyr Squad', features: ['Test cases', 'Test cycles', 'Test execution'] },
  { id: 'xray', name: 'Xray', status: 'coming-soon', icon: '✖', desc: 'Import test cases and test plans from Xray', features: ['Test cases', 'Test plans'] },
  { id: 'qase', name: 'Qase', status: 'coming-soon', icon: '📋', desc: 'Import test cases and test plans from Qase', features: ['Test cases', 'Test plans'] },
  { id: 'ado', name: 'Azure DevOps', status: 'coming-soon', icon: '☁️', desc: 'Import test plans and test cases from Azure', features: ['Test plans', 'Test cases'] }
];

function SetupStep({ onConnectionSelected, selectedConnection }) {
  const [connections, setConnections] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [selectedId, setSelectedId] = useState(selectedConnection?.id || '');
  const [form, setForm] = useState({ name: '', url: '', email: '', apiToken: '' });
  const [testResult, setTestResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadConnections();
  }, []);

  async function loadConnections() {
    try {
      const res = await getConnections('jira');
      setConnections(res.data);
      if (res.data.length > 0 && !selectedId) {
        setSelectedId(res.data[0].id);
      }
    } catch (e) {
      console.error('Failed to load connections:', e);
    }
  }

  async function handleTestConnection() {
    setLoading(true);
    setTestResult(null);
    try {
      const res = await testJiraConnection({
        url: form.url,
        email: form.email,
        apiToken: form.apiToken
      });
      setTestResult(res.data);
    } catch (e) {
      setTestResult({ success: false, message: e.response?.data?.error || e.message });
    }
    setLoading(false);
  }

  async function handleSaveConnection() {
    setSaving(true);
    try {
      const res = await saveJiraConnection(form);
      setConnections(prev => [res.data, ...prev]);
      setSelectedId(res.data.id);
      setShowForm(false);
      setForm({ name: '', url: '', email: '', apiToken: '' });
      setTestResult(null);
    } catch (e) {
      setTestResult({ success: false, message: e.response?.data?.error || e.message });
    }
    setSaving(false);
  }

  function handleContinue() {
    const conn = connections.find(c => c.id === selectedId);
    if (conn) onConnectionSelected(conn);
  }

  return (
    <div>
      {/* Jira Connection Section */}
      <div className="card">
        <div className="card-header">
          <h2>Jira Connection</h2>
          <p>Connect to your Jira instance to fetch requirements</p>
        </div>

        {/* Existing connections dropdown */}
        {connections.length > 0 && !showForm && (
          <>
            <div className="form-group">
              <label className="form-label">Select Jira Connection</label>
              <select
                className="form-select"
                value={selectedId}
                onChange={(e) => setSelectedId(e.target.value)}
              >
                {connections.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.config?.url})
                  </option>
                ))}
              </select>
            </div>
            <button className="btn btn-secondary" onClick={() => setShowForm(true)}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9"/></svg>
              Add New Connection
            </button>
          </>
        )}

        {/* New connection form */}
        {(showForm || connections.length === 0) && (
          <>
            {connections.length > 0 && (
              <button className="btn btn-secondary" style={{ marginBottom: 16 }} onClick={() => { setShowForm(false); setTestResult(null); }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                Cancel
              </button>
            )}

            <hr style={{ border: 'none', borderTop: '1px solid var(--gray-200)', margin: '16px 0' }} />

            <div className="form-group">
              <label className="form-label">Connection Name <span className="required">*</span></label>
              <input className="form-input" placeholder="e.g., VWO Production" value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Jira URL <span className="required">*</span></label>
              <input className="form-input" placeholder="https://yourcompany.atlassian.net" value={form.url} onChange={e => setForm(p => ({ ...p, url: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Jira Email <span className="required">*</span></label>
              <input className="form-input" type="email" placeholder="your-email@company.com" value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">API Token <span className="required">*</span></label>
              <input className="form-input" type="password" placeholder="Your Jira API token" value={form.apiToken} onChange={e => setForm(p => ({ ...p, apiToken: e.target.value }))} />
              <span className="form-hint">Generate at: https://id.atlassian.com/manage-profile/security/api-tokens</span>
            </div>

            {testResult && (
              <div className={`alert ${testResult.success ? 'success' : 'error'}`}>
                {testResult.success ? '✓' : '✕'} {testResult.message}
              </div>
            )}

            <div style={{ display: 'flex', gap: 10, marginTop: 8 }}>
              <button
                className="btn btn-secondary"
                onClick={handleTestConnection}
                disabled={loading || !form.url || !form.email || !form.apiToken}
              >
                {loading ? <span className="spinner" /> : null}
                Test Connection
              </button>
              <button
                className="btn btn-primary"
                onClick={handleSaveConnection}
                disabled={saving || !form.name || !form.url || !form.email || !form.apiToken}
              >
                {saving ? <span className="spinner" /> : null}
                Save Connection
              </button>
            </div>
          </>
        )}
      </div>

      {/* Continue Button */}
      {(connections.length > 0 && !showForm) && (
        <button className="btn btn-primary btn-full" onClick={handleContinue} disabled={!selectedId}>
          Continue to Fetch Issues
        </button>
      )}

      {/* Import from Test Management Tools */}
      <div className="card" style={{ marginTop: 24 }}>
        <div className="card-header">
          <h2>Import from Test Management Tools</h2>
          <p>Connect to your existing test case repositories and management platforms</p>
        </div>
        <div className="connector-grid">
          {CONNECTORS.map(c => (
            <div key={c.id} className={`connector-card ${c.status === 'available' && selectedId ? 'active' : ''}`}>
              <div className="connector-card-header">
                <div className="connector-icon">{c.icon}</div>
                <h3>{c.name}</h3>
                <span className={`connector-status ${c.status}`}>
                  {c.status === 'available' ? '✓ Connected' : 'Coming Soon'}
                </span>
              </div>
              {c.status === 'available' && <span className="status-badge success" style={{ marginTop: 4 }}>Available</span>}
              <p>{c.desc}</p>
              <div className="connector-features">
                <strong>Key Features:</strong>
                <ul>
                  {c.features.map((f, i) => <li key={i}>{f}</li>)}
                </ul>
              </div>
              <div style={{ marginTop: 12 }}>
                {c.status === 'available' ? (
                  <button className="btn btn-primary btn-sm" style={{ width: '100%' }}>Manage Connection</button>
                ) : (
                  <button className="btn btn-secondary btn-sm" style={{ width: '100%' }}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>
                    Notify Me
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default SetupStep;
