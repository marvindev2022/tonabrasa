const baseUrl = import.meta.env.VITE_AUTH_URL ?? '';

export const postToAuth = (path: string, body: object) =>
  fetch(`${baseUrl}${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  }).catch(() => null);
