import { drawWave } from "./CrownWave.js";
import { enemyArt } from "../assets/patrol/PatrolArt.js";
import { frame,rect,text } from "./DenHall.js";

const tau=Math.PI*2,gold="#ffdc87",red="#ff795f",mint="#98ffd9";
function arc(c,p,r,col,width=4,start=0,end=tau,fill=null){
  c.beginPath();c.arc(p.x,p.y,r,start,end);
  if(fill){c.fillStyle=fill;c.fill();}
  c.strokeStyle=col;c.lineWidth=width;c.stroke();
}
function ray(c,a,b,col,w=4){
  c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);
  c.strokeStyle=col;c.lineWidth=w;c.stroke();
}
function rune(c,n,color,kind){
  c.save();c.translate(n.x,n.y);
  c.scale(1,.54);
  arc(c,{x:0,y:0},51,color,4,0,tau,"#170e20cd");c.scale(1,1/.54);
  if(kind==="ironmane"){
    const grad=c.createLinearGradient(-30,0,30,0);
    grad.addColorStop(0,"#4f2820");grad.addColorStop(.31,"#efb85b");
    grad.addColorStop(.46,"#965430");grad.addColorStop(1,"#391d22");
    c.strokeStyle="#ffdf97";c.lineWidth=3;
    for(const [x,y,w,h] of [[-27,-101,54,94],[-36,-17,72,18],[-35,-102,70,19]]){
      c.fillStyle=grad;c.fillRect(x,y,w,h);c.strokeRect(x,y,w,h);
    }
    c.translate(0,-54);
  }else{
    for(let i=-2;i<=2;i++){
      c.beginPath();c.moveTo(0,-6);
      c.quadraticCurveTo(i*31,-37,i*19,-76+Math.abs(i)*16);
      c.lineWidth=9;c.strokeStyle="#162022";c.stroke();
      c.lineWidth=5;c.strokeStyle=color;c.stroke();
    }
    c.translate(0,-48);
  }
  c.rotate(.785);
  c.fillStyle="#231625";c.strokeStyle=color;c.lineWidth=4;
  c.fillRect(-16,-16,32,32);c.strokeRect(-16,-16,32,32);
  c.fillStyle=color;c.fillRect(-8,-8,16,16);
  c.restore();
}
function trialArt(c,t){
  const k=t.kind,q=t.boss.position;
  if(t.exposed>0){arc(c,q,105,gold,6,-1.57,-1.57+tau*t.exposed/4.2);return;}
  if(!t.center||t.cooldown>0)return;
  if(k==="caldera"){
    c.beginPath();c.rect(t.center.x-3500,t.center.y-3500,7000,7000);
    c.arc(t.center.x,t.center.y,t.radius,0,tau,true);
    c.fillStyle="#b822154c";c.fill("evenodd");
    arc(c,t.center,t.radius+7,"#ff511b94",22);
    arc(c,t.center,t.radius,"#ffc56f",5);
    c.setLineDash([28,17]);c.lineDashOffset=-t.age*37;
    arc(c,t.center,t.radius+15,"#ff9235",5);c.setLineDash([]);c.lineDashOffset=0;
  }
  if(k==="lexara"&&t.beam){
    const on=t.age>1.36;
    ray(c,q,t.beam,on?"#ff662894":"#fff1b552",on?56:20);
    ray(c,q,t.beam,on?"#ffdc85":"#fff1b5",on?9:3);
  }
  if(k==="vesper"&&t.nodes.length)arc(c,q,94,gold,7);
  for(const n of t.nodes){
    switch(k){
      case "vesper":{
        const art=enemyArt("vesper");
        c.save();c.globalAlpha=.62;
        if(art)c.drawImage(art.sprite,n.x-99,n.y-153,198,198);
        c.restore();arc(c,n,65,"#dfb3ff",4);
        break;
      }
      case "akhru":{
        const color=t.nodes[0]===n?gold:"#b99f88";
        arc(c,n,79,color,5,0,tau,"#1d1329b9");
        text(c,String(n.number),n.x,n.y,45,color,"center",true);
        break;
      }
      case "mourningWing":
      case "rimehide":{
        const ice=k==="rimehide",r=ice?141:125,color=ice?"#99eaff":mint;
        arc(c,n,r,color,5,0,tau,ice?"#186eac54":"#00463373");
        arc(c,n,r+9,ice?red:gold,8,-1.57,-1.57+tau*Math.min(1,t.age/(ice?2.35:3.1)));
        if(ice)for(let i=0;i<12;i++){
          const a=i*tau/12,x=n.x+Math.cos(a)*r,y=n.y+Math.sin(a)*r;
          ray(c,{x,y},{x:x+Math.cos(a)*16,y:y-39},color,10);
        }
        break;
      }
      default:{
        const color=k==="briarhart"?mint:k==="blighttail"?"#ccff64":gold;
        if(k==="briarhart")ray(c,n,q,"#72ffad8c",6);
        rune(c,n,color,k);
      }
    }
  }
}

