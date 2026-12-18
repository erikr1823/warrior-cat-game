import { runeIcon } from "./SpellArt.js";
import { text } from "./DenHall.js";
import { applySlow } from "./BuildEvolutionSystem.js";

export const runeMoves={
  ember:["Fire trail","Dash through the rune to burn a path."],
  ice:["Cold snap","Dash through to slow foes and erase shots."],
  storm:["Thunderbolt","Dash through to chain four lightning hits."],
  shade:["Shadow bait","Dash through to pull foes to a decoy."]
};
const life=2.65;
const tau=Math.PI*2;

// A single primary impact can leave a mark. Never create another from a wolf,
// echo, evolution or dash payoff. The original spell's cooldown still applies.
export function leaveRune(craft,q,spell){
  craft.rune={x:q.x,y:q.y,remaining:life,spell};
}

export function crossRune(g,craft,dt,from){
  const rune=craft.rune;
  if(!rune)return;
  if((rune.remaining-=dt)<=0||rune.spell!==craft.spell){craft.rune=null;return;}
  if(!from)return;
  const p=g.player.position,dx=p.x-from.x,dy=p.y-from.y;
  const k=Math.max(0,Math.min(1,((rune.x-from.x)*dx+(rune.y-from.y)*dy)/(dx*dx+dy*dy||1)));
  if((from.x+k*dx-rune.x)**2+(from.y+k*dy-rune.y)**2>80*80)return;
  const {spell}=rune,id=spell.element.id,c=g.combat;
  craft.rune=null;
  craft.crossings++;
  c.notice(g,p,runeMoves[id][0],spell.color);
  g.feedback.audio.play("shatter");
  craft.effect("cast",rune,.4);
  const power=Math.max(10,spell.powerAt(g.player.level)*.52);
  switch(id){
    case "ember":{
      const d=g.player.dashDirection;
      for(let i=0;i<3;i++){
        const point={x:rune.x+91*i*d.x,y:rune.y+91*i*d.y};
        craft.effect("coal",point,.55,{size:91,element:"ember"});
        craft.schedule(.04+.13*i,"flame",point,power*.66);
      }
      break;
    }
    case "ice":
      c.clearShots(g,rune,235,false);
      craft.effect("blast",rune,.54,{size:235,element:"ice"});
      for(const e of craft.nearby(g,rune,235)){
        if(!e.isDead&&!e.isBoss&&(e.position.x-rune.x)**2+(e.position.y-rune.y)**2<235**2)applySlow(e,.94,1.75);
      }
      break;
    case "storm":
      c.chain(g,rune,4,power*.8);
      break;
    case "shade":{
      // Cast the decoy behind the dash, away from the player's landing point.
      const d=g.player.dashDirection,q={x:rune.x-104*d.x,y:rune.y-104*d.y};
      craft.effect("twin",q,1.08,{pet:g.saveData.selectedCharacter,right:d.x<0});
      craft.effect("pull",q,.68);
      let count=0;
      for(const e of craft.nearby(g,q,338)){
        if(e.isDead||e.isBoss)continue;
        const x=q.x-e.position.x,y=q.y-e.position.y,d=Math.hypot(x,y);
        if(d>338)continue;
        if(d>1)e.applyKnockback({x:x/d,y:y/d},Math.min(980,d*7));
        applySlow(e,.86,1.45);
        if(++count===14)break;
      }
    }
  }
}

export function drawRune(c,g,craft){
  const r=craft.rune;
  if(!r)return;
  const {x,y}=r,cam=g.camera;
  const screen=cam.worldToScreen(r);
  if(screen.x<0||screen.x>1920||screen.y<0||screen.y>1080)return;
  c.save();
  c.translate(screen.x,screen.y);
  const s=cam.zoom;
  c.scale(s,s);
  const distance=Math.hypot(x-g.player.position.x,y-g.player.position.y);
  c.globalAlpha=Math.min(1,r.remaining*4)*Math.min(1,.45+distance/164);
  c.fillStyle="#100921db";c.strokeStyle="#27162a";c.lineWidth=11;
  c.beginPath();c.arc(0,0,45,0,tau);c.stroke();c.fill();
  c.strokeStyle=r.spell.color;c.lineWidth=6;
  c.beginPath();c.arc(0,0,45,-Math.PI/2,tau*r.remaining/life-Math.PI/2);c.stroke();
  runeIcon(c,r.spell.element,0,0,74);
  for(const a of [0,Math.PI]){
    c.save();c.rotate(a);c.strokeStyle="#f9eccd";c.lineWidth=5;
    c.beginPath();c.moveTo(69,-12);c.lineTo(56,0);c.lineTo(69,12);c.stroke();c.restore();
  }
  if(!craft.crossings&&r.remaining>1.1&&!g.bossActive&&distance>124){
    c.fillStyle="#140c1aee";c.fillRect(-109,56,218,39);
    text(c,"Dash through",0,76,28,"#fff4d5","center",true,200);
  }
  c.restore();
}
