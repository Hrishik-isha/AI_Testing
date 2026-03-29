import { Router } from 'express';
import { fetchIssues, fetchIssueByKey, fetchProjects } from '../tools/jiraClient.js';

const router = Router();

/**
 * POST /api/issues/fetch — Fetch issues from Jira
 */
router.post('/fetch', async (req, res) => {
  try {
    const { connection, projectKey, sprintVersion, maxResults } = req.body;

    if (!connection || !projectKey) {
      return res.status(400).json({ error: 'connection object and projectKey are required' });
    }

    if (connection.type !== 'jira') return res.status(400).json({ error: 'Connection is not a Jira connection' });

    const issues = await fetchIssues(connection.config, {
      projectKey,
      sprintVersion: sprintVersion || null,
      maxResults: maxResults || 50
    });

    res.json({ issues, count: issues.length });
  } catch (error) {
    if (error.response) {
      const jiraErrors = error.response.data?.errorMessages?.join(', ') || error.response.data?.warningMessages?.join(', ');
      const msg = jiraErrors || `Jira returned status ${error.response.status}`;
      return res.status(error.response.status).json({ error: msg });
    }
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/issues/issue — Get single issue details statelessly
 */
router.post('/issue', async (req, res) => {
  try {
    const { connection, issueKey } = req.body;
    if (!connection) return res.status(400).json({ error: 'Connection config required' });

    const issue = await fetchIssueByKey(connection.config, issueKey);
    res.json(issue);
  } catch (error) {
    if (error.response?.status === 404) {
      res.status(404).json({ error: 'Issue not found' });
    } else {
      res.status(500).json({ error: error.message });
    }
  }
});

/**
 * POST /api/issues/projects — List available projects statelessly
 */
router.post('/projects', async (req, res) => {
  try {
    const { connection } = req.body;
    if (!connection) return res.status(400).json({ error: 'Connection config required' });

    const projects = await fetchProjects(connection.config);
    res.json({ projects });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
