import { ParticleSystem } from "./ParticleSystem.js";
import { HeroSkills } from "./HeroSkills.js";
import { buildSubBiomeWorld,getSubBiomeDefinition } from "../config/SubBiomeDefinitions.js";
import { Camera } from "../core/Camera.js";
import { Renderer } from "./Renderer.js";
import { Enemy } from "../entities/Enemy.js";
import { Chest } from "../entities/Chest.js";
import { getWorldDefinition } from "../config/WorldDefinitions.js";
import { baseSheet,petPose } from "../assets/patrol/PetSkins.js";
import { warmPatrolImages } from "../assets/patrol/PatrolImages.js";
import { drawGate } from "./Extraction.js";
import { drawLife } from "./DuoLife.js";
import { drawTrial } from "./CoopPressure.js";
import { drawSquad } from "./SquadView.js";
import { resolveCourtyardCircle } from "./CourtyardNavigation.js";
import { frame,rect,text } from "./DenHall.js";
import { guestDraft } from "./DuoDraft.js";

export function prepareView(game,c){
  const ctx=c.panel.getContext("2d",{alpha:false});
  const camera=new Camera(1920,1080);
  c.view={camera,ctx,map:game.worldMap,wilds:game.wilds,renderer:new Renderer(ctx,1920,1080),
    mobs:new Map(),poses:[],particles:new ParticleSystem(140),history:[],previousWorld:game.worldMap.activeWorldId};
  c.touch=matchMedia("(pointer: coarse)").matches;
  Promise.allSettled([...warmPatrolImages(),baseSheet("odin"),baseSheet("bramblepaw")].map(i=>i.decode()));
}
export function loadPoses(c,skins){
  skins.forEach((src,i)=>{
    if(!src||!/^data:image\/(webp|png);base64,/.test(src))return;
    const image=new Image();
    image.onload=()=>{if(!c.closed)c.view.poses[i]=image;};
    image.src=src;
  });
}
const mix=(p,t,k)=>{
  if(Math.hypot(t.x-p.x,t.y-p.y)>350)k=1;
  p.x+=(t.x-p.x)*k;p.y+=(t.y-p.y)*k;
};
function updateEnemies(v,f){
  const next=new Map();
  for(const [id,t,x,y,health,size,spawn,flip,flash,extra] of f.enemies){
    const type=f.types[t];
    let e=v.mobs.get(id);
    if(!e||type!==e.type)e=new Enemy(x,y,type);
    e.target={x,y};e.velocity.x=flip?1:-1;
    e.renderSize=size;e.spawnTime=spawn/100;e.maxHealth=100;e.health=health;
    e.hitFlashTime=flash===1?.1:0;e.worldId=f.world;
    if(flash<0&&!e.isDead)v.particles.emitBurst(x,y,"#ffcd72",7);
    e.isDead=flash<0;e.deathLinger=.22;e.attackAnticipation=0;
    if(extra)Object.assign(e,extra);
    next.set(id,e);
  }
  v.mobs=next;v.enemies=[...next.values()];
}
function updateView(c,v,f,dt,now){
  const p=f.partner,cmd=c.input,cam=v.camera;
  if(v.current!==f){
    if(f.ack>0)c.ping=Math.max(0,Math.round(now-f.ack));
    const reset=!v.current||f.world!==v.current.world||f.time<v.current.time;
    if(reset){
      v.you={...p.position};v.leader={...f.leader.position};v.history=[];
      cam.snapTo(v.you);
      const sub=f.world.startsWith("subBiome_")&&getSubBiomeDefinition(f.world.slice(9));
      v.region=sub?buildSubBiomeWorld(sub):getWorldDefinition(f.world);
      v.map.applyWorld(v.region);
      v.particles.clear();
    }
    v.current=f;v.received=now;
    updateEnemies(v,f);
    v.history=v.history.filter(step=>step.time>Math.max(f.ack||0,now-210));
    const target={...p.position};
    if(!p.downed)for(const h of v.history){target.x+=h.x;target.y+=h.y;}
    v.correction={x:target.x-v.you.x,y:target.y-v.you.y};
    if(p.downed||Math.hypot(v.correction.x,v.correction.y)>160){
      Object.assign(v.you,p.position);v.correction={x:0,y:0};v.history=[];
    }
    v.hits=f.hits.map(([x,y,amount,isCrit,life])=>({position:{x,y},amount,isCrit,life,getAlpha:()=>life/100}));
    v.shots=f.shots.map(([x,y,vx,vy,visualStyle,renderRadius])=>({position:{x,y},velocity:{x:vx,y:vy},visualStyle,renderRadius,distanceTraveled:95}));
    v.bolts=f.bolts.map(([x,y,radius,color,guardian,vx,vy])=>({x,y,radius,color,guardian,vx,vy}));
    const drops=rows=>rows.map(([x,y,radius,tier,renderSize])=>({position:{x,y},radius,tier,renderSize,animTime:f.time+x,bobPhase:f.time*3+y,glowPhase:f.time*4+x}));
    v.gems=drops(f.gems);v.coins=drops(f.coins);v.magnets=drops(f.magnets);
    v.chests=drops(f.chests).map(o=>Object.assign(new Chest(o.position.x,o.position.y,o.tier),o));
  }
  v.particles.update(dt);
  const k=1-Math.exp(-dt*26);
  mix(v.leader,f.leader.position,k);
  for(const e of v.enemies){mix(e.position,e.target,k);e.animTime+=dt;}
  if(now-v.received<90){
    for(const o of v.shots){o.position.x+=o.velocity.x*dt;o.position.y+=o.velocity.y*dt;}
    for(const o of v.bolts){o.x+=o.vx*dt;o.y+=o.vy*dt;}
  }
  const active=!p.downed&&now-v.received<230&&["playing","subBiome"].includes(c.state);
  const n=Math.max(1,Math.hypot(cmd.x,cmd.y));
  let dx=cmd.x/n,dy=cmd.y/n;
  if(active&&cmd.dash!==v.dash&&cmd.dash&&!p.dash){
    const a=Math.atan2(v.leader.y-v.you.y,v.leader.x-v.you.x);
    v.rush={x:dx||dy?dx:Math.cos(a),y:dx||dy?dy:Math.sin(a),end:now+165};
  }
  v.dash=cmd.dash;
  const rushing=v.rush?.end>now;
  if(rushing){dx=v.rush.x;dy=v.rush.y;}
  const speed=active?(rushing?1050:430*(p.speed||1))*dt:0;
  const distance=Math.hypot(v.leader.x-v.you.x,v.leader.y-v.you.y);
  if(distance>490){
    dx+=(v.leader.x-v.you.x)/265;
    dy+=(v.leader.y-v.you.y)/265;
  }
  const x=dx*speed,y=dy*speed;
  if(x||y)v.history.push({x,y,time:now});
  const a=v.correction;
  v.you.x+=x+a.x*k;v.you.y+=y+a.y*k;
  a.x*=1-k;a.y*=1-k;
  if(active)resolveCourtyardCircle(v.you,24,f.world);
  v.walk=!!(x||y);
  if(v.walk){
    v.face=Math.abs(dx)>Math.abs(dy)?dx>0?"right":"left":dy>0?"down":"up";
    v.phase=((v.phase||0)+dt*10)%4;
  }
  cam.follow({x:v.you.x*.78+v.leader.x*.22,y:v.you.y*.78+v.leader.y*.22},dt);
}

