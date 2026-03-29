import { Router } from 'express';
import { testConnection, listModels, getSupportedProviders } from '../tools/llmClient.js';

const router = Router();

/**
 * GET /api/llm/providers — List supported LLM providers
 */
router.get('/providers', (req, res) => {
  res.json(getSupportedProviders());
});

/**
 * POST /api/llm/connections/test — Test an LLM connection statelessly
 */
router.post('/connections/test', async (req, res) => {
  try {
    let { provider, config } = req.body;
    
    // Support flat body fallback
    if (!config) {
      provider = req.body.provider;
      config = {
        baseUrl: req.body.baseUrl,
        apiKey: req.body.apiKey,
        model: req.body.model
      };
    }

    if (!provider) {
      return res.status(400).json({ error: 'Provide provider and config { baseUrl, apiKey, model }' });
    }

    const result = await testConnection(provider, config);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/llm/models — List models for a connection statelessly
 */
router.post('/models', async (req, res) => {
  try {
    const { connection } = req.body;
    if (!connection || !connection.provider) {
      return res.status(400).json({ error: 'LLM connection config required' });
    }

    const config = connection.config || {
      baseUrl: connection.baseUrl,
      apiKey: connection.apiKey,
      model: connection.model
    };

    const models = await listModels(connection.provider, config);
    res.json({ models });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
