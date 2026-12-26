export async function api(path, method = 'GET', body, headers) {
  const res = await fetch('/api' + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...headers },
    body: body && JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || 'Server is not responding');
  return data;
}
export const money = (n) => 'Rs ' + Number(n).toLocaleString();
