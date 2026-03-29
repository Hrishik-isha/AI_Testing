import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { generateTestPlan } from '../tools/testPlanGenerator.js';

const router = Router();

/**
 * POST /api/testplan/generate — Generate a test plan using LLM
 */
router.post('/generate', async (req, res) => {
  try {
    const {
      connection, llmConnection, issues,
      projectKey, productName, sprintVersion, additionalContext
    } = req.body;

    if (!issues || issues.length === 0) {
      return res.status(400).json({ error: 'At least one issue is required' });
    }

    if (!llmConnection) {
      return res.status(400).json({ error: 'No LLM connection configured.' });
    }

    // Extract LLM config, handling both nested and flattened structures
    const llmConfig = llmConnection.config || {
      baseUrl: llmConnection.baseUrl,
      apiKey: llmConnection.apiKey,
      model: llmConnection.model
    };

    // Generate the test plan
    const result = await generateTestPlan(
      { provider: llmConnection.provider, config: llmConfig },
      issues,
      { productName, projectKey, sprintVersion, additionalContext }
    );

    // Instead of saving to database, just return the populated plan for LocalStorage
    const testPlanId = uuidv4();
    const planResponse = {
      id: testPlanId,
      title: result.title,
      connectionId: connection?.id || null,
      llmConnectionId: llmConnection.id,
      projectKey,
      productName,
      sprintVersion,
      issueIds: issues.map(i => i.key),
      additionalContext,
      sections: result.sections,
      rawMarkdown: result.rawMarkdown,
      status: 'draft',
      created_at: new Date().toISOString(),
      model: result.model,
      usage: result.usage
    };

    res.status(201).json(planResponse);
  } catch (error) {
    console.error('Test plan generation error:', error);
    let msg = error.message;
    if (error.response?.data) {
      msg = error.response.data.error?.message || error.response.data.message || JSON.stringify(error.response.data);
    }
    res.status(500).json({ error: `Generation failed: ${msg}` });
  }
});

export default router;
