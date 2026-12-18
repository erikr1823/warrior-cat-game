import { LivingGround } from "./LivingGround.js";
import { Adventure } from "./Adventure.js";
import { Spellcraft } from "./Spellcraft.js";
import { Crossroads } from "./Crossroads.js";
import { LegendaryForms } from "./LegendaryForms.js";
import { Hunt } from "./Hunt.js";
import { rewardDash } from "./HazardSystem.js";
import { directionBetween } from "../core/MathUtils.js";
import { styles, elements, reactions, shuffledRelics, dashBranches, relicLevels } from "../config/CombatPaths.js";
import { FloatingLabel } from "../entities/FloatingLabel.js";
import { damageEnemy } from "./EnemyDamage.js";
import { applySlow } from "./BuildEvolutionSystem.js";
import { RiftStones } from "./RiftStones.js";
import { drawCombat, drawNotes } from "./CombatArt.js";

const distance2=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2;
const angle=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);
const elite=e=>e.isBoss||e.isElite||e.isEliteModified;
const gold="#ffda84";

// A last-moment sidestep should count even when it clears the entire hitbox.
// Test the stationary player's hitbox against the next 120ms of hostile motion.
function incoming(p,origin,vx,vy,radius,life){
  const x=p.position.x-origin.x,y=p.position.y-origin.y;
  const dot=x*vx+y*vy;
  if(dot<=0||life<=0)return false;
  const t=Math.min(.12,life,dot/(vx*vx+vy*vy));
  return (x-t*vx)**2+(y-t*vy)**2<=(p.radius+radius)**2;
}

function imminent(g,p){
  for(const h of g.hazardSystem.hazards){
    if(!h.exploded&&h.damage>0&&h.warnTime<=.12&&distance2(p.position,h)<=(p.radius+h.radius)**2)return true;
  }
  for(const b of g.hazardSystem.projectiles){
    if(incoming(p,b,b.vx,b.vy,b.radius,b.life))return true;
  }
  for(const e of g.enemies){
    if(!e.isDead&&e.roleState?.bursting>0&&incoming(p,e.position,e.velocity.x,e.velocity.y,e.radius,e.roleState.bursting))return true;
  }
  return false;
}

export class Combat {
  ground=new LivingGround();
  stones=new RiftStones();
  deck=shuffledRelics();
  relics=new Map();
  marks=new WeakMap();
  effects=[];
  pending=[];
  scratch=[];
  dashes=0;
  reversals=0;
  perfects=0;
  combos=0;
  kills=0;
  clock=0;
  nextCombo=0;
  nextScript=0;
  nextLabel=0;
  nextCast=0;
  nextFinish=0;
  constructor(g){
    this.hunt=new Hunt();
    this.legend=new LegendaryForms();
    this.craft=new Spellcraft();
    this.adventure=new Adventure();
    if(!g.expedition&&!g.campaign)this.roads=new Crossroads();
    this.starter=g.weaponSystem.weapons.keys().next().value;
    this.style=styles[this.starter];
    this.world=g.worldMap.activeWorldId;
  }

