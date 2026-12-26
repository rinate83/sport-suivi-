import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
// Appli + serveur Bogatyr en local (base en mémoire), pour les parcours à deux navigateurs. Usage : node tests/dev-server.mjs [port]
const PORT = +process.argv[2] || 8799, ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), W=(await import(ROOT+'/serveur/worker.js')).default;
function KV(){const m=new Map();return{m,async get(k,t){const x=m.get(k);if(!x)return null;return t==='json'?JSON.parse(typeof x.v==='string'?x.v:new TextDecoder().decode(x.v)):x.v},async getWithMetadata(k,t){const x=m.get(k);return x?{value:t==='stream'?null:x.v,metadata:x.md||null}:{value:null,metadata:null}},async put(k,v,o={}){if(ArrayBuffer.isView(v))v=v.buffer.slice(v.byteOffset,v.byteOffset+v.byteLength);m.set(k,{v,md:o.metadata})},async delete(k){m.delete(k)},async list({prefix=''}={}){return{keys:[...m.keys()].filter(k=>k.startsWith(prefix)).map(name=>({name,metadata:m.get(name).md})),list_complete:true}}}}
const env={DB:KV()}; const LOG=[];
const MIME={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.wasm':'application/wasm','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.json':'application/json','.webmanifest':'application/json'};
http.createServer(async(req,res)=>{
  const u=new URL(req.url,'http://x');
  if(u.pathname.startsWith('/api')||u.pathname==='/__log'){
    if(u.pathname==='/__log'){res.end(JSON.stringify(LOG));return}
    const body=await new Promise(r=>{const c=[];req.on('data',d=>c.push(d));req.on('end',()=>r(Buffer.concat(c)))});
    const r=await W.fetch(new Request('https://x.workers.dev'+req.url,{method:req.method,headers:req.headers,body:['GET','HEAD'].includes(req.method)?undefined:body}),env,{waitUntil(){}});
    LOG.push([req.method,u.pathname,r.status]);
    res.writeHead(r.status,Object.fromEntries(r.headers)); res.end(Buffer.from(await r.arrayBuffer())); return;
  }
  let f=path.join(ROOT,decodeURIComponent(u.pathname)); if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');
  if(!fs.existsSync(f)){res.writeHead(404);res.end();return}
  res.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream'}); fs.createReadStream(f).pipe(res);
}).listen(PORT, () => console.log('ok ' + PORT));
