const PALETTE = ['#3568d4', '#169b91', '#e6a43a', '#8067d8', '#d85f5f', '#2f6f9f'];
const STATUSES = new Set(['To do', 'In progress', 'Blocked', 'Done']);
const PRIORITIES = new Set(['High', 'Medium', 'Low']);
export const DATA_VERSION = 3;
export const FORMAT = 'sales-order-project-control-center';

function clip(value, max) {
  return String(value || '').trim().slice(0, max);
}

function parseISODate(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || '');
  if (!m) return null;
  const d = new Date(+m[1], +m[2] - 1, +m[3]);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function slugId(prefix = 'p') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function normalizeTeam(input) {
  if (!Array.isArray(input)) return [];
  const seen = new Set();
  const out = [];
  for (const member of input) {
    const name = clip(member?.name, 80);
    if (!name || seen.has(name.toLowerCase())) continue;
    seen.add(name.toLowerCase());
    const color =
      typeof member?.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(member.color)
        ? member.color
        : PALETTE[out.length % PALETTE.length];
    out.push({
      id: clip(member?.id, 40) || `m${out.length + 1}`,
      name,
      role: clip(member?.role, 80),
      color
    });
    if (out.length >= 20) break;
  }
  return out;
}

function normalizeTask(raw, owners, maxDay, fallbackId) {
  const title = clip(raw?.title, 160);
  if (!title) return null;
  let owner = clip(raw?.owner, 80);
  if (!owners.includes(owner)) owner = owners[0] || 'Project lead';

  let start = raw?.start == null || raw?.start === '' ? null : Math.round(+raw.start);
  let end = raw?.end == null || raw?.end === '' ? null : Math.round(+raw.end);
  if (!Number.isInteger(start) || start < 1 || start > maxDay) start = null;
  if (start == null) end = null;
  else {
    if (!Number.isInteger(end) || end < start) end = start;
    if (end > maxDay) end = maxDay;
  }

  const status = STATUSES.has(raw?.status) ? raw.status : 'To do';
  let progress = Math.round(+raw?.progress || 0);
  if (!Number.isFinite(progress)) progress = 0;
  progress = Math.max(0, Math.min(100, progress));
  if (status === 'Done') progress = 100;

  const priority = PRIORITIES.has(raw?.priority) ? raw.priority : 'Medium';
  const dep = clip(raw?.dep || raw?.dependsOn, 40);

  let completedDay = null;
  if (status === 'Done' && raw?.completedDay != null && raw?.completedDay !== '') {
    const c = Math.round(+raw.completedDay);
    if (Number.isInteger(c)) completedDay = c;
  }

  return {
    id: clip(raw?.id, 40) || fallbackId,
    title,
    owner,
    start,
    end,
    status,
    progress,
    priority,
    dep: dep === (clip(raw?.id, 40) || fallbackId) ? '' : dep,
    deliverable: clip(raw?.deliverable, 120),
    notes: clip(raw?.notes, 2000),
    completedDay
  };
}

export function buildProjectRecord(input = {}) {
  const weeks = [1, 2, 3, 4].includes(+input.weeks) ? +input.weeks : 1;
  const maxDay = weeks * 5;
  const name = clip(input.name || input.title, 80);
  if (!name) throw new Error('Project name is required.');

  const about = clip(input.about || input.heroSummary || input.summary, 2000);
  let team = normalizeTeam(input.team);
  if (!team.length) {
    team = [{ id: 'm1', name: 'Project lead', role: 'Owner', color: PALETTE[0] }];
  }
  const owners = team.map((m) => m.name);

  const tasks = [];
  const ids = new Set();
  for (const item of Array.isArray(input.tasks) ? input.tasks : []) {
    const task = normalizeTask(item, owners, maxDay, `t${tasks.length + 1}`);
    if (!task) continue;
    if (ids.has(task.id)) task.id = `t${tasks.length + 1}_${slugId('x')}`;
    ids.add(task.id);
    tasks.push(task);
    if (tasks.length >= 100) break;
  }

  for (const task of tasks) {
    if (task.dep && !ids.has(task.dep)) task.dep = '';
  }

  const startDate =
    typeof input.startDate === 'string' && (!input.startDate || parseISODate(input.startDate))
      ? input.startDate
      : '';
  const endDate =
    typeof input.endDate === 'string' && (!input.endDate || parseISODate(input.endDate))
      ? input.endDate
      : '';
  if (startDate && endDate && endDate < startDate) {
    throw new Error('End date must be on or after the start date.');
  }

  const now = new Date().toISOString();
  const id = clip(input.id, 40) || slugId('proj');

  return {
    format: FORMAT,
    version: DATA_VERSION,
    id,
    createdAt: input.createdAt || now,
    updatedAt: now,
    createdBy: clip(input.createdBy || 'agent', 40) || 'agent',
    project: {
      name,
      title: name,
      logo: '',
      startDate,
      endDate,
      showToday: input.showToday !== false,
      heroHeading: clip(input.heroHeading, 120) || name,
      heroSummary: clip(input.heroSummary || about, 240),
      windowLabel: clip(input.windowLabel, 40) || 'Project window',
      windowText:
        clip(input.windowText, 80) ||
        `${weeks} week${weeks > 1 ? 's' : ''} · ${maxDay} working days`,
      phase: clip(input.phase, 40) || 'Phase 1',
      durationWorkingDays: maxDay,
      timelineWeeks: weeks
    },
    team,
    tasks
  };
}

export function addTaskToRecord(record, input = {}) {
  if (!record || typeof record !== 'object') throw new Error('Project not found.');
  const weeks = [1, 2, 3, 4].includes(+record.project?.timelineWeeks)
    ? +record.project.timelineWeeks
    : 1;
  const maxDay = weeks * 5;
  let team = Array.isArray(record.team) ? [...record.team] : [];
  const title = clip(input.title, 160);
  if (!title) throw new Error('Task title is required.');

  let owner = clip(input.owner, 80);
  if (owner && !team.some((m) => m.name === owner)) {
    team.push({
      id: `m${team.length + 1}`,
      name: owner,
      role: clip(input.ownerRole, 80) || 'Contributor',
      color: PALETTE[team.length % PALETTE.length]
    });
  }
  if (!team.length) {
    team = [{ id: 'm1', name: 'Project lead', role: 'Owner', color: PALETTE[0] }];
  }
  if (!owner) owner = team[0].name;

  const owners = team.map((m) => m.name);
  const existingIds = new Set((record.tasks || []).map((t) => t.id));
  let id = clip(input.id, 40) || `t${Date.now().toString(36)}`;
  if (existingIds.has(id)) id = slugId('t');

  const task = normalizeTask({ ...input, id, owner, title }, owners, maxDay, id);
  if (!task) throw new Error('Could not create task.');
  if (task.dep && !existingIds.has(task.dep)) {
    throw new Error(`Dependency "${task.dep}" was not found on this project.`);
  }

  const next = {
    ...record,
    updatedAt: new Date().toISOString(),
    team,
    tasks: [...(record.tasks || []), task]
  };
  return { record: next, task };
}

export function summarize(record) {
  const tasks = Array.isArray(record.tasks) ? record.tasks : [];
  return {
    id: record.id,
    name: record.project?.title || record.project?.name || 'Untitled',
    weeks: record.project?.timelineWeeks || 1,
    taskCount: tasks.length,
    teamCount: Array.isArray(record.team) ? record.team.length : 0,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
    createdBy: record.createdBy || 'agent'
  };
}
