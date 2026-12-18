import { CrownWave } from "./CrownWave.js";
import { hurtPlayer } from "./HazardSystem.js";
import { courtyardPositionBlocked } from "./CourtyardNavigation.js";

const hints={
  ironmane:"Bait a charge into a golden pillar",
  briarhart:"Shoot or dash through the healing roots",
  vesper:"Dash through the gold ring to clear copies",
  akhru:"Cross the numbered seals in order",
  mourningWing:"Shelter in the eye of the flock",
  caldera:"Stay inside the shrinking lava ring",
  lexara:"Dash through the sweeping beam",
  blighttail:"Purge spore pods before they burst",
  rimehide:"Dash out of the ice prison before it freezes"
};
const tau=Math.PI*2;
const offset=(p,a,r)=>({x:p.x+r*Math.cos(a),y:p.y+r*Math.sin(a)});
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function crossed(s,a,b,r){
  return a&&intersects(s,a,b.x-a.x,b.y-a.y,r);
}
function intersects(s,a,dx,dy,r){
  const t=Math.max(0,Math.min(1,((s.x-a.x)*dx+(s.y-a.y)*dy)/(dx*dx+dy*dy||1)));
  return (a.x+t*dx-s.x)**2+(a.y+t*dy-s.y)**2<=r*r;
}

