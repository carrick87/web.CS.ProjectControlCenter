import { requireAgentAuth } from '../lib/auth.js';
import { cors } from '../lib/http.js';
import { handleMcpMessage } from '../lib/mcp.js';

function sendJson(res, status, body) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(body));
}

export default async function handler(req, res) {
  cors(res);
  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    return res.end();
  }

  if (req.method === 'GET') {
    if (!requireAgentAuth(req, res)) return;
    return sendJson(res, 200, {
      name: 'project-control-center',
      transport: 'streamable-http',
      tools: ['create_project', 'list_projects', 'get_project', 'create_task'],
      hint: 'POST JSON-RPC 2.0 messages (initialize, tools/list, tools/call).'
    });
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST, OPTIONS');
    return sendJson(res, 405, { error: 'Use POST for MCP JSON-RPC.' });
  }

  if (!requireAgentAuth(req, res)) return;

  const messages = Array.isArray(req.body) ? req.body : [req.body];
  if (!messages.length || messages.some((m) => !m || typeof m !== 'object')) {
    return sendJson(res, 400, {
      jsonrpc: '2.0',
      id: null,
      error: { code: -32700, message: 'Parse error' }
    });
  }

  try {
    const responses = [];
    for (const message of messages) {
      const response = await handleMcpMessage(message, req);
      if (response) responses.push(response);
    }

    if (!responses.length) {
      res.statusCode = 202;
      return res.end();
    }

    return sendJson(res, 200, Array.isArray(req.body) ? responses : responses[0]);
  } catch (error) {
    return sendJson(res, 500, {
      jsonrpc: '2.0',
      id: null,
      error: { code: -32603, message: error.message || 'Internal error' }
    });
  }
}
