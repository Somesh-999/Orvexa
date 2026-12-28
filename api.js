export async function api(path, method = 'GET', body) {
  const res = await fetch(`/api${path}`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: body && JSON.stringify(body),
  }).catch(() => { throw new Error('Cannot reach the server. Is the backend running?') })
  const data = res.status === 204 ? null : await res.json().catch(() => null)
  if (res.ok) return data
  const detail = data?.detail
  const message = Array.isArray(detail)
    ? detail.map(e => `${e.loc.at(-1)}: ${e.msg}`).join('. ')
    : detail || 'Request failed. Check that the backend is running.'
  throw Object.assign(new Error(message), { status: res.status })
}
