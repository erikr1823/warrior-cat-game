import { hurtPlayer, rewardDash } from "./HazardSystem.js";

const tau=2*Math.PI;
const distance=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y);
const bearing=(p,q)=>Math.atan2(q.y-p.y,q.x-p.x);

// The origin and the escape lane lock at the start of the tell. Keep this
// separate from ground hazards so a crowded arena cannot eat a warning.
export class CrownWave {
  phase=1;
  remaining=0;
  count=0;
  update(g,t,dt,from){
    const b=t.boss,p=g.player.position,phase=b.bossPhase||1;
    if(phase<2||b.isDead||g.player.isDead||g.player.downed)return;
    if(phase>this.phase){
      this.phase=phase;
      this.remaining=Math.min(this.remaining||Infinity,.8);
    }
    const w=this.current;
    if(!w){
      this.remaining-=dt;
      if(this.remaining>0||t.exposed>0||t.stun>0||b.charging||b.windup>0||
          g.entrance||distance(b.position,p)>650)return;
      const hard=g.nightmare||phase===3;
      const a=bearing(b.position,p)+(++this.count%2===1?1:-1)*(hard?.8:.67);
      const warning=hard?1.12:1.32;
      this.current={...b.position,a,width:hard?.39:.5,warning,left:warning,
        r:0,speed:hard?457:394,kind:"crownWave",prev:distance(p,b.position)};
      return;
    }
    w.left-=dt;
    if(w.left>0){w.prev=distance(p,w);return;}
    const d=distance(p,w);
    const last=w.r;
    w.r+=Math.min(dt,-w.left)*w.speed;
    // Swept crossing keeps a fast dash from skipping the rim on a slow frame.
    if(w.prev>=last-12 && d<=w.r+12){
      const angle=bearing(w,p)-w.a;
      const safe=Math.cos(angle)>=Math.cos(w.width);
      this.current=null;
      this.remaining=(g.nightmare?8.2:10.3)-(phase===3?1.4:0);
      if(safe){
        g.combat.fx("finish",p,"#9fffd4",66,.32);
      }else if(from||g.player.dashDuration>0){
        // Player.update may already have consumed the final dash frame.
        rewardDash(g,w,!!from);
        t.exposed=Math.max(t.exposed,2.8);
        t.stun=Math.max(t.stun,1.15);
        g.combat.reversals++;
        const origin=b.position;
        g.combat.fx("arc",p,"#ffe69a",distance(p,origin),.39,bearing(p,origin));
        g.combat.fx("finish",origin,"#ffe69a",186,.53);
        g.combat.notice(g,origin,"Crown broken!","#ffe292");
        g.feedback.audio.play("shatter");
      }else hurtPlayer(g,Math.ceil(b.damage*(g.nightmare?1.12:.94)),w);
      return;
    }
    w.prev=d;
    if(w.r>=930){this.current=null;this.remaining=8;}
  }
}

// The thin gold guide stays on the ground. Only the moving red rim crosses
// sprites, so a wave stays readable even behind elites.
export function drawWave(ctx,w,front=false){
  if(!w)return;
  const waiting=w.left>0,r=waiting?61:w.r;
  if(front&&waiting)return;
  ctx.save();
  ctx.translate(w.x,w.y);ctx.rotate(w.a);
  const inner=w.width;
  const arc=(radius,from,to,color,width)=>{
    if(radius<2)return;
    ctx.strokeStyle=color;ctx.lineWidth=width;
    ctx.beginPath();ctx.arc(0,0,radius,from,to);ctx.stroke();
  };
  if(!front){
    const extent=Math.max(r+130,640);
    ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,extent,-inner,inner);ctx.closePath();
    ctx.fillStyle="#ffe6961f";ctx.fill();
    ctx.setLineDash([18,10]);
    for(const sign of [-1,1]){
      ctx.save();ctx.rotate(sign*inner);
      ctx.strokeStyle="#ffe08cb5";ctx.lineWidth=4;ctx.beginPath();
      ctx.moveTo(r,0);ctx.lineTo(extent,0);ctx.stroke();ctx.restore();
    }
    ctx.setLineDash([]);
    for(const x of [r+35,r+61]){
      ctx.strokeStyle="#ffedaf";ctx.lineWidth=6;
      ctx.beginPath();ctx.moveTo(x,-15);ctx.lineTo(x+14,0);ctx.lineTo(x,15);ctx.stroke();
    }
    if(waiting){
      const k=w.left/w.warning;
      arc(61,inner,tau-inner,"#3c0c19",13);
      arc(61,inner,inner+(1-k)*(tau-2*inner),"#ff7751",9);
      arc(61+119*k,inner,tau-inner,"#ffae78",4);
    }else{
      for(let i=0;i<4;i++)arc(r-8*i,inner,tau-inner,"#ff493447",11);
      arc(r,-inner,inner,"#ffeaa4",3);
    }
  }else{
    arc(r,inner,tau-inner,"#481326be",13);
    arc(r,inner,tau-inner,"#ff5d4c",8);
    arc(r+2,inner,tau-inner,"#fff5b6",2.5);
    ctx.fillStyle="#ffb572";
    for(let a=inner+.08;a<tau-inner;a+=.26){
      ctx.save();ctx.rotate(a);ctx.translate(r,0);
      ctx.beginPath();ctx.moveTo(16,0);ctx.lineTo(-4,6);ctx.lineTo(-4,-6);ctx.fill();ctx.restore();
    }
  }
  ctx.restore();
}
