import { useState, useEffect } from 'react';
import { generateTestPlan, getLlmConnections } from '../api';

function ReviewStep({ connection, issues, selectedIssues, setSelectedIssues, projectInfo, additionalContext, setAdditionalContext, onGenerate, onRefreshIssues }) {
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState(null);
  const [llmConnections, setLlmConnections] = useState([]);
  const [selectedLlm, setSelectedLlm] = useState('');
  const [expandedIssues, setExpandedIssues] = useState([]);

  function toggleExpand(key) {
    setExpandedIssues(prev => 
      prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key]
    );
  }

  function renderDescription(desc) {
    if (!desc) return <em style={{ opacity: 0.6 }}>No description provided.</em>;
    if (typeof desc === 'string') return desc;
    try {
      if (desc.content) {
        // Attempt very simple ADF text extraction if possible
        let extracted = '';
        const extractText = (nodes) => {
          if (!nodes) return;
          nodes.forEach(node => {
            if (node.type === 'text') extracted += node.text;
            if (node.type === 'paragraph') extracted += '\n';
            if (node.content) extractText(node.content);
          });
        };
        extractText(desc.content);
        if (extracted.trim()) return extracted.trim();
      }
      return JSON.stringify(desc, null, 2);
    } catch (e) {
      return String(desc);
    }
  }

  useEffect(() => {
    loadLlmConnections();
  }, []);

  async function loadLlmConnections() {
    try {
      const res = await getLlmConnections();
      setLlmConnections(res.data);
      const defaultConn = res.data.find(c => c.isDefault) || res.data[0];
      if (defaultConn) setSelectedLlm(defaultConn.id);
    } catch (e) {
      console.error('Failed to load LLM connections:', e);
    }
  }

  function toggleIssue(key) {
    setSelectedIssues(prev =>
      prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key]
    );
  }

  function toggleAll() {
    if (selectedIssues.length === issues.length) {
      setSelectedIssues([]);
    } else {
      setSelectedIssues(issues.map(i => i.key));
    }
  }

  async function handleGenerate() {
    if (selectedIssues.length === 0) return;
    setGenerating(true);
    setError(null);
    try {
      const selectedIssueData = issues.filter(i => selectedIssues.includes(i.key));
      const fullLlmConnection = llmConnections.find(c => c.id === selectedLlm);
      
      const res = await generateTestPlan({
        connection: connection || null,
        llmConnection: fullLlmConnection || null,
        issues: selectedIssueData,
        projectKey: projectInfo.projectKey,
        productName: projectInfo.productName,
        sprintVersion: projectInfo.sprintVersion,
        additionalContext
      });
      onGenerate(res.data);
    } catch (e) {
      setError(e.response?.data?.error || e.message);
    }
    setGenerating(false);
  }

  return (
    <div>
      {/* Connection bar */}
      <div className="connection-bar">
        <div className="connection-bar-left">
          <span className="dot"></span>
          {connection?.name} ({connection?.config?.url})
        </div>
        <button className="btn btn-sm btn-secondary" onClick={onRefreshIssues}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="23,4 23,10 17,10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>
          Refresh Issues
        </button>
      </div>

      {/* LLM Selection */}
      {llmConnections.length > 0 && (
        <div className="card">
          <div className="card-header">
            <h2>AI Model</h2>
            <p>Select the LLM to use for generating the test plan</p>
          </div>
          <div className="form-group">
            <select className="form-select" value={selectedLlm} onChange={e => setSelectedLlm(e.target.value)}>
              {llmConnections.map(c => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.provider}{c.config?.model ? ` — ${c.config.model}` : ''})
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {llmConnections.length === 0 && (
        <div className="alert info">
          No LLM connection configured. Please add one in <a href="/settings" style={{ fontWeight: 600 }}>Settings</a> before generating.
        </div>
      )}

      {/* Additional Context */}
      <div className="card">
        <div className="card-header">
          <h2>Additional Context & Notes</h2>
          <p>Add any additional context, special requirements, or constraints</p>
        </div>
        <textarea
          className="form-textarea"
          placeholder="Add any additional context about the testing approach, special requirements, constraints, team structure, or specific areas of focus..."
          value={additionalContext}
          onChange={e => setAdditionalContext(e.target.value)}
          rows={5}
        />
      </div>

      {/* Issue List */}
      <div className="card">
        <div className="card-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <h2>Review Jira Issues ({issues.length})</h2>
            <p>Issues that will be used to generate the test plan</p>
          </div>
          <button className="btn btn-sm btn-secondary" onClick={toggleAll}>
            {selectedIssues.length === issues.length ? 'Deselect All' : 'Select All'}
          </button>
        </div>

        {issues.length === 0 ? (
          <div className="empty-state" style={{ padding: '40px 20px' }}>
            <h3>No issues found</h3>
            <p>Go back to fetch issues from your Jira project</p>
          </div>
        ) : (
          <div className="issue-list">
            {issues.map(issue => {
              const isExpanded = expandedIssues.includes(issue.key);
              return (
                <div key={issue.key} style={{ borderBottom: '1px solid var(--gray-100)' }}>
                  <div className="issue-item" style={{ borderBottom: 'none' }}>
                    <input
                      type="checkbox"
                      checked={selectedIssues.includes(issue.key)}
                      onChange={() => toggleIssue(issue.key)}
                    />
                    <span className="issue-key">{issue.key}</span>
                    <span className="issue-summary" style={{ flex: 1 }}>{issue.summary}</span>
                    <span className="issue-type">{issue.type}</span>
                    <span className={`issue-priority ${issue.priority}`}>{issue.priority}</span>
                    <button 
                      className="btn btn-sm btn-secondary" 
                      onClick={() => toggleExpand(issue.key)}
                      style={{ marginLeft: '10px' }}
                    >
                      {isExpanded ? 'Hide' : 'Preview'}
                    </button>
                  </div>
                  {isExpanded && (
                    <div style={{ padding: '0 16px 16px 44px' }}>
                      <div style={{ background: 'var(--gray-50)', borderRadius: '6px', padding: '12px', fontSize: '13px', whiteSpace: 'pre-wrap', color: 'var(--gray-600)', border: '1px solid var(--gray-200)' }}>
                        <strong>Description:</strong>
                        <div style={{ marginTop: '6px' }}>
                          {renderDescription(issue.description)}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {error && <div className="alert error">✕ {error}</div>}

      {/* Generate Button */}
      <button
        className="btn btn-primary btn-full"
        onClick={handleGenerate}
        disabled={generating || selectedIssues.length === 0 || llmConnections.length === 0}
      >
        {generating ? (
          <>
            <span className="spinner" />
            Generating Test Plan...
          </>
        ) : (
          <>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="1"/></svg>
            Generate Test Plan
          </>
        )}
      </button>
    </div>
  );
}

export default ReviewStep;
