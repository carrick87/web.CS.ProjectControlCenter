import { timingSafeEqual } from 'node:crypto';

function safeEqual(a, b) {
  const left = Buffer.from(String(a || ''));
  const right = Buffer.from(String(b || ''));
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

export function getBearerToken(req) {
  const header = req.headers?.authorization || req.headers?.Authorization || '';
  const match = String(header).match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : '';
}

export function requireAgentAuth(req, res) {
  const expected = process.env.AGENT_API_KEY;
  if (!expected) {
    res.status(500).json({ error: 'AGENT_API_KEY is not configured on the server.' });
    return false;
  }
  const provided = getBearerToken(req);
  if (!provided || !safeEqual(provided, expected)) {
    res.setHeader('WWW-Authenticate', 'Bearer realm="project-control-center"');
    res.status(401).json({ error: 'Unauthorized. Send Authorization: Bearer <AGENT_API_KEY>.' });
    return false;
  }
  return true;
}
