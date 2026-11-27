import { INTERVIEW_GUIDELINE, PROMPTS, promptMessages } from './guideline.js';
import { addTaskToRecord, buildProjectRecord, summarize } from './project.js';
import { getProject, listProjects, saveProject } from './store.js';
import { projectOpenUrl, withOpenUrl } from './urls.js';

const SERVER_INFO = {
  name: 'project-control-center',
  version: '2.0.0'
};

const TOOLS = [
  {
    name: 'create_project',
    description:
      'Create a project after interviewing the user (see plan_project prompt / AGENTS.md). Returns url — give that link to the user so the plan loads in their browser.',
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string', description: 'Project name' },
        about: { type: 'string', description: 'What the project is about' },
        weeks: { type: 'integer', minimum: 1, maximum: 4, description: 'Timeline in weeks (1-4)' },
        team: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              name: { type: 'string' },
              role: { type: 'string' }
            },
            required: ['name']
          }
        },
        tasks: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              title: { type: 'string' },
              owner: { type: 'string' },
              start: { type: ['integer', 'null'] },
              end: { type: ['integer', 'null'] },
              priority: { type: 'string', enum: ['High', 'Medium', 'Low'] },
              status: { type: 'string', enum: ['To do', 'In progress', 'Blocked', 'Done'] },
              notes: { type: 'string' },
              deliverable: { type: 'string' },
              dep: { type: 'string' }
            },
            required: ['title']
          }
        },
        startDate: { type: 'string', description: 'YYYY-MM-DD' },
        endDate: { type: 'string', description: 'YYYY-MM-DD' }
      },
      required: ['name']
    }
  },
  {
    name: 'list_projects',
    description: 'List projects created through the agent API.',
    inputSchema: { type: 'object', properties: {} }
  },
  {
    name: 'get_project',
    description: 'Get one project by id, including team, tasks, and open URL.',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string', description: 'Project id returned by create_project' }
      },
      required: ['id']
    }
  },
  {
    name: 'create_task',
    description:
      'Add a task to an existing project. Returns the same project open url. Prefer bundling tasks in create_project when possible.',
    inputSchema: {
      type: 'object',
      properties: {
        projectId: { type: 'string' },
        title: { type: 'string' },
        owner: { type: 'string' },
        ownerRole: { type: 'string' },
        notes: { type: 'string' },
        status: { type: 'string', enum: ['To do', 'In progress', 'Blocked', 'Done'] },
        priority: { type: 'string', enum: ['High', 'Medium', 'Low'] },
        start: { type: ['integer', 'null'] },
        end: { type: ['integer', 'null'] },
        progress: { type: 'integer', minimum: 0, maximum: 100 },
        deliverable: { type: 'string' },
        dep: { type: 'string', description: 'Task id this depends on' }
      },
      required: ['projectId', 'title']
    }
  }
];

function textResult(payload, isError = false) {
  return {
    content: [
      {
        type: 'text',
        text: typeof payload === 'string' ? payload : JSON.stringify(payload, null, 2)
      }
    ],
    ...(isError ? { isError: true } : {})
  };
}

async function callTool(name, args = {}, req) {
  switch (name) {
    case 'create_project': {
      const record = buildProjectRecord({ ...args, createdBy: 'mcp' });
      await saveProject(record);
      return textResult(
        withOpenUrl({ ok: true, project: summarize(record) }, record.id, req)
      );
    }
    case 'list_projects': {
      const projects = (await listProjects()).map((p) => ({
        ...p,
        url: projectOpenUrl(p.id, req)
      }));
      return textResult({ projects });
    }
    case 'get_project': {
      const record = await getProject(args.id);
      if (!record) return textResult({ error: `Project "${args.id}" not found.` }, true);
      return textResult(withOpenUrl(record, record.id, req));
    }
    case 'create_task': {
      const existing = await getProject(args.projectId);
      if (!existing) return textResult({ error: `Project "${args.projectId}" not found.` }, true);
      const { record, task } = addTaskToRecord(existing, args);
      await saveProject(record);
      return textResult(
        withOpenUrl({ ok: true, projectId: record.id, task, summary: summarize(record) }, record.id, req)
      );
    }
    default:
      return textResult({ error: `Unknown tool: ${name}` }, true);
  }
}

function rpcResult(id, result) {
  return { jsonrpc: '2.0', id: id ?? null, result };
}

function rpcError(id, code, message) {
  return { jsonrpc: '2.0', id: id ?? null, error: { code, message } };
}

export async function handleMcpMessage(message, req) {
  if (!message || typeof message !== 'object' || message.jsonrpc !== '2.0') {
    return rpcError(null, -32600, 'Invalid Request');
  }

  const { id, method, params } = message;

  if (method === 'notifications/initialized' || method === 'notifications/cancelled') {
    return null;
  }

  if (method === 'initialize') {
    return rpcResult(id, {
      protocolVersion: params?.protocolVersion || '2025-03-26',
      capabilities: {
        tools: { listChanged: false },
        prompts: { listChanged: false }
      },
      serverInfo: SERVER_INFO,
      instructions: INTERVIEW_GUIDELINE
    });
  }

  if (method === 'ping') return rpcResult(id, {});

  if (method === 'tools/list') {
    return rpcResult(id, { tools: TOOLS });
  }

  if (method === 'prompts/list') {
    return rpcResult(id, { prompts: PROMPTS });
  }

  if (method === 'prompts/get') {
    const name = params?.name;
    const args = params?.arguments && typeof params.arguments === 'object' ? params.arguments : {};
    const prompt = promptMessages(name, args);
    if (!prompt) return rpcError(id, -32602, `Unknown prompt: ${name}`);
    return rpcResult(id, prompt);
  }

  if (method === 'tools/call') {
    const name = params?.name;
    const args = params?.arguments && typeof params.arguments === 'object' ? params.arguments : {};
    if (!name) return rpcError(id, -32602, 'Missing tool name');
    try {
      const result = await callTool(name, args, req);
      return rpcResult(id, result);
    } catch (error) {
      return rpcResult(id, textResult({ error: error.message || 'Tool failed' }, true));
    }
  }

  return rpcError(id, -32601, `Method not found: ${method}`);
}

export { TOOLS, INTERVIEW_GUIDELINE };
