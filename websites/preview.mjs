import {metadata} from './metadata.mjs';
import http from 'node:http';
import fs from 'node:fs';
const files = new Map([['/index.html','text/html'], ['/style.css','text/css'], ['/script.js','text/javascript']]);
const clients = new Set();
files.set('/cloud.js','text/javascript');
files.set('/jspdf.umd.min.js','text/javascript');
fs.watch(new URL('./lab/',import.meta.url), () => {
  for (const client of clients) client.write('data: reload\n\n');
});
http.createServer((req,res) => {
  if(req.headers.host !== 'localhost:3000') return res.writeHead(403).end();
  if(req.url.startsWith('/metadata?')){
    if(req.headers['sec-fetch-site']!=='same-origin')return res.writeHead(403).end();
    const raw=new URL(req.url,'http://localhost:3000').searchParams.get('url');
    metadata(raw).then(data=>res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify(data)))
      .catch(()=>res.writeHead(422).end());
    return;
  }
  if(req.url === '/events'){
    res.writeHead(200,{'Content-Type':'text/event-stream'});
    res.write(': connected\n\n');
    clients.add(res);
    res.on('close',()=>clients.delete(res));
    return;
  }
  const route = req.url.split('?')[0];
  const path = route === '/' ? '/index.html' : route;
  if(!files.has(path)) return res.writeHead(404).end();
  fs.readFile(new URL('./lab'+path,import.meta.url),'utf8',(err,data)=>{
    if(err) return res.writeHead(404).end();
    res.writeHead(200,{'Content-Type':files.get(path)+'; charset=utf-8','Cache-Control':'no-store'});
    res.end(data.replace('</body>',"<script>new EventSource('/events').onmessage=()=>location.reload()</script></body>"));
  });
}).listen(3000,'127.0.0.1',()=>console.log('Open http://localhost:3000'));