function drawPet(v,m,pos,i){
  const {ctx,camera}=v,{x,y}=camera.worldToScreen(pos),own=i===1;
  const dir=own&&v.walk?v.face:m.dir,step=own?v.walk?Math.floor(v.phase):1:Math.floor(m.phase)%4;
  const size=own?134:121,tint=own?"#88ffe3":"#ffcd81";
  ctx.save();ctx.translate(x,y+13);
  ctx.fillStyle="#100617a3";ctx.strokeStyle=tint;ctx.lineWidth=own?4:2;
  ctx.beginPath();ctx.ellipse(0,0,49,15,0,0,Math.PI*2);ctx.fill();ctx.stroke();
  if(m.downed)ctx.globalAlpha=.47;
  const sheet=v.poses[i],base=baseSheet(m.id);
  if(sheet)ctx.drawImage(sheet,128*step,100*["down","up","left","right"].indexOf(dir),128,100,-size*.65,-size,size*1.3,size);
  else if(base.naturalWidth)ctx.drawImage(petPose(base,m.id,dir,step),-size*.65,-size,size*1.3,size);
  if(!m.downed&&(own||Math.abs(v.you.x-pos.x)>240||Math.abs(v.you.y-pos.y)>52)){
    frame(ctx,rect(-99,-size-36,198,36),"#120f1cdc",tint,7);
    text(ctx,(own?"You":"P1")+" · "+m.name,0,-size-18,22,tint,"center",true,178);
  }
  ctx.restore();
}

