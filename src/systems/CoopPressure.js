import { hurtPartner } from "./DuoLife.js";
import { updateGate,gateStatus } from "./Extraction.js";
import { hurtPlayer } from "./HazardSystem.js";
import { promoteEnemy } from "./WildHunt.js";
import { frame,rect,text } from "./DenHall.js";

export function pressure(game,squad,dt){
  const guest=squad.partner;
  const near=guest.position,leader=game.player.position;
  const range=Math.hypot(near.x-leader.x,near.y-leader.y);
  for(const e of game.enemies){
    if(e.isDead || e.spawnTime>0)continue;
    if(guest.remote && e.isBoss && !e.duo){
      e.duo=true;
      const scale=1.55+Math.min(1.85,Math.max(0,game.player.level-5)*.068);
      e.health=Math.round(e.health*scale);
      e.maxHealth=Math.round(e.maxHealth*scale);
    }
    if(guest.downed || guest.sprint>0 || guest.invincibilityTime>0)continue;
    const r=(e.collisionRadius??e.radius??24)+22;
    if((near.x-e.position.x)**2+(near.y-e.position.y)**2<r*r){
      hurtPartner(game,Math.max(5,(e.damage||10)*.65),e.position);
      if(game.player.isDead)return;
    }
  }
  if(squad.arena)return;
  if(squad.gate){updateGate(game,squad,dt);return;}
  if(!guest.remote||squad.rescue){squad.trial=null;return;}
  if(!squad.trial && squad.time>=(squad.nextTrial??12)){
    const split=!squad.previousSplit;
    squad.previousSplit=split;
    squad.trial={split,left:game.nightmare?3.6:4.6,radius:split?310:200};
  }
  const t=squad.trial;
  if(!t)return;
  t.safe=t.split?range>=t.radius:range<=t.radius;
  t.left-=dt;
  if(t.left>0)return;
  if(t.safe){
    guest.spellCD=0;
    game.weaponSystem.hero.remaining=0;
    squad.boost=2;
  }else{
    let count=0;
    for(const e of game.enemies){
      if(e.hunt||e.isBoss||e.isDead||e.controller||e.isEliteModified)continue;
      promoteEnemy(e,count%2?"shell":"fox",game,1.5+squad.time/210);
      if(++count===(game.nightmare?4:2))break;
    }
    hurtPartner(game,game.nightmare?24:16);
    hurtPlayer(game,game.nightmare?24:16,near);
  }
  squad.result={label:t.safe?"Together!  Skills ready":"Breach!  Elite reinforcements",until:squad.time+1.6};
  squad.trial=null;
  squad.nextTrial=squad.time+Math.max(9,(game.nightmare?16:22)-squad.time/35);
}

export function drawTrial(ctx,game,squad){
  if(squad.gate){gateStatus(ctx,game,squad.gate);return;}
  const trial=squad.trial;
  if(!trial && !(squad.result?.until>squad.time))return;
  ctx.save();
  const color=trial&&!trial.safe?"#ff987e":"#91ffe2";
  let msg=squad.result?.label;
  if(trial){
    const {x,y}=game.camera.worldToScreen(game.player.position);
    ctx.strokeStyle=color;ctx.lineWidth=6;ctx.setLineDash([21,12]);
    ctx.beginPath();ctx.arc(x,y,trial.radius*game.camera.zoom,0,Math.PI*2);ctx.stroke();
    ctx.setLineDash([]);
    msg=(trial.split?"Spread apart":"Group up")+"   ·   "+trial.left.toFixed(1)+"s"+(trial.safe?"   ✓":"");
  }
  frame(ctx,rect(655,781,610,67),"#160c1eef",color);
  text(ctx,msg,960,815,35,color,"center",true,577);
  ctx.restore();
}
