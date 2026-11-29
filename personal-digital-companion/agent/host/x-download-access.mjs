import {PC_X_DOWNLOAD} from '../tasks/pc-types.mjs';

export const isXDownloadClient = request => request.headers.get('X-Companion-Client') === 'x-download-extension';

export function isXDownloadRoute(request) {
  const path = new URL(request.url).pathname;
  return request.method === 'POST' && ['/api/companion/task-submissions', '/api/companion/tasks'].includes(path);
}

export async function isXDownloadRequest(request) {
  if (!isXDownloadRoute(request)) return false;
  if (new URL(request.url).pathname === '/api/companion/task-submissions') return true;
  const body = await request.clone().json().catch(() => null);
  const {kind, url} = body?.params ?? {};
  return body?.type === PC_X_DOWNLOAD && body.target_device_id === 'all' && !Object.hasOwn(body, 'deadline_at')
    && typeof url === 'string' && (kind === 'article' || (kind === 'video'
      && /^\/(?:i\/web|[A-Za-z0-9_]{1,30})\/status\/\d{1,25}(?:\/|$)/.test(urlPath(url))));
}

function urlPath(url) {
  try { return new URL(url).pathname; } catch { return ''; }
}
