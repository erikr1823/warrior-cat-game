import { frozenSpan } from "./GroundArt.js";
import { glow } from "./LegendaryArt.js";
import { frame, text, rect } from "./DenHall.js";

const tau=Math.PI*2,still=matchMedia("(prefers-reduced-motion: reduce)").matches;
const cuts=[
  [0,0,414,397],[416,0,425,378],[844,0,410,398],
  [0,405,419,402],[431,400,384,410],[827,405,427,407],
  [0,816,416,438],[420,817,415,437],[841,817,413,437]
];
let atlas;
export function loadAtlas(){
  if(atlas)return;
  atlas=new Image();atlas.decoding="async";
  atlas.src=new URL("../assets/patrol/forbidden.webp",import.meta.url).href;
}
export function illustration(c,i,x,y,w,h=w){
  loadAtlas();
  if(!atlas.naturalWidth)return;
  const [sx,sy,sw,sh]=cuts[i],k=atlas.naturalWidth/1254;
  c.drawImage(atlas,k*sx,k*sy,k*sw,k*sh,x-w/2,y-h/2,w,h);
}

function gem(c,x,y,size,ink){
  c.fillStyle=ink;c.beginPath();
  c.moveTo(x,y-size);c.lineTo(x+size*.42,y);
  c.lineTo(x,y+size);c.lineTo(x-size*.42,y);c.fill();
}
function sparks(c,p,color,t,n=13){
  if(still)return;
  c.save();
  for(let i=0;i<n;i++){
    const u=(i*.619+t*.4)%1;
    c.globalAlpha=Math.sin(u*Math.PI)*.85;
    gem(c,p.x+Math.cos(i*46+t)*86,p.y-u*116,4+i%6,i%2?color:"#fff7bf");
  }
  c.restore();
}
function ring(c,p,color,t,r=85){
  c.save();c.translate(p.x,p.y);c.scale(1,.64);
  glow(c,0,0,r*1.65,color,.49);
  c.strokeStyle="#190e2cbd";c.lineWidth=9;
  c.beginPath();c.arc(0,0,r,0,tau);c.stroke();
  c.lineWidth=4;c.strokeStyle=color;c.stroke();
  c.rotate(still?0:t*.62);
  c.setLineDash([23,17]);c.beginPath();c.arc(0,0,r*.87,0,tau);c.stroke();
  for(let i=0;i<8;i++){c.rotate(tau/8);gem(c,0,r,14,i%2?color:"#fff6ce");}
  c.restore();
}
function marker(c,p,y,ink,t){
  c.save();c.translate(p.x,p.y-y+(still?0:6*Math.sin(t*5)));
  glow(c,0,0,43,ink,.75);
  c.lineWidth=4;c.strokeStyle="#22172d";c.fillStyle=ink;
  c.beginPath();c.moveTo(-19,-8);c.lineTo(0,3);c.lineTo(19,-8);c.lineTo(0,21);
  c.closePath();c.fill();c.stroke();c.restore();
}
function building(c,p,art,w,t,ink,fade){
  c.save();
  c.fillStyle="#150d1c6b";c.beginPath();c.ellipse(p.x,p.y-11,w*.52,w*.133,0,0,tau);c.fill();
  glow(c,p.x,p.y-w*.26,w*.64,ink,.28);
  if(fade)c.globalAlpha=.49;
  illustration(c,art,p.x,p.y-w*.45,w);
  c.restore();
  sparks(c,p,ink,t);
}

