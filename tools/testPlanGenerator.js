import { chat } from './llmClient.js';

/**
 * Test Plan Generator
 * Takes Jira issues + template structure + context and produces a structured test plan
 * Uses the configured LLM to generate content, but the template structure is deterministic
 */

const TEST_PLAN_TEMPLATE_SECTIONS = [
  'objective',
  'scope',
  'inclusions',
  'testEnvironments',
  'defectReportingProcedure',
  'testStrategy',
  'testSchedule',
  'testDeliverables',
  'entryAndExitCriteria',
  'tools',
  'risksAndMitigations',
  'approvals'
];

/**
 * Build the system prompt for test plan generation
 */
function buildSystemPrompt() {
  return `You are an expert QA Test Architect. Your role is to generate comprehensive, professional test plans based on provided requirements and user stories.

You MUST output a structured test plan following this exact template format:

## Objective
[Clear statement of testing goals based on the requirements]

## Scope
[Numbered list of testing types that apply: Functional, Data Validation, Error Handling, Performance, Security, Integration, Compatibility, Load, Regression, Edge Case, Concurrency, Usability, etc.]

## Inclusions
[Detailed breakdown of what will be tested: CRUD operations, boundary testing, data validation, authentication, error handling, security, performance, integration, regression, documentation, compatibility, CI/CD, rate limiting, backup/recovery]

## Test Environments
[Operating systems, browsers, devices, network conditions, environment URLs]

## Defect Reporting Procedure
[Defect identification criteria, reporting steps, triage process, tools, roles, communication channels, metrics]

## Test Strategy
[Step-by-step testing approach: test design techniques, testing procedure, best practices]

## Test Schedule
[Timeline with tasks and estimated durations]

## Test Deliverables
[List of deliverable documents and artifacts]

## Entry and Exit Criteria
[Organized by testing phases: Requirement Analysis, Test Execution, Test Closure — each with entry and exit criteria]

## Tools
[List of tools to be used]

## Risks and Mitigations
[Table of risks with their mitigation strategies]

## Approvals
[List of documents requiring approval]

RULES:
- Be specific to the provided requirements, not generic
- Include realistic test scenarios based on the actual user stories
- Adapt the depth and scope based on the complexity of the requirements
- Use professional QA terminology
- Format output in clean Markdown`;
}

/**
 * Build the user prompt with issues and context
 */
function buildUserPrompt(issues, context) {
  let prompt = '# Requirements to Generate Test Plan For\n\n';

  if (context.productName) {
    prompt += `**Product:** ${context.productName}\n`;
  }
  if (context.projectKey) {
    prompt += `**Project:** ${context.projectKey}\n`;
  }
  if (context.sprintVersion) {
    prompt += `**Sprint/Version:** ${context.sprintVersion}\n`;
  }

  prompt += '\n## User Stories / Requirements\n\n';

  for (const issue of issues) {
    prompt += `### ${issue.key}: ${issue.summary}\n`;
    prompt += `- **Type:** ${issue.type}\n`;
    prompt += `- **Priority:** ${issue.priority}\n`;
    prompt += `- **Status:** ${issue.status}\n`;
    if (issue.labels?.length > 0) {
      prompt += `- **Labels:** ${issue.labels.join(', ')}\n`;
    }
    if (issue.description) {
      prompt += `- **Description:**\n${issue.description}\n`;
    }
    if (issue.subtasks?.length > 0) {
      prompt += `- **Subtasks:**\n`;
      for (const st of issue.subtasks) {
        prompt += `  - ${st.key}: ${st.summary} (${st.status})\n`;
      }
    }
    prompt += '\n';
  }

  if (context.additionalContext) {
    prompt += `## Additional Context\n${context.additionalContext}\n\n`;
  }

  prompt += 'Generate a comprehensive test plan following the template structure. Be specific to these requirements.';

  return prompt;
}

/**
 * Parse LLM response into structured sections
 */
function parseTestPlanSections(markdown) {
  const sections = {};
  const sectionMap = {
    'objective': /^##\s*Objective/im,
    'scope': /^##\s*Scope/im,
    'inclusions': /^##\s*Inclusions/im,
    'testEnvironments': /^##\s*Test\s*Environments/im,
    'defectReportingProcedure': /^##\s*Defect\s*Reporting/im,
    'testStrategy': /^##\s*Test\s*Strategy/im,
    'testSchedule': /^##\s*Test\s*Schedule/im,
    'testDeliverables': /^##\s*Test\s*Deliverables/im,
    'entryAndExitCriteria': /^##\s*Entry\s*and\s*Exit/im,
    'tools': /^##\s*Tools/im,
    'risksAndMitigations': /^##\s*Risks/im,
    'approvals': /^##\s*Approvals/im
  };

  const lines = markdown.split('\n');
  let currentSection = null;
  let currentContent = [];

  for (const line of lines) {
    let foundSection = false;
    for (const [key, regex] of Object.entries(sectionMap)) {
      if (regex.test(line)) {
        if (currentSection) {
          sections[currentSection] = currentContent.join('\n').trim();
        }
        currentSection = key;
        currentContent = [];
        foundSection = true;
        break;
      }
    }
    if (!foundSection && currentSection) {
      currentContent.push(line);
    }
  }

  // Save the last section
  if (currentSection) {
    sections[currentSection] = currentContent.join('\n').trim();
  }

  return sections;
}

/**
 * Generate a test plan
 * @param {object} llmConfig - { provider, config: { baseUrl, apiKey, model } }
 * @param {Array} issues - Jira issues array
 * @param {object} context - { productName, projectKey, sprintVersion, additionalContext }
 * @returns {{ title: string, sections: object, rawMarkdown: string }}
 */
export async function generateTestPlan(llmConfig, issues, context) {
  const systemPrompt = buildSystemPrompt();
  const userPrompt = buildUserPrompt(issues, context);

  const messages = [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: userPrompt }
  ];

  const response = await chat(llmConfig.provider, llmConfig.config, messages, {
    temperature: 0.3,
    maxTokens: 8192
  });

  const rawMarkdown = response.content;
  const sections = parseTestPlanSections(rawMarkdown);

  // Use standard hyphen instead of unicode em-dash to ensure safe file downloading on all browsers
  let title = `Test Plan - ${context.projectKey || 'Project'}${context.sprintVersion ? ` ${context.sprintVersion}` : ''}`;
  // Sanitize title on the backend side just in case
  title = title.replace(/[^a-zA-Z0-9-_ ]/g, '').trim();

  return {
    title,
    sections,
    rawMarkdown,
    model: response.model,
    usage: response.usage
  };
}

export { TEST_PLAN_TEMPLATE_SECTIONS };
