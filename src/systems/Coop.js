import { snapshot,appearance } from "./DuoSnapshot.js";
import { prepareView,loadPoses } from "./DuoView.js";
import { cardIndex,selectPower } from "./DuoDraft.js";
import { getWorldDefinition } from "../config/WorldDefinitions.js";
export { drawGuest } from "./DuoView.js";
import { friendsPanel } from "./Friends.js";
import { squadRoster } from "./ExpeditionRoster.js";

const online=location.protocol==="https:";
const endpoint="http://"+location.hostname+":8787/room";
async function call(data){
  const response=await fetch(endpoint,{method:"POST",body:JSON.stringify(data),signal:AbortSignal.timeout(4000)});
  if(!response.ok)throw Error(({409:"That room is full.",404:"Code not found or room expired.",429:"Please wait before trying again."})[response.status]||"Room unavailable.");
  return response;
}
const stick=()=>({x:0,y:0,dash:0,spell:0});
function end(game,message){
  const c=game.coop;
  if(!c)return;
  c.stopFriends?.();c.closed=true;c.disconnect?.();
  game.coop=null;
  if(c.key)call({op:"leave",key:c.key,code:c.code}).catch(()=>{});
  c.cleanup?.();
  if(c.view)c.view.map.applyWorld(getWorldDefinition(c.view.previousWorld));
  c.panel.remove();
  game.input.justPressedKeys.clear();game.input.keys.clear();game.input.clearClick();
  if(game.expedition)for(const pet of game.expedition.pets)pet.remote=false;
  if(message)notice(message);
}
function notice(message){
  const el=document.createElement("div");
  el.className="coop-note";el.textContent=message;document.body.append(el);
  setTimeout(()=>el.remove(),4200);
}
function next(game,c,fn,ms){
  setTimeout(()=>{if(game.coop===c)fn(game,c);},ms);
}