function drawBridge(c,s,t){
  const {x,y}=s.o;
  c.save();c.translate(x,y);
  // The artwork includes a parapet. Break the actual span into three pieces.
  const rift=c.createRadialGradient(0,0,19,0,0,268);
  rift.addColorStop(0,"#0f0825");rift.addColorStop(.73,"#1b083a");rift.addColorStop(1,"#36194100");
  c.save();c.scale(1,.5);c.fillStyle=rift;c.fillRect(-280,-280,560,560);c.restore();
  for(let i=0;i<43;i++){
    const a=i*2.4,k=1+.14*Math.sin(19*i);
    c.fillStyle=i%3?"#433248":"#352842";c.beginPath();
    c.ellipse(209*k*Math.cos(a),90*k*Math.sin(a),15+i%10,6+i%9,a*.3,0,tau);c.fill();
  }
  glow(c,0,15,187,"#8033fa",.8);
  c.scale(1,.7);
  for(const [l,r] of [[-266,-201],[-201,-67],[-67,67],[67,201],[201,266]]){
    const tile=s.tiles.find(q=>Math.abs(q.x-x-(l+r)/2)<28);
    if(tile?.gone)continue;
    c.save();c.beginPath();c.rect(l,-286,r-l+.4,610);c.clip();
    illustration(c,1,0,40,532,435);
    c.restore();
    if(s.frozen>0&&r-l>100)frozenSpan(c,(l+r)/2,t);
    else if(tile&&tile.t<.49)glow(c,(l+r)/2,-6,114,"#ff5228",.9);
  }
  c.restore();
  sparks(c,s.o,"#db99ff",t);
}
export function drawAdventure(c,g,ad){
  const s=ad.site;
  if(!s)return;
  const t=g.survivalTime,p=g.player.position,{o,color}=s;
  if(Math.abs(p.x-o.x)>g.camera.viewWidth/2+536||Math.abs(p.y-o.y)>g.camera.viewHeight/2+495)return;
  c.save();c.scale(g.camera.zoom,g.camera.zoom);c.translate(-g.camera.position.x,-g.camera.position.y);
  c.imageSmoothingEnabled=true;
  if(s.kind==="bridge")drawBridge(c,s,t);
  else {
    const w=s.kind==="village"?264:s.kind==="keep"?372:298;
    const q={x:o.x,y:o.y-53};
    building(c,q,s.art,w,t,color,Math.abs(p.x-o.x)<w*.52&&p.y<o.y-39&&p.y>o.y-w-70);
    if(s.kind==="grave"&&s.stage===2){
      glow(c,o.x,o.y-123,95,color,.72);
      c.save();c.translate(o.x,o.y-125);c.scale(.53,1);
      ring(c,{x:0,y:0},color,t,92);c.restore();
    }
  }
  for(let i=0;i<s.nodes.length;i++){
    const node=s.nodes[i],current=i===s.stage&&!s.done;
    if(s.kind==="grave"&&i===2&&s.stage<2)continue;
    if(s.kind==="keep"&&ad.band)continue;
    const ink=current?color:i<s.stage||s.done?"#63eaa1":"#9d92a4";
    c.save();if(!current)c.globalAlpha=.57;
    ring(c,node,ink,t,current?90:67);
    if(s.kind==="village")building(c,node,4,125,t,ink,false);
    if(s.kind==="grave"&&i<2){
      glow(c,node.x,node.y-42,65,ink,.73);gem(c,node.x,node.y-42,38,ink);
      gem(c,node.x,node.y-42,19,"#212447");
    }
    if(current){
      sparks(c,node,ink,t);
    }
    c.restore();
  }
  c.restore();
}
function line(c,p,q,color){
  c.strokeStyle=color;c.lineWidth=3;c.beginPath();c.moveTo(p.x,p.y-25);c.lineTo(q.x,q.y-25);c.stroke();
}
export function drawRanks(c,g,band){
  if(!band?.troops.length)return;
  const t=g.survivalTime;
  c.save();c.scale(g.camera.zoom,g.camera.zoom);c.translate(-g.camera.position.x,-g.camera.position.y);
  if(band.channel){
    const {magus,point}=band.channel;
    line(c,magus.position,point,"#71ffce");
    ring(c,point,"#73ffc9",t,48);sparks(c,point,"#87ffdb",t);
  }
  for(const e of band.troops){
    if(e.isDead)continue;
    const {job,ghost,cover}=e.order,p=e.position;
    const ink=ghost?"#60ffee":job==="magus"?"#9fff8b":job==="knife"?"#ff697d":"#ffd86c";
    if(cover&&!cover.isDead)line(c,p,cover.position,"#ffc1699a");
    if(ghost)glow(c,p.x,p.y-26,83,ink,.42);
    c.save();c.translate(p.x,p.y-e.renderSize*.75-16);
    c.lineWidth=4;c.strokeStyle="#1c0c1e";c.fillStyle=ink;
    if(job==="captain"){
      c.fillStyle="#190f25";c.fillRect(-54,13,108,13);
      c.fillStyle="#ff7461";c.fillRect(-51,16,102*Math.max(0,e.health/e.maxHealth),7);
      c.fillStyle=ink;
      glow(c,0,0,45,ink,.6);
      c.beginPath();c.moveTo(-19,-10);c.lineTo(-9,0);c.lineTo(0,-17);c.lineTo(9,0);
      c.lineTo(19,-10);c.lineTo(15,10);c.lineTo(-15,10);c.closePath();c.stroke();c.fill();
    }else if(job==="magus"){
      glow(c,0,0,37,ink,.65);gem(c,0,0,21,ink);gem(c,0,0,11,"#232039");
    }else{
      c.beginPath();c.moveTo(-11,-6);c.lineTo(0,0);c.lineTo(11,-6);c.lineTo(0,10);c.closePath();c.stroke();c.fill();
    }
    c.restore();
  }
  c.restore();
}

