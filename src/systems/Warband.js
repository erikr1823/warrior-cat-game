import { Enemy } from "../entities/Enemy.js";
import { GameConfig } from "../config/GameConfig.js";
import { applyEnemyRole } from "./EnemyRoleBehaviors.js";
import { courtyardPositionBlocked } from "./CourtyardNavigation.js";

const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const unit=(a,b)=>{
  const d=distance(a,b)||1;
  return {x:(b.x-a.x)/d,y:(b.y-a.y)/d};
};
const types={
  guard:["tank",1.12], bow:["archer",1.18], knife:["chaser",1.25],
  captain:["tank",3.6], magus:["summoner",2.1]
};

function follow(e,dt,player){
  const s=e.order,v=e.velocity;
  if(s.attack){
    const speed=s.attack.phase==="dash"?920:0;
    v.x=s.attack.dir.x*speed;v.y=s.attack.dir.y*speed;
    return true;
  }
  const q=s.goal??player.position;
  const d=unit(e.position,q),gap=distance(e.position,q);
  const pace=e.speed*(s.job==="knife"?2.15:s.job==="guard"?1.8:1.4);
  const speed=Math.min(pace,Math.max(0,(gap-9)*4));
  v.x=d.x*speed;v.y=d.y*speed;
  return true;
}

