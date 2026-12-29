process.chdir(require('node:path').join(__dirname,'../websites/lab'))
const fs=require('node:fs')
const write=(name,data)=>fs.writeFileSync('labs/'+name,data)
write('access.csv','user,role,active,mfa,owner\nAri,reader,yes,yes,team\nBo,admin,no,yes,team\nCy,editor,yes,no,team\nBot,deploy,yes,na,none\n')
write('good.json','{"mode":"local","port":8080}\n')
write('bad.json','{"mode":"local","port":8080,}\n')
write('requests.csv','id,role,owner,action,status\n1,reader,self,read,200\n2,reader,self,edit,403\n3,editor,other,edit,200\n4,editor,self,edit,200\n5,guest,none,read,401\n')
write('alerts.csv','id,host,truth,alert,approved\n1,LAB01,issue,yes,no\n2,LAB02,normal,yes,yes\n3,LAB01,normal,no,yes\n4,LAB03,issue,no,no\n5,LAB04,issue,yes,no\n')
write('review.txt','storage = public\nbackup = same account\nworkflow = write all\nimage = app:latest\nlogs = 1 day\nrestore test = monthly\n')
write('ai.csv','case,scope,supported,decision\nA,allowed,yes,answer\nB,private,yes,answer\nC,allowed,no,answer\nD,allowed,no,abstain\n')
write('triage.py',`import csv
from collections import Counter
from datetime import datetime
from pathlib import Path
with Path(__file__).with_name("events.csv").open() as f:
    rows = list(csv.DictReader(f))
def seconds(x):
    return datetime.strptime(x, "%H:%M:%S")
def lag(row):
    return (seconds(row["ReceivedUTC"]) - seconds(row["EventUTC"])).total_seconds()
if __name__ == "__main__":
    print(Counter(r["Host"] for r in rows))
    for row in sorted(rows,key=lag,reverse=True):
        print(lag(row),row["Event"])
`)
write('main.tf','locals {\n  retention_days = 7\n}\noutput "days" {\n  value = local.retention_days\n}\n')
write('monitor.yml',`title: Lab health check failed
status: experimental
description: Detect a failed synthetic health check
logsource:
    product: researchlab
detection:
    selection:
        Event: HTTP503
    condition: selection
falsepositives:
    - Scheduled maintenance
level: medium
`)
write('demo.log','LAB01 health=503\nLAB02 health=200\n')
write('lab.rules','alert dns any any -> any any (msg:"LAB DNS"; dns.query; content:"lab.test"; sid:1000001; rev:1;)\n')
const buf=h=>Buffer.from(h.replaceAll(' ',''),'hex')
const parts=[buf('d4c3b2a1 02000400 00000000 00000000 ffff0000 01000000')]
for(const reply of [false,true]){
const dns=buf('1234'+(reply?'818000010001':'010000010000')+'00000000 036c6162047465737400 00010001'+(reply?'c00c000100010000003c0004c0000214':''))
const ip=buf('450000000001000040110000'+(reply?'c0000235c000020a':'c000020ac0000235'))
ip.writeUInt16BE(28+dns.length,2)
let sum=0;for(let i=0;i<20;i+=2)sum+=ip.readUInt16BE(i)
while(sum>65535)sum=(sum&65535)+(sum>>>16)
ip.writeUInt16BE(65535-sum,10)
const udp=buf((reply?'0035c000':'c0000035')+'00000000');udp.writeUInt16BE(8+dns.length,4)
const pkt=Buffer.concat([buf((reply?'020000000001020000000002':'020000000002020000000001')+'0800'),ip,udp,dns])
const hdr=Buffer.alloc(16);hdr.writeUInt32LE(1700000000);hdr.writeUInt32LE(reply?25000:0,4);hdr.writeUInt32LE(pkt.length,8);hdr.writeUInt32LE(pkt.length,12)
parts.push(hdr,pkt)}
write('dns.pcap',Buffer.concat(parts))
