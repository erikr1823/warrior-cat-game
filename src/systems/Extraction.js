import { courtyardPositionBlocked } from "./CourtyardNavigation.js";
import { poolAt } from "../assets/environment/Bastions.js";
import { Enemy } from "../entities/Enemy.js";
import { promoteEnemy, huntAttack } from "./WildHunt.js";
import { frame,rect,text } from "./DenHall.js";

function site(game){
  const origin=game.player.position,world=game.worldMap.activeWorldId;
  // Search along clear approach paths so the ring is reachable from the party.
  for(const radius of [525,385,245])for(let i=0;i<18;i++){
    const a=i*2.4+.39+game.bossDefeatedCount;
    const dx=Math.cos(a),dy=Math.sin(a);
    const p={x:origin.x+dx*radius,y:origin.y+dy*radius};
    if(Math.abs(dy*radius)>256)continue;
    if(courtyardPositionBlocked(p.x,p.y,179,world)||poolAt(world,p))continue;
    let good=true;
    for(let d=32;d<radius;d+=32)if(courtyardPositionBlocked(origin.x+d*dx,origin.y+d*dy,39,world))good=false;
    if(good)return p;
  }
  return {...origin};
}

export function startGate(game,boss,wave){
  const squad=game.expedition;
  if(!squad?.partner)return;
  const p=site(game);
  Object.assign(boss.position,p);
  const guards=[boss];
  for(const sign of [-1,1]){
    const s=new Enemy(p.x+sign*116,p.y,"slime");
    const scale=(1+Math.min(game.player.level,45)*.094)*(1+wave.id*.29);
    promoteEnemy(s,"shell",game,(game.nightmare?1.5:1)*scale);
    s.name="Gate Warden";s.warden=true;s.renderSize=176;s.damage=14;
    s.cast=sign>0?2.7:1.1;
    s.controller=(e,dt,player,g)=>{
      e.velocity.x=e.velocity.y=e.knockbackVelocity.x=e.knockbackVelocity.y=0;
      huntAttack(e,dt,g);
      return true;
    };
    game.enemies.push(s);guards.push(s);
  }
  squad.trial=null;
  squad.gate={p,guards,end:wave.endTime,left:game.nightmare?36:46,hold:0,count:3,inside:0,volley:3.5};
}

export function updateGate(game,squad,dt){
  const gate=squad.gate;
  if(!gate)return;
  gate.count=gate.guards.filter(e=>!e.isDead).length;
  gate.left-=dt;
  gate.volley-=dt;
  if(gate.count && gate.volley<=0){
    gate.volley=game.nightmare?3.8:5;
    for(const p of [game.player.position,squad.partner.position]){
      game.hazardSystem.spawnExplosion(p.x,p.y,{warnTime:1.48,radius:122,damage:game.nightmare?22:15,color:"#ff805c"});
    }
  }
  const inside=p=>Math.hypot(p.x-gate.p.x,p.y-gate.p.y)<=166;
  gate.inside=Number(!game.player.downed&&inside(game.player.position))+Number(!squad.partner.downed&&inside(squad.partner.position));
  gate.hold=!gate.count && gate.inside===2?gate.hold+dt:0;
  if(gate.hold>=1){
    squad.gate=null;
    squad.extractions=(squad.extractions||0)+1;
    game.spawner.overtime=game.survivalTime-gate.end-.001;
    squad.nextTrial=squad.time+10;
    squad.result={until:squad.time+2,label:"Extracted!  Floor clear"};
    game.feedback.audio.play("sanctuaryBell");
  }else if(gate.left<=0 && !game.godMode){
    squad.failed=true;
    squad.gate=null;
    game.endRun();
  }
}

export function drawGate(ctx,game,gate){
  if(!gate)return;
  const camera=game.camera,center=camera.worldToScreen(gate.p),r=166*camera.zoom;
  const color=gate.count?"#ff9e62":"#6effd4";
  ctx.save();ctx.translate(center.x,center.y);
  const glow=ctx.createRadialGradient(0,0,r*.7,0,0,r*1.12);
  glow.addColorStop(0,color+"00");glow.addColorStop(.64,color+"ab");glow.addColorStop(1,color+"00");
  ctx.fillStyle=glow;ctx.fillRect(-r*1.12,-r*1.12,2.24*r,2.24*r);
  ctx.strokeStyle=color;ctx.fillStyle=gate.count?"#b627182a":"#16faab38";ctx.lineWidth=5;
  ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill();ctx.stroke();
  ctx.save();ctx.rotate(gate.left*.4);
  ctx.lineWidth=2;
  ctx.beginPath();ctx.arc(0,0,r-16,0,Math.PI*2);ctx.stroke();
  ctx.beginPath();for(let i=0;i<8;i++)ctx.lineTo(Math.cos(i*Math.PI*.75)*(r-16),Math.sin(i*Math.PI*.75)*(r-16));
  ctx.closePath();ctx.stroke();
  ctx.fillStyle=color;
  for(let i=0;i<12;i++){
    ctx.rotate(Math.PI/6);
    ctx.beginPath();ctx.moveTo(r-15,0);ctx.lineTo(r,8);ctx.lineTo(r+9,0);ctx.lineTo(r,-8);ctx.fill();
  }
  ctx.restore();
  ctx.strokeStyle="#fff4bd";ctx.lineWidth=10;
  ctx.beginPath();ctx.arc(0,0,r-11,-Math.PI/2,-Math.PI/2+gate.hold*Math.PI*2);ctx.stroke();
  ctx.restore();
}

export function gateStatus(ctx,game,gate){
  const {camera}=game;
  const t=camera.worldToScreen(gate.p);
  ctx.save();
  for(const e of gate.guards.slice(1)){
    if(e.isDead)continue;
    const p=camera.worldToScreen(e.position);
    frame(ctx,rect(p.x-80,p.y-169,160,46),"#240f1d","#f8ad74");
    text(ctx,"Warden",p.x,p.y-147,24,"#fff1c9");
    ctx.fillStyle="#f78aa5";ctx.fillRect(p.x-74,p.y-131,148*e.health/e.maxHealth,5);
  }
  const c=gate.left<9?"#ff7464":gate.count?"#ffcb80":"#85ffdb";
  frame(ctx,rect(592,781,736,68),"#100c1af2",c);
  const msg=game.expedition.rescue?"Exit locked · Revive":gate.count?"Extraction · "+gate.count+" left":gate.inside===2?"Hold the ring!":"Enter the ring  "+gate.inside+"/2";
  text(ctx,msg+"     "+Math.ceil(gate.left)+"s",937,815,34,c,"center",true,597);
  ctx.translate(1275,815);ctx.rotate(Math.atan2(t.y-540,t.x-960));
  ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(23,0);ctx.lineTo(-15,16);ctx.lineTo(-8,0);ctx.lineTo(-15,-16);ctx.fill();
  ctx.restore();
}
