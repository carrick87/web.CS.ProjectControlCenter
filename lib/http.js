export function methodNotAllowed(res, allow) {
  res.setHeader('Allow', allow);
  return res.status(405).json({ error: `Use ${allow}.` });
}

export function readJsonBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  return {};
}

export function sendError(res, status, error) {
  return res.status(status).json({ error });
}

export function cors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type, Accept, Mcp-Session-Id');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
}
