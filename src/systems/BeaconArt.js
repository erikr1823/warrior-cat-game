import { captureRadius, route, asTime, limit, medal } from "./BeaconRun.js";
import { frame, text, rect } from "./DenHall.js";
import { drawObelisk } from "./KingdomView.js";

const tau=2*Math.PI;
const teal="#82ffed", amber="#ffcd75";
const panel=rect(649,850,622,81);

function ring(ctx,x,y,r,width,color,pct=1){
  ctx.beginPath();ctx.arc(x,y,r,-Math.PI/2,tau*pct-Math.PI/2);
  ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke();
}

// Draw under enemies and telegraphs. Captured beacons keep glowing briefly.
export function drawBeacons(ctx,game) {
  const run=game.beacon;
  if(!run || (run.result && game.survivalTime-run.result.at>4))return;
  const t=game.survivalTime;
  for(let i=0;i<route.length && i<=run.index;i++) {
    const point=route[i],lit=i<run.index;
    const {x,y}=game.camera.worldToScreen(point);
    if(x<-250 || y<-220 || x>2170 || y>1450)continue;
    if(!lit && run.result)continue;
    const r=captureRadius*game.camera.zoom;
    ctx.save();
    ctx.translate(x,y);
    const color=lit||run.inside?teal:amber;
    const wave=.5+.5*Math.sin(4*t);
    const wash=ctx.createRadialGradient(0,0,2,0,0,r+38);
    wash.addColorStop(0,color+"69");wash.addColorStop(.82,color+"29");wash.addColorStop(1,color+"00");
    ctx.fillStyle=wash;ctx.fillRect(-r-40,-r-40,r*2+80,r*2+80);
    if(!lit){
      ring(ctx,0,0,r,13,"#171325d9");
      ring(ctx,0,0,r,5,color+"d9");
      ring(ctx,0,0,r-15,3+2*wave,color+"b3");
      if(run.charge)ring(ctx,0,0,r,12,teal,run.charge/point.seconds);
      for(let j=0;j<12;j++){
        ctx.save();ctx.rotate(tau*j/12+.16*t);ctx.translate(0,r);ctx.rotate(Math.PI/4);
        ctx.fillStyle=color;ctx.fillRect(-5,-5,10,10);ctx.restore();
      }
    }
    const beam=ctx.createLinearGradient(0,-382,0,-60);
    beam.addColorStop(0,color+"00");beam.addColorStop(1,color+"9d");
    ctx.fillStyle=beam;ctx.fillRect(-6,-382,12,312);
    ctx.globalAlpha=run.inside && !lit ? .53 : 1;
    drawObelisk(ctx,0,8,145);
    ctx.globalAlpha=1;
    ctx.fillStyle=color;
    for(let k=0;k<14;k++){
      const p=(t*.46+k*.389)%1;
      ctx.globalAlpha=.92*Math.sin(p*Math.PI);
      ctx.fillRect(Math.sin(k*2.35+p)*62,-46-p*205,5,5);
    }
    ctx.restore();
  }
}

function pointer(ctx,game,point) {
  const {x,y}=game.camera.worldToScreen(game.player.position);
  const angle=Math.atan2(point.y-game.player.position.y,point.x-game.player.position.x);
  // Keep the tip clear of the hero when the objective is behind their head.
  const reach=144+Math.max(0,-Math.sin(angle))*64+Math.sin(game.survivalTime*6)*6;
  ctx.save();ctx.translate(x,y-40);ctx.rotate(angle);ctx.translate(reach,0);
  ctx.beginPath();ctx.moveTo(31,0);ctx.lineTo(-17,-24);ctx.lineTo(-7,0);ctx.lineTo(-17,24);ctx.closePath();
  ctx.lineWidth=8;ctx.lineJoin="round";ctx.strokeStyle="#24142a";ctx.stroke();
  ctx.fillStyle=teal;ctx.fill();
  ctx.restore();
}

export function drawBeaconHud(ctx,game) {
  const run=game.beacon;
  if(!run || game.state!=="playing")return;
  const result=run.result;
  if(result && game.survivalTime-result.at>5)return;
  ctx.save();
  if(!result && !run.inside)pointer(ctx,game,route[run.index]);
  frame(ctx,panel,"#0b101dee",result?.finish?amber:"#467877",15);
  if(result){
    const {finish,first,best,practice}=result;
    const headline=finish?medal(finish)+"   ·   "+asTime(finish)+(best?"   ·   New best":""):"Time up   ·   "+run.index+" of 3 lit";
    const detail=practice?"Practice run":!finish?"Patrol continues":run.target?
      (finish<run.target?"You beat your friend’s time!":finish===run.target?"A tie!":"Time to beat   ·   "+asTime(run.target)):
      first?"Firefly trail unlocked":"All beacons lit";
    text(ctx,headline,960,875,29,amber,"center",true,580);
    text(ctx,detail,960,911,24,teal);
  } else {
    const point=route[run.index];
    const left=limit/100-game.survivalTime;
    const label=run.inside?"Charging  "+Math.floor(run.charge/point.seconds*100)+"%":point.name;
    for(let i=0;i<3;i++) {
      ctx.save();ctx.translate(690+i*41,889);ctx.rotate(Math.PI/4);
      ctx.fillStyle=i<run.index?teal:i===run.index?amber:"#302330";
      ctx.fillRect(-10,-10,20,20);
      ctx.lineWidth=2;ctx.strokeStyle=i<=run.index?"#fff6da":"#997558";ctx.strokeRect(-10,-10,20,20);ctx.restore();
    }
    text(ctx,label,959,886,31,run.inside?teal:"#fff3df","center",true,305);
    text(ctx,left.toFixed(1)+" s",1186,886,34,left<7?"#ff8878":amber);
    ctx.fillStyle="#483248";ctx.fillRect(677,914,565,5);
    ctx.fillStyle=run.inside?teal:amber;ctx.fillRect(677,914,565*(run.inside?run.charge/point.seconds:left*100/limit),5);
  }
  ctx.restore();
}

// A fixed number of short-lived sparks painted behind the dash silhouette.
// No extra simulation entities and no change to movement or invulnerability.
export function drawFireflies(ctx,game){
  if(!game.saveData.beacons.trail || game.player.dashDuration<=0)return;
  const hero=game.player,dir=hero.dashDirection;
  const pos=game.camera.worldToScreen(hero.position);
  const t=game.survivalTime;
  ctx.save();ctx.translate(pos.x,pos.y-35);ctx.rotate(Math.atan2(dir.y,dir.x));
  for(let i=0;i<18;i++){
    const f=((t*3+i*.618)%1);
    const x=-28-f*148,y=Math.sin(i*8+t*19)*(16+24*f);
    ctx.globalAlpha=1-f;ctx.fillStyle=i%2?teal:amber;
    ctx.fillRect(x-6,y-2,12,4);ctx.fillRect(x-2,y-6,4,12);
  }
  ctx.restore();
}
