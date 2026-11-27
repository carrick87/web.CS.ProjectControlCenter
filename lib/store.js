import { get, list, put } from '@vercel/blob';
import { summarize } from './project.js';

const PREFIX = 'agent-projects/';

function pathnameFor(id) {
  return `${PREFIX}${id}.json`;
}

async function readJson(pathname) {
  const result = await get(pathname, { access: 'private', useCache: false });
  if (!result || result.statusCode !== 200) return null;
  const text = await new Response(result.stream).text();
  return JSON.parse(text);
}

async function writeJson(pathname, data) {
  await put(pathname, JSON.stringify(data, null, 2), {
    access: 'private',
    contentType: 'application/json',
    allowOverwrite: true,
    addRandomSuffix: false,
    cacheControlMaxAge: 60
  });
}

export async function saveProject(record) {
  await writeJson(pathnameFor(record.id), record);
  return record;
}

export async function getProject(id) {
  if (!id || !/^[a-zA-Z0-9_-]+$/.test(id)) return null;
  try {
    return await readJson(pathnameFor(id));
  } catch {
    return null;
  }
}

export async function listProjects() {
  const items = [];
  let cursor;
  do {
    const page = await list({ prefix: PREFIX, cursor, limit: 100 });
    for (const blob of page.blobs || []) {
      if (!blob.pathname?.endsWith('.json')) continue;
      try {
        const record = await readJson(blob.pathname);
        if (record?.id) items.push(summarize(record));
      } catch {
        // skip corrupt blobs
      }
    }
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);

  items.sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')));
  return items;
}
