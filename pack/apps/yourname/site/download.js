// Cloudflare Pages Function, functions/yourname/download/[name].js on the site: hands out an installer as one file.
// Pages takes no file over 25 MiB, so the installers lie there in pieces (yourname/get/, made by ../site.py) and are joined on their way out.
const TYPES = { exe: 'application/octet-stream', apk: 'application/vnd.android.package-archive' };
export async function onRequest({ request, params, env }) {
  if (!['GET', 'HEAD'].includes(request.method)) return new Response('', { status: 405 });
  const own = (f) => env.ASSETS.fetch(new URL(`/yourname/get/${f}`, request.url)), list = await own('get.json').then(r => r.ok ? r.json() : {}), it = Object.values(list).find(q => q.file === params.name);
  if (!it) return new Response('Not found', { status: 404 });
  const headers = { 'content-type': TYPES[it.file.split('.').pop()], 'content-disposition': `attachment; filename="${it.file}"`, 'content-length': String(it.size), 'cache-control': 'public, max-age=3600', 'x-content-type-options': 'nosniff' };
  if (request.method === 'HEAD') return new Response(null, { headers });
  const out = new FixedLengthStream(it.size);
  (async () => { for (let i = 0; i < it.pieces; i++) { const r = await own(`${it.file}.${i}`); if (!r.ok) throw new Error(`piece ${i}: ${r.status}`); await r.body.pipeTo(out.writable, { preventClose: true }); } await out.writable.close(); })().catch((e) => out.writable.abort(e).catch(() => {}));      // (a piece that fails breaks the download off: never half a file that looks whole)
  return new Response(out.readable, { headers });
}