export const adventureButton=rect(40,488,370,120);
const bonuses={village:"Both in 6s",bridge:"Cross in 1.65s",grave:"Crypt in 15s",keep:"Captain first"};
export function adventureHud(c,g,ad){
  const s=ad.site;
  if(g.entrance||g.bossActive||g.expedition?.gate||g.combat.roads?.pending)return;
  const action=ad.action(g),t=ad.target;
  if(!action&&!t&&ad.messageTime<=0)return;
  c.save();c.imageSmoothingEnabled=true;
  if(action){
    g.input.touch.fieldButton=adventureButton;
    const key=g.ui.mobile?"Tap":"C",crypt=action==="crypt";
    const ink=crypt?"#9bffdf":"#ffdc8c";
    frame(c,adventureButton,"#160f24f5",ink,16);
    illustration(c,crypt?2:g.combat.craft.spell.element.index+5,101,546,102);
    text(c,crypt?"Descend":"Evolve spell",272,531,34,ink,"center",true,225);
    text(c,key+"  ·  "+(crypt?"Enter crypt":"One rune swap"),270,572,24,"#fff4d8","center",false,237);
  }else if(t){
    const p=g.player.position,dist=Math.hypot(t.x-p.x,t.y-p.y);
    const y=473;
    const q=g.camera.worldToScreen(t);
    if(!g.subBiomeSystem.stash&&s.kind!=="keep"){
      if(q.x>468&&q.x<1540&&q.y>240&&q.y<912){
        marker(c,q,s.kind==="village"?128:86,s.color,g.survivalTime);
      }else{
        c.save();c.translate(960,540);c.rotate(Math.atan2(q.y-540,q.x-960));
        c.translate(209,0);c.rotate(-Math.PI/2);
        marker(c,{x:0,y:0},0,s.color,g.survivalTime);c.restore();
      }
    }
    frame(c,rect(38,y,426,138),"#110d1ef2",s.color,15);
    glow(c,93,y+58,77,s.color,.18);
    illustration(c,s.art,95,y+59,104);
    text(c,s.title,157,y+28,29,s.color,"left",true,243);
    text(c,ad.hint(),157,y+71,27,"#fff1d4","left",false,286);
    const bonus=s.kind==="village"&&s.stage===1?Math.max(0,6-(ad.age-s.first)).toFixed(1)+"s left":bonuses[s.kind];
    const element=g.combat.craft.spell?.element.id??g.combat.style?.element;
    const tactic=s.frozen>0?"Frozen   ·   "+s.frozen.toFixed(1)+"s":
      s.silenced>0&&s.stage<2?"Silenced   ·   "+s.silenced.toFixed(1)+"s":
      s.kind==="bridge"&&element==="ice"&&!s.frozen?"Dash to freeze":
      s.kind==="village"&&element==="storm"&&!s.stage?"Dash to ring":
      s.kind==="grave"&&element==="shade"&&!s.silenced&&s.stage<2?"Dash to silence":
      s.kind==="keep"&&element==="ember"&&!s.scorched?"Dash to burn shields":null;
    text(c,tactic??(s.missed?"":bonus+"   +4 coins"),157,y+108,24,tactic?"#91edff":"#edca94","left",false,280);
    text(c,Math.ceil(dist/50)+" m",96,y+114,22,"#ffeacd","center",true,94);
    c.translate(427,y+30);c.rotate(Math.atan2(t.y-p.y,t.x-p.x));c.fillStyle=s.color;
    c.beginPath();c.moveTo(19,0);c.lineTo(-12,-15);c.lineTo(-7,0);c.lineTo(-12,15);c.closePath();c.fill();
  }
  c.restore();
  if(ad.messageTime>0){
    c.save();c.globalAlpha=Math.min(1,ad.messageTime*2);
    frame(c,rect(612,242,696,78),"#150e21f2","#fcd882",15);
    const msg=action==="evolve"?ad.message.replace("Rune banked · Learn a spell","Forbidden rune"):ad.message;
    text(c,msg,960,281,34,"#ffdfa7","center",true,642);c.restore();
  }
}

let crypt;
export function loadCrypt(){
  if(crypt)return;
  crypt=new Image();crypt.decoding="async";
  crypt.src=new URL("../assets/patrol/undercroft.webp",import.meta.url).href;
}

export function drawCrypt(c,sys){
  c.save();
  c.fillStyle="#101520";c.fillRect(0,0,1920,1080);
  c.imageSmoothingEnabled=true;
  if(crypt?.naturalWidth)c.drawImage(crypt,0,0,1920,1080);
  else ring(c,{x:960,y:540},"#59dcb9",0,367);
  const t=still?0:sys.elapsed;
  c.globalCompositeOperation="lighter";
  for(const x of [368,1546]){
    glow(c,x,326,95,"#44ffea",.27+.09*Math.cos(x+t*6));
    sparks(c,{x,y:345},"#6fffed",t,9);
  }
  c.restore();
}
export function cryptHud(c,s){
  c.save();
  const left=Math.ceil(Math.max(0,s.definition.timeLimit-s.elapsed));
  const bonus=Math.ceil(15-s.elapsed);
  const hint=s.portalActive?(s.expired?"Time ran out   ·   Return to the portal":"Cleared   ·   Return to the portal"):
    "Wave "+(s.currentWave+1)+" / 2   ·   "+left+"s left"+(bonus>0?"   ·   +4 if cleared in "+bonus+"s":"");
  frame(c,rect(630,16,660,101),"#100d1cef","#9eeacb",16);
  text(c,"The Undercroft",960,48,37,"#ffe0a0","center",true);
  text(c,hint,960,88,28,"#abf9e2","center",false,614);
  c.restore();
}
