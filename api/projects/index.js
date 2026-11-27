import { requireAgentAuth } from '../../lib/auth.js';
import { cors, methodNotAllowed, readJsonBody, sendError } from '../../lib/http.js';
import { buildProjectRecord, summarize } from '../../lib/project.js';
import { listProjects, saveProject } from '../../lib/store.js';
import { projectOpenUrl, withOpenUrl } from '../../lib/urls.js';

export default async function handler(req, res) {
  cors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (!requireAgentAuth(req, res)) return;

  if (req.method === 'GET') {
    try {
      const projects = (await listProjects()).map((p) => ({
        ...p,
        url: projectOpenUrl(p.id, req)
      }));
      return res.status(200).json({ projects });
    } catch (error) {
      return sendError(res, 502, error.message || 'Could not list projects.');
    }
  }

  if (req.method === 'POST') {
    try {
      const body = readJsonBody(req);
      const record = buildProjectRecord({ ...body, createdBy: body.createdBy || 'rest' });
      await saveProject(record);
      return res.status(201).json(
        withOpenUrl(
          {
            ok: true,
            project: summarize(record),
            record
          },
          record.id,
          req
        )
      );
    } catch (error) {
      return sendError(res, 400, error.message || 'Could not create project.');
    }
  }

  return methodNotAllowed(res, 'GET, POST');
}