  weapon(g){
    for(const w of g.weaponSystem.weapons.values()){
      if((w.evolvesFrom??w.id)===this.starter)return w;
    }
  }
  offer(g){
    const n=this.relics.size;
    if(n>=relicLevels.length||g.player.level<relicLevels[n])return null;
    return this.deck.slice(3*n,3*n+3);
  }
  take(g,item){
    if(!this.offer(g)?.some(r=>r.id===item.id))return;
    this.relics.set(item.id,item);
    g.feedback.audio.play("evolution");
    this.notice(g,g.player.position,item.name,item.tint);
  }
  hint(g,c){
    if(c.type==="specialize"&&c.weaponId===this.starter)return dashBranches[c.branch];
    const recipe=this.legend.hint(g,c);
    if(recipe)return recipe;
    if(c.type!=="newWeapon")return;
    const other=styles[c.weaponId];
    if(!other)return;
    const pair=reactions[elements[this.style.element]|elements[other.element]];
    return pair&&this.weapon(g)?.name+" + "+c.name+"   ·   "+pair.name;
  }
  notice(g,p,name,color){
    g.floatingLabels.push(new FloatingLabel(p.x,p.y-103,name,{life:.98,velocityY:-52,color}));
  }
  fx(kind,p,color,r,life=.36,a=0){
    if(this.effects.length>=24)this.effects.shift();
    this.effects.push({kind,x:p.x,y:p.y,color,r,life,age:0,a});
  }
  schedule(kind,p,delay,data={}){
    if(this.pending.length<24)this.pending.push({...data,kind,x:p.x,y:p.y,at:this.clock+delay});
  }
  cast(g,weapon,target){
    this.hunt.spend(g,weapon);
    if(!g.subBiomeSystem.stash)this.legend.cast(g,weapon,target);
    if(g.subBiomeSystem.stash||this.clock<this.nextCast)return;
    const id=weapon.evolvesFrom??weapon.id;
    const style=styles[id];
    if(!style)return;
    this.nextCast=this.clock+.16;
    const p=g.player.position,a=target?angle(p,target):0;
    const kind=style.element;
    this.pose={kind,a,color:style.color,age:0,life:kind==="ember"?.32:.22};
    this.fx(kind,{x:p.x,y:p.y-38},style.color,kind==="blade"?102:72,this.pose.life,a);
  }
  dash(g){
    const w=this.weapon(g);
    if(!w)return;
    const p=g.player,d=p.dashDirection;
    this.dashes++;
    this.sidestep=imminent(g,p);
    this.travel={x:p.position.x,y:p.position.y,a:Math.atan2(d.y,d.x),branch:w.branch,
      damage:Math.round((w.damage??w.projectileDamage)*.89+3+Math.min(16,g.player.level*.65))};
    this.fx("wake",p.position,this.style.color,p.dashSpeed*p.dashDuration,.33,this.travel.a);
    g.feedback.audio.play("weaponDash",{element:this.style.element});
  }

  // Only hurtPlayer can award this, once during the actual invulnerable dash.
  perfect(g,source){
    if(g.subBiomeSystem.stash)return;
    this.perfects++;
    g.awakening?.gain(g,8);
    const mirror=this.relics.has("mirror");
    g.player.dashCooldown=mirror?0:g.player.dashCooldown*.52;
    // Resolve after HazardSystem finishes compacting the shot array.
    if(mirror&&Number.isFinite(source?.vx))this.bolt(g,source,Math.atan2(-source.vy,-source.vx),source.damage*2+10,2);
    this.schedule("counter",g.player.position,0,{mirror});
    g.feedback.audio.play("riposte");
  }

  impact(g,e,impact){
    if(this.craft.spell&&(!g.subBiomeSystem.stash||g.subBiomeSystem.underground))this.craft.request("hit",e);
    const bit=elements[impact];
    if(!bit||this.resolving||g.subBiomeSystem.stash)return;
    let mark=this.marks.get(e);
    if(!mark){
      mark={bit:0,end:0,lock:0};
      this.marks.set(e,mark);
    }
    if(this.clock<mark.lock)return;
    let pair=mark.end>this.clock?mark.bit|bit:bit;
    if(pair===bit&&this.relics.has("moon")&&this.clock>=this.nextScript&&this.clock>=this.nextCombo){
      pair|=bit===2?8:2;
      this.nextScript=this.clock+1;
    }
    mark.bit=bit;
    mark.end=this.clock+1.75;
    if(!reactions[pair]||this.clock<this.nextCombo)return;
    mark.lock=this.clock+.85;
    mark.end=0;
    this.nextCombo=this.clock+.17;
    this.schedule("reaction",e.position,0,{pair,a:angle(g.player.position,e.position)});
  }
  kill(g,e,impact){
    if(g.subBiomeSystem.stash){
      if(g.subBiomeSystem.underground)this.craft.request("kill",e);
      return;
    }
    if(e.order)this.adventure.fallen(g,e);
    if(this.craft.spell)this.craft.request("kill",e);
    this.hunt.harvest(g);
    this.roads?.kill(g,e);
    if(e.guardian)this.legend.fall(g,e);
    if(++this.kills%12===0&&this.relics.has("reaper"))this.schedule("harvest",e.position,0);
    if(elite(e)||(elements[impact]&&this.clock>=this.nextFinish)){
      this.nextFinish=this.clock+.22;
      this.fx("finish",e.position,elite(e)?gold:this.style.color,elite(e)?155:74,.35,angle(g.player.position,e.position));
      if(elite(e))g.feedback.audio.play("finisher");
    }
  }

