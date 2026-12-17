import { minnieArt } from "../assets/patrol/PetSkins.js";
import { matches, thresholds } from "./Armory.js";

export const legends=[
  {name:"Sunbreaker",color:"#ffcc53",detail:"Charge behind a sun shield. Three fire rings erupt around you.",
    outfit:[10,11,12,13,14]},
  {name:"Phantom King",color:"#63ffe4",detail:"Blink in your travel direction. Two phantoms fire echo shots.",
    outfit:[5,6,7,8,9]},
  {name:"Bloodfang",color:"#ff5356",detail:"Slash wider and drain extra life. Finish with a blood nova.",
    outfit:[15,11,12,13,14]},
  {name:"Lich King",color:"#d7a2ff",detail:"Raise two more wolves. Their bites burst into shards of bone.",
    outfit:[15,16,17,18,19]}
];
export const requiredXP=thresholds[1];
export const pieces=p=>Math.max(...[0,1,2,3].map(row=>matches(p,row)));
export const empowered=p=>p.xp>=requiredXP&&pieces(p)>=3;
const images={};
export function gallery(key){
  if(!images[key]){
    const img=images[key]=new Image();
    img.src=new URL("../assets/patrol/"+key+".webp",import.meta.url).href;
  }
  return images[key];
}
// Take a centered crop with a small inset to exclude the adjacent painting.
export function painting(ctx,key,index,x,y,w,h,focus=.5){
  if(key==="legends"&&index===2){
    if(minnieArt.naturalWidth){
      const side=minnieArt.naturalWidth,scale=Math.min(side/w,side/h);
      ctx.drawImage(minnieArt,(side-w*scale)/2,(side-h*scale)*focus,w*scale,h*scale,x,y,w,h);
    }
    return;
  }
  const img=gallery(key);
  if(!img.naturalWidth)return;
  const cw=img.naturalWidth/2,ch=img.naturalHeight/2;
  const scale=Math.min((cw-10)/w,(ch-10)/h),sw=w*scale,sh=h*scale;
  ctx.drawImage(img,cw*(index%2)+(cw-sw)/2,ch*Math.floor(index/2)+5+(ch-10-sh)*focus,sw,sh,x,y,w,h);
}

const tau=2*Math.PI;
const halos=new Map();
function halo(role){
  if(halos.has(role))return halos.get(role);
  const c=document.createElement("canvas");c.width=c.height=384;
  const ctx=c.getContext("2d"),color=legends[role].color;
  ctx.translate(192,192);
  const light=ctx.createRadialGradient(0,0,16,0,0,190);
  light.addColorStop(0,color+"33");light.addColorStop(.52,color+"87");light.addColorStop(1,color+"00");
  ctx.fillStyle=light;ctx.fillRect(-192,-192,384,384);
  ctx.strokeStyle=color;ctx.lineWidth=3;
  for(const radius of [106,122]){ctx.beginPath();ctx.arc(0,0,radius,0,tau);ctx.stroke();}
  for(let i=0;i<16;i++){
    ctx.rotate(tau/16);
    const edge=i%2?131:161;
    ctx.beginPath();ctx.moveTo(92,0);ctx.lineTo(114,-10);ctx.lineTo(edge,0);ctx.lineTo(114,10);ctx.closePath();
    ctx.fillStyle=i%2?color:"#fff1b8";ctx.fill();
  }
  halos.set(role,c);
  return c;
}

// Retain each pet's actual portrait and animation. All ornaments follow its
// feet and share the world camera. The combat hitbox never changes size.
export function drawLegend(ctx,form,x,y,h,sprite){
  const {role,elapsed:t,active}=form,info=legends[role];
  ctx.save();ctx.translate(x,y);ctx.scale(h/164,h/164);
  ctx.globalAlpha=Math.min(1,active*4,.45+t*4);
  ctx.save();ctx.scale(1,.39);ctx.rotate(t*.65);
  ctx.drawImage(halo(role),-135,-135,270,270);ctx.restore();
  if(role===1&&sprite){
    ctx.save();ctx.globalAlpha*=.58;
    for(const sign of [-1,1]){
      const offset=sign*(110+9*Math.sin(t*5));
      ctx.drawImage(sprite,offset-98,-176,196,151);
    }
    ctx.restore();
  }
  ctx.globalCompositeOperation="lighter";
  ctx.strokeStyle=info.color;ctx.fillStyle=info.color;
  if(role===0&&t<2.65){
    ctx.save();
    ctx.globalAlpha*=Math.min(1,Math.max(0,(2.65-t)*6));
    ctx.lineWidth=5;
    ctx.beginPath();ctx.arc(0,-81,99,0,tau);ctx.stroke();
    ctx.save();ctx.globalAlpha*=.14;ctx.fill();ctx.restore();ctx.restore();
  }
  for(let i=0;i<9;i++){
    const phase=(t*.87+i*.618)%1;
    const a=i*2.4+t*2,dx=Math.sin(a)*86,dy=-(phase*197);
    ctx.save();ctx.translate(dx,dy);ctx.rotate(.3*Math.cos(a));
    ctx.globalAlpha*=Math.sin(phase*Math.PI);
    ctx.beginPath();ctx.moveTo(-5,0);ctx.lineTo(0,role===2?-48:-18);ctx.lineTo(5,0);ctx.lineTo(0,7);ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}
