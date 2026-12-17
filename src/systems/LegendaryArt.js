import { enemyArt } from "../assets/patrol/PatrolArt.js";
import { creature } from "../assets/patrol/KingdomArt.js";
import { drawCreature } from "../assets/patrol/CreatureMotion.js";
import { frame, rect, text } from "./DenHall.js";

const tau=Math.PI*2,white="#fff8db",gold="#ffda8d";
const still=matchMedia("(prefers-reduced-motion: reduce)").matches;
const lights=new Map(),scenes=new Map();
const palettes={
  castleCourtyard:["#201334","#ffba61"],summerForest:["#102c3b","#c1f998"],
  moonlitForest:["#161140","#8cc6ff"],ancientCrypt:["#08142c","#71ffdf"],
  graveyard:["#111432","#85e3c7"],cursedRuins:["#2d1025","#ff8756"],
  royalArchive:["#2d1530","#ffdc90"],plagueVault:["#161e28","#d6f687"],
  frostBarrow:["#112240","#aeeaff"],boneCrypt:["#210f2a","#ff7994"]
};
export function glow(c,x,y,r,color,opacity){
  let img=lights.get(color);
  if(!img){
    img=document.createElement("canvas");img.width=img.height=128;
    const g=img.getContext("2d"),grad=g.createRadialGradient(64,64,0,64,64,64);
    grad.addColorStop(0,color);grad.addColorStop(.4,color+"82");grad.addColorStop(1,color+"00");
    g.fillStyle=grad;g.fillRect(0,0,128,128);
    if(lights.size>=24)lights.clear();
    lights.set(color,img);
  }
  const prev=c.globalAlpha;c.globalAlpha*=opacity;
  c.drawImage(img,x-r,y-r,2*r,2*r);
  c.globalAlpha=prev;
}
function scene(id){
  if(scenes.has(id))return scenes.get(id);
  if(scenes.size>=3)scenes.clear();
  const img=document.createElement("canvas");img.width=480;img.height=270;
  const c=img.getContext("2d"),[deep,light]=palettes[id]??palettes.castleCourtyard;
  const v=c.createRadialGradient(240,135,38,240,130,272);
  v.addColorStop(0,deep+"00");v.addColorStop(.65,deep+"39");v.addColorStop(1,deep+"a6");
  c.fillStyle=v;c.fillRect(0,0,480,270);
  c.save();c.transform(1,0,-.6,1,82,0);
  for(const x of [104,134,277,300,396]){
    const ray=c.createLinearGradient(x-40,0,x+40,0);
    ray.addColorStop(0,light+"00");ray.addColorStop(.48,light+"14");ray.addColorStop(1,light+"00");
    c.fillStyle=ray;c.fillRect(x-40,0,80,270);
  }
  c.restore();scenes.set(id,img);return img;
}
function ring(c,x,y,r,color,w=3){
  c.beginPath();c.arc(x,y,r,0,tau);c.lineWidth=w;c.strokeStyle=color;c.stroke();
}
function shard(c,x,y,a,s,w,color){
  const dx=Math.cos(a),dy=Math.sin(a);
  c.beginPath();c.moveTo(x+dx*s,y+dy*s);c.lineTo(x-dy*w,y+dx*w);
  c.lineTo(x-dx*s*.32,y-dy*s*.32);c.lineTo(x+dy*w,y-dx*w);c.closePath();
  c.fillStyle=color;c.fill();
}
function trail(c,x,y,to,tint,age,wide,bolt){
  const dx=to.x-x,dy=to.y-y,d=Math.hypot(dx,dy)||1;
  c.beginPath();c.moveTo(x,y);
  if(bolt)for(let i=1;i<11;i++){
    const offset=Math.sin(i*114+Math.floor(age*19)*13)*Math.min(d*.1,19);
    c.lineTo(x+dx*i/11+dy*offset/d,y+dy*i/11-dx*offset/d);
  }
  c.lineTo(to.x,to.y);
  for(const [w,ink] of [[wide,tint+"38"],[wide*.36,tint+"99"],[wide*.105,"#fffbe6"]]){
    c.strokeStyle=ink;c.lineWidth=Math.max(w,2);c.stroke();
  }
}
function wings(c,x,y,size,t,color){
  c.save();c.translate(x,y);
  for(const sign of [1,-1]){
    c.save();c.scale(sign,1);
    for(let i=0;i<10;i++){
      const span=size*(1-i*.047),y0=span*(i*.095-.71-Math.sin(t*4)*.35);
      c.beginPath();c.moveTo(0,11);
      c.bezierCurveTo(span*.24,-span*.5,span*.55,y0*.22,span,y0);
      c.quadraticCurveTo(span*.65,y0+span*.28,0,36);
      c.fillStyle=i%2?"#ff5d226e":color+"b5";c.fill();
      c.strokeStyle=i%3===0?white:color;c.lineWidth=2;c.stroke();
    }
    c.restore();
  }
  shard(c,0,-25,-1.57,size*.42,size*.091,white);
  c.restore();
}

