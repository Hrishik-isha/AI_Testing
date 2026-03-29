import Markdown from 'react-markdown';

function TestPlanStep({ plan }) {
  if (!plan) {
    return (
      <div className="card">
        <div className="empty-state">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" width="64" height="64">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
            <polyline points="14,2 14,8 20,8"/>
            <line x1="16" y1="13" x2="8" y2="13"/>
            <line x1="16" y1="17" x2="8" y2="17"/>
            <polyline points="10,9 9,9 8,9"/>
          </svg>
          <h3>No test plan generated yet</h3>
          <p>Complete the previous steps to generate your test plan</p>
        </div>
      </div>
    );
  }

  function handleCopyMarkdown() {
    navigator.clipboard.writeText(plan.raw_markdown || plan.rawMarkdown || '');
  }

  const markdown = plan.raw_markdown || plan.rawMarkdown || '';
  const safeTitle = (plan.title || 'test-plan').replace(/[^a-zA-Z0-9-_ ]/g, '').trim();
  const filename = `${safeTitle}.md`;

  async function handleDownload() {
    try {
      // The undisputed most reliable way to force a precise filename download in modern Chrome!
      // This bypasses Playwright UUID interception and strict blob routing.
      if (window.showSaveFilePicker) {
        const handle = await window.showSaveFilePicker({
          suggestedName: filename,
          types: [{
            description: 'Markdown File',
            accept: { 'text/markdown': ['.md'] }
          }]
        });
        const writable = await handle.createWritable();
        await writable.write(markdown);
        await writable.close();
      } else {
        // Fallback for standard/older browsers
        const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        setTimeout(() => {
          document.body.removeChild(a);
          URL.revokeObjectURL(url);
        }, 100);
      }
    } catch (err) {
      // AbortError happens when the user hits 'cancel' on the native save dialog, which is fine
      if (err.name !== 'AbortError') {
        console.error('Download failed:', err);
      }
    }
  }

  return (
    <div>
      {/* Export toolbar */}
      <div className="export-toolbar">
        <button className="btn btn-secondary" onClick={handleCopyMarkdown}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
          Copy Markdown
        </button>
        <button className="btn btn-secondary" onClick={handleDownload}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7,10 12,15 17,10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
          Download .md
        </button>
      </div>

      {/* Rendered test plan */}
      <div className="test-plan-output">
        <h1>{plan.title}</h1>
        <Markdown>{markdown}</Markdown>
      </div>

      {/* Meta info */}
      {plan.model && (
        <div style={{ marginTop: 16, padding: '12px 16px', background: 'var(--gray-50)', borderRadius: 'var(--radius-md)', fontSize: 12, color: 'var(--gray-500)' }}>
          Generated with <strong>{plan.model}</strong>
          {plan.usage && ` • ${plan.usage.promptTokens || '?'} prompt tokens, ${plan.usage.completionTokens || '?'} completion tokens`}
          {plan.created_at && ` • ${new Date(plan.created_at).toLocaleString()}`}
        </div>
      )}
    </div>
  );
}

export default TestPlanStep;
