export const GITHUB_RELEASES_API =
  'https://api.github.com/repos/ibrahimtiar02-sketch/english-master-a/releases/latest';
export const GITHUB_RELEASES_PAGE =
  'https://github.com/ibrahimtiar02-sketch/english-master-a/releases/latest';

export interface AppUpdateInfo {
  hasUpdate: boolean;
  latestVersion: string;
  downloadUrl: string;
}

export function normalizeVersion(raw: string): number[] {
  const clean = raw.trim().replace(/^v/i, '').split('-')[0];
  return clean.split('.').map((part) => {
    const n = Number.parseInt(part, 10);
    return Number.isFinite(n) && n >= 0 ? n : 0;
  });
}

export function isNewerVersion(latest: string, current: string): boolean {
  const a = normalizeVersion(latest);
  const b = normalizeVersion(current);
  const len = Math.max(a.length, b.length);
  for (let i = 0; i < len; i++) {
    const va = a[i] ?? 0;
    const vb = b[i] ?? 0;
    if (va > vb) return true;
    if (va < vb) return false;
  }
  return false;
}

export async function checkForAppUpdate(currentVersion: string): Promise<AppUpdateInfo> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(GITHUB_RELEASES_API, {
      headers: { Accept: 'application/vnd.github+json' },
      signal: controller.signal,
    });
    if (!res.ok) {
      return { hasUpdate: false, latestVersion: currentVersion, downloadUrl: GITHUB_RELEASES_PAGE };
    }
    const data = (await res.json()) as {
      tag_name?: string;
      html_url?: string;
      assets?: { name?: string; browser_download_url?: string }[];
    };
    const tag = typeof data.tag_name === 'string' ? data.tag_name.trim() : '';
    const latestVersion = tag.replace(/^v/i, '') || currentVersion;
    const apkAsset = data.assets?.find(
      (a) => typeof a.browser_download_url === 'string' && a.name?.toLowerCase().endsWith('.apk'),
    );
    const downloadUrl = apkAsset?.browser_download_url || data.html_url || GITHUB_RELEASES_PAGE;
    return {
      hasUpdate: tag ? isNewerVersion(latestVersion, currentVersion) : false,
      latestVersion,
      downloadUrl,
    };
  } catch {
    return { hasUpdate: false, latestVersion: currentVersion, downloadUrl: GITHUB_RELEASES_PAGE };
  } finally {
    clearTimeout(timer);
  }
}
