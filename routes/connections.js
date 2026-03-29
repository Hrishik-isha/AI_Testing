import { Router } from 'express';
import { testConnection } from '../tools/jiraClient.js';

const router = Router();

/**
 * POST /api/connections/jira/test — Test a Jira connection using direct payload
 */
router.post('/jira/test', async (req, res) => {
  try {
    const { url, email, apiToken } = req.body.config || req.body;
    if (!url || !email || !apiToken) {
      return res.status(400).json({ error: 'Provide { url, email, apiToken } in config payload' });
    }
    const config = { url, email, apiToken };
    const result = await testConnection(config);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
