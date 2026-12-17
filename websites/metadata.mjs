import {lookup} from 'node:dns/promises';
import https from 'node:https';
import {BlockList} from 'node:net';

// Pin each request to a public IPv4 address. Never follow a redirect unchecked.
const blocked=new BlockList();
for(const cidr of ['0.0.0.0/8','10.0.0.0/8','100.64.0.0/10','127.0.0.0/8','169.254.0.0/16','172.16.0.0/12','192.0.0.0/24','192.0.2.0/24','192.88.99.0/24','192.168.0.0/16','198.18.0.0/15','198.51.100.0/24','203.0.113.0/24','224.0.0.0/3']){
 const [ip,bits]=cidr.split('/');
 blocked.addSubnet(ip,Number(bits));
}
export async function metadata(raw,redirects=0){
 const url=new URL(raw);
 if(url.protocol!=='https:'||url.port||url.username||url.password||redirects>3)throw Error();
 const {address}=await lookup(url.hostname,{family:4});
 if(blocked.check(address))throw Error();
 return new Promise((resolve,reject)=>{
 const req=https.get(url,{agent:false,signal:AbortSignal.timeout(4500),family:4,
 lookup:(_host,_options,cb)=>cb(null,address,4),
 headers:{'User-Agent':'ResearchLab/1.0','Accept':'text/html'}},res=>{
 if(res.statusCode>=300&&res.statusCode<400&&res.headers.location){
 res.destroy();try{resolve(metadata(new URL(res.headers.location,url),redirects+1))}catch{reject(Error())}return;
 }
 if(res.statusCode!==200||!res.headers['content-type']?.includes('text/html')){res.destroy();reject(Error());return}
 let text='';
 res.setEncoding('utf8');
 function finish(){
 const title=text.match(/<title[^>]*>([^<]{1,500})<\/title>/i)?.[1]?.replace(/\s+/g,' ').replaceAll('&amp;','&').replaceAll('&#39;',"'").replaceAll('&quot;','"').trim();
 const link=text.match(/<link\b[^>]*\brel=["'][^"']*\bicon["'][^>]*>/i)?.[0];
 const href=link?.match(/\bhref=["']([^"']+)["']/i)?.[1];
 let icon;try{if(href)icon=new URL(href,url).href}catch{}
 resolve({title,icon});res.destroy();
 }
 res.on('data',chunk=>{text+=chunk;if(text.length>196608||/<\/head>/i.test(text))finish()});
 res.on('end',finish);res.on('error',reject);
 });
 req.on('error',reject);
 });
}
