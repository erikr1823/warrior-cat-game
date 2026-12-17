import { illustration } from "./AdventureArt.js";
import { wornPet, petPose, baseSheet } from "../assets/patrol/PetSkins.js";
import { getPlayableCatDefinition } from "../config/PlayableCatDefinitions.js";
import { creature } from "../assets/patrol/KingdomArt.js";
import { drawCreature } from "../assets/patrol/CreatureMotion.js";
import { glow } from "./LegendaryArt.js";
import { frame, rect, text } from "./DenHall.js";

const tau=Math.PI*2;
const still=matchMedia("(prefers-reduced-motion: reduce)").matches;
let sheet;
// The book streams separately from the title and first biome.
export function runeIcon(c,rune,x,y,size){
  if(!sheet){
    sheet=new Image();
    sheet.src=new URL("../assets/patrol/runes.webp",import.meta.url).href;
  }
  if(!sheet.naturalWidth){
    text(c,rune.name[0],x,y,size*.47,rune.color,"center",true);return;
  }
  const n=rune.index,w=sheet.naturalWidth/4;
  const bounds=[0,.321,.647,1],i=Math.floor(n/4);
  const h=sheet.naturalHeight;
  c.save();
  c.globalCompositeOperation="screen";
  c.drawImage(sheet,(n%4)*w+4,bounds[i]*h,w-8,(bounds[i+1]-bounds[i])*h,x-size/2,y-size/2,size,size);
  c.restore();
}
function circle(c,x,y,r,ink,w=2){
  c.lineWidth=w;c.strokeStyle=ink;c.beginPath();c.arc(x,y,r,0,tau);c.stroke();
}
function spark(c,x,y,a,s,color){
  const dx=Math.cos(a),dy=Math.sin(a),r=s*.19;
  c.fillStyle=color;c.beginPath();
  c.moveTo(x+s*dx,y+s*dy);c.lineTo(x-dy*r,y+dx*r);
  c.lineTo(x-s*.58*dx,y-s*.58*dy);c.lineTo(x+dy*r,y-dx*r);
  c.fill();
}
export function dial(c,x,y,r,t,color){
  c.save();c.translate(x,y);c.scale(1,.48);
  if(!still)c.rotate(t*.25);
  circle(c,0,0,r,color,2);circle(c,0,0,r*.77,color,3);
  c.setLineDash([3,10]);circle(c,0,0,r*.93,color,5);c.setLineDash([]);
  for(let i=0;i<8;i++){
    c.rotate(tau/8);spark(c,r*.8,0,0,r*.26,color);
    if(i%2===0){c.strokeStyle=color;c.lineWidth=2;c.strokeRect(-r*.63,-r*.63,r*1.26,r*1.26);}
  }
  c.restore();
}

function arc(c,f,t){
  const dx=f.to.x-f.x,dy=f.to.y-f.y;
  const d=Math.hypot(dx,dy)||1;
  c.beginPath();c.moveTo(f.x,f.y-16);
  for(let i=1;i<9;i++){
    const u=i/9,w=Math.min(d*.13,24)*Math.sin(i*19.6+f.branch*6.8+(still?0:Math.floor(6*t)*2));
    c.lineTo(f.x+dx*u+w*dy/d,f.y-16+dy*u-w*dx/d);
  }
  c.lineTo(f.to.x,f.to.y-16);
  for(const [size,color] of [[30,f.color+"44"],[10,f.color],[3,"#fffef2"]]){
    c.lineWidth=size;c.strokeStyle=color;c.stroke();
  }
}
function drawBurst(c,f,t){
  const {x,y,color,size,element}=f;
  const fade=1-t,r=size*(1-fade**4);
  glow(c,x,y-20,size*1.28,color,.43*fade);
  c.save();c.translate(x,y);c.scale(1,.6);
  circle(c,0,0,r,color,5);circle(c,0,0,r*.83,"#fffce6",2);
  c.restore();
  if(f.kind==="coal"){
    for(let j=0;j<7;j++)spark(c,x+Math.sin(j*5)*r*.76,y-52*t+Math.cos(j)*r*.26,-1.7,17*fade,color);
    return;
  }
  if(element==="shade"){
    c.save();c.translate(x,y-35);c.rotate(t*2);
    c.fillStyle="#cba0ff";c.beginPath();c.arc(0,0,r*.58,.85,5.44);
    c.arc(r*.31,0,r*.44,4.9,1.37,true);c.fill();c.restore();
  }
  for(let j=0;j<(still?4:15);j++){
    const a=j*2.4,v=1-(j%5)*.085;
    const X=x+r*Math.cos(a)*v,Y=y+r*.56*Math.sin(a)*v-51*4*t*fade;
    const icy=element==="ice";
    spark(c,X,Y,icy?a-.5:element==="ember"?-1.5+Math.cos(a)*.52:a,
      (icy?60:34)*fade,j%4?color:"#fffadc");
    if(icy)spark(c,X,Y,a-.5,34*fade,"#fffadc");
  }
}

