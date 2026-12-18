import { landscapeTips } from "./LivingGround.js";
import { runeMoves } from "./RuneDash.js";
import { styles, elements, dashBranches, reactions, relicLevels } from "../config/CombatPaths.js";
import { drawWrappedText } from "../config/UITheme.js";
import { frame, rect, text } from "./DenHall.js";

const turn=Math.PI*2;
function ring(ctx,r,color,w=3,end=turn){
  ctx.beginPath();ctx.arc(0,0,r,-Math.PI/2,end-Math.PI/2);
  ctx.strokeStyle=color;ctx.lineWidth=w;ctx.stroke();
}
function facet(ctx,x,y,w,h,color){
  ctx.beginPath();ctx.moveTo(x,y-h);ctx.lineTo(x+w,y);
  ctx.lineTo(x,y+h);ctx.lineTo(x-w,y);ctx.closePath();
  ctx.fillStyle=color;ctx.fill();
}
function crystal(ctx,s,clock){
  ctx.save();ctx.translate(s.x,s.y);
  const hot=s.until!==Infinity;
  const color=s.color;
  const t=hot?Math.min(1,Math.max(0,1-s.until/s.period)):0;
  if(hot){
    ctx.fillStyle="#ed292722";ctx.beginPath();ctx.arc(0,0,s.radius,0,turn);ctx.fill();
    ring(ctx,s.radius,"#4d0b28",8);
    ring(ctx,s.radius,"#ff614e",4);
    ring(ctx,s.radius-7,"#ffdb84",7,t*turn);
    ring(ctx,s.radius*t,"#ff947c9c");
  }
  ctx.scale(1,.49);
  ctx.fillStyle="#10091b99";ctx.beginPath();ctx.arc(0,0,49,0,turn);ctx.fill();
  ring(ctx,54,color,3);
  ctx.rotate(clock*.68);
  for(let i=0;i<6;i++){
    ctx.rotate(turn/6);facet(ctx,54,0,7,5,"#fff2bb");
  }
  ctx.restore();
  ctx.save();ctx.translate(s.x,s.y-49+Math.cos(clock*3+s.x)*5);
  const scale=Math.min(1,s.age*4)*(1+.05*Math.sin(14*clock)*t);
  ctx.scale(scale,scale);
  facet(ctx,0,0,45,62,color+"37");
  facet(ctx,0,0,33,49,"#170f24");
  facet(ctx,0,0,29,44,color);
  ctx.fillStyle="#241139aa";
  ctx.beginPath();ctx.moveTo(0,-43);ctx.lineTo(28,0);ctx.lineTo(0,44);ctx.lineTo(-9,0);ctx.fill();
  ctx.fillStyle="#150f3191";
  ctx.beginPath();ctx.moveTo(-28,0);ctx.lineTo(12,-10);ctx.lineTo(0,43);ctx.fill();
  facet(ctx,-4,-6,11,23,"#fff4db");
  facet(ctx,-3,-9,7,15,color);
  if(hot)facet(ctx,0,-62,5,11,"#fff5b0");
  ctx.restore();
}