  // Use a separate grid buffer. Damage hooks may have other queries in progress.
  burst(g,p,r,amount,element,mode){
    const nearby=g.collisionSystem.enemyGrid.query(p,r+85,this.scratch);
    let hits=0;
    for(const e of nearby){
      if(e.isDead||distance2(e.position,p)>(r+e.radius)**2)continue;
      const dir=directionBetween(p,e.position);
      if(mode==="ice"&&!e.isBoss)applySlow(e,.94,1.3);
      if(mode==="push"&&!e.isBoss)e.applyKnockback(dir,525);
      damageEnemy(g,e,amount,dir,element);
      if(++hits>=24)break;
    }
  }

  chain(g,p,count,damage,hunt=false){
    const used=new Set();
    let from=p;
    for(let i=0;i<count;i++){
      let best=null,score=Infinity;
      const range=i===0?470:325;
      for(const e of g.collisionSystem.enemyGrid.query(from,range,this.scratch)){
        if(e.isDead||used.has(e))continue;
        const d=distance2(e.position,from);
        if(d>range*range)continue;
        const weight=d-(hunt&&elite(e)?range*range:0);
        if(weight<score){best=e;score=weight;}
      }
      if(!best)break;
      used.add(best);
      this.fx("arc",from,"#a7eeff",Math.sqrt(distance2(best.position,from)),.28,angle(from,best.position));
      damageEnemy(g,best,damage*(hunt&&elite(best)?2:1),directionBetween(from,best.position),"storm");
      from=best.position;
    }
  }

  clearShots(g,p,r,mirror){
    const shots=g.hazardSystem.projectiles;
    let write=0,reflected=0;
    for(const shot of shots){
      if(distance2(p,shot)>r*r){shots[write++]=shot;continue;}
      this.fx("finish",shot,"#abfff3",42,.23);
      if(mirror&&reflected++<12){
        this.bolt(g,shot,Math.atan2(-shot.vy,-shot.vx),shot.damage*2+10,2);
      }
    }
    shots.length=write;
  }
  bolt(g,p,a,damage,pierce){
    g.projectiles.push(g.projectilePool.acquire(p.x,p.y,{x:Math.cos(a),y:Math.sin(a)},
      {damage,speed:1190,radius:17,maxDistance:870,pierce,visualStyle:"sunbolt"}));
  }

  strike(g,p,{a,branch,damage},repeat=false){
    switch(this.starter){
      case "arcaneBolt":
        this.fx("dawn",p,this.style.color,135,.28,a);
        this.bolt(g,p,a,damage*(branch==="lance"?1.45:1),branch==="lance"?8:2);
        if(branch==="fan")for(const dir of [-1,1])this.bolt(g,p,a+dir*.34,damage*.72,1);
        break;
      case "orbitingBlade":{
        const radius=branch==="tide"?232:161;
        this.fx("blade",p,this.style.color,radius,.37,a);
        this.burst(g,p,radius,damage,"blade");
        if(branch==="guard")this.clearShots(g,p,183,false);
        break;
      }
      case "holyPulse":
        this.fx("ember",p,this.style.color,176,.45);
        this.burst(g,p,176,damage,"ember",branch==="ward"?"push":null);
        if(branch==="echo")this.schedule("bell",p,.46,{damage:damage*.75});
        if(branch==="ward"&&!repeat)g.player.invincibilityTime=Math.max(.45,g.player.invincibilityTime);
        break;
      case "lightningMark":
        this.fx("storm",p,this.style.color,105,.32);
        this.chain(g,p,branch==="fork"?4:2,damage,branch==="hunt");
        break;
    }
  }

