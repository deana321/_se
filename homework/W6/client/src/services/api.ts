import { staticRequest } from './staticApi';

export const STATIC = import.meta.env.VITE_STATIC === '1';

export function request<T>(url: string): Promise<T>;
export function request<T>(url: string, method: string, body?: unknown): Promise<T | undefined>;
export async function request<T>(url: string, method = 'GET', body?: unknown): Promise<T | undefined> {
  if (STATIC) return staticRequest<T>(url, method, body);
  const response = await fetch(url, {
    method, signal: AbortSignal.timeout(15000), cache: 'no-store',
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    const error = await response.json().catch(() => null);
    throw new Error(error?.error || error?.detail || `請求失敗（${response.status}），請稍後再試`);
  }
  return response.status === 204 ? undefined : response.json();
}

// Normalize orientation, remove metadata and resize on the device before uploading.
export async function preparePhoto(file: File) {
  if (file.size > 20 * 1024 * 1024) throw new Error('請選擇 20 MB 以內的照片');
  const bitmap = await createImageBitmap(file).catch(() => { throw new Error('無法讀取照片，請改用 JPG、PNG 或 WebP'); });
  const scale = Math.min(1, 1000 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL('image/jpeg', 0.84);
}
