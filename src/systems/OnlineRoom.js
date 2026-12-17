import { remember } from "./Friends.js";
import { LeaderboardConfig } from "../config/LeaderboardConfig.js";

// Only the derived topic is visible to the broker. Encrypt signaling and fallback
// frames separately from the topic. Never persist messages or put invites in URLs.
const utf=new TextEncoder(),decoder=new TextDecoder();
const random=n=>crypto.getRandomValues(new Uint8Array(n));
const encode=bytes=>{
  let s="";
  for(let i=0;i<bytes.length;i+=16384)s+=String.fromCharCode(...bytes.subarray(i,i+16384));
  return btoa(s);
};
const decode=s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0));
const alphabet="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const now=()=>performance.now();

export async function onlineRoom(c,invite,onStart,onGuest,onLost){
  const host=!invite;
  const code=invite||Array.from(random(12),v=>alphabet[v%32]).join("");
  const hash=async prefix=>new Uint8Array(await crypto.subtle.digest("SHA-256",utf.encode(prefix+code)));
  const topic="realtime:duo-"+encode(await hash("topic:")).replace(/[^a-z0-9]/gi,"");
  const key=await crypto.subtle.importKey("raw",await hash("key:"),"AES-GCM",false,["encrypt","decrypt"]);
  if(c.closed)return;
  const id=encode(random(16));
  let peer,pc,dc,stream,video,joined=false,closed=false,last=now(),lastFrame=0,serial=0,seen=0;
  let lastVideo=0,videoTime=-1,receiving=false,ref=1;
  const url=LeaderboardConfig.supabaseUrl.replace("https:","wss:")+"/realtime/v1/websocket";
  const ws=new WebSocket(url+"?apikey="+LeaderboardConfig.supabaseAnonKey+"&vsn=1.0.0");
  const send=(event,payload,room=topic)=>{
    if(ws.readyState===1)ws.send(JSON.stringify({topic:room,event,payload,ref:String(ref++)}));
  };
  async function broadcast(data,to=peer){
    if(closed||ws.bufferedAmount>220000)return;
    const iv=random(12);
    const bytes=utf.encode(JSON.stringify({...data,id,to}));
    const body=await crypto.subtle.encrypt({name:"AES-GCM",iv},key,bytes);
    send("broadcast",{type:"broadcast",event:"duo",payload:{iv:encode(iv),body:encode(new Uint8Array(body))}});
  }
  function packet(msg){
    if(closed||msg.n<=seen)return;
    seen=msg.n;last=now();
    if(host){
      c.input=msg.input||{};c.last=last;
      receiving=!!msg.video;
    }else{
      c.state=msg.state;c.meta=msg.meta;c.seq++;
      if(msg.frame){
        const img=new Image();
        img.onload=()=>{if(!closed&&msg.n===seen)c.frame=img;};
        img.src="data:image/jpeg;base64,"+msg.frame;
      }
    }
  }
  function channel(ch){
    dc=ch;
    dc.onmessage=e=>{try{packet(JSON.parse(e.data));}catch{}};
  }
  // Stream only the game buffer. No microphone, camera or screen permissions.
  async function connectVideo(offer){
    pc=new RTCPeerConnection({iceServers:[{urls:"stun:stun.l.google.com:19302"}]});
    pc.onicecandidate=e=>{if(e.candidate)broadcast({ice:e.candidate});};
    if(host){
      channel(pc.createDataChannel("inputs",{ordered:false,maxRetransmits:0}));
      stream=c.buffer.captureStream(30);
      pc.addTrack(stream.getVideoTracks()[0],stream);
      await pc.setLocalDescription(await pc.createOffer());
    }else{
      pc.ondatachannel=e=>channel(e.channel);
      pc.ontrack=e=>{
        video=document.createElement("video");
        video.muted=true;video.playsInline=true;video.autoplay=true;
        video.srcObject=e.streams[0];video.play().catch(()=>{});
      };
      await pc.setRemoteDescription(offer);
      await pc.setLocalDescription(await pc.createAnswer());
    }
    await broadcast({sdp:pc.localDescription});
    await flush();
  }
  const pending=[];
  async function flush(){
    if(pc?.remoteDescription)while(pending.length)await pc.addIceCandidate(pending.shift());
  }
  const fallback=document.createElement("canvas");
  fallback.width=640;fallback.height=360;
  function tick(){
    if(closed||!peer)return;
    const direct=dc?.readyState==="open";
    if(video?.readyState>=2&&video.currentTime!==videoTime){
      videoTime=video.currentTime;lastVideo=now();c.frame=video;
    }
    const msg=host?{state:c.outState||"loading",meta:c.outMeta}:{input:c.input,video:!!video&&now()-lastVideo<950};
    msg.n=++serial;
    if(host&&c.outMeta&&(!receiving||!direct)&&now()-lastFrame>=95){
      lastFrame=now();
      fallback.getContext("2d").drawImage(c.buffer,0,0,640,360);
      msg.frame=fallback.toDataURL("image/jpeg",.5).split(",")[1];
    }
    if(direct&&!msg.frame&&dc.bufferedAmount<16384)dc.send(JSON.stringify(msg));
    else broadcast(msg);
    setTimeout(tick,direct?33:host?100:58);
  }
  let ready,fail;
  const result=new Promise((resolve,reject)=>{ready=resolve;fail=reject;});
  const heartbeat=setInterval(()=>send("heartbeat",{},"phoenix"),20000);
  const watch=setInterval(()=>{
    if(now()-last>(peer?10500:joined&&host?600000:12000))lost(peer?"Connection lost.":"Room expired or code not found.");
  },1000);
  function lost(reason){
    if(closed)return;
    if(peer||joined&&host)onLost(reason);
    else {c.disconnect();fail(Error(reason));}
  }
  c.disconnect=()=>{
    if(closed)return;
    if(peer)broadcast({bye:true});
    closed=true;
    clearInterval(watch);clearInterval(heartbeat);
    stream?.getTracks().forEach(t=>t.stop());pc?.close();
    if(video)video.srcObject=null;
    setTimeout(()=>ws.close(),100);
  };
  ws.onclose=()=>lost("Room connection closed.");
  ws.onopen=()=>send("phx_join",{config:{broadcast:{self:false,ack:false},presence:{enabled:false},postgres_changes:[],private:false}});
  ws.onmessage=async e=>{
    try{
      const m=JSON.parse(e.data);
      if(m.topic!==topic||closed)return;
      if(m.event==="phx_reply"&&m.ref==="1"){
        if(m.payload.status!=="ok")return lost("Rooms unavailable.");
        joined=true;
        if(host)ready({code});
        else broadcast({hello:true,name:c.nickname});
        return;
      }
      if(m.event!=="broadcast")return;
      const data=m.payload.payload;
      const plain=await crypto.subtle.decrypt({name:"AES-GCM",iv:decode(data.iv)},key,decode(data.body));
      const q=JSON.parse(decoder.decode(plain));
      if(closed||q.id===id||q.to&&q.to!==id)return;
      if(host&&q.hello){
        if(peer)return broadcast({full:true},q.id);
        peer=q.id;last=now();
        const secret=c.nickname&&q.name?Array.from(random(24),v=>v.toString(16).padStart(2,"0")).join(""):null;
        if(secret)remember(q.name,secret);
        await broadcast({accept:true,secret,name:secret?c.nickname:null});
        if(closed)return;
        onStart();tick();connectVideo().catch(()=>{});
        return;
      }
      if(!host&&!peer&&q.full)return lost("That room is full.");
      if(!host&&!peer&&q.accept){
        if(c.nickname&&q.secret)remember(q.name,q.secret);
        peer=q.id;last=now();onGuest();ready({code});tick();return;
      }
      if(!peer||peer!==q.id||q.to!==id)return;
      if(q.bye)return lost("Your friend left.");
      if(q.ice){pending.push(q.ice);await flush();}
      else if(q.sdp?.type==="offer"&&!host&&!pc)await connectVideo(q.sdp);
      else if(q.sdp?.type==="answer"&&host&&pc){await pc.setRemoteDescription(q.sdp);await flush();}
      else if(Number.isSafeInteger(q.n))packet(q);
    }catch{/* Ignore unrelated broadcasts. Relay play continues if ICE fails. */}
  };
  return result;
}
