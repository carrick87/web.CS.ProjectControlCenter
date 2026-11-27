import { requireAgentAuth } from '../../../lib/auth.js';
import { cors, methodNotAllowed, readJsonBody, sendError } from '../../../lib/http.js';
import { addTaskToRecord, summarize } from '../../../lib/project.js';
import { getProject, saveProject } from '../../../lib/store.js';
import { withOpenUrl } from '../../../lib/urls.js';

export default async function handler(req, res) {
  cors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (!requireAgentAuth(req, res)) return;
  if (req.method !== 'POST') return methodNotAllowed(res, 'POST');

  const id = String(req.query.id || '');
  try {
    const existing = await getProject(id);
    if (!existing) return sendError(res, 404, `Project "${id}" not found.`);
    const body = readJsonBody(req);
    const { record, task } = addTaskToRecord(existing, body);
    await saveProject(record);
    return res.status(201).json(
      withOpenUrl(
        {
          ok: true,
          projectId: record.id,
          task,
          summary: summarize(record)
        },
        record.id,
        req
      )
    );
  } catch (error) {
    const status = /not found|required|Dependency/i.test(error.message || '') ? 400 : 502;
    return sendError(res, status, error.message || 'Could not create task.');
  }
}