// One small unit plans together. Only its members do formation work.
export class Warband {
  troops=[];
  graves=[];
  volley=2.4;
  raise=3.5;
  constructor(g,center,kind){
    const dead=kind==="grave"||kind==="keep";
    const squad=["captain","guard","guard","bow","bow"];
    if(dead)squad.push("magus");
    if(kind!=="village"||g.nightmare)squad.push("knife","knife");
    const p=g.player.position,angle=Math.atan2(center.y-p.y,center.x-p.x);
    this.axis=angle+Math.PI;
    const start=Math.max(373,distance(center,p));
    this.anchor={x:p.x+Math.cos(angle)*start,y:p.y+Math.sin(angle)*start};
    for(const [i,job] of squad.entries()){
      const side=i%2?1:-1;
      const a=angle+side*(job==="knife"?1.52:i===0?0:i<=2?.38:.68);
      const r=Math.max(364,Math.min(630,distance(center,p)))+(i===0?110:job==="bow"?145:0);
      const pos={x:p.x+Math.cos(a)*r,y:p.y+Math.sin(a)*r};
      const e=this.recruit(g,job,side,pos);
      if(i===0)this.leader=e;
    }
  }
  recruit(g,job,side,pos,ghost=false){
    if(g.enemies.length>=GameConfig.spawn.maxEnemies)return;
    const p=g.player.position,sp=g.spawner.waveDirector,world=g.worldMap.activeWorldId;
    let q=pos;
    for(let j=0;j<32;j++){
      if(distance(p,q)>210&&!courtyardPositionBlocked(q.x,q.y,52,world))break;
      const r=68+15*j;
      q={x:pos.x+Math.cos(j*2.4)*r,y:pos.y+Math.sin(j*2.4)*r};
    }
    if(distance(p,q)<205||courtyardPositionBlocked(q.x,q.y,42,world))return;
    const [role,hp]=types[job];
    const e=new Enemy(q.x,q.y,"slime",{
      worldId:world,healthMultiplier:hp*sp.getHealthMultiplier(g.survivalTime,g.bossDefeatedCount)*
        (g.nightmare?1.48:1)*(g.expedition?1.18:1)*(ghost ? .54 : 1),
      speedMultiplier:sp.getSpeedMultiplier(g.survivalTime)*(g.nightmare?1.17:1)
    });
    applyEnemyRole(e,role,{floor:sp.waveAt(g.biomeTime).id});
    e.damage=Math.ceil(e.damage*(g.nightmare?1.55:1.14));
    e.order={job,side,ghost,stagger:0,cool:side>0?1.6:2.4};
    e.controller=follow;
    if(job==="captain"){
      e.renderSize*=1.28;
      e.name=this.kind==="keep"?"The Ash Castellan":"Banner captain";
    }
    if(job==="guard"){
      e.shield=this.axis;
      g.combat.hunt.specialists.add(e);
    }
    if(ghost)e.worldId="boneCrypt";
    g.enemies.push(e);
    this.troops.push(e);
    return e;
  }
  fallen(g,e){
    if(!this.troops.includes(e))return;
    if(e.order.job==="magus")this.channel=this.ritual=null;
    const s=e.order;
    if(e===this.leader){
      for(const ally of this.troops){
        ally.order.attack=null;
        ally.order.stagger=1.3;
        ally.order.cover=null;
        if(ally.order.job==="guard"){
          ally.shield=null;
          g.combat.hunt.specialists.delete(ally);
        }
      }
      g.combat.notice(g,e.position,"Ranks broken","#ffde89");
    }
    if(!s.ghost&&["guard","bow","knife"].includes(s.job)){
      this.graves.push({point:{...e.position},job:s.job,side:s.side});
    }
  }
  warn(g,e,dir,duration,kind){
    e.order.attack={phase:"tell",dir,time:duration,kind};
    const dash=kind==="knife";
    g.hazardSystem.spawnWarningLine(e.position.x,e.position.y,dir,dash?378:740,duration,
      {color:dash?"#ff5c78":"#ffba6c",width:dash?22:10});
  }
  stepAttack(g,e,dt){
    const a=e.order.attack;
    if(!a||(a.time-=dt)>0)return;
    if(a.phase==="tell"){
      if(a.kind==="knife"){a.phase="dash";a.time=.41;return;}
      g.hazardSystem.spawnProjectile(e.position.x,e.position.y,a.dir,{
        damage:g.nightmare?16:10,radius:11,speed:440,color:"#ffbc68",life:1.75
      });
    }
    e.order.attack=null;
  }
  update(g,dt){
    const p=g.player.position;
    if(this.troops.some(e=>e.isDead))this.troops=this.troops.filter(e=>!e.isDead);
    if(!this.troops.length)return;
    const lead=this.leader;
    const intact=lead&&!lead.isDead;
    const speed=dt*(intact?1.15:.64);
    const a=Math.atan2(p.y-this.anchor.y,p.x-this.anchor.x)-this.axis;
    this.axis+=Math.min(speed,Math.max(-speed,Math.atan2(Math.sin(a),Math.cos(a))));
    const dx=Math.cos(this.axis),dy=Math.sin(this.axis);
    const center=this.anchor;
    const d=distance(p,center),step=Math.min(dt*116,Math.max(0,d-312));
    center.x+=dx*step;center.y+=dy*step;
    const slot=(front,side)=>({x:center.x+dx*front-dy*side,y:center.y+dy*front+dx*side});
    const fire=(this.volley-=dt)<=0;
    if(fire)this.volley=intact?(g.nightmare?2.65:3.35):4.6;
    this.raise-=dt;
    this.channel=null;
    for(const e of this.troops){
      const s=e.order,job=s.job,q=e.position,range=distance(p,q);
      this.stepAttack(g,e,dt);
      if(s.stagger>0){s.stagger-=dt;s.goal=q;continue;}
      s.goal=null;
      if(job==="captain"){
        s.goal=slot(0,0);
        if(fire&&range<680)g.hazardSystem.spawnExplosion(p.x,p.y,{radius:95,warnTime:1.07,damage:16,color:"#ff6650"});
      }
      if(job==="guard"&&intact)s.goal=slot(130,s.side*65);
      if(job==="bow"){
        const guard=this.troops.find(m=>m.order.job==="guard"&&m.order.side===s.side);
        s.cover=intact&&guard&&distance(q,guard.position)<305?guard:null;
        s.goal=intact?slot(-75,s.side*89):range<260?{x:2*q.x-p.x,y:2*q.y-p.y}:range<495?q:p;
        if(fire&&range<727)this.warn(g,e,unit(q,p),.86,"bow");
      }
      if(job==="knife"&&!s.attack){
        const u=unit(q,p),swing=s.side*Math.min(242,range*.86);
        s.goal={x:p.x-u.y*swing,y:p.y+u.x*swing};
        s.cool-=dt;
        if(s.cool<0&&range<357){
          this.warn(g,e,unit(q,p),.72,"knife");
          s.cool=4;
        }
      }
      if(job==="magus"){
        s.goal=slot(-184,0);
        if(!this.ritual&&this.raise<=0&&this.graves.length){
          const grave=this.graves.shift();
          this.ritual={...grave,time:1.65};
        }
        if(this.ritual){
          const r=this.ritual;
          this.channel={magus:e,point:r.point};
          s.goal=q;
          if((r.time-=dt)<=0){
            this.recruit(g,r.job,r.side,r.point,true);
            g.combat.fx("pulse",r.point,"#82ffd1",94,.38);
            this.raise=5;this.ritual=this.channel=null;
          }
        }
      }
    }
  }
  retire(){
    for(const e of this.troops){e.isDead=true;e.deathLinger=0;}
    this.troops.length=0;
  }
}
