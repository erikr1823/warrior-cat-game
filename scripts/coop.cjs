// Private playtest server. No dependencies, persistence, directory listings or public bind.
const http=require("node:http"),fs=require("node:fs"),path=require("node:path");
const {randomBytes,randomInt}=require("node:crypto");
const root=path.resolve(__dirname,".."),port=8787;
const bind=process.argv[2]||"127.0.0.1";
if(!require("net").isIPv4(bind)||! /^(127\.|192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(bind))throw Error("Use loopback or the PC's private IPv4 address");
const hosts=new Set([bind,...(bind==="127.0.0.1"?["localhost"]:[])]);
const rooms=new Map(),attempts=new Map();
const token=()=>randomBytes(24).toString("hex");
const alphabet="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const invite=()=>Array.from({length:8},()=>alphabet[randomInt(alphabet.length)]).join("");
const types={".js":"text/javascript",".html":"text/html",".css":"text/css",".json":"application/json",".png":"image/png",".webp":"image/webp",".jpg":"image/jpeg",".mp3":"audio/mpeg",".ogg":"audio/ogg",".wav":"audio/wav",".woff2":"font/woff2",".svg":"image/svg+xml"};
setInterval(()=>{
  const now=Date.now();
  for(const [id,r] of rooms)if(now-r.seen>15000 || now-r.created>7200000)rooms.delete(id);
  attempts.clear();
},5000).unref();
http.createServer(async(req,res)=>{
  const reply=(status,data)=>{res.writeHead(status,{"Content-Type":"application/json"});res.end(JSON.stringify(data));};
  const host=req.headers.host?.split(":")[0];
  if(!hosts.has(host))return reply(403);
  const origin=req.headers.origin;
  if(origin){
    if(![8765,port].includes(Number(origin.split(":")[2])) || ![8765,port].some(p=>origin==="http://"+host+":"+p))return reply(403);
    res.setHeader("Access-Control-Allow-Origin",origin);
    res.setHeader("Access-Control-Allow-Headers","content-type");
    res.setHeader("Access-Control-Allow-Methods","POST, OPTIONS");
    res.setHeader("Access-Control-Expose-Headers","X-State, X-Meta, X-Seq");
    res.setHeader("Access-Control-Max-Age","600");
  }
  res.setHeader("Cache-Control","no-store");
  if(req.method==="OPTIONS")return reply(204);
  const url=req.url.split("?")[0];
  if(req.method==="GET"){
    let name;
    try{name=decodeURIComponent(url==="/" ? "/index.html":url)}catch{return reply(400)}
    if(name==="/src/assets/environment/courtyard/overrides.json")return reply(200,[]);
    const mime=name.endsWith(".mp4")?"video/mp4":types[path.extname(name)];
    if(!mime || !/^\/(index\.html|styles\.css|src\/[a-z0-9._ /-]+)$/i.test(name) || name.includes(".."))return reply(404);
    const file=path.resolve(root,"."+name);
    if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile() || !fs.realpathSync(file).startsWith(root+path.sep))return reply(404);
    if(mime==="video/mp4"){
      const size=fs.statSync(file).size;
      res.setHeader("Accept-Ranges","bytes");
      const range=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||"");
      if(range){
        const start=Number(range[1]),end=range[2]?Math.min(Number(range[2]),size-1):size-1;
        if(start>end){res.writeHead(416,{"Content-Range":"bytes */"+size});res.end();return;}
        res.writeHead(206,{"Content-Type":mime,"Content-Length":end-start+1,"Content-Range":"bytes "+start+"-"+end+"/"+size});
        fs.createReadStream(file,{start,end}).on("error",()=>res.destroy()).pipe(res);return;
      }
      res.setHeader("Content-Length",size);
    }
    res.writeHead(200,{"Content-Type":mime});
    fs.createReadStream(file).on("error",()=>res.destroy()).pipe(res);return;
  }
  if(req.method!=="POST"||!origin||url!=="/room")return reply(403);
  try{
    let body="";
    for await(const chunk of req){body+=chunk;if(body.length>485000)return reply(413);}
    const q=JSON.parse(body),now=Date.now();
    if(q.op==="create"||q.op==="join"){
      const ip=req.socket.remoteAddress;
      attempts.set(ip,(attempts.get(ip)||0)+1);
      if(attempts.get(ip)>15)return reply(429);
    }
    if(q.op==="create"){
      if(rooms.size>=32)return reply(503);
      let code=invite();while(rooms.has(code))code=invite();
      const key=token();
      rooms.set(code,{host:key,created:now,seen:now,peer:0,seq:0,state:"waiting",input:{}});
      return reply(200,{code,key});
    }
    const r=rooms.get(q.code);
    if(!r||now-r.seen>15000)return reply(404);
    if(q.op==="join"){
      if(r.guest)return reply(409);
      r.guest=token();r.peer=now;
      return reply(200,{key:r.guest,code:q.code});
    }
    const hostSide=q.key===r.host;
    if(!hostSide&&(!r.guest||q.key!==r.guest))return reply(403);
    if(q.op==="leave"){
      if(hostSide)rooms.delete(q.code);
      else {r.departed=true;r.peer=0;}
      return reply(200,{});
    }
    if(hostSide){
      r.seen=now;
      if(q.frame && typeof q.frame==="string"){
        r.frame=Buffer.from(q.frame,"base64");r.seq++;
        r.meta=JSON.stringify(q.meta||{}).slice(0,220);
      }
      r.state=q.state;
      return reply(200,{joined:!!r.guest,gone:r.departed||!!r.guest&&now-r.peer>7000,input:now-r.peer<380?r.input:null});
    }
    if(r.departed)return reply(410);
    r.peer=now;r.input=q.input||{};
    res.writeHead(200,{"Content-Type":"image/jpeg","X-State":String(r.state).replace(/[^a-zA-Z]/g,"").slice(0,25),"X-Meta":r.meta||"{}","X-Seq":r.seq});
    res.end(q.seq!==r.seq?r.frame:undefined);
  }catch{if(!res.headersSent)reply(400);}
}).listen(port,bind,()=>console.log("Warrior Pets co-op at http://"+bind+":"+port));
