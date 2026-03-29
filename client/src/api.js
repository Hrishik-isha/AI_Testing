import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  timeout: 120000,
  headers: { 'Content-Type': 'application/json' }
});

// ── LocalStorage Helpers ──
const getStorage = (key) => {
  try { return JSON.parse(localStorage.getItem(key)) || []; }
  catch (e) { return []; }
};
const setStorage = (key, data) => localStorage.setItem(key, JSON.stringify(data));

// ── Connections ──
export const saveJiraConnection = async (data) => {
  const conns = getStorage('jira_conns');
  
  // Normalize into config object if not already nested
  const config = data.config || { url: data.url, email: data.email, apiToken: data.apiToken };
  
  const newConn = { 
    id: data.id || Date.now().toString(),
    type: 'jira',
    name: data.name,
    status: data.status || 'connected',
    config 
  };
  
  if (data.id) {
    const idx = conns.findIndex(c => c.id === data.id);
    if (idx >= 0) conns[idx] = newConn; else conns.push(newConn);
  } else {
    conns.push(newConn);
  }
  setStorage('jira_conns', conns);
  return { data: newConn };
};

export const getConnections = async (type) => {
  let conns = getStorage('jira_conns');
  if (type) conns = conns.filter(c => c.type === type);
  return { data: conns };
};

export const deleteConnection = async (id) => {
  setStorage('jira_conns', getStorage('jira_conns').filter(c => c.id !== id));
  return { data: { message: 'Connection deleted' } };
};

export const testJiraConnection = (data) => api.post('/connections/jira/test', { config: data.config || data });

// ── LLM Connections ──
export const getLlmProviders = () => api.get('/llm/providers');

export const saveLlmConnection = async (data) => {
  const conns = getStorage('llm_conns');
  const newConn = { ...data, id: data.id || Date.now().toString(), status: data.status || 'disconnected' };
  if (newConn.isDefault) {
    conns.forEach(c => c.isDefault = false);
  }
  if (data.id) {
    const idx = conns.findIndex(c => c.id === data.id);
    if (idx >= 0) conns[idx] = newConn; else conns.push(newConn);
  } else {
    conns.push(newConn);
  }
  
  // Enforce at least one default
  if (conns.length > 0 && !conns.some(c => c.isDefault)) {
    conns[0].isDefault = true;
  }
  
  setStorage('llm_conns', conns);
  return { data: newConn };
};

export const getLlmConnections = async () => ({ data: getStorage('llm_conns') });

export const deleteLlmConnection = async (id) => {
  setStorage('llm_conns', getStorage('llm_conns').filter(c => c.id !== id));
  // Re-elect default if we deleted it
  const rem = getStorage('llm_conns');
  if (rem.length > 0 && !rem.some(c => c.isDefault)) {
    rem[0].isDefault = true;
    setStorage('llm_conns', rem);
  }
  return { data: { message: 'Connection deleted' } };
};

export const testLlmConnection = (data) => api.post('/llm/connections/test', { provider: data.provider, config: data.config });

export const getLlmModels = (id) => {
  const conn = getStorage('llm_conns').find(c => c.id === id);
  if (!conn) return Promise.reject(new Error("Connection not found"));
  return api.post('/llm/models', { connection: conn });
};

// ── Issues ──
export const fetchJiraIssues = (data) => api.post('/issues/fetch', data);
export const getIssue = (connection, key) => api.post('/issues/issue', { connection, issueKey: key });
export const getProjects = (connection) => api.post('/issues/projects', { connection });

// ── Test Plans ──
export const generateTestPlan = async (data) => {
  const res = await api.post('/testplan/generate', data);
  const hist = getStorage('history');
  hist.unshift(res.data);
  setStorage('history', hist);
  return res;
};

export const getTestPlanHistory = async () => ({ data: getStorage('history') });

export const deleteTestPlan = async (id) => {
  setStorage('history', getStorage('history').filter(p => p.id !== id));
  return { data: { message: 'Deleted' } };
};

export const deleteAllTestPlans = async () => {
  setStorage('history', []);
  return { data: { message: 'Deleted All' } };
};

export default api;