export function drawField(c,g,l){
  const cam=g.camera,p=g.player.position,world=g.worldMap.activeWorldId;
  c.save();
  c.drawImage(scene(world),0,0,1920,1080);
  c.scale(cam.zoom,cam.zoom);c.translate(-cam.position.x,-cam.position.y);
  c.globalCompositeOperation="lighter";
  const pose=g.combat.pose;
  if(pose)glow(c,p.x+Math.cos(pose.a)*56,p.y-12,191,pose.color,.24*(1-pose.age/pose.life));
  if(l.form)glow(c,p.x,p.y,112,l.form.tint,.14);
  for(const f of l.fx){
    const t=f.age/f.life;
    if(f.to)continue;
    const live=f.kind==="winter",q=live?p:f;
    glow(c,q.x,q.y,f.size*(live?1.3:1+t),f.tint,(live ? .15 : .36)*(1-t));
    if(f.kind==="fall"||f.kind==="thunder"){
      const r=f.size*(1-(1-t)**4);
      c.save();c.translate(q.x,q.y);c.scale(1,.62);c.globalAlpha=1-t;
      ring(c,0,0,r,f.tint,5);
      if(f.kind==="fall"){
        c.setLineDash([14,7]);ring(c,0,0,r*.9,white,5);
      }
      c.restore();
    }
  }
  c.restore();
}
function flourish(c,f,p){
  const t=f.age/f.life,z=1-t,ink=f.tint,x=f.x,y=f.y;
  c.save();
  c.globalAlpha=Math.min(1,z*2.1);
  if(f.kind==="arc"||f.kind==="beam"||f.kind==="wake"){
    trail(c,x,y-20,{x:f.to.x,y:f.to.y-20},ink,f.age,(f.kind==="arc"?26:72)*z,f.kind==="arc");
    glow(c,f.to.x,f.to.y,104,ink,.46*z);
  }else if(f.kind==="thunder"){
    trail(c,x-88,y-460,{x,y},ink,f.age,57*z,true);
    for(let i=0;i<13;i++)shard(c,x+Math.sin(i*5)*124*t,y-(60+i*12)*4*t*z,i,21*z,5,ink);
  }else if(f.kind==="winter"){
    c.translate(p.x,p.y);c.scale(1,.76);
    for(let j=0;j<7;j++){
      const a=j*tau/7+f.age*4.4,r=156+Math.sin(f.age*6)*19;
      const dx=r*Math.cos(a),dy=r*Math.sin(a);
      c.beginPath();c.arc(0,0,r,a-.57,a);c.strokeStyle=ink+"90";c.lineWidth=6;c.stroke();
      shard(c,dx,dy,a+2,65,14,ink);shard(c,dx,dy,a+2,59,6,white);
      shard(c,dx,dy,a,21,5,white);
    }
  }else if(f.kind==="wolf"){
    const art=creature(6),k=Math.min(1,t*1.7);
    const X=x+(f.to.x-x)*k,Y=y+(f.to.y-y)*k-68*Math.sin(k*Math.PI);
    trail(c,x,y,{x:X,y:Y},ink,f.age,36*z,false);
    if(art)drawCreature(c,art,{isMoving:true,animTime:f.age*1.9,velocity:{x:f.to.x-x}},X,Y-22,142);
    glow(c,X,Y-31,86,ink,.48);
  }else if(f.kind==="wings")wings(c,x,y-35,f.size*(1-z**4),t,ink);
  else{
    const fall=f.kind==="fall";
    if(fall&&t<.61){
      const art=enemyArt(f.id);
      if(art){
        c.globalAlpha=.5*(1-t/.61);
        c.drawImage(art.sprite,x-117,y-174-t*90,234,234);
      }
    }
    c.globalAlpha=Math.min(1,z*2);
    for(let j=0;j<26;j++){
      const a=j*2.4,d=f.size*(.22+.74*((j*37)%23)/23)*(1-z**4);
      const X=x+d*Math.cos(a),Y=y+d*Math.sin(a)*.56-171*t;
      shard(c,X,Y,a-t*2,9+24*z,3+4*z,j%4?ink:white);
    }
    if(!still)glow(c,x,y-44,225,ink,.58*z**4);
  }
  c.restore();
}
export function drawFlash(c,g,l){
  const cam=g.camera;
  c.save();c.scale(cam.zoom,cam.zoom);c.translate(-cam.position.x,-cam.position.y);
  c.globalCompositeOperation="lighter";
  for(const f of l.fx)flourish(c,f,g.player.position);
  const pose=g.combat.pose;
  if(pose&&!still){
    const p=g.player.position,a=pose.a,t=pose.age/pose.life,ink=pose.color;
    if(pose.kind==="blade"){
      // Taper both edges towards the previous position of the blade.
      c.save();c.translate(p.x,p.y-35);c.rotate(a);c.scale(1,.81);
      c.globalAlpha=Math.sin(t*Math.PI);
      const sweep=1-(1-t)**3;
      for(let i=0;i<2;i++){
        const r=118-i*20,b=-1.51+3.1*sweep-i*.19;
        c.beginPath();c.arc(0,0,r,b-2.35*sweep,b);
        c.arc(0,0,r-11+6*i,b,b-2.35*sweep,true);
        c.closePath();c.fillStyle=i?white:ink;c.fill();
      }
      c.restore();
    }
    for(let j=-1;j<=1;j++){
      const b=a+j*.21,d=42+t*(j?56:78);
      shard(c,p.x+Math.cos(b)*d,p.y-35+Math.sin(b)*d,b,28*(1-t),4,j?ink:white);
    }
  }
  c.restore();
  if(l.travel&&!still){
    const t=l.travel.time/1.45,w=967*(1-t)**4;
    c.save();
    for(const sign of [1,-1]){
      c.save();c.translate(sign===1?0:1920,0);c.scale(sign,1);
      c.fillStyle="#0a0b1b";c.fillRect(0,0,w,1080);
      glow(c,w,520,460,l.travel.choice.path.color,.37*(1-t));
      c.restore();
    }
    c.restore();
  }
}
export function drawFormHud(c,g,l){
  const f=l.form;
  if(!f)return;
  const time=Math.max(0,l.next-g.combat.clock),ready=!time;
  const y=g.ui.mobile?907:927,ink=f.tint;
  c.save();
  frame(c,rect(733,y-24,454,48),"#110e1de8",ready?ink:"#87664f",12);
  text(c,f.name,789,y-2,26,ready?white:ink,"left",true,261);
  text(c,ready?"READY":(Math.ceil(time*10)/10).toFixed(1)+"s",1166,y-2,24,ready?ink:white,"right");
  c.fillStyle=ink;c.fillRect(783,y+17,385*(1-time/f.cooldown),5);
  sigil(c,f,753,y,30);
  c.restore();
}
export function drawRecipes(c,g,l,forms){
  const f=l.form;
  let name;
  if(f)name=f.name+"   ·   "+f.trigger+"   ·   "+(l.spent?"Burning wings   ·   Rebirth spent":f.description);
  else{
    const owned=new Map();
    for(const w of g.weaponSystem.weapons.values())owned.set(w.evolvesFrom??w.id,w.level);
    const available=l.available(g);
    const upcoming=available[l.rotation%Math.max(1,available.length)]??forms.find(x=>x.pair.every(k=>owned.has(k)))
      ??forms.find(x=>x.pair.includes(g.combat.starter))??forms[0];
    const total=upcoming.pair.reduce((n,id)=>n+(owned.get(id)??0),0);
    const progress=upcoming.pair.every(k=>owned.has(k))?Math.min(total,4)+" / 4 ranks":"Four combined ranks";
    name="Level 7+   ·   "+upcoming.recipe+"   ·   "+progress+"   ·   "+upcoming.name;
  }
  c.save();
  const road=g.combat.roads,o=road?.active;
  if(o&&!road.pending){
    const detail=o.id==="wild"?(25-road.kills%25)+" kills until +4 coins":
      o.id==="haven"?(road.blessed?"Dash cooldown reduced by 24%":"Rested on arrival"):
      road.captains>=2?"Hunt complete":road.captains+" / 2 hunters slain";
    frame(c,rect(411,15,1098,58),"#100d1df7",o.path.color,14);
    text(c,o.path.name+"   ·   "+detail,960,45,30,o.path.color,"center",true,1040);
  }
  text(c,name,960,159,28,f?.tint??gold,"center",true,1650);c.restore();
}

