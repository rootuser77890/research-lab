import http from 'node:http';
import fs from 'node:fs';
const files = new Map([['/index.html','text/html'], ['/style.css','text/css'], ['/script.js','text/javascript']]);
const clients = new Set();
fs.watch(new URL('./lab/',import.meta.url), () => {
  for (const client of clients) client.write('data: reload\n\n');
});
http.createServer((req,res) => {
  if(req.headers.host !== 'localhost:3000') return res.writeHead(403).end();
  if(req.url === '/events'){
    res.writeHead(200,{'Content-Type':'text/event-stream'});
    res.write(': connected\n\n');
    clients.add(res);
    res.on('close',()=>clients.delete(res));
    return;
  }
  const path = req.url === '/' ? '/index.html' : req.url;
  if(!files.has(path)) return res.writeHead(404).end();
  fs.readFile(new URL('./lab'+path,import.meta.url),'utf8',(err,data)=>{
    if(err) return res.writeHead(404).end();
    res.writeHead(200,{'Content-Type':files.get(path)+'; charset=utf-8','Cache-Control':'no-store'});
    res.end(data.replace('</body>',"<script>new EventSource('/events').onmessage=()=>location.reload()</script></body>"));
  });
}).listen(3000,'127.0.0.1',()=>console.log('Open http://localhost:3000'));
