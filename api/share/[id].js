import { cors, methodNotAllowed, sendError } from '../../lib/http.js';
import { getProject } from '../../lib/store.js';
import { projectOpenUrl } from '../../lib/urls.js';

export default async function handler(req, res) {
  cors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'GET') return methodNotAllowed(res, 'GET');

  const id = String(req.query.id || '');
  try {
    const record = await getProject(id);
    if (!record) return sendError(res, 404, `Project "${id}" not found.`);
    res.setHeader('Cache-Control', 'public, max-age=30');
    return res.status(200).json({
      ...record,
      openUrl: projectOpenUrl(record.id, req)
    });
  } catch (error) {
    return sendError(res, 502, error.message || 'Could not load shared project.');
  }
}