// Tiny hand-drawn emblems stay crisp when the draft is scaled for touch.
export function sigil(c,f,x,y,r){
  c.save();c.translate(x,y);c.scale(r/55,r/55);
  const ink=f.tint;
  glow(c,0,0,99,ink,.55);
  c.fillStyle="#101124";c.beginPath();c.arc(0,0,52,0,tau);c.fill();
  ring(c,0,0,53,ink,3);ring(c,0,0,46,"#b38561",1.8);
  if(f.id==="phoenix")wings(c,0,5,39,.2,ink);
  else if(f.id==="eruption"){
    const fire=c.createLinearGradient(0,-31,0,38);
    fire.addColorStop(0,"#fff7b2");fire.addColorStop(.48,"#ffb13a");fire.addColorStop(1,"#df3433");
    c.fillStyle=fire;
    c.beginPath();c.moveTo(4,-37);c.lineTo(-19,3);c.lineTo(-4,1);
    c.lineTo(-13,35);c.lineTo(22,-10);c.lineTo(6,-8);c.lineTo(21,-37);c.closePath();c.fill();
    for(const side of [-1,1]){
      shard(c,side*26,side*13,.54,10,4,white);
      shard(c,side*29,side*5,-1.03,5,2,ink);
    }
  }
  else if(f.id==="pack"){
    for(let i=0;i<4;i++)shard(c,(i-1.5)*15,-12+Math.abs(i-1.5)*7,-1.57,17,7,white);
    shard(c,0,17,-1.57,17,21,ink);
  }else{
    const n=[3,6,0,0,4,2][f.index];
    for(let i=0;i<n;i++){
      const a=tau*i/n-.83;
      shard(c,Math.cos(a)*13,Math.sin(a)*13,a,26,9,ink);
    }
    shard(c,0,0,1.57,16,8,white);
  }
  c.restore();
}
