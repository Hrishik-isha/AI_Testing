import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getTestPlanHistory, deleteTestPlan, deleteAllTestPlans } from '../api';

function HistoryPage() {
  const navigate = useNavigate();
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadHistory();
  }, []);

  async function loadHistory() {
    try {
      const res = await getTestPlanHistory();
      setPlans(res.data);
    } catch (e) {
      console.error('Failed to load history:', e);
    }
    setLoading(false);
  }

  async function handleDelete(id, e) {
    if (e) e.stopPropagation();
    if (!window.confirm('Are you sure you want to delete this test plan?')) return;
    try {
      await deleteTestPlan(id);
      setPlans(prev => prev.filter(p => p.id !== id));
    } catch (e) {
      alert('Failed to delete test plan');
    }
  }

  async function handleClearAll() {
    if (!window.confirm('Are you sure you want to clear ALL test plan history? This cannot be undone.')) return;
    try {
      await deleteAllTestPlans();
      setPlans([]);
    } catch (e) {
      alert('Failed to clear history');
    }
  }

  if (loading) {
    return (
      <div className="loading-overlay">
        <div className="spinner" />
        <p>Loading history...</p>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <div className="page-header-left">
          <div className="page-header-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12,6 12,12 16,14"/></svg>
          </div>
          <div>
            <h1>Test Plan History</h1>
            <p>View previously generated test plans</p>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '10px' }}>
          {plans.length > 0 && (
            <button className="btn btn-danger" onClick={handleClearAll}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>
              Clear All
            </button>
          )}
          <button className="btn btn-primary" onClick={() => navigate('/')}>
            + New Test Plan
          </button>
        </div>
      </div>

      {plans.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" width="64" height="64">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
              <polyline points="14,2 14,8 20,8"/>
            </svg>
            <h3>No test plans yet</h3>
            <p>Generate your first test plan from the dashboard</p>
          </div>
        </div>
      ) : (
        plans.map(plan => (
          <div key={plan.id} className="card" style={{ cursor: 'pointer' }} onClick={() => {}}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <h3 style={{ fontSize: 16, fontWeight: 600, color: 'var(--gray-900)', marginBottom: 4 }}>{plan.title}</h3>
                <div style={{ display: 'flex', gap: 12, fontSize: 12, color: 'var(--gray-500)' }}>
                  {plan.project_key && <span>Project: <strong>{plan.project_key}</strong></span>}
                  {plan.sprint_version && <span>Sprint: {plan.sprint_version}</span>}
                  <span>{new Date(plan.created_at).toLocaleString()}</span>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                <span className={`status-badge ${plan.status === 'draft' ? 'warning' : 'success'}`}>
                  {plan.status}
                </span>
                <button 
                  className="btn btn-sm btn-danger"
                  onClick={(e) => handleDelete(plan.id, e)}
                  title="Delete"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                </button>
              </div>
            </div>
          </div>
        ))
      )}
    </div>
  );
}

export default HistoryPage;
