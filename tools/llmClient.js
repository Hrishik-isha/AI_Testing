import axios from 'axios';

/**
 * Unified LLM Client
 * Supports: Ollama (local), GROQ, Grok
 * Each provider has: testConnection(), chat(), listModels()
 */

const PROVIDER_CONFIGS = {
  ollama: {
    name: 'Ollama',
    defaultBaseUrl: 'http://localhost:11434',
    requiresApiKey: false,
    healthEndpoint: '/api/tags',
    chatEndpoint: '/api/chat',
    modelsEndpoint: '/api/tags'
  },
  groq: {
    name: 'GROQ',
    defaultBaseUrl: 'https://api.groq.com/openai/v1',
    requiresApiKey: true,
    healthEndpoint: '/models',
    chatEndpoint: '/chat/completions',
    modelsEndpoint: '/models'
  },
  grok: {
    name: 'Grok',
    defaultBaseUrl: 'https://api.x.ai/v1',
    requiresApiKey: true,
    healthEndpoint: '/models',
    chatEndpoint: '/chat/completions',
    modelsEndpoint: '/models'
  }
};

/**
 * Build request headers based on provider
 */
function buildHeaders(provider, apiKey) {
  const headers = { 'Content-Type': 'application/json' };
  if (provider !== 'ollama' && apiKey) {
    headers['Authorization'] = `Bearer ${apiKey}`;
  }
  return headers;
}

/**
 * Get the base URL for a provider config
 */
function getBaseUrl(provider, config) {
  return (config.baseUrl || PROVIDER_CONFIGS[provider]?.defaultBaseUrl).replace(/\/+$/, '');
}

/**
 * Test connection to LLM provider
 * @returns {{ success: boolean, message: string, models?: string[] }}
 */
export async function testConnection(provider, config) {
  const providerConf = PROVIDER_CONFIGS[provider];
  if (!providerConf) {
    return { success: false, message: `Unknown provider: ${provider}` };
  }

  if (providerConf.requiresApiKey && !config.apiKey) {
    return { success: false, message: `API key is required for ${providerConf.name}` };
  }

  try {
    const baseUrl = getBaseUrl(provider, config);
    const headers = buildHeaders(provider, config.apiKey);

    const response = await axios.get(`${baseUrl}${providerConf.healthEndpoint}`, {
      headers,
      timeout: 10000
    });

    let models = [];
    if (provider === 'ollama') {
      models = (response.data.models || []).map(m => m.name);
    } else {
      models = (response.data.data || []).map(m => m.id);
    }

    return {
      success: true,
      message: `Connected to ${providerConf.name}. ${models.length} model(s) available.`,
      models
    };
  } catch (error) {
    const status = error.response?.status;
    let message = `Failed to connect to ${providerConf.name}`;
    if (status === 401) message = 'Invalid API key';
    else if (status === 403) message = 'Access forbidden — check your API key permissions';
    else if (error.code === 'ECONNREFUSED') message = `Cannot reach ${providerConf.name} server — is it running?`;
    else if (error.code === 'ENOTFOUND') message = 'Server not found — check the URL';
    else message += `: ${error.message}`;
    return { success: false, message };
  }
}

/**
 * List available models
 */
export async function listModels(provider, config) {
  const result = await testConnection(provider, config);
  if (!result.success) throw new Error(result.message);
  return result.models || [];
}

/**
 * Send a chat completion request
 * @returns {{ content: string, model: string, usage: object }}
 */
export async function chat(provider, config, messages, options = {}) {
  const providerConf = PROVIDER_CONFIGS[provider];
  if (!providerConf) throw new Error(`Unknown provider: ${provider}`);

  const baseUrl = getBaseUrl(provider, config);
  const headers = buildHeaders(provider, config.apiKey);
  const model = config.model || 'default';

  if (provider === 'ollama') {
    // Ollama uses its own chat format
    const response = await axios.post(`${baseUrl}${providerConf.chatEndpoint}`, {
      model,
      messages,
      stream: false,
      options: {
        temperature: options.temperature || 0.3,
        num_predict: options.maxTokens || 4096
      }
    }, { headers, timeout: 120000 });

    return {
      content: response.data.message?.content || '',
      model: response.data.model,
      usage: {
        promptTokens: response.data.prompt_eval_count,
        completionTokens: response.data.eval_count
      }
    };
  } else {
    // GROQ and Grok use OpenAI-compatible format
    const response = await axios.post(`${baseUrl}${providerConf.chatEndpoint}`, {
      model,
      messages,
      temperature: options.temperature || 0.3,
      max_tokens: options.maxTokens || 4096
    }, { headers, timeout: 120000 });

    const choice = response.data.choices?.[0];
    return {
      content: choice?.message?.content || '',
      model: response.data.model,
      usage: {
        promptTokens: response.data.usage?.prompt_tokens,
        completionTokens: response.data.usage?.completion_tokens
      }
    };
  }
}

/**
 * Get supported providers list with metadata
 */
export function getSupportedProviders() {
  return Object.entries(PROVIDER_CONFIGS).map(([key, val]) => ({
    id: key,
    name: val.name,
    requiresApiKey: val.requiresApiKey,
    defaultBaseUrl: val.defaultBaseUrl
  }));
}
