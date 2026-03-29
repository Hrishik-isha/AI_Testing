import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import SetupStep from '../components/SetupStep';
import FetchIssuesStep from '../components/FetchIssuesStep';
import ReviewStep from '../components/ReviewStep';
import TestPlanStep from '../components/TestPlanStep';

const STEPS = [
  { id: 1, label: 'Setup' },
  { id: 2, label: 'Fetch Issues' },
  { id: 3, label: 'Review' },
  { id: 4, label: 'Test Plan' }
];

function TestPlanAgent() {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(1);
  const [completedSteps, setCompletedSteps] = useState(new Set());

  // Shared state across wizard steps
  const [selectedConnection, setSelectedConnection] = useState(null);
  const [fetchedIssues, setFetchedIssues] = useState([]);
  const [selectedIssues, setSelectedIssues] = useState([]);
  const [projectInfo, setProjectInfo] = useState({ productName: '', projectKey: '', sprintVersion: '' });
  const [additionalContext, setAdditionalContext] = useState('');
  const [generatedPlan, setGeneratedPlan] = useState(null);

  const goToStep = useCallback((step) => {
    if (step >= 1 && step <= 4) {
      // Prevent jumping forward to incomplete steps
      if (step === 1 || completedSteps.has(step - 1) || completedSteps.has(step)) {
        setCurrentStep(step);
      }
    }
  }, [completedSteps]);

  const completeStep = useCallback((step) => {
    setCompletedSteps(prev => new Set([...prev, step]));
    goToStep(step + 1);
  }, [goToStep]);

  const handleConnectionSelected = useCallback((conn) => {
    setSelectedConnection(conn);
    completeStep(1);
  }, [completeStep]);

  const handleIssuesFetched = useCallback((issues, info) => {
    setFetchedIssues(issues);
    setSelectedIssues(issues.map(i => i.key));
    setProjectInfo(info);
    completeStep(2);
  }, [completeStep]);

  const handlePlanGenerated = useCallback((plan) => {
    setGeneratedPlan(plan);
    completeStep(3);
  }, [completeStep]);

  return (
    <div>
      {/* Header */}
      <div className="page-header">
        <div className="page-header-left">
          <div className="page-header-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10"/>
              <circle cx="12" cy="12" r="4"/>
              <circle cx="12" cy="12" r="1"/>
            </svg>
          </div>
          <div>
            <h1>Intelligent Test Planning Agent</h1>
            <p>Generate comprehensive test plans from Jira requirements using AI</p>
          </div>
        </div>
        <button className="btn-history" onClick={() => navigate('/history')}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12,6 12,12 16,14"/></svg>
          View History
        </button>
      </div>

      {/* Step Indicator */}
      <div className="step-indicator">
        {STEPS.map(step => (
          <button
            key={step.id}
            className={`step-tab ${currentStep === step.id ? 'active' : ''} ${completedSteps.has(step.id) ? 'completed' : ''}`}
            onClick={() => goToStep(step.id)}
          >
            <span className="step-number">
              {completedSteps.has(step.id) ? '✓' : step.id}
            </span>
            {step.label}
          </button>
        ))}
      </div>

      {/* Step Content */}
      {currentStep === 1 && (
        <SetupStep
          onConnectionSelected={handleConnectionSelected}
          selectedConnection={selectedConnection}
        />
      )}
      {currentStep === 2 && (
        <FetchIssuesStep
          connection={selectedConnection}
          onIssuesFetched={handleIssuesFetched}
          onChangeConnection={() => goToStep(1)}
        />
      )}
      {currentStep === 3 && (
        <ReviewStep
          connection={selectedConnection}
          issues={fetchedIssues}
          selectedIssues={selectedIssues}
          setSelectedIssues={setSelectedIssues}
          projectInfo={projectInfo}
          additionalContext={additionalContext}
          setAdditionalContext={setAdditionalContext}
          onGenerate={handlePlanGenerated}
          onRefreshIssues={() => goToStep(2)}
        />
      )}
      {currentStep === 4 && (
        <TestPlanStep plan={generatedPlan} />
      )}
    </div>
  );
}

export default TestPlanAgent;