function scene(c,v,f){
  const {ctx,camera:cam,renderer:r,map}=v;
  const p={...f.leader,position:v.leader},m={...f.partner,position:v.you,remote:true};
  const s={...f,partner:m,pets:[],rescue:f.rescue&&{...f.rescue,pet:f.rescue.leader?p:m}};
  const game={camera:cam,guestView:true,player:p,expedition:s,enemies:v.enemies,subBiomeSystem:{stash:false},survivalTime:f.time};
  const boss=v.enemies.find(e=>e.isBoss&&!e.isDead);
  r.drawBackground(cam,map,v.region,{focus:v.you,bossActive:!!boss,subBiomeOverlay:f.overlay});
  HeroSkills.prototype.draw.call({effects:f.hero},ctx,cam);
  r.drawWeaponEffects({getOrbitingBladeWeapon:()=>f.blades.length?{isEvolution:f.evolved}:null,
    getOrbitingBladePositions:()=>f.blades,visualEffects:f.fx},p,cam);
  r.drawProjectiles(v.shots,cam);r.drawXPGems(v.gems,cam);
  r.drawCoinPickups(v.coins,cam);r.drawMagnetPickups(v.magnets,cam);r.drawChests(v.chests,cam);
  r.drawRunEventMarkers(f.markers,cam);
  r.drawSubBiomeHerbs(f.herbs,cam);
  if(f.portal)r.drawSubBiomePortal(f.portal,cam);
  v.wilds.drawBells.call({bells:f.bells,spent:new Map(f.bells.map(b=>[b.x+","+b.y,f.time+b.spent])),rings:1},ctx,game);
  drawGate(ctx,game,f.gate);
  r.drawHazards(f.hazards,cam);r.drawEnemies(v.enemies,cam);
  v.wilds.drawThreats(ctx,game);r.drawTrailWarnings(f.hazards,cam);r.drawEnemyProjectiles(v.bolts,cam);
  drawSquad(ctx,game,s);drawPet(v,p,v.leader,0);drawPet(v,m,v.you,1);
  map.drawForeground(ctx,cam,v.you);
  r.drawParticles(v.particles,cam);r.drawDamageNumbers(v.hits,cam);
  r.drawLowHealthOverlay(m.health,m.maxHealth,f.time*5);
  drawTrial(ctx,game,s);drawLife(ctx,game,s);
  if(boss){
    frame(ctx,rect(716,92,488,55),"#140e1de8","#edb17b",10);
    text(ctx,boss.name||"Guardian",960,114,24,"#ffe3b6","center",true,460);
    ctx.fillStyle="#dc4e58";ctx.fillRect(732,132,456*boss.health/100,7);
  }
}

