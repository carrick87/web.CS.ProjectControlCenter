import { requireAgentAuth } from '../lib/auth.js';
import { INTERVIEW_GUIDELINE } from '../lib/guideline.js';
import { cors, methodNotAllowed } from '../lib/http.js';
import { publicBaseUrl } from '../lib/urls.js';

export default async function handler(req, res) {
  cors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'GET') return methodNotAllowed(res, 'GET');
  if (!requireAgentAuth(req, res)) return;

  const base = publicBaseUrl(req);

  return res.status(200).json({
    name: 'Project Control Center Agent API',
    version: '2.0.0',
    baseUrl: base,
    auth: 'Authorization: Bearer <AGENT_API_KEY>',
    workflow: [
      'Ask clarifying questions (name, about, weeks, team, tasks).',
      'POST /api/projects (or MCP create_project).',
      'Return the url field to the user.',
      'User opens the URL → project loads into local browser storage.',
      'User can Export JSON from the dashboard.'
    ],
    guideline: INTERVIEW_GUIDELINE,
    rest: {
      listProjects: { method: 'GET', path: '/api/projects' },
      createProject: { method: 'POST', path: '/api/projects', returns: 'url' },
      getProject: { method: 'GET', path: '/api/projects/:id' },
      createTask: { method: 'POST', path: '/api/projects/:id/tasks', returns: 'url' },
      shareProject: { method: 'GET', path: '/api/share/:id', auth: 'none', note: 'Used by the open URL' }
    },
    openUrlPattern: `${base}/?project=<id>`,
    mcp: {
      url: `${base}/api/mcp`,
      transport: 'streamable-http',
      prompt: 'plan_project'
    }
  });
}