export function openRoom(game,prefill=""){
  if(game.coop)return;
  const panel=document.createElement("dialog");
  panel.className="coop-panel";
  panel.innerHTML=`<header>Private Co-op<button id="exit-room">Back</button></header>
    <div id="setup"><button id="incoming" hidden></button><label for="partner">Partner pet · host chooses</label><select id="partner"></select>
    <input id="nickname" hidden maxlength="18" placeholder="Nickname · both enter to save friends" aria-label="Friend nickname" autocomplete="off"><button id="create-room">Create room</button>
    <div class="join-row"><input id="invite" placeholder="Invite code" aria-label="Invite code" maxlength="15" autocapitalize="characters" autocomplete="off" spellcheck="false"><button id="join-room">Join room</button></div><details id="friend-details" hidden><summary>Friends on this device</summary><div id="friends"></div></details></div>
    <div id="waiting" hidden><small>Share this code with one friend</small><strong id="room-code"></strong><div class="join-row"><button id="share-room" hidden>Share link</button><button id="copy-room">Copy code</button></div><input id="room-link" aria-label="Room link" readonly hidden></div>
    <p id="room-status" role="status">Two pets. Separate HP. Stay close for 1.5s to revive within 16s. Extract together. Your friend sees the game view and pet names. Both pick upgrades. Host saves. Direct play can share IP addresses.</p>`;
  document.body.append(panel);
  game.input.clearClick();
  const c=game.coop={panel,input:stick(),state:"waiting",seq:0};
  const el=id=>panel.querySelector("#"+id);
  const status=el("room-status");
  const team=squadRoster(game.saveData);
  for(const p of team.filter(p=>!p.leader))el("partner").add(new Option(p.name+" · "+p.skill,p.key));
  if(team.some(p=>!p.leader&&p.key===game.partnerKey))el("partner").value=game.partnerKey;
  if(online){
    el("nickname").hidden=el("friend-details").hidden=el("share-room").hidden=false;
    friendsPanel(c,el,connect);
    el("share-room").onclick=async()=>{
      const url=location.origin+location.pathname+"#duo="+c.code;
      if(navigator.share){
        try{await navigator.share({title:"Warrior Pets",text:"Join my Warrior Pets expedition",url});return;}
        catch(e){if(e.name==="AbortError")return;}
      }
      try{await navigator.clipboard.writeText(url);status.textContent="Invite link copied. Send it to one friend.";}
      catch{const field=el("room-link");field.hidden=false;field.value=url;field.select();}
    };
    el("room-code").style.fontSize="clamp(18px,5vw,28px)";
    el("room-code").style.letterSpacing="2px";
    el("invite").style.letterSpacing="0";
    el("invite").style.paddingInline="6px";
    el("invite").style.fontSize="16px";
  }
  el("create-room").disabled=!team.some(p=>p.leader);
  panel.oncancel=ev=>{ev.preventDefault();end(game)};
  el("exit-room").onclick=()=>end(game);
  panel.onkeydown=e=>{e.stopPropagation();if(e.key==="Enter" && e.target===el("invite"))connect("join");};
  el("copy-room").onclick=async()=>{
    try{await navigator.clipboard.writeText(c.code);status.textContent="Code copied. Waiting for your friend…";}
    catch{status.textContent="Select and copy the code above.";}
  };
  async function connect(op,friend){
    if(c.busy)return;
    const code=el("invite").value.replace(/[ -]/g,"").toUpperCase();
    if(op==="join" && code.length!==(online?12:8)){status.textContent="Enter the full invite code.";return;}
    c.busy=true;
    if(online){
      c.partner=el("partner").value;
      c.nickname=friend?"":el("nickname").value.trim();
      el("incoming").hidden=true;
      status.textContent=op==="create"?"Creating private room…":"Looking for your friend…";
      try{
        const {onlineRoom}=await import("./OnlineRoom.js");
        const result=await onlineRoom(c,op==="create"?null:code,()=>{
          startHost(game,c);
        },()=>{
          c.stopFriends?.();c.guest=true;panel.close();panel.remove();installControls(game,c);
        },reason=>end(game,reason+(c.started?" AI has taken over.":"")));
        if(game.coop!==c||op==="join")return;
        c.code=result.code;
        el("setup").hidden=true;el("waiting").hidden=false;
        el("room-code").textContent=c.code;
        status.textContent="Keep this tab open. The run starts when your friend joins.";
        if(friend)await c.inviteFriend(friend);
      }catch(e){status.textContent=e.message||"Connection failed. Try again.";c.busy=false;}
      return;
    }
    try{
      const result=await (await call({op,code})).json();
      if(game.coop!==c){call({...result,op:"leave"}).catch(()=>{});return;}
      Object.assign(c,result);
      if(op==="create"){
        c.partner=el("partner").value;
        el("setup").hidden=true;el("waiting").hidden=false;
        el("room-code").textContent=c.code;
        status.textContent="Waiting for your friend. The run starts when they join.";
        host(game,c);
      }else {
        c.guest=true;
        panel.close();panel.remove();
        installControls(game,c);
        receive(game,c);
      }
    }catch(e){status.textContent=e.name==="Error"?e.message:"Local room server unavailable. Start scripts/coop.cjs on the host PC.";c.busy=false;}
  }
  el("create-room").onclick=()=>connect("create");
  el("join-room").onclick=()=>connect("join");
  if(prefill){
    el("invite").value=prefill;
    el("friend-details").open=false;
    el("join-room").autofocus=true;
    status.textContent="Invite ready. Tap Join room to play. Enter a nickname first if you both want to save each other.";
  }
  panel.showModal();
}

function startHost(game,c){
  c.stopFriends?.();c.panel.close();c.panel.remove();c.started=true;
  c.game=game;
  game.requestPatrol(game.warriorsDen.nightmare,null,true);
}

async function host(game,c){
  const start=performance.now();
  try{
    const state=game.pendingPatrol?"loading":c.started?game.state:"waiting";
    if(c.started && ["warriorsDen","menu","shop"].includes(state)){end(game);return;}
    let frame,meta;
    if(c.started&&game.expedition){
      const payload=pack(game,c);
      const bytes=new TextEncoder().encode(JSON.stringify(payload));
      let raw="";
      for(let i=0;i<bytes.length;i+=16384)raw+=String.fromCharCode(...bytes.subarray(i,i+16384));
      frame=btoa(raw);meta={sync:2};
    }
    const data=await(await call({op:"host",key:c.key,code:c.code,state,frame,meta})).json();
    if(game.coop!==c)return;
    if(data.gone){end(game,"Your partner left. AI has taken over.");return;}
    if(data.joined&&!c.started){
      startHost(game,c);
    }
    if(data.input && typeof data.input==="object"){
      c.input=data.input;c.last=performance.now();
    }else {c.input.x=0;c.input.y=0;}
    next(game,c,host,c.started?Math.max(0,32-(performance.now()-start)):300);
  }catch{if(game.coop===c)end(game,"Room connection lost. AI will assist.");}
}

