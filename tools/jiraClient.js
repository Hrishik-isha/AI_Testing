import axios from 'axios';

/**
 * Jira REST API Client
 * Deterministic tool for interacting with Jira Cloud / Server APIs.
 * All methods return structured data or throw descriptive errors.
 */

/**
 * Build auth headers for Jira Cloud (Basic Auth with email + API token)
 */
function buildHeaders(config) {
  const token = Buffer.from(`${config.email}:${config.apiToken}`).toString('base64');
  return {
    'Authorization': `Basic ${token}`,
    'Content-Type': 'application/json',
    'Accept': 'application/json'
  };
}

/**
 * Normalize the Jira base URL (strip trailing slashes)
 */
function normalizeUrl(url) {
  return url.replace(/\/+$/, '');
}

/**
 * Test connection to Jira instance
 * @returns {{ success: boolean, message: string, serverInfo?: object }}
 */
export async function testConnection(config) {
  try {
    const baseUrl = normalizeUrl(config.url);
    const response = await axios.get(`${baseUrl}/rest/api/2/myself`, {
      headers: buildHeaders(config),
      timeout: 10000
    });
    return {
      success: true,
      message: `Connected as ${response.data.displayName} (${response.data.emailAddress})`,
      user: {
        displayName: response.data.displayName,
        email: response.data.emailAddress,
        accountId: response.data.accountId
      }
    };
  } catch (error) {
    const status = error.response?.status;
    let message = 'Connection failed';
    if (status === 401) message = 'Invalid credentials — check your email and API token';
    else if (status === 403) message = 'Access forbidden — check permissions';
    else if (status === 404) message = 'Jira instance not found — check your URL';
    else if (error.code === 'ECONNREFUSED') message = 'Cannot reach Jira server — check the URL';
    else if (error.code === 'ENOTFOUND') message = 'DNS lookup failed — check the URL';
    else message = error.message;
    return { success: false, message };
  }
}

/**
 * Fetch projects from Jira
 * @returns {Array<{ key: string, name: string, id: string }>}
 */
export async function fetchProjects(config) {
  const baseUrl = normalizeUrl(config.url);
  const response = await axios.get(`${baseUrl}/rest/api/2/project`, {
    headers: buildHeaders(config),
    timeout: 15000
  });
  return response.data.map(p => ({
    key: p.key,
    name: p.name,
    id: p.id
  }));
}

/**
 * Fetch issues by project key and optional sprint/fix version
 * @returns {Array<{ key, summary, description, status, type, priority, assignee, labels, acceptanceCriteria }>}
 */
export async function fetchIssues(config, { projectKey, sprintVersion, maxResults = 50 }) {
  const baseUrl = normalizeUrl(config.url);

  // Determine if it's a Project Key (e.g., "SCRUM") or a specific Issue Key (e.g., "SCRUM-9")
  const isIssueKey = /^[A-Za-z]+-\d+$/.test(projectKey);
  
  // Build JQL query dynamically
  let jql = '';
  if (isIssueKey) {
    jql = `issue = "${projectKey}"`;
  } else {
    jql = `project = "${projectKey}"`;
    if (sprintVersion) {
      jql += ` AND (sprint = "${sprintVersion}" OR fixVersion = "${sprintVersion}")`;
    }
  }
  jql += ' ORDER BY priority DESC, created DESC';

  const response = await axios.get(`${baseUrl}/rest/api/3/search/jql`, {
    headers: buildHeaders(config),
    params: {
      jql,
      maxResults,
      fields: 'summary,description,status,issuetype,priority,assignee,labels,customfield_10016,comment'
    },
    timeout: 30000
  });

  return response.data.issues.map(issue => ({
    key: issue.key,
    id: issue.id,
    summary: issue.fields.summary,
    description: issue.fields.description || '',
    status: issue.fields.status?.name || 'Unknown',
    type: issue.fields.issuetype?.name || 'Unknown',
    priority: issue.fields.priority?.name || 'Medium',
    assignee: issue.fields.assignee?.displayName || 'Unassigned',
    labels: issue.fields.labels || [],
    storyPoints: issue.fields.customfield_10016 || null
  }));
}

/**
 * Fetch a single issue by key (e.g., "PROJ-123")
 */
export async function fetchIssueByKey(config, issueKey) {
  const baseUrl = normalizeUrl(config.url);
  const response = await axios.get(`${baseUrl}/rest/api/2/issue/${issueKey}`, {
    headers: buildHeaders(config),
    params: {
      fields: 'summary,description,status,issuetype,priority,assignee,labels,customfield_10016,comment,attachment,subtasks'
    },
    timeout: 15000
  });

  const issue = response.data;
  return {
    key: issue.key,
    id: issue.id,
    summary: issue.fields.summary,
    description: issue.fields.description || '',
    status: issue.fields.status?.name || 'Unknown',
    type: issue.fields.issuetype?.name || 'Unknown',
    priority: issue.fields.priority?.name || 'Medium',
    assignee: issue.fields.assignee?.displayName || 'Unassigned',
    labels: issue.fields.labels || [],
    storyPoints: issue.fields.customfield_10016 || null,
    subtasks: (issue.fields.subtasks || []).map(s => ({
      key: s.key,
      summary: s.fields.summary,
      status: s.fields.status?.name
    })),
    comments: (issue.fields.comment?.comments || []).map(c => ({
      author: c.author?.displayName,
      body: c.body,
      created: c.created
    }))
  };
}