  resolve(g,event){
    const p=event,base=14+Math.min(34,g.player.level*1.6);
    switch(event.kind){
      case "double":this.strike(g,p,event,true);return;
      case "bell":
        this.fx("ember",p,"#ffd193",183);
        this.burst(g,p,183,event.damage,"ember");return;
      case "counter":
        this.fx("blade",p,"#d6ffff",218,.42);
        this.clearShots(g,p,event.mirror?415:120,event.mirror);
        this.burst(g,p,218,base*1.4,this.style.element);return;
      case "harvest":
        for(const gem of g.xpGems)if(distance2(gem.position,p)<430**2)gem.isMagnetized=true;
        this.fx("ember",p,gold,198);
        this.burst(g,p,198,base,"ember");return;
      case "comet":
        this.fx("storm",p,"#debdff",175);
        this.burst(g,p,175,base,"storm");return;
    }
    // Damage from a reaction can't seed a new mark. Keep delayed burn and
    // lightning hits in this same section, outside the original damage stack.
    this.resolving=true;
    try{
      if(event.kind==="burn"){
        this.burst(g,p,137,base*.52,"ember");return;
      }
      if(event.kind==="star"){
        this.fx("storm",p,"#e3bdff",137);
        this.burst(g,p,137,base,"storm");return;
      }
      const {pair,a}=event,{name,color}=reactions[pair];
      this.combos++;
      if(this.clock>=this.nextLabel){
        this.nextLabel=this.clock+.94;
        this.notice(g,p,name,color);
        g.feedback.audio.play("reaction",{pair});
      }
      switch(pair){
        case 3:
          this.fx("cut",p,color,248,.32,a);
          for(const e of g.collisionSystem.enemyGrid.query(p,310,this.scratch)){
            const x=e.position.x-p.x,y=e.position.y-p.y;
            if(!e.isDead&&Math.abs(y*Math.cos(a)-x*Math.sin(a))<43+e.radius&&
                Math.abs(x*Math.cos(a)+y*Math.sin(a))<248)
              damageEnemy(g,e,base,null,"blade");
          }
          break;
        case 5:
          this.fx("ember",p,color,210);
          this.burst(g,p,210,base,"ember");break;
        case 6:
          this.fx("fire",p,color,137,1.48);
          this.burst(g,p,137,base*.56,"ember");
          for(let i=1;i<=3;i++)this.schedule("burn",p,i*.44);
          break;
        case 9:
          this.fx("storm",p,color,137);
          this.burst(g,p,137,base*.65,"storm");
          this.schedule("star",p,.37);break;
        case 10:
          this.fx("frost",p,color,172,.64);
          this.burst(g,p,172,base*.68,"blade","ice");break;
        case 12:
          this.fx("storm",p,color,90);
          this.chain(g,p,5,base*.88);break;
      }
    }finally{this.resolving=false;}
  }

  update(g,dt,from,skill){
    this.clock+=dt;
    if(this.world!==g.worldMap.activeWorldId){
      this.world=g.worldMap.activeWorldId;
      this.pending.length=this.effects.length=0;
      this.stones=new RiftStones();
      this.travel=null;
      this.hunt.resetField(g);
      this.legend.clearField();
      this.adventure.reset();
      this.ground.clear();
      this.craft.clear();
      this.marks=new WeakMap();
    }
    if(this.pose&&(this.pose.age+=dt)>=this.pose.life)this.pose=null;
    let keep=0;
    for(const f of this.effects)if((f.age+=dt)<f.life)this.effects[keep++]=f;
    this.effects.length=keep;
    const p=g.player.position;
    if(this.sidestep){
      this.sidestep=false;
      rewardDash(g);
    }
    if(g.player.downed)this.travel=null;
    if(this.travel&&g.player.dashDuration<=0){
      const dash=this.travel;
      this.travel=null;
      this.ground.touch(g,p,this.craft.spell?.element.id??this.style?.element);
      this.strike(g,p,dash);
      this.legend.dash(g,p,dash);
      this.craft.request("dash");
      if(this.relics.has("echo"))this.schedule("double",dash,.24,{...dash,damage:dash.damage*.65});
      if(this.dashes%3===0&&this.relics.has("comet")){
        this.fx("ember",p,"#ff8966",175);
        this.burst(g,p,175,17+g.player.level,"ember");
        this.schedule("comet",p,.22);
      }
    }
    if(this.ground.areas.length)this.ground.update(g,dt);
    if(!g.rematch)this.stones.update(g,this,dt,from,skill);
    this.hunt.update(g,dt,from,skill);
    if(g.player.isDead)return;
    this.roads?.update(g,dt,from);
    if(g.player.isDead)return;
    if(!g.rematch)this.adventure.update(g,dt,from);
    this.legend.update(g,dt);
    if(this.craft.spell){
      if(skill)this.craft.request("skill");
      this.craft.update(g,dt,from);
    }
    // Process only the entries present at frame start. A kill or hit may queue more.
    for(let i=this.pending.length-1;i>=0;i--){
      if(this.pending[i].at>this.clock)continue;
      const event=this.pending.splice(i,1)[0];
      this.resolve(g,event);
    }
  }
  draw(ctx,g){this.legend.ground(ctx,g);drawCombat(ctx,g,this);this.hunt.draw(ctx,g);}
  notes(ctx,g){drawNotes(ctx,g,this);this.legend.notes(ctx,g);}
}