export function drawSpell(c,spellcraft,cam,player){
  if(!spellcraft?.fx.length)return;
  c.save();
  if(cam){c.scale(cam.zoom,cam.zoom);c.translate(-cam.position.x,-cam.position.y);}
  for(const f of spellcraft.fx){
    const t=f.age/f.life,z=1-t,{x,y,color}=f;
    c.save();c.globalCompositeOperation="lighter";
    c.globalAlpha=f.kind==="bolt"?1:Math.min(1,z*2);
    if(f.kind==="dragon"||f.kind==="spire"||f.kind==="cloud"||f.kind==="twin"){
      const scale=still?1:Math.min(1,.4+t*4);
      const ghost=f.kind==="twin",dragon=f.kind==="dragon";
      const index=dragon?5:f.kind==="spire"?6:f.kind==="cloud"?7:8;
      const a=dragon?(f.right?-68:68):0,b=index===7?-143:index===6?-64:-103;
      // Keep the pet readable when a large sprite crosses the hero's head.
      if(player&&!ghost){
        const gap=Math.hypot(x+a-player.x,y+b-player.y+48);
        c.globalAlpha*=Math.max(.33,Math.min(1,(gap-20)/112));
      }
      c.translate(x+a,y+b);
      c.scale(scale*(dragon&&f.right?-1:1),scale);
      glow(c,0,0,142,color,.6);
      c.globalCompositeOperation="source-over";
      if(ghost&&f.pet){
        const base=getPlayableCatDefinition(f.pet).spriteSetId;
        const sheet=wornPet(f.pet)?.skin??baseSheet(base);
        if(sheet.width){
          const pose=petPose(sheet,base,f.right?"right":"left",1);
          c.globalAlpha*=.87;c.globalCompositeOperation="screen";
          c.drawImage(pose,-121,-78,242,181);
          glow(c,0,4,82,color,.42);
        }
      }else{
        const w=index===5?218:index===7?202:178;
        illustration(c,index,0,0,w);
      }
    }else if(f.kind==="bolt"){
      const k=f.meteor?t*t:t;
      const dx=f.to.x-x,dy=f.to.y-y,mag=f.meteor?1.6:1;
      const X=x+k*dx,Y=y+k*dy-Math.sin(t*Math.PI)*48;
      glow(c,X,Y,80*mag,color,.65);
      const angle=Math.atan2(dy,dx);
      for(let i=1;i<=5;i++)spark(c,X-i*dx*.046,Y-i*dy*.046,angle,mag*(38-6*i),color);
      c.save();c.translate(X,Y);
      if(f.meteor||spellcraft.spell.element.id==="ember")c.rotate(angle-2.35);
      runeIcon(c,f.meteor?spellcraft.spell.modifier:spellcraft.spell.element,0,0,82*mag);
      c.restore();
    }else if(f.kind==="mark"||f.kind==="cast"){
      c.globalAlpha=z*.75;dial(c,x,y,f.size??(54+64*t),t*3,color);
    }else if(f.kind==="pull"){
      c.translate(x,y);c.scale(1,.59);
      for(let j=0;j<4;j++){
        const a=j*1.57+5*t,r=45+204*z;
        c.beginPath();c.arc(0,0,r,a,a+1.2);
        c.strokeStyle="#71ffe1";c.lineWidth=5*z+.5;c.stroke();
        spark(c,Math.cos(a)*r,Math.sin(a)*r,a,21,"#f8fffd");
      }
    }else if(f.kind==="wolf"){
      const art=creature(6),k=Math.min(1,t*1.61),to=f.target.position;
      const X=x+(to.x-x)*k,Y=y+(to.y-y)*k-58*Math.sin(k*Math.PI);
      glow(c,X,Y-24,92,"#85e7ff",.78);
      c.globalCompositeOperation="screen";
      if(art)drawCreature(c,art,{isMoving:true,animTime:t,velocity:{x:to.x-x}},X,Y-28,136);
    }else if(f.kind==="arc"){c.globalAlpha*=.78;arc(c,f,t);}
    else drawBurst(c,f,t);
    c.restore();
  }
  c.restore();
}

export function spellMeter(c,g,craft){
  const s=craft.spell;
  if(!s)return;
  // Anchor just below the last weapon, outside the play area and both thumbs.
  const y=(g.ui.mobile?120:70)+g.weaponSystem.weapons.size*57;
  const ratio=1-craft.remaining/s.cooldown;
  c.save();c.imageSmoothingEnabled=true;
  frame(c,rect(1614,y,288,61),"#0c0a1be8",s.color,9);
  if(s.evolved)illustration(c,5+s.element.index,1644,y+28,54);
  else runeIcon(c,s.element,1644,y+28,46);
  text(c,s.name,1673,y+19,21,s.color,"left",true,213);
  text(c,s.trigger.name,1673,y+41,17,"#e4d8c4","left");
  text(c,craft.remaining>0?Math.ceil(craft.remaining*10)/10+"s":"Ready",1886,y+41,17,"#fff1d3","right");
  c.fillStyle=s.color;c.fillRect(1625,y+55,264*ratio,4);
  c.restore();
}
