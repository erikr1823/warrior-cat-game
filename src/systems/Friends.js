import { LeaderboardConfig } from "../config/LeaderboardConfig.js";

const storage="warriorPets.friends.v1";
function read(){
  try{
    const entries=JSON.parse(localStorage.getItem(storage));
    return Array.isArray(entries)?entries.filter(f=>typeof f?.name==="string"&&/^[a-f0-9]{48}$/.test(f.secret)).slice(0,16):[];
  }catch{return [];}
}
function save(entries){
  try{localStorage.setItem(storage,JSON.stringify(entries));return true;}
  catch{return false;}
}
export function remember(name,secret){
  if(typeof name!=="string"||!name.trim()||!/^[a-f0-9]{48}$/.test(secret))return;
  const friends=read();
  if(friends.some(f=>f.secret===secret)||friends.length>=16)return;
  save([{name:name.slice(0,18),secret},...friends]);
}

const utf=new TextEncoder();
const hex=bytes=>Array.from(bytes,x=>x.toString(16).padStart(2,"0")).join("");
// Each mutually saved pair listens on its own topic only in the invite panel.
// Encrypt the code itself so the broker cannot use it to join the game.
export function friendsPanel(c,el,connect){
  const list=el("friends"),status=el("room-status"),friends=read();
  const nickname=el("nickname");
  const channels=new Map();
  const incoming=el("incoming");
  let ws,ping,repeat,ref=0,closed=false;
  const send=(topic,event,payload)=>{
    if(ws?.readyState===1)ws.send(JSON.stringify({topic,event,payload,ref:String(++ref)}));
  };
  c.stopFriends=()=>{
    closed=true;
    clearInterval(ping);clearInterval(repeat);
    ws?.close();
  };
  if(!friends.length){
    list.textContent="No friends yet. Both enter a nickname before creating or joining to save each other on this device.";
    return;
  }
  if(friends.length>=16){nickname.disabled=true;nickname.placeholder="List full · remove a friend first";}
  el("friend-details").open=true;
  ws=new WebSocket(LeaderboardConfig.supabaseUrl.replace("https:","wss:")+"/realtime/v1/websocket?apikey="+LeaderboardConfig.supabaseAnonKey+"&vsn=1.0.0");
  ws.onopen=async()=>{
    for(const friend of friends){
      const bytes=utf.encode(friend.secret);
      const topic="realtime:invite-"+hex(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)));
      const key=await crypto.subtle.importKey("raw",bytes.slice(0,32),"AES-GCM",false,["encrypt","decrypt"]);
      if(closed)return;
      channels.set(topic,{friend,key});
      send(topic,"phx_join",{config:{broadcast:{self:false,ack:false},presence:{enabled:false},postgres_changes:[],private:false}});
    }
    ping=setInterval(()=>send("phoenix","heartbeat",{}),20000);
  };
  ws.onmessage=async e=>{
    try{
      const m=JSON.parse(e.data),channel=channels.get(m.topic);
      if(!channel||closed||!friends.includes(channel.friend))return;
      if(m.event==="phx_reply"&&m.payload.status==="ok"){channel.ready=true;return;}
      if(m.event!=="broadcast"||c.busy)return;
      const {iv,body}=m.payload.payload;
      const plain=await crypto.subtle.decrypt({name:"AES-GCM",iv:new Uint8Array(iv)},channel.key,new Uint8Array(body));
      const {code,until}=JSON.parse(new TextDecoder().decode(plain));
      if(closed||until<Date.now()||!/^[A-Z2-9]{12}$/.test(code))return;
      incoming.hidden=false;incoming.textContent="Join "+channel.friend.name+"’s run";
      incoming.onclick=()=>{el("invite").value=code;connect("join",channel.friend);};
      setTimeout(()=>{if(Date.now()>=until)incoming.hidden=true;},Math.max(0,until-Date.now()+50));
    }catch{/* Malformed or stale invitation. */}
  };
  c.inviteFriend=async friend=>{
    const entry=[...channels].find(([,v])=>v.friend===friend&&v.ready);
    if(!entry||ws.readyState!==1){status.textContent="Friends unavailable. Share the link instead.";return;}
    const [topic,{key}]=entry;
    const iv=crypto.getRandomValues(new Uint8Array(12)),until=Date.now()+90000;
    const bytes=utf.encode(JSON.stringify({code:c.code,until}));
    const body=await crypto.subtle.encrypt({name:"AES-GCM",iv},key,bytes);
    const invite=()=>{
      if(Date.now()>=until||closed){clearInterval(repeat);return;}
      send(topic,"broadcast",{type:"broadcast",event:"invite",payload:{iv:[...iv],body:[...new Uint8Array(body)]}});
    };
    invite();repeat=setInterval(invite,3000);
    status.textContent="Inviting "+friend.name+" for 90s. Ask them to open Private Co-op, or share the link.";
  };
  for(const friend of friends){
    const row=document.createElement("div"),invite=document.createElement("button"),remove=document.createElement("button");
    row.className="join-row";
    invite.textContent="Invite "+friend.name;
    invite.onclick=()=>connect("create",friend);
    remove.textContent="Remove";
    remove.onclick=()=>{
      if(remove.textContent==="Remove"){remove.textContent="Confirm";return;}
      const next=read().filter(f=>f.secret!==friend.secret);
      if(!save(next)){status.textContent="Could not save changes.";return;}
      friends.splice(friends.indexOf(friend),1);
      row.remove();incoming.hidden=true;
      nickname.disabled=false;nickname.placeholder="Optional nickname";
    };
    row.append(invite,remove);list.append(row);
  }
}
