import { courtyardPositionBlocked } from "./CourtyardNavigation.js";
import { frame,rect,text } from "./DenHall.js";

const radius=145,hold=1.5;

export function down(game,pet){
  const squad=game.expedition;
  pet.health=0;
  pet.downed=true;
  pet.dashDuration=pet.sprint=pet.invincibilityTime=0;
  pet.moving=false;
  squad.trial=squad.result=null;
  if(squad.gate)squad.gate.hold=0;
  squad.rescue={pet,left:16,progress:0};
}

export function hurtPartner(game,amount){
  const pet=game.expedition?.partner;
  if(!pet||game.godMode||pet.downed||pet.invincibilityTime>0||pet.sprint>0)return;
  pet.health=Math.max(0,pet.health-amount);
  pet.invincibilityTime=.85;
  game.feedback.spawnBurst(pet.position.x,pet.position.y,"#ff7059",6);
  if(!pet.health)down(game,pet);
}

function reachable(game,a,b){
  const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);
  if(d>radius)return false;
  for(let i=10;i<d;i+=14){
    if(courtyardPositionBlocked(a.x+dx*i/d,a.y+dy*i/d,5,game.worldMap.activeWorldId))return false;
  }
  return true;
}

export function rescue(game,squad,dt){
  const r=squad.rescue;
  if(!r)return;
  const p=game.player,m=squad.partner;
  r.pet.health=0;
  r.left-=dt;
  if((p.downed&&m.downed)||r.left<=0){
    squad.loss=p.downed&&m.downed?"Both pets fell":"Rescue timed out";
    game.endRun();
    return;
  }
  r.progress=reachable(game,p.position,m.position)?r.progress+dt:0;
  if(r.progress<hold)return;
  const pet=r.pet;
  pet.health=Math.ceil(pet.maxHealth/2);
  pet.downed=false;
  pet.invincibilityTime=2;
  squad.rescue=null;
  squad.revives=(squad.revives||0)+1;
  squad.result={label:"Revived!   ·   Shielded for 2s",until:squad.time+1.8};
  squad.nextTrial=squad.time+7;
  game.feedback.spawnBurst(pet.position.x,pet.position.y,"#83ffe2",18);
  game.feedback.audio.play("sanctuaryBell");
}

export function drawLife(ctx,game,squad){
  const m=squad.partner,r=squad.rescue;
  ctx.save();
  if(!game.guestView){
    const color=m.downed?"#ff947b":m.invincibilityTime>0?"#fbd47c":"#7ff0dc";
    frame(ctx,rect(23,194,390,63),"#110d1be8",color,12);
    text(ctx,(m.remote?"P2":"AI")+" · "+m.name,40,220,28,color,"left",true,210);
    text(ctx,m.downed?"DOWN":Math.ceil(m.health)+" / "+m.maxHealth,397,220,26,"#fff2dd","right",true,135);
    ctx.fillStyle="#56334b";ctx.fillRect(40,239,356,8);
    ctx.fillStyle=color;ctx.fillRect(40,239,356*m.health/m.maxHealth,8);
  }
  if(r){
    const pos=game.camera.worldToScreen(r.pet.position);
    const x=Math.max(90,Math.min(1830,pos.x)),y=Math.max(172,Math.min(875,pos.y));
    const c=r.progress?"#84ffdc":"#ff976e";
    ctx.lineWidth=7;ctx.strokeStyle=c;ctx.fillStyle=c+"26";
    ctx.beginPath();ctx.arc(pos.x,pos.y,radius*game.camera.zoom,0,Math.PI*2);ctx.fill();ctx.stroke();
    ctx.fillStyle="#240f23";ctx.beginPath();ctx.arc(x,y-78,36,0,Math.PI*2);ctx.fill();
    ctx.fillStyle=c;ctx.fillRect(x-21,y-84,42,12);ctx.fillRect(x-6,y-99,12,42);
    if(x!==pos.x||y!==pos.y){
      ctx.save();ctx.translate(x,y-78);ctx.rotate(Math.atan2(pos.y-y,pos.x-x));
      ctx.beginPath();ctx.moveTo(76,0);ctx.lineTo(44,-18);ctx.lineTo(44,18);ctx.fill();ctx.restore();
    }
    const msg=r.progress?"Stay close to revive":r.pet===game.player?(m.remote?"P2, rescue P1":"Help is coming"):"Move to "+m.name+" to revive";
    frame(ctx,rect(628,681,664,85),"#140e1ef7",c,14);
    text(ctx,msg+"   ·   "+Math.ceil(r.left)+"s",960,716,35,c,"center",true,620);
    ctx.fillStyle="#583447";ctx.fillRect(651,743,618,10);
    ctx.fillStyle=c;ctx.fillRect(651,743,618*r.progress/hold,10);
  }
  ctx.restore();
}