function hud(c,v,f){
  const g=v.ctx;
  for(const [i,m] of [f.partner,f.leader].entries()){
    const y=20+i*74,color=i?"#ffd292":"#86ffdc";
    frame(g,rect(24,y,381,66),"#100d1ce6",color,9);
    text(g,(i?"P1":"You")+" · "+m.name,42,y+26,26,color,"left",true,205);
    text(g,m.downed?"DOWN":m.health+" / "+m.maxHealth,385,y+26,23,"#ffedcb","right",false,120);
    g.fillStyle="#4b3142";g.fillRect(42,y+47,343,8);
    g.fillStyle=color;g.fillRect(42,y+47,343*m.health/m.maxHealth,8);
  }
  const time=Math.floor(f.time/60)+":"+String(Math.floor(f.time%60)).padStart(2,"0");
  frame(g,rect(711,18,498,56),"#100c1bd9","#b49167",9);
  text(g,"LV "+f.level+"      ·      "+time+"      ·      "+f.kills+" kills",960,46,26,"#ffe4ac","center",true);
  g.fillStyle="#624859";g.fillRect(726,68,468,5);
  g.fillStyle="#98e5fd";g.fillRect(726,68,468*Math.min(1,f.xp),5);
  text(g,(c.path||"Local")+"  "+(c.ping||0)+" ms",c.touch?1610:1715,50,c.touch?27:21,"#fbebcd","right");
  if(f.partner.downed){
    text(g,"Down · Stay with your partner",960,958,32,"#ffdfaa","center",true);
  }else if(c.touch){
    const x=c.pad==null?220:c.ox,y=c.pad==null?840:c.oy;
    function orb(x,y,r,label){
      g.fillStyle="#170f21ad";g.strokeStyle="#ffdd9b";g.lineWidth=3;
      g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();g.stroke();
      if(label)text(g,label,x,y,38,"#fff0c9","center",true,r*1.7);
    }
    orb(x,y,143);orb(x+c.input.x*94,y+c.input.y*94,55);
    orb(1486,878,111,f.partner.spell>0?Math.ceil(f.partner.spell)+"s":"Burst");
    orb(1748,786,120,f.partner.dash>0?Math.ceil(f.partner.dash)+"s":"Dash");
  }else{
    const m=f.partner;
    frame(g,rect(574,979,772,69),"#100b1bee","#99774f",11);
    text(g,"WASD   Move",711,1014,23,"#fff1d9");
    text(g,"Space   "+(m.dash>0?m.dash.toFixed(1)+"s":"Dash"),945,1014,23,m.dash>0?"#c8a7a3":"#ffda97");
    text(g,"E   "+(m.spell>0?m.spell.toFixed(1)+"s":"Burst"),1205,1014,23,m.spell>0?"#c8a7a3":"#96ffe6");
  }
  if(f.partner.talents){
    const names=["Arc","Volley","Pulse","Step","Heart","Burst","Frenzy"];
    const build=Object.entries(f.partner.talents).map(([key,n])=>names[key]+" "+n).join("   ·   ");
    frame(g,rect(30,172,369,43),"#130f1be6","#ab9469",7);
    text(g,build,214,194,21,"#ffe1a4","center",false,349);
  }
}

export function drawGuest(c){
  const v=c.view,g=v.ctx,now=performance.now(),dt=Math.min(.05,(now-(v.last||now-16))/1000);
  v.last=now;
  const f=c.frame;
  g.save();g.setTransform(c.panel.width/1920,0,0,c.panel.height/1080,0,0);
  g.fillStyle="#130e17";g.fillRect(0,0,1920,1080);
  if(f&&c.state==="levelUp"&&f.draft)guestDraft(g,c,f.draft);
  else if(f){
    updateView(c,v,f,dt,now);
    g.save();scene(c,v,f);g.restore();
    hud(c,v,f);
    if(!["playing","subBiome"].includes(c.state)){
      g.fillStyle="#0a0617a3";g.fillRect(0,0,1920,1080);
      const status={gameOver:"Expedition ended · Host can retry",paused:"Paused by host",chestReward:"P1 is opening a chest",merchantShop:"P1 is shopping",loading:"Preparing expedition"};
      frame(g,rect(532,450,856,166),"#150e20ef","#dba759",18);
      text(g,status[c.state]||"Waiting for P1",960,532,41,"#ffdc9d","center",true,810);
    }
  }else text(g,"Joining expedition…",960,540,48,"#ffd890","center",true);
  const w=c.touch?218:147;
  frame(g,rect(1894-w,20,w,c.touch?88:58),"#160f1ee5","#be9761",10);
  text(g,c.touch?"Leave":"Esc · Leave",1894-w/2,c.touch?64:49,c.touch?37:22,"#ffe4b5","center",true);
  g.restore();
}
