import { useState } from 'react';
import { fetchJiraIssues } from '../api';

function FetchIssuesStep({ connection, onIssuesFetched, onChangeConnection }) {
  const [productName, setProductName] = useState('');
  const [projectKey, setProjectKey] = useState('');
  const [sprintVersion, setSprintVersion] = useState('');
  const [additionalContext, setAdditionalContext] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  async function handleFetch() {
    if (!projectKey) return;
    setLoading(true);
    setError(null);
    try {
      // Build the full connection object the backend expects
      const connPayload = {
        type: connection.type || 'jira',
        config: connection.config || {
          url: connection.url,
          email: connection.email,
          apiToken: connection.apiToken
        }
      };
      const res = await fetchJiraIssues({
        connection: connPayload,
        projectKey: projectKey.trim(),
        sprintVersion: sprintVersion || undefined
      });
      onIssuesFetched(res.data.issues, { productName, projectKey: projectKey.trim(), sprintVersion });
    } catch (e) {
      setError(e.response?.data?.error || e.message);
    }
    setLoading(false);
  }

  if (!connection) {
    return (
      <div className="card">
        <div className="empty-state">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><polyline points="13,2 13,9 20,9"/></svg>
          <h3>No connection selected</h3>
          <p>Go back to Setup to select a Jira connection</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="card">
        <div className="card-header">
          <h2>Fetch Jira Requirements</h2>
          <p>Enter project details to fetch user stories and requirements</p>
        </div>

        {/* Connection info bar */}
        <div className="connection-bar">
          <div className="connection-bar-left">
            <span className="dot"></span>
            <strong>Connected to:</strong> {connection.name} ({connection.config?.url})
          </div>
          <button className="btn btn-sm btn-secondary" onClick={onChangeConnection}>Change</button>
        </div>

        {/* Form fields */}
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Product Name</label>
            <input className="form-input" placeholder="e.g., App.vwo.com" value={productName} onChange={e => setProductName(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Project Key or Issue Key <span className="required">*</span></label>
            <input className="form-input" placeholder="e.g., SCRUM or SCRUM-8" value={projectKey} onChange={e => setProjectKey(e.target.value)} />
          </div>
        </div>
        <div className="form-group">
          <label className="form-label">Sprint/Fix Version (Optional)</label>
          <input className="form-input" placeholder="e.g., Sprint 15 or leave empty for all open issues" value={sprintVersion} onChange={e => setSprintVersion(e.target.value)} />
        </div>
        <div className="form-group">
          <label className="form-label">Additional Context (Optional)</label>
          <textarea className="form-textarea" placeholder="Any additional information about the product, testing goals, or constraints..." value={additionalContext} onChange={e => setAdditionalContext(e.target.value)} />
        </div>

        {error && <div className="alert error">✕ {error}</div>}

        <button className="btn btn-primary btn-full" onClick={handleFetch} disabled={loading || !projectKey}>
          {loading ? (
            <>
              <span className="spinner" />
              Fetching Issues...
            </>
          ) : (
            <>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7,10 12,15 17,10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
              Fetch Jira Issues
            </>
          )}
        </button>
      </div>
    </div>
  );
}

export default FetchIssuesStep;
