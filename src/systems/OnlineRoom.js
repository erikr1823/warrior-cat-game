import { pack,accept } from "./Coop.js";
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
  let peer,pc,dc,joined=false,closed=false,last=now(),serial=0,seen=0;
  let ref=1;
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
    if(closed||!Number.isSafeInteger(msg.n)||msg.n<=seen)return;
    seen=msg.n;last=now();
    if(host){
      c.input=msg.input||{};c.last=last;
    }else{
      if(msg.data)accept(c,msg.data,msg.state);
      c.seq++;
    }
  }
  function channel(ch){
    dc=ch;
    dc.onmessage=e=>{try{packet(JSON.parse(e.data));}catch{}};
  }
  async function connectPeer(offer){
    pc=new RTCPeerConnection({iceServers:[{urls:"stun:stun.l.google.com:19302"}]});
    pc.onicecandidate=e=>{if(e.candidate)broadcast({ice:e.candidate});};
    if(host){
      channel(pc.createDataChannel("duo",{ordered:false,maxRetransmits:0}));
      await pc.setLocalDescription(await pc.createOffer());
    }else{
      pc.ondatachannel=e=>channel(e.channel);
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
  let lastSent=0;
  function transmit(){
    if(closed||!peer)return;
    const direct=dc?.readyState==="open";
    c.path=direct?"Direct":"Relay";
    if(direct?dc.bufferedAmount>24000:ws.bufferedAmount>48000)return;
    lastSent=now();
    let msg;
    if(host){
      const game=c.game;
      const state=game.pendingPatrol?"loading":game.state;
      if(["menu","shop","warriorsDen"].includes(state)){onLost("Room closed.");return;}
      msg={state,data:pack(game,c)};
    }else{
      c.input.stamp=lastSent;
      msg={input:c.input};
    }
    msg.n=++serial;
    if(direct){
      const json=JSON.stringify(msg);
      if(json.length<Math.min(60000,pc.sctp?.maxMessageSize||60000)){
        try{dc.send(json);return;}catch{}
      }
    }
    broadcast(msg);
  }
  // Send changes right away. Repeat the latest controls to tolerate lost packets.
  c.flush=()=>{if(!host&&now()-lastSent>=(dc?.readyState==="open"?5:21))transmit();};
  function tick(){
    if(closed||!peer)return;
    const direct=dc?.readyState==="open",period=direct?(host?33:24):(host?55:45);
    if(now()-lastSent>=period-1)transmit();
    if(!closed)setTimeout(tick,Math.max(4,period-(now()-lastSent)));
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
    pc?.close();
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
        onStart();tick();connectPeer().catch(()=>{});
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
      else if(q.sdp?.type==="offer"&&!host&&!pc)await connectPeer(q.sdp);
      else if(q.sdp?.type==="answer"&&host&&pc){await pc.setRemoteDescription(q.sdp);await flush();}
      else if(Number.isSafeInteger(q.n))packet(q);
    }catch{/* Ignore unrelated broadcasts. Relay play continues if ICE fails. */}
  };
  return result;
}