export function pack(game,c){
  const s=game.expedition;
  if(!s||game.pendingPatrol)return null;
  if(!c.skins)c.skins=[appearance(s.leader),appearance(s.partner)];
  const data=snapshot(game,c);
  if(!c.input.skins&&(!c.sentSkins||performance.now()-c.sentSkins>900)){
    data.skins=c.skins;c.sentSkins=performance.now();
  }
  return data;
}
export function accept(c,data,state){
  if(!data)return;
  if(data.skins){loadPoses(c,data.skins);c.input.skins=true;}
  if(c.state!==state)c.clear?.();
  c.state=state;c.frame=data;
  c.meta={down:data.partner.downed,hp:data.leader.health,max:data.leader.maxHealth,d:data.partner.dash,s:data.partner.spell};
}
async function receive(game,c){
  try{
    c.input.stamp=performance.now();
    const response=await call({op:"guest",code:c.code,key:c.key,input:c.input,seq:c.seq});
    const raw=await response.text();
    if(game.coop!==c)return;
    if(raw)accept(c,JSON.parse(raw),response.headers.get("X-State"));
    c.seq=Number(response.headers.get("X-Seq"));
    next(game,c,receive,11);
  }catch{if(game.coop===c)end(game,"Host disconnected. Room closed.");}
}

function installControls(game,c){
  const canvas=c.panel=document.createElement("canvas");
  canvas.width=matchMedia("(pointer:coarse)").matches?1280:1920;canvas.height=canvas.width*9/16;
  prepareView(game,c);
  canvas.style.cssText="grid-area:1/1;z-index:25;touch-action:none;pointer-events:auto;background:#130e17;image-rendering:auto";
  game.canvas.parentNode.append(canvas);
  const input=c.input,keys=new Set();
  function pt(e){
    const b=canvas.getBoundingClientRect(),u=(e.clientX-b.x)/b.width,v=(e.clientY-b.y)/b.height;
    return b.height>b.width?[1920*v,1080*(1-u)]:[1920*u,1080*v];
  }
  canvas.onpointerdown=e=>{
    const [x,y]=pt(e);
    if(x>(c.touch?1650:1747)&&y<(c.touch?114:81)){end(game);return;}
    if(c.state==="levelUp"){selectPower(c,cardIndex(x,y));return;}
    if(c.meta?.down||!["playing","subBiome"].includes(c.state))return;
    if(e.pointerType==="mouse"){c.touch=false;return;}
    c.touch=true;
    canvas.setPointerCapture(e.pointerId);
    if(Math.hypot(x-1748,y-786)<150)input.dash++;
    else if(Math.hypot(x-1486,y-878)<145)input.spell++;
    else if(x<1040&&c.pad==null){c.pad=e.pointerId;c.ox=x;c.oy=y;}
    c.flush?.();
  };
  canvas.onpointermove=e=>{
    const [x,y]=pt(e);
    c.hover=cardIndex(x,y);
    if(e.pointerId!==c.pad)return;
    const dx=x-c.ox,dy=y-c.oy,n=Math.max(112,Math.hypot(dx,dy));
    input.x=dx/n;input.y=dy/n;c.flush?.();
  };
  canvas.onlostpointercapture=canvas.onpointerup=canvas.onpointercancel=e=>{
    if(e.pointerId===c.pad){c.pad=null;input.x=input.y=0;c.flush?.();}
  };
  const key=e=>{
    if(e.type==="keydown"){
      if(e.code==="Escape"){end(game);return;}
      if(c.state==="levelUp"){if(!e.repeat)selectPower(c,Number(e.key)-1);return;}
      if(!["playing","subBiome"].includes(c.state)||c.meta?.down)return;
      if(!e.repeat)c.touch=false;
      if(!e.repeat && (e.code==="Space"||e.code==="ShiftLeft"))input.dash++;
      if(!e.repeat && e.code==="KeyE")input.spell++;
      keys.add(e.code);
    }else keys.delete(e.code);
    input.x=Number(keys.has("KeyD")||keys.has("ArrowRight"))-Number(keys.has("KeyA")||keys.has("ArrowLeft"));
    input.y=Number(keys.has("KeyS")||keys.has("ArrowDown"))-Number(keys.has("KeyW")||keys.has("ArrowUp"));
    if(!e.repeat)c.flush?.();
  };
  const clear=c.clear=()=>{keys.clear();input.x=input.y=0;c.pad=null;c.flush?.();};
  window.addEventListener("keydown",key);window.addEventListener("keyup",key);window.addEventListener("blur",clear);
  c.cleanup=()=>{window.removeEventListener("keydown",key);window.removeEventListener("keyup",key);window.removeEventListener("blur",clear);};
}
