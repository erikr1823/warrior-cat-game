import { baseSheet, petPose } from "../assets/patrol/PetSkins.js";
import { drawResident } from "../assets/patrol/Residents.js";
import { frame,rect,text } from "./DenHall.js";

function drawEffect(ctx,camera,fx){
  const t=1-fx.life/fx.duration,z=camera.zoom;
  const start=camera.worldToScreen(fx);
  const x=(fx.tx-fx.x)*z,y=(fx.ty-fx.y)*z;
  ctx.save();ctx.translate(start.x,start.y);
  ctx.globalAlpha=Math.min(1,(1-t)*2.6);
  ctx.strokeStyle=ctx.fillStyle=fx.tint;
  if (fx.radius) {
    const r=fx.radius*z*(1-(1-t)**3);
    ctx.lineWidth=7-5*t;ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.stroke();
    ctx.globalAlpha*=.09;ctx.fill();ctx.globalAlpha*=7;
    const n=fx.kind==="bloom"?8:14;
    for(let i=0;i<n;i++){
      ctx.rotate(Math.PI*2/n);
      ctx.beginPath();ctx.ellipse(r,0,14,5,.4,0,Math.PI*2);ctx.fill();
    }
  } else {
    ctx.translate(0,-48);
    ctx.rotate(Math.atan2(y,x));
    const length=Math.hypot(x,y);
    if(fx.kind==="arrow"){
      const tip=Math.min(1,t*1.55)*length;
      ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(Math.max(0,tip-140),0);ctx.lineTo(tip,0);ctx.stroke();
      ctx.beginPath();ctx.moveTo(tip-22,-9);ctx.lineTo(tip+5,0);ctx.lineTo(tip-22,9);ctx.lineTo(tip-15,0);ctx.fill();
    } else {
      ctx.beginPath();ctx.moveTo(0,0);
      if(fx.kind==="arc"){
        for(let i=1;i<9;i++)ctx.lineTo(i*length/9,Math.sin(i*61+Math.floor(t*3))*17);
        ctx.lineTo(length,0);
      } else {
        ctx.quadraticCurveTo(length*.56,fx.kind==="vine"?-72:40,length,0);
      }
      ctx.lineWidth=8;ctx.stroke();ctx.strokeStyle="#fffbd7";ctx.lineWidth=2.5;ctx.stroke();
      ctx.beginPath();ctx.arc(length,0,9,0,Math.PI*2);ctx.fill();
    }
  }
  ctx.restore();
}

export function drawSquad(ctx,game,squad){
  const {camera}=game;
  ctx.save();ctx.imageSmoothingEnabled=true;
  for(const m of squad.pets){
    const {x,y}=camera.worldToScreen(m.position);
    const t=squad.time,h=110+2*Math.sin(t*3+m.dx);
    const hop=m.loan && m.moving?Math.abs(Math.sin(m.phase*Math.PI))*8:0;
    ctx.save();ctx.translate(x,y+14);
    ctx.fillStyle="#09071ab5";ctx.beginPath();ctx.ellipse(0,0,47,14,0,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle=squad.boost?"#ffcf70":m.tint;ctx.lineWidth=squad.boost?5:3;
    ctx.beginPath();ctx.ellipse(0,0,48,15,0,-Math.PI/2,Math.PI*1.5);ctx.stroke();
    ctx.beginPath();ctx.ellipse(0,0,48,15,0,-Math.PI/2,-Math.PI/2+Math.PI*2*Math.max(0,m.cooldown/m.cd));
    ctx.strokeStyle="#100d1bc4";ctx.stroke();
    ctx.save();
    if(m.recoil>0){
      const a=Math.sin(m.recoil/.23*Math.PI);
      ctx.translate((m.dir==="left"?-1:m.dir==="right"?1:0)*a*12,-a*9);
    }
    if(m.loan)drawResident(ctx,m.id,0,2-hop,h,m.dir==="left");
    else {
      const sheet=m.pet?.skin??baseSheet(m.id);
      const img=petPose(sheet,m.id,m.dir,m.moving?Math.floor(m.phase)%4:1);
      ctx.drawImage(img,-h*.65,-h,h*1.3,h);
    }
    ctx.restore();
    if(m.remote || t<3.6 || m.notice>0 || game.state==="paused"){
      const label=m.remote?"P2 · "+m.name:m.notice>0?m.name+"  ·  Bond "+m.rank:m.name;
      ctx.font="bold 23px Georgia";
      const w=Math.min(255,ctx.measureText(label).width+35);
      frame(ctx,rect(-w/2,-h-40,w,35),"#100c18ed",m.tint,7);
      text(ctx,label,0,-h-22,23,m.tint,"center",true,w-16);
    }
    ctx.restore();
  }
  for(const fx of squad.effects)drawEffect(ctx,camera,fx);
  ctx.restore();
}