export function drawHunt(ctx,g,h){
  const cam=g.camera;
  ctx.save();ctx.scale(cam.zoom,cam.zoom);ctx.translate(-cam.position.x,-cam.position.y);
  for(const e of h.specialists){
    const p=e.position;
    if(e.isDead||p.x<cam.position.x-128||p.y<cam.position.y-128||
        p.x>cam.position.x+cam.viewWidth+128||p.y>cam.position.y+cam.viewHeight+128)continue;
    if(e.shield!=null){
      const r=e.radius+19;
      arc(ctx,p,r,"#191625c9",13,e.shield-1.16,e.shield+1.16);
      arc(ctx,p,r,e.block>0?"#fff":gold,7,e.shield-1.16,e.shield+1.16);
    }else if(e.role==="healer"){
      const y=p.y-e.renderSize*.79;
      ctx.fillStyle="#122f2c";ctx.fillRect(p.x-15,y-15,30,30);
      ctx.fillStyle=mint;ctx.fillRect(p.x-10,y-3,20,6);ctx.fillRect(p.x-3,y-10,6,20);
    }else if(e.flank)arc(ctx,p,e.radius+8,red,4);
    else if(e.roleState.pendingShot){
      const d=e.roleState.pendingShot.direction;
      ray(ctx,p,{x:p.x+420*d.x,y:p.y+420*d.y},"#ffc693ad",3);
    }
  }
  if(h.trial&&!h.trial.boss.isDead){
    trialArt(ctx,h.trial);
    drawWave(ctx,h.trial.wave.current);
  }
  const c=h.camp;
  if(c?.time>=2.55){
    arc(ctx,c,106,"#2a0a14",11,0,tau,"#d6382d54");
    arc(ctx,c,106,red,5);
    arc(ctx,c,106,"#fff1c6",7,-1.57,-1.57+tau*Math.max(0,1-(c.next-c.time)/(c.hits?1.9:1.45)));
    for(let i=0;i<8;i++){
      const a=tau*i/8;
      ray(ctx,{x:c.x+Math.cos(a)*116,y:c.y+Math.sin(a)*116},
        {x:c.x+Math.cos(a)*133,y:c.y+Math.sin(a)*133},red,7);
    }
  }
  ctx.restore();
}
export function drawHuntHud(ctx,g,h){
  const boss=h.trial&&!h.trial.boss.isDead;
  const move=h.camp?.time>=2.55&&!(boss&&h.trial.wave.current);
  if(!move&&!boss)return;
  const msg=move?"Move out of the red ring":h.trial.hint();
  const color=move?"#ffab89":h.trial.exposed?mint:gold;
  const w=move?473:730;
  const y=move&&!boss ? 678 : 155;
  ctx.save();
  frame(ctx,rect(960-w/2,y,w,59),"#160e1cf0",color,12);
  text(ctx,msg,960,y+30,31,color,"center",true,w-37);
  if(!move&&boss){
    const t=h.trial,p=g.player.position;
    const target=t.kind==="caldera"&&t.center&&Math.hypot(t.center.x-p.x,t.center.y-p.y)>t.radius
      ? t.center : t.kind==="mourningWing"||t.kind==="akhru" ? t.nodes[0] : null;
    if(target){
      ctx.translate(960+w/2+28,y+30);
      ctx.rotate(Math.atan2(target.y-p.y,target.x-p.x));
      ctx.beginPath();ctx.moveTo(18,0);ctx.lineTo(-13,-15);ctx.lineTo(-6,0);ctx.lineTo(-13,15);ctx.closePath();
      ctx.strokeStyle="#211221";ctx.lineWidth=5;ctx.stroke();ctx.fillStyle=gold;ctx.fill();
    }
  }
  ctx.restore();
}
