// Contador de cliques dos canais. Binding D1 obrigatório: DB -> banco "cliques".
// /r/<site>/<slug>  conta e redireciona (302) · /stats  JSON · /  painel ao vivo
const T = {
  ingles: {
    'app':               ['SpeakAI', 'https://cakto.app/8x6krGS/?affiliate=RiS7or6t&utm_source=site&utm_content=topo'],
    'ver-app':           ['SpeakAI', 'https://cakto.app/8x6krGS/?affiliate=RiS7or6t&utm_source=site&utm_content=oferta'],
    'comecar':           ['SpeakAI', 'https://cakto.app/8x6krGS/?affiliate=RiS7or6t&utm_source=site&utm_content=barra'],
    'biblioteca':        ['Biblioteca', 'https://kiwify.app/GXvLR1z?afid=4xqUEObc&src=site_biblioteca'],
    'biblioteca-checkout': ['Biblioteca', 'https://pay.kiwify.com.br/dJup8B4?afid=4xqUEObc&src=presell_topo'],
    'biblioteca-final':  ['Biblioteca', 'https://pay.kiwify.com.br/dJup8B4?afid=4xqUEObc&src=presell_final'],
    'biblioteca-barra':  ['Biblioteca', 'https://pay.kiwify.com.br/dJup8B4?afid=4xqUEObc&src=presell_barra'],
    'efl-checkout':      ['English For Life', 'https://go.hotmart.com/L108768326L?ap=9ddd&src=presell_topo'],
    'efl-final':         ['English For Life', 'https://go.hotmart.com/L108768326L?ap=9ddd&src=presell_final'],
    'efl-barra':         ['English For Life', 'https://go.hotmart.com/L108768326L?ap=9ddd&src=presell_barra'],
    'curso':             ['English For Life', 'https://go.hotmart.com/L108768326L?src=site_hero'],
    'ver-curso':         ['English For Life', 'https://go.hotmart.com/L108768326L?src=site_oferta'],
    'curso-completo':    ['English For Life', 'https://go.hotmart.com/L108768326L?src=site_completo'],
  },
  spanish: {
    'italki':   ['italki', 'https://www.italki.com/affshare?ref=af34584135'],
    'lingchat': ['LingChat', 'https://www.lingchat.pro/dg_sale.html#aff=MVSLtda'],
  },
};
const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|telegram|discord|curl|wget|python|headless/i;
const CORS = { 'access-control-allow-origin': '*', 'cache-control': 'no-store' };
const today = () => new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10); // horário de Brasília

let ready;
const init = db => ready ??= db.prepare(
  'CREATE TABLE IF NOT EXISTS clicks (day TEXT NOT NULL, site TEXT NOT NULL, slug TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(day, site, slug))'
).run();

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    const [, a, site, slug] = url.pathname.split('/');

    if (a === 'r') {
      const hit = T[site]?.[slug];
      if (!hit) return new Response('Link não encontrado', { status: 404 });
      if (req.method === 'GET' && !BOT.test(req.headers.get('user-agent') || '')) {
        ctx.waitUntil(init(env.DB).then(() => env.DB.prepare(
          'INSERT INTO clicks (day, site, slug, n) VALUES (?1, ?2, ?3, 1) ON CONFLICT(day, site, slug) DO UPDATE SET n = n + 1'
        ).bind(today(), site, slug).run()));
      }
      return Response.redirect(hit[1], 302);
    }

    if (a === 'stats') {
      await init(env.DB);
      const { results } = await env.DB.prepare(
        "SELECT day, site, slug, n FROM clicks WHERE day >= date('now', '-90 day') ORDER BY day"
      ).all();
      const rows = results.map(r => ({ ...r, campanha: T[r.site]?.[r.slug]?.[0] || r.slug }));
      return Response.json({ hoje: today(), rows }, { headers: CORS });
    }

    if (!a) return new Response(PAGE, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
    return new Response('Não encontrado', { status: 404 });
  },
};

const PAGE = `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>Cliques ao vivo</title><style>
:root{color-scheme:dark;--bg:#0b1020;--card:#141b30;--ink:#eef1f8;--mut:#93a0bd;--en:#4f8cff;--es:#ff9f43}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.5 system-ui,sans-serif;padding:24px max(4vw,16px)}
h1{font-size:28px;margin:0 0 4px}.mut{color:var(--mut);font-size:14px}.grid{display:grid;gap:14px;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));margin:20px 0}
.k{background:var(--card);border-radius:14px;padding:14px 16px}.k b{display:block;font-size:30px}.k span{color:var(--mut);font-size:13px}
.row{display:grid;grid-template-columns:minmax(0,10em) 1fr 4em;gap:10px;align-items:center;margin:8px 0}.bar{height:14px;border-radius:7px;background:var(--en)}
.es .bar{background:var(--es)}.n{text-align:right;font-variant-numeric:tabular-nums}h2{font-size:18px;margin:28px 0 8px}
select{font:inherit;background:var(--card);color:var(--ink);border:1px solid #2a3556;border-radius:8px;padding:6px 10px}
</style></head><body><h1>Cliques nas campanhas</h1><p class="mut">Atualiza sozinho a cada 30 s · <span id="upd">carregando…</span></p>
<label class="mut">Período <select id="p"><option value="1">Hoje</option><option value="7" selected>7 dias</option><option value="30">30 dias</option><option value="90">90 dias</option></select></label>
<div class="grid" id="k"></div><h2>Por campanha</h2><div id="c"></div><h2>Por botão</h2><div id="b"></div>
<script>{const $=id=>document.getElementById(id),esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');let data=null;
const bars=(list,max)=>list.map(([l,n,s])=>'<div class="row '+(s==='spanish'?'es':'')+'"><span>'+esc(l)+'</span><div class="bar" style="width:'+Math.max(2,n/max*100)+'%"></div><span class="n">'+n+'</span></div>').join('')||'<p class="mut">Nenhum clique ainda.</p>';
function draw(){if(!data)return;const d=+$('p').value,from=new Date(data.hoje+'T12:00:00');from.setDate(from.getDate()-d+1);const f=from.toISOString().slice(0,10);
const rows=data.rows.filter(r=>r.day>=f),sum=fn=>rows.filter(fn).reduce((a,r)=>a+r.n,0);
const kp=[['Total',sum(()=>1)],['Inglês na Fila',sum(r=>r.site==='ingles')],['Spanish on the Couch',sum(r=>r.site==='spanish')],['Hoje',data.rows.filter(r=>r.day===data.hoje).reduce((a,r)=>a+r.n,0)]];
$('k').innerHTML=kp.map(([l,n])=>'<div class="k"><b>'+n+'</b><span>'+l+'</span></div>').join('');
const g=key=>{const m={};for(const r of rows){const k=key(r);m[k]=m[k]||[k,0,r.site];m[k][1]+=r.n}return Object.values(m).sort((a,b)=>b[1]-a[1])};
const c=g(r=>r.campanha),b=g(r=>r.site+' / '+r.slug);$('c').innerHTML=bars(c,c[0]?.[1]||1);$('b').innerHTML=bars(b,b[0]?.[1]||1)}
async function load(){try{data=await (await fetch('/stats',{cache:'no-store'})).json();$('upd').textContent='atualizado '+new Date().toLocaleTimeString('pt-BR');draw()}catch(e){$('upd').textContent='erro ao carregar, tentando de novo'}}
$('p').onchange=draw;load();setInterval(load,30000)}</script></body></html>`;
