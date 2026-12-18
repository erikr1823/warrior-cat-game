import { hurtPartner } from "./DuoLife.js";
import { courtyardPositionBlocked } from "./CourtyardNavigation.js";
import { hurtPlayer } from "./HazardSystem.js";
import { applyPlayerHeal } from "./BuildFamilyEffects.js";

const colors=["#ff795a","#77e6ff","#d0a4ff"];
const near=(a,b,r)=>(a.x-b.x)**2+(a.y-b.y)**2<=r*r;

function crosses(s,p,dx,dy,r){
  const x=s.x-p.x,y=s.y-p.y;
  if(Math.abs(x)>r+Math.abs(dx)||Math.abs(y)>r+Math.abs(dy))return false;
  const t=Math.min(1,Math.max(0,(x*dx+y*dy)/(dx*dx+dy*dy||1)));
  return (x-t*dx)**2+(y-t*dy)**2<=r*r;
}

// Crystals are hazards, never walls. A successful break always beats a pulse
// on the same frame. Boss patterns leave the approach along one axis clear.
export class RiftStones {
  active=[];
  next=5;
  explained=false;
  spawn(g,x,y,kind,owner=null,delay=0){
    if(this.active.length>=6||this.active.some(s=>near(s,{x,y},198))||
       courtyardPositionBlocked(x,y,42,g.worldMap.activeWorldId))return false;
    this.active.push({x,y,owner,kind,color:colors[kind],age:0,radius:kind===1?154:127,
      until:owner?delay+1.6:Infinity,period:delay+1.6,life:owner?9.5:18});
    return true;
  }
  arena(g,boss,heading,n,delay){
    const phase=boss.bossPhase;
    if(n%2&&phase<3)return;
    const p=g.player.position;
    const index=boss.guardian.index;
    // A flanking row for chargers, a closing fan for casters, a rotating
    // triangle for flyers. Lock positions on the tell, never chase a dodge.
    const layout=index%3;
    for(let i=0;i<phase;i++){
      let a=heading, r=264;
      if(layout===0){
        a+=Math.PI/2+Math.PI*((n/2|0)+i);
        if(i===2){a=heading;r=314;}
      }else if(layout===1){
        a+=(i-(phase-1)/2)*1.15;
        r=310-phase*27;
      }else{
        a+=n*.77+index*.39+i*Math.PI*2/phase;
      }
      for(const offset of [0,.38,-.38,.8,-.8,1.46,-1.46,Math.PI]){
        if(this.spawn(g,p.x+r*Math.cos(a+offset),p.y+r*Math.sin(a+offset),
          (index+n+i)%3,boss,delay+i*.39))break;
      }
    }
  }
  shatter(g,combat,s){
    const p=g.player.position;
    if(combat.relics.has("rift")){
      applyPlayerHeal(g,5);
      g.weaponSystem.hero.remaining=0;
    }
    const damage=41+g.player.level*2;
    combat.fx("finish",s,s.color,165,.43);
    combat.fx(s.kind===0?"ember":s.kind===1?"frost":"storm",s,s.color,246,.55);
    g.feedback.audio.play("shatter");
    if(s.kind===2)combat.chain(g,s,5,damage);
    else combat.burst(g,s,246,damage,s.kind?"blade":"ember",s.kind?"ice":null);
    if(near(p,s,150))g.awakening?.gain(g,5);
  }
  update(g,combat,dt,from,skill){
    const p=g.player.position;
    if((this.next-=dt)<=0){
      const angle=Math.random()*Math.PI*2;
      this.next=1;
      if(this.active.length<3){
        for(let i=0;i<5;i++){
          const a=angle+i*1.26;
          if(this.spawn(g,p.x+420*Math.cos(a),p.y+348*Math.sin(a),Math.floor(Math.random()*3))){
            this.next=combat.relics.has("rift")?6:12;
            break;
          }
        }
      }
    }
    for(let i=this.active.length-1;i>=0;i--){
      const s=this.active[i];
      s.age+=dt;
      if(s.age>=s.life||s.owner?.isDead||!near(p,s,1720)){
        this.active.splice(i,1);continue;
      }
      if(!this.explained){
        this.explained=true;
        combat.notice(g,s,"Dash to shatter",s.color);
      }
      if(s.age<.36)continue;
      if((from&&crosses(s,from,p.x-from.x,p.y-from.y,67))||(skill&&near(s,p,265))||
         g.projectiles.some(b=>b.alive&&crosses(s,b.position,-b.velocity.x*dt,-b.velocity.y*dt,35+b.radius))){
        this.active.splice(i,1);
        this.shatter(g,combat,s);
        continue;
      }
      if(s.until===Infinity&&near(s,p,188))s.until=s.period=1.35;
      if((s.until-=dt)>0)continue;
      const damage=s.owner?Math.ceil(s.owner.damage*.67):g.nightmare?12:8;
      if(near(s,p,s.radius))hurtPlayer(g,damage,s,"rift");
      if(g.expedition&&near(s,g.expedition.partner.position,s.radius))hurtPartner(g,damage);
      combat.fx("pulse",s,"#ff664e",s.radius,.39);
      if(s.kind===2){
        for(let j=0;j<6;j++){
          const a=j*Math.PI/3+s.age;
          g.hazardSystem.spawnProjectile(s.x,s.y,{x:Math.cos(a),y:Math.sin(a)},
            {speed:194,radius:11,color:s.color,damage:8,life:2.1});
        }
      }
      if(!s.owner)this.active.splice(i,1);
      else s.until=s.period=2.8;
      if(g.state==="gameOver")return;
    }
  }
}
