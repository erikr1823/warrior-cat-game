import { updateBossPhase } from "./BossPhaseSystem.js";

const turn = Math.PI*2;
const polar=(a,r)=>({x:Math.cos(a)*r,y:Math.sin(a)*r});

// Lock positions and angles at the start of each tell. Every attack leaves
// at least one open route and never relocates the target during the windup.
function prepare(boss,player,game,n) {
  const {x,y}=boss.position, p=player.position;
  const heading=Math.atan2(p.y-y,p.x-x);
  const phase=boss.bossPhase, extra=phase-1;
  const def=boss.guardian, color=def.color;
  const damage=Math.round(boss.damage*(1+extra*.09));
  const hazards=game.hazardSystem;
  const delay=1.09-extra*.1;
  const plan={delay,heading,shots:[],time:0,charge:0};
  const burst=(a,speed,wait=0,radius=12,px=x,py=y)=>{
    plan.shots.push({a,speed,wait,radius,x:px,y:py});
  };
  const seal=(dx,dy,radius,wait=0)=>{
    hazards.spawnExplosion(p.x+dx,p.y+dy,{radius,damage,color,warnTime:delay+wait,trail:true,guardian:def.id});
  };
  const fan=(angle,half,step,speed,wait=0)=>{
    for (let j=-half;j<=half;j++) burst(angle+j*step,speed,wait);
  };
  const line=(a,length,width)=>{
    hazards.spawnWarningLine(x,y,polar(a,1),length,delay,{color,width});
  };
  switch(def.id) {
    case "ironmane":
      line(heading,685,46);
      plan.charge=.53;
      if (extra) fan(heading,extra,.52,239);
      break;
    case "briarhart":
      // Staggered root walls close from both sides toward a fixed gap.
      for (let k=-2;k<=2;k++) {
        const a=heading+(n%2 ? .65 : -.65);
        const {x:dx,y:dy}=polar(a,k*143);
        seal(dx,dy,76,.13*Math.abs(k));
        if (extra && k!==0) seal(dx-200*Math.sin(a),dy+200*Math.cos(a),69,.52);
      }
      break;
    case "vesper":
      line(heading,590,8);
      for (let j=0;j<2+extra;j++) fan(heading+(j%2 ? .18 : -.18),3,.25,260+j*33,j*.36);
      break;
    case "akhru":
      seal(0,0,108);
      for(let k=0;k<4;k++){
        const a=heading+k*turn/4;
        const off=polar(a,247);
        seal(off.x,off.y,74,.46);
        if (extra) burst(a+.78,260,.37);
      }
      break;
    case "mourningWing":
      for(let k=-2-extra;k<=2+extra;k++){
        const a=heading+Math.PI/2;
        const offset=polar(a,k*92);
        if(k!==1)burst(heading,286,.11*Math.abs(k),16,x+offset.x,y+offset.y);
      }
      line(heading,730,12);
      break;
    case "caldera":
      for(let i=-2;i<=2+extra;i++){
        const offset=polar(heading,i*145);
        seal(offset.x,offset.y,96,(i+2)*.15);
      }
      if (extra) fan(heading+Math.PI,3,.68,195,.22);
      break;
    case "lexara":
      for(let j=0;j<2+extra;j++){
        for(let i=0;i<4;i++)burst(heading+i*turn/4+j*Math.PI/4,320,j*.36,16);
      }
      for(let k=0;k<4;k++)line(heading+k*turn/4,550,10);
      break;
    case "blighttail":
      for(let i=0;i<5+extra;i++){
        const off=polar(heading+i*2.4,55+i*52);
        seal(off.x,off.y,92,i*.26);
      }
      fan(heading,1,.51,216);
      break;
    case "rimehide":
      for(let i=1;i<9;i++){
        const off=polar(heading+i*turn/9,268);
        seal(off.x,off.y,83);
      }
      seal(0,0,155,.48);
      if(extra)fan(heading,extra,.45,220,.2);
      break;
    case "ossaryn":
      for(let j=0;j<8+2*extra;j++){
        for(let k=0;k<3;k++)burst(heading+k*turn/3+j*(n%2 ? .34 : -.34),215+extra*29,j*.14,14);
      }
      seal(0,0,110,.6);
      break;
  }
  game.combat?.stones.arena(game,boss,heading,n,delay);
  plan.shots.sort((a,b)=>a.wait-b.wait);
  plan.damage=damage;
  return plan;
}

export function guardianController() {
  let rest=1.2, plan=null, serial=0, recovery=0;
  return (boss,dt,player,game)=>{
    updateBossPhase(boss,game);
    const p=boss.position, target=player.position;
    const distance=Math.hypot(p.x-target.x,p.y-target.y);
    const v=boss.velocity;
    const speed=boss.speed*(1+.11*(boss.bossPhase-1));
    v.x=v.y=0;
    boss.charging=false;
    if(boss.trial?.stun>0){
      plan=null;
      boss.attackAnticipation=boss.windup=0;
      rest=.45;
      return true;
    }
    if (recovery>0) { recovery-=dt; return true; }
    if (!plan) {
      rest-=dt;
      const steer=Math.atan2(target.y-p.y,target.x-p.x);
      // Keep up with long straight runs without charging through the player.
      const pursuit=distance>680?Math.max(510,speed*2.6):distance>460?speed*1.65:speed;
      v.x=Math.cos(steer)*pursuit;
      v.y=Math.sin(steer)*pursuit;
      if (rest>0 || distance>565) return true;
      v.x=v.y=0;
      plan=prepare(boss,player,game,serial++);
      boss.trial?.aim(game,plan);
    }
    plan.time+=dt;
    if (plan.time<plan.delay) {
      boss.attackAnticipation=1-plan.time/plan.delay;
      boss.windup=boss.attackAnticipation;
      return true;
    }
    boss.attackAnticipation=boss.windup=0;
    const elapsed=plan.time-plan.delay;
    while(plan.shots.length && plan.shots[0].wait<=elapsed){
      const s=plan.shots.shift();
      game.hazardSystem.spawnProjectile(s.x,s.y,polar(s.a,1),{
        speed:s.speed,radius:s.radius,guardian:boss.guardian.id,color:boss.guardian.color,damage:plan.damage,life:4.2,
      });
    }
    if (elapsed<plan.charge) {
      boss.charging=true;
      v.x=Math.cos(plan.heading)*1290;
      v.y=Math.sin(plan.heading)*1290;
    } else if (!plan.shots.length) {
      plan=null;
      recovery=.46;
      rest=(2.45-.37*(boss.bossPhase-1))*(game.nightmare ? .58 : boss.trial ? .74 : 1);
    }
    return true;
  };
}