// One encounter owns all its props. They never enter the enemy pool or grant
// loot. Breaking a ward opens a damage window, but every build can chip it down.
export class GuardianTrial {
  wave=new CrownWave();
  nodes=[];
  age=0;
  phase=0;
  stun=0;
  exposed=0;
  cooldown=0;
  serial=0;
  constructor(boss){this.boss=boss;}
  get kind(){
    const id=this.boss.guardian.id;
    return id==="ossaryn"?["briarhart","vesper","caldera"][this.boss.bossPhase-1]:id;
  }
  hint(){
    if(this.drill&&!this.wave.current)return this.near?"Get ready to dash through red":"Move closer to the guardian";
    if(this.wave.current)return "Dash through red or take the gold gap";
    if(this.exposed>0)return "Exposed   ·   Strike now";
    if(this.kind==="ironmane"&&this.boss.windup)return "Sidestep the charge";
    if(this.kind==="rimehide"&&this.cooldown>0)return "Keep moving off the ice";
    if(this.cooldown>0)return "Ward down   ·   Press the attack";
    return hints[this.kind];
  }
  adjust(amount){
    let ratio=.86;
    if(this.exposed>0)ratio=1.45;
    else if(this.kind==="ironmane")ratio=.58;
    else if(this.nodes.length&&["briarhart","vesper","akhru","blighttail","rimehide"].includes(this.kind))ratio=.48;
    return Math.max(1,Math.round(amount*ratio));
  }
  breakWard(g){
    this.nodes.length=0;
    this.exposed=4.2;
    this.cooldown=this.kind==="ironmane"?4.2:8;
    if(this.kind==="ironmane")this.stun=1.95;
    g.combat.fx("finish",this.boss.position,"#ffe594",210,.6);
    g.feedback.audio.play("shatter");
  }
  place(g,center,a,r){
    for(const off of [0,.48,-.48,1.1,-1.1,2,-2,Math.PI]){
      const p=offset(center,a+off,r);
      if(!courtyardPositionBlocked(p.x,p.y,36,g.worldMap.activeWorldId)&&
        this.nodes.every(s=>distance(s,p)>98))return p;
    }
    return {...center};
  }
  aim(g,plan){
    if(this.kind!=="ironmane"||this.exposed>0)return;
    const b=this.boss.position;
    // The first pillar sits just past the locked target to teach the dodge.
    if(!this.nodes.length||this.nodes.every(n=>distance(n,b)>760)){
      const angle=plan.heading+(this.taught ? .52 : 0);
      this.nodes=[offset(b,angle,Math.min(595,distance(b,g.player.position)+96))];
      this.taught=true;
      for(const side of [-1,1])this.nodes.push(offset(b,plan.heading+side*.97,370));
    }
  }
  start(g){
    const p=g.player.position,k=this.kind;
    this.age=0;
    this.serial++;
    if(k!=="ironmane")this.nodes.length=0;
    this.center={...p};
    this.angle=Math.atan2(p.y-this.boss.position.y,p.x-this.boss.position.x);
    this.pulse=1.5;
    if(k==="ironmane")return;
    if(k==="caldera"){this.radius=510;return;}
    if(k==="lexara")return;
    if(k==="rimehide"){this.nodes.push({...p});return;}
    if(k==="mourningWing"){this.nodes.push(this.place(g,p,this.angle+.65,211));return;}
    const count=k==="vesper"?2:k==="akhru"?3:this.phase===3?3:2;
    for(let i=0;i<count;i++){
      const a=this.angle+this.serial*.64+i*tau/count;
      this.nodes.push({...this.place(g,p,a,k==="vesper"?340:222),number:i+1});
    }
  }
  update(g,dt,from,skill){
    const b=this.boss,q=b.position,p=g.player.position,k=this.kind;
    this.stun=Math.max(0,this.stun-dt);
    this.exposed=Math.max(0,this.exposed-dt);
    if(this.phase!==b.bossPhase){
      this.phase=b.bossPhase;
      // Keep the same pillars and shrinking arena across phase changes.
      if(b.guardian.id!=="ironmane"&&b.guardian.id!=="caldera"){
        this.nodes.length=0;
        this.center=null;
        if(b.guardian.id==="ossaryn")this.exposed=0;
        this.cooldown=this.exposed;
      }
    }
    if(g.rematch?.drill){
      this.drill=true;
      this.near=distance(q,p)<=650;
      this.wave.remaining=Math.min(2.3,this.wave.remaining);
      this.wave.update(g,this,dt,from);
      return;
    }
    this.wave.update(g,this,dt,from);
    if(g.player.downed||g.player.isDead)return;
    if(this.cooldown>0){
      this.cooldown=Math.max(0,this.cooldown-dt);
      if(!this.cooldown)this.center=null;
      return;
    }
    if(!this.center){
      if(distance(q,p)>670)return;
      this.start(g);
    }
    this.age+=dt;
    this.pulse-=dt;
    const hit=(source,factor=1)=>hurtPlayer(g,Math.ceil(b.damage*factor),source,"trial");
    if(k==="ironmane"){
      if(b.charging&&this.nodes.some(n=>distance(n,q)<92))this.breakWard(g);
      return;
    }
    if(k==="caldera"){
      this.radius=Math.max(195,this.radius-dt*(13+3*this.phase));
      if(this.pulse<=0&&distance(p,this.center)>this.radius){
        hit(this.center,1.2);this.pulse=1.22;
      }
      return;
    }
    if(k==="lexara"){
      const a=this.angle+Math.max(0,this.age-1.36)*1.24;
      this.beam=offset(q,a,835);
      if(this.age>1.36&&crossed(p,q,this.beam,41)){
        if(from){this.breakWard(g);return;}
        if(this.pulse<=0){this.pulse=1;hit(q);}
      }
      return;
    }
    if(!this.nodes.length)return;
    if(k==="rimehide"){
      const ice=this.nodes[0];
      if(from&&distance(from,ice)<=141&&distance(p,ice)>141)this.breakWard(g);
      else if(this.age>=2.35){
        const frozen=distance(ice,p)<=141;
        this.cooldown=5;this.nodes.length=0;
        if(frozen)hit(ice,1.65);
      }
      return;
    }
    if(k==="mourningWing"){
      if(this.age>=3.1){
        const eye=this.nodes[0];
        if(distance(p,eye)<125)this.breakWard(g);
        else {this.cooldown=4;this.nodes.length=0;hit(eye,1.35);}
      }
      return;
    }
    if(k==="akhru"){
      if(distance(this.nodes[0],p)<79||crossed(this.nodes[0],from,p,79)){
        g.combat.fx("finish",this.nodes.shift(),"#ffda91",135);
        if(!this.nodes.length)this.breakWard(g);
      }else if(this.age>=7.5){
        this.nodes.length=0;this.cooldown=3;
        g.hazardSystem.spawnExplosion(p.x,p.y,{radius:190,damage:b.damage,warnTime:1.28,color:b.guardian.color});
      }
      return;
    }
    if(k==="vesper"){
      if(crossed(q,from,p,96)){this.breakWard(g);return;}
      if(this.pulse<=0){
        this.pulse=.76;
        for(const n of this.nodes){
          const a=this.age*1.36+n.number*Math.PI;
          for(let i=0;i<3;i++){
            const t=a+i*tau/3;
            g.hazardSystem.spawnProjectile(n.x,n.y,{x:Math.cos(t),y:Math.sin(t)},
              {speed:225,damage:Math.ceil(b.damage*.7),radius:11,color:"#dcafff",guardian:"vesper",life:3.3});
          }
        }
      }
      if(this.age>9){this.cooldown=3;this.nodes.length=0;}
      return;
    }
    // Healing roots and volatile pods share the same shatter controls as rifts.
    for(let i=this.nodes.length-1;i>=0;i--){
      const n=this.nodes[i];
      if(crossed(n,from,p,78)||(skill&&distance(n,p)<275)||g.projectiles.some(shot=>
        shot.alive&&intersects(n,shot.position,-shot.velocity.x*dt,-shot.velocity.y*dt,44+shot.radius))){
        this.nodes.splice(i,1);
        g.combat.fx("finish",n,"#96ffb1",142);
      }
    }
    if(!this.nodes.length){this.breakWard(g);return;}
    if(k==="briarhart"&&this.pulse<=0&&this.age<7){
      this.pulse=1.5;
      b.health=Math.min(b.maxHealth,b.health+Math.ceil(b.maxHealth*.014*this.nodes.length));
      g.combat.fx("pulse",q,"#aaff91",138,.4);
    }
    if(this.age>=(k==="blighttail"?4:7)){
      if(k==="blighttail")for(const n of this.nodes){
        g.hazardSystem.spawnExplosion(n.x,n.y,{radius:212,warnTime:1.3,damage:b.damage,color:"#cefa64",trail:true});
      }
      this.nodes.length=0;this.cooldown=4;
    }
  }
}