// Tapered strokes use geometry instead of blurred full-screen layers.
function stroke(ctx,len,width,color){
  ctx.beginPath();ctx.moveTo(0,-width);ctx.lineTo(len,0);ctx.lineTo(0,width);
  ctx.lineTo(-width,0);ctx.closePath();ctx.fillStyle=color;ctx.fill();
}
function drawEffect(ctx,f){
  const t=f.age/f.life,k=1-(1-t)**3,r=f.r,c=f.color;
  ctx.save();
  ctx.translate(f.x,f.y);ctx.rotate(f.a);
  ctx.globalAlpha=Math.min(1,(1-t)*1.6);
  switch(f.kind){
    case "wake":
      ctx.globalAlpha*=.58;
      for(let j=-1;j<=1;j++){
        ctx.save();ctx.translate(0,j*22);stroke(ctx,r*k,7,c);
        stroke(ctx,r*k,2,"#fffee6");ctx.restore();
      }
      break;
    case "blade":
      ctx.rotate(k*4.5);
      for(let i=0;i<2;i++){
        ctx.rotate(Math.PI);
        const reach=r*(.55+.45*k);
        ctx.beginPath();ctx.arc(0,0,reach,-2.34,0);
        ctx.quadraticCurveTo(reach*.20,-reach*1.10,-reach*.69,-reach*.72);
        ctx.closePath();ctx.fillStyle=c+"bf";ctx.fill();
        ctx.beginPath();ctx.arc(0,0,r*(.55+.45*k),-2.3,0);
        ctx.strokeStyle="#ffffec";ctx.lineWidth=4;ctx.stroke();
        facet(ctx,r*(.55+.45*k),0,8,20,"#fffadc");
      }
      break;
    case "arc":
      ctx.beginPath();ctx.moveTo(0,0);
      for(let i=1;i<8;i++)ctx.lineTo(r*i/8,Math.sin(f.x+i*31.8+t*7)*25);
      ctx.lineTo(r,0);ctx.lineJoin="round";
      ctx.strokeStyle=c+"80";ctx.lineWidth=13;ctx.stroke();
      ctx.strokeStyle="#e9ffff";ctx.lineWidth=4;ctx.stroke();
      break;
    case "storm":
      ctx.beginPath();ctx.moveTo(25,-r*1.42);ctx.lineTo(-19,-r*.76);
      ctx.lineTo(13,-r*.81);ctx.lineTo(0,0);
      ctx.lineJoin="bevel";ctx.strokeStyle=c;ctx.lineWidth=14;ctx.stroke();
      ctx.strokeStyle="#fffbd8";ctx.lineWidth=4;ctx.stroke();
      ring(ctx,r*k,c,5*(1-t));break;
    case "dawn":case "cut":
      ctx.translate(f.kind==="cut"?0:44,0);
      for(let j=0;j<2;j++){
        stroke(ctx,r*k,16*(1-t),c);
        stroke(ctx,r*k,5*(1-t),"#fffbd4");
        ctx.rotate(Math.PI);
      }
      facet(ctx,0,0,10,r*.4*(1-t),"#fff8da");break;
    case "finish":
      for(let i=0;i<8;i++){
        ctx.rotate(turn/8);
        facet(ctx,(.17+k*.8)*r,0,r*.23*(1-t),4,i%2?c:"#fff1cc");
      }
      break;
    default:{
      const ice=f.kind==="frost",fire=f.kind==="fire";
      const spread=r*(fire?Math.min(1,t*8):k);
      ctx.fillStyle=c+"1c";ctx.beginPath();ctx.arc(0,0,spread,0,turn);ctx.fill();
      ring(ctx,spread,c,2+6*(1-t));
      if(f.kind==="pulse")break;
      for(let i=0;i<10;i++){
        ctx.rotate(turn/10);
        const len=fire?14+11*Math.sin(33*t+i):23*(1-t);
        facet(ctx,spread*.9,0,len,ice?7:4,ice?"#dbffff":"#fff4af");
        if(ice)facet(ctx,spread*.75,0,10,5,c);
      }
    }
  }
  ctx.restore();
}
export function drawCombat(ctx,g,c){
  const cam=g.camera;
  ctx.save();ctx.scale(cam.zoom,cam.zoom);ctx.translate(-cam.position.x,-cam.position.y);
  for(const stone of c.stones.active)crystal(ctx,stone,c.clock);
  for(const f of c.effects)drawEffect(ctx,f);
  ctx.restore();
}

export function drawNotes(ctx,g,c){
  const gold="#ffd896",white="#fff2da";
  ctx.save();
  function panel(x,title){
    frame(ctx,rect(x,220,448,700),"#140f20f7","#ae8558",18);
    text(ctx,title,x+224,285,38,gold,"center",true);
    ctx.fillStyle="#886044";ctx.fillRect(x+32,328,384,2);
  }
  function note(x,y,name,detail,color){
    text(ctx,name,x+32,y,31,color,"left",true,384);
    ctx.font="26px Arial";ctx.fillStyle=white;ctx.textBaseline="top";ctx.textAlign="left";
    drawWrappedText(ctx,detail,x+32,y+28,384,32,5);
  }
  panel(55,"Combat guide");
  const w=c.weapon(g);
  note(55,378,c.style.name+"   ·   Dash",dashBranches[w?.branch]??c.style.hint,c.style.color);
  note(55,535,"Perfect dodge",g.awakening?"Dash through a shot or blast to counter, charge Awakening and recover Dash faster.":"Dash through a shot or blast to counter and recover Dash faster.","#86ffe4");
  const spell=c.craft.spell;
  if(spell)note(55,744,spell.name+"   ·   "+c.craft.casts+" casts   ·   "+c.craft.wolves+" wolves",spell.trigger.name+"   ·   "+spell.cooldown+"s cooldown"+
    ". "+runeMoves[spell.element.id][1]+" "+landscapeTips[spell.element.id],spell.color);
  else note(55,744,"Rift crystals","Dash, shoot or use a hero skill to shatter crystals before the red ring fills.","#ffac80");
  if(c.hunt.pact){
    const pact=c.hunt.pact;
    frame(ctx,rect(372,943,1176,60),"#160f20f5",pact.tint,12);
    text(ctx,pact.name+"   ·   "+pact.description,960,974,29,pact.tint,"center",false,1110);
  }
  panel(1417,"Run relics");
  const equipped=[...c.relics.values()];
  for(let i=0;i<2;i++){
    const r=equipped[i];
    note(1417,378+i*216,r?.name??"Level "+relicLevels[i],r?.description??"Choose one of three relics for this run.",r?.tint??gold);
  }
  text(ctx,c.perfects+(c.perfects===1?" perfect dodge":" perfect dodges")+"   ·   "+c.combos+(c.combos===1?" combo":" combos"),1641,851,27,gold,"center",true,397);
  const link=[...g.weaponSystem.weapons.values()].find(item=>(item.evolvesFrom??item.id)!==c.starter);
  const other=styles[link?.evolvesFrom??link?.id];
  const reaction=other&&reactions[elements[c.style.element]|elements[other.element]];
  frame(ctx,rect(91,86,1738,103),"#100d1df7","#836348",19);
  text(ctx,reaction?w.name+" + "+link.name+"    ·    "+reaction.name+"    ·    "+reaction.effect:
    "Hit a foe with two different elements within 1.75 seconds to trigger a combo",960,115,29,reaction?.color??white,"center",true,1720);
  ctx.restore();
}
