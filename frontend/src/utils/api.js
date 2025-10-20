const BASE = import.meta.env.VITE_API_BASE || 'http://localhost:4000';

export function bearer(){
  const token = localStorage.getItem('sb_access_token') || '';
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function _json(r){
  const text = await r.text();
  try { return JSON.parse(text); } catch { return { error: 'Invalid JSON', raw: text }; }
}

export async function getProfile(){
  const r = await fetch(`${BASE}/api/profile`, { headers: { ...bearer() } });
  return _json(r);
}

export async function sendMagicLink(email){
  const r = await fetch(`${BASE}/auth/magic-link`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, redirect: window.location.origin })
  });
  return _json(r);
}

export async function generateDraft(payload){
  const r = await fetch(`${BASE}/api/draft`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...bearer() },
    body: JSON.stringify(payload)
  });
  return _json(r);
}

export async function tool(path, payload){
  const r = await fetch(`${BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...bearer() },
    body: JSON.stringify(payload || {})
  });
  return _json(r);
}

export const ToolsAPI = {
  brief:        (p) => tool('/api/tools/brief', p),        // alias to content-brief
  keywords:     (p) => tool('/api/tools/keywords', p),
  serpPreview:  (p) => tool('/api/tools/serp', p),         // alias to serp-preview
  headline:     (p) => tool('/api/tools/headline', p),     // alias to headline-analyzer
  readability:  (p) => tool('/api/tools/readability', p),
  plagiarism:   (p) => tool('/api/tools/plagiarism', p),
  competitors:  (p) => tool('/api/tools/competitors', p),  // alias to competitor-analysis
  meta:         (p) => tool('/api/tools/meta', p),         // alias to meta-description
  section:      (p) => tool('/api/tools/section', p),
  assistant:    (p) => tool('/api/ai-assistant', p),
  expand:       (p) => tool('/api/expand', p),
};

export async function researchDebug(q, region){
  const url = new URL(`${BASE}/api/research`);
  if (q) url.searchParams.set('q', q);
  if (region) url.searchParams.set('region', region);
  const r = await fetch(url.toString(), { headers: { ...bearer() } });
  return _json(r);
}


async function withDemoHeaders(init={}){
  const headers = init.headers ? { ...init.headers } : {}
  const hasAuth = !!headers.Authorization || !!(localStorage.getItem('sb_access_token'))
  const demoAvailable = localStorage.getItem('demo_used') !== '1'
  if (!hasAuth && demoAvailable){
    headers['X-Demo'] = '1' // Worker may check this; if not, will still gate by 401/429
  }
  return { ...init, headers }
}

async function handleResp(r){
  const text = await r.text()
  let json; try{ json = JSON.parse(text) }catch{ json = { raw: text } }
  if (r.status === 401){ json.error = json.error || 'Unauthorized' }
  if (r.status === 429){ json.error = json.error || 'Quota exceeded' }
  if (json?.demo_exhausted || json?.error === 'Demo already used' || (r.ok && r.headers.get('x-demo-used')==='1')){
    localStorage.setItem('demo_used','1')
  }
  if (r.status === 429){ try{ window.dispatchEvent(new CustomEvent('quota:upgrade')) }catch(e){} }
  return json
}

export async function fetchProfile(){
  const r = await fetch(`${BASE}/api/profile`, await withDemoHeaders({ headers: { ...bearer() } }))
  return handleResp(r)
}

// override endpoints to use withDemoHeaders + refresh profile post-call
