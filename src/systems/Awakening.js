import { legends, gallery, painting, empowered } from "./Legend.js";
import { advanceOrder } from "./Hearth.js";
import { enemyArt } from "../assets/patrol/PatrolArt.js";
import { drawCreature } from "../assets/patrol/CreatureMotion.js";
import { petInfo,items,score,matches,forgeArt,thresholds } from "./Armory.js";
import { syncPlayerStatsFromRunModifiers } from "./RunModifierSync.js";
import { applyPlayerHeal } from "./BuildFamilyEffects.js";
import { damageEnemy } from "./EnemyDamage.js";
import { creature,kingdomArt } from "../assets/patrol/KingdomArt.js";
import { courtyardPositionBlocked } from "./CourtyardNavigation.js";
import { rect,text,frame } from "./DenHall.js";
import { FloatingLabel } from "../entities/FloatingLabel.js";

const tau=Math.PI*2;
const skill=rect(1602,503,277,122);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const power=(g)=>1+Math.min(2.5,g.player.level*.075);
const announcement=(g,msg,color)=>g.floatingLabels.push(new FloatingLabel(g.player.position.x,g.player.position.y-145,msg,{color,life:2,velocityY:-32}));

export function beginAwakening(g){
  if(g.coop||g.beacon||g.expedition||g.defense)return;
  const info=petInfo(g.saveData);
  if(info)g.awakening=new Awakening(g,info);
}

export class Awakening{
  charge=0;
  hits=0;
  kills=0;
  active=0;
  elapsed=0;
  wolves=[];
  effects=[];
  delay=0;
  proc=0;
  constructor(g,info){
    Object.assign(this,info);
    this.gear=this.p.equipped;
    this.legendary=empowered(this.p);
    this.costume={equipped:legends[this.role].outfit};
    if(this.legendary)gallery("legends");
    this.set= [0,1,2,3].find(i=>matches(this.p,i)>=3);
    g.player.outfit=this.p;
    const a=g.saveData.armory,m=g.runModifiers,p=g.player;
    const stat=i=>{
      const id=this.gear[i];
      return id>=0?score(items[id],a.levels[id]):0;
    };
    forgeArt();
    if(this.role===3)kingdomArt("foes");
    const hp=stat(1)+(this.role===0?12:0)+(this.set===0?8:0)+(this.has(16)?15:0)+
      (this.rank>=2&&this.p.path===0&&[0,2].includes(this.role)||this.rank>=2&&this.role===3&&this.p.path===1?10:0);
    p.health+=hp;p.maxHealth+=hp;
    m.damageMultiplier*=1+(stat(4)+(this.role===2?8:0)+(this.set===2?12:0)+(this.rank>=2&&this.p.path===1&&[0,2].includes(this.role)?6:0))/100;
    m.xpMultiplier*=1+stat(0)/100;
    m.pickupRangeMultiplier*=1+(stat(2)+(this.role===3?15:0)+(this.role===1&&this.branch(1,2)?15:0))/100;
    m.moveSpeedMultiplier*=1+(stat(3)+(this.role===1?8:0)+([1,3].includes(this.role)&&this.branch(0,2)?8:0))/100;
    p.dashCooldownScale=(p.dashCooldownScale??1)*(this.set===1 ? .85:1)*(this.has(13) ? .88:1);
    if(this.has(12))this.charge=50;
    syncPlayerStatsFromRunModifiers(g);
  }
  branch(n,rank=1){return this.p.path===n&&this.rank>=rank;}
  has(id){return this.gear.includes(id);}
  gain(g,n){
    if(this.charge>=100||this.active>0)return;
    this.charge=Math.min(100,this.charge+n*(this.set===3?1.25:1));
    if(this.charge===100){
      if(this.has(10))g.player.invincibilityTime=Math.max(g.player.invincibilityTime,1);
      announcement(g,this.spec.move+" ready",this.spec.color);
    }
  }
  hit(g,e){
    if(e.isBoss)this.gain(g,this.has(14)?1.8:.8);
    if(this.has(19)&&!this.proc&&++this.hits%5===0){
      (this.dragons??=[]).push({...e.position});
    }
  }
  kill(g,e){
    const elite=e.isEliteModified||e.isElite;
    this.kills++;
    this.gain(g,e.isBoss?40:elite?(this.has(15)?24:12):2.5);
    if(this.has(11)&&this.kills%40===0)applyPlayerHeal(g,3);
    if(this.has(17)&&elite)applyPlayerHeal(g,4);
    if(g.training||g.godMode||g.debugRun||g.debugStartSurvivalTime>0)return;
    const a=g.saveData.armory;
    advanceOrder(g,"enemy");
    if(g.nightmare)advanceOrder(g,"nightmare");
    if(elite)advanceOrder(g,"elite");
    const xp=this.p.xp;
    this.p.xp+=e.guardian?40:elite?5:1;
    if(thresholds.some(n=>xp<n&&this.p.xp>=n)){
      announcement(g,"New talent next run",this.spec.color);
      if(!e.guardian)g.saveSystem.save(g.saveData);
    }
    if(this.kills%40===0||elite)a.ore++;
    if(e.guardian&&!e.isEcho){
      this.lastGuardian=e.guardian.index;
      advanceOrder(g,"guardian");
      const id=10+e.guardian.index;
      const duplicate=a.levels[id]>=0;
      a.learned[id]=true;
      if(!duplicate)a.levels[id]=0;
      a.ore+=duplicate?12:5;
      this.loot=duplicate?items[id].name+" duplicate   ·   +12 ore":items[id].name+"   ·   +5 ore";
      this.lootTime=4;
      g.saveSystem.save(g.saveData);
    }
  }
  cast(g){
    if(this.charge<100||this.active>0||g.player.downed||g.player.isDead)return;
    this.charge=0;this.elapsed=0;this.tick=0;this.delay=0;
    const p=g.player;
    if(this.has(18))p.dashCooldown=0;
    this.active=[.85,this.branch(1,3)?3.65:2.6,this.branch(0,3)?7:5,this.branch(1)?10:7][this.role];
    advanceOrder(g,"cast");
    if(this.legendary){
      p.legend=this;
      this.pulses=0;
      if(this.role===0){
        this.active=4.2;
        p.invincibilityTime=Math.max(p.invincibilityTime,2.65);
      }
      if(this.role===1){
        const v=g.input.getMovementVector(),len=Math.hypot(v.x,v.y);
        if(len){
          this.fx(p.position,85,"blink");
          for(let i=0;i<12;i++){
            const x=p.position.x+v.x*13/len,y=p.position.y+v.y*13/len;
            if(courtyardPositionBlocked(x,y,p.collisionRadius,g.worldMap.activeWorldId))break;
            p.position.x=x;p.position.y=y;
          }
        }
        p.invincibilityTime=Math.max(p.invincibilityTime,.75);
      }
    }
    if(this.role===0){
      const v=g.input.getMovementVector();
      const target=this.closest(g,p.position,780);
      const dir=v.x||v.y?v:target?{x:target.position.x-p.position.x,y:target.position.y-p.position.y}:p.aimDirection;
      const d=Math.hypot(dir.x,dir.y)||1;
      this.dir={x:dir.x/d,y:dir.y/d};
      this.chargeLeft=Math.min(420,target&&!v.x&&!v.y?d:420);
      this.landed=false;
      p.invincibilityTime=Math.max(p.invincibilityTime,this.branch(0)?2.35:1.35);
    }
    if(this.role===3){
      this.wolves=Array.from({length:(this.branch(0,3)?5:this.branch(0)?4:3)+(this.legendary?2:0)},(_,i)=>({
        x:p.position.x+65*Math.cos(i*2),y:p.position.y+65*Math.sin(i*2),delay:0,
        velocity:{x:1},stride:i*.23,isMoving:true,animTime:0}));
    }
    g.feedback.audio.play(this.legendary?"legend":"oath",{role:this.role});g.feedback.spawnBurst(p.position.x,p.position.y,this.spec.color,16);
  }
  closest(g,origin,max,pack=null){
    let best=null;
    for(const e of g.enemies){
      if(e.isDead)continue;
      let d=dist(e.position,origin);
      if(pack&&pack.some(w=>w.target===e))d+=289;
      if(d<max){max=d;best=e;}
    }
    return best;
  }
  fx(pos,r,kind){
    if(this.effects.length<40)this.effects.push({...pos,r,kind,t:0});
  }
  impact(g,center,r,damage,kind,exclude=null,limit=Infinity){
    this.fx(center,r,kind);
    let count=0;
    const n=g.enemies.length;
    for(let i=0;i<n;i++){
      const e=g.enemies[i];
      if(e===exclude||e.isDead)continue;
      const x=center.x-e.position.x,y=center.y-e.position.y,reach=r+e.collisionRadius;
      if(x*x+y*y>reach*reach)continue;
      damageEnemy(g,e,damage*power(g),null,"blade");
      if(++count>=limit)break;
    }
    return count;
  }

  update(g,dt){
    this.lootTime=Math.max(0,(this.lootTime||0)-dt);
    for(let i=this.effects.length-1;i>=0;i--)if((this.effects[i].t+=dt)>.45)this.effects.splice(i,1);
    if(this.dragons?.length){
      this.proc=1;
      for(const point of this.dragons)this.impact(g,point,159,26,"dragon");
      this.dragons.length=0;this.proc=0;
    }
    if(this.active<=0)return;
    const p=g.player,origin=p.position;
    this.active=Math.max(0,this.active-dt);this.elapsed+=dt;this.delay-=dt;
    if(this.legendary&&!this.active)p.legend=null;
    if(this.role===0){
      if(this.legendary&&this.pulses<3&&this.elapsed>=.62+1.36*this.pulses){
        this.pulses++;
        this.impact(g,origin,316,48,"sun");
      }
      if(!this.landed){
        let travel=Math.min(this.chargeLeft,dt*1550);
        while(travel>0){
          const s=Math.min(travel,14),x=origin.x+this.dir.x*s,y=origin.y+this.dir.y*s;
          if(courtyardPositionBlocked(x,y,p.collisionRadius,g.worldMap.activeWorldId)){this.chargeLeft=0;break;}
          origin.x=x;origin.y=y;travel-=s;this.chargeLeft-=s;
        }
        g.feedback.spawnBurst(origin.x,origin.y,"#ffc164",3);
        if(this.chargeLeft<=.1){
          this.landed=true;this.delay=.39;
          this.impact(g,origin,this.branch(1)?450:360,144,"quake");
          if(this.branch(0,3))applyPlayerHeal(g,Math.ceil(p.maxHealth*.15));
        }
      }else if(this.branch(1,3)&&this.delay<=0&&!this.tick){
        this.tick=1;
        this.impact(g,origin,450,95,"quake");
      }
    }else if(this.role===1&&this.delay<=0){
      this.delay=.35;
      const targets=g.enemies.filter(e=>!e.isDead&&dist(origin,e.position)<930);
      targets.sort((a,b)=>Number(!!b.isBoss)-Number(!!a.isBoss));
      if(this.legendary&&targets.length){
        for(const side of [-1,1]){
          const target=targets[side<0?0:targets.length-1];
          if(target.isDead)continue;
          this.fx(target.position,side*100,"echo");
          damageEnemy(g,target,23*power(g),null,"storm");
        }
      }
      for(const e of targets.slice(0,this.branch(1)?9:6)){
        if(e.isDead)continue;
        this.fx(e.position,65,"arrow");
        const amount=32*power(g)*(e.isBoss&&this.branch(0)?1.5:1);
        damageEnemy(g,e,amount,null,"storm");
        if(e.isBoss&&this.branch(0,3)&&!e.isDead)damageEnemy(g,e,amount,null,"storm");
      }
    }else if(this.role===2&&this.delay<=0){
      this.delay=.38;
      const hits=this.impact(g,origin,(this.branch(1)?324:240)+(this.legendary?75:0),this.branch(1,3)&&p.health<p.maxHealth/2?66:33,"spin");
      if(hits)applyPlayerHeal(g,(this.branch(0)?4:2)+(this.legendary?2:0));
    }else if(this.role===3){
      for(const [i,w] of this.wolves.entries()){
        w.delay-=dt;
        if(!w.target||w.target.isDead||dist(w.target.position,origin)>1000)w.target=this.closest(g,origin,1040,this.wolves);
        const focus=w.target?.position??origin;
        const orbit=w.target?62:122,a=i*tau/this.wolves.length+this.elapsed*.74;
        const target={x:focus.x+orbit*Math.cos(a),y:focus.y+orbit*Math.sin(a)};
        const d=dist(target,w)||1,k=Math.min(1,dt*716/d);
        w.animTime+=dt;w.stride=(w.stride+dt*3)%1;
        if(d>16){w.velocity.x=target.x-w.x;w.x+=(target.x-w.x)*k;w.y+=(target.y-w.y)*k;}
        if(w.target&&d<98&&w.delay<=0){
          w.delay=.54;
          damageEnemy(g,w.target,21*power(g),null,"blade");
          if(this.legendary){
            // Shards cleave nearby enemies. They cannot hit the bitten foe
            // a second time or recursively trigger Dragonbone explosions.
            this.proc=1;
            this.impact(g,w.target.position,124,13,"shards",w.target,3);
            this.proc=0;
          }else this.fx(w,56,"bite");
          if(this.branch(1,3)&&this.delay<=0){applyPlayerHeal(g,4);this.delay=1;}
        }
      }
      if(!this.active)this.wolves.length=0;
    }
    if(!this.active&&this.legendary&&this.role===2)this.impact(g,origin,440,110,"spin");
  }
  draw(ctx,g){
    if(!this.effects.length&&!this.wolves.length)return;
    ctx.save();ctx.imageSmoothingEnabled=true;
    for(const w of this.wolves){
      const {x,y}=g.camera.worldToScreen(w),art=creature(6);
      ctx.save();ctx.translate(x,y);
      ctx.globalAlpha=Math.min(.88,this.active*2);ctx.fillStyle="#743ac377";
      ctx.beginPath();ctx.ellipse(0,20,58,13,0,0,tau);ctx.fill();
      if(art)drawCreature(ctx,art,w,0,-27,129);
      ctx.fillStyle="#eacbff";ctx.beginPath();ctx.moveTo(0,-103);ctx.lineTo(8,-92);ctx.lineTo(0,-81);ctx.lineTo(-8,-92);ctx.fill();
      ctx.restore();
    }
    ctx.globalCompositeOperation="lighter";
    for(const fx of this.effects){
      const {x,y}=g.camera.worldToScreen(fx),t=fx.t/.45,r=fx.r*g.camera.zoom;
      ctx.save();ctx.translate(x,y);ctx.strokeStyle=this.spec.color;
      ctx.globalAlpha=1-t;ctx.lineWidth=6;
      if(fx.kind==="echo"){
        const o=g.camera.worldToScreen(g.player.position);
        ctx.beginPath();ctx.moveTo(o.x-x+fx.r,o.y-y-105);ctx.lineTo(0,-30);ctx.stroke();
        ctx.restore();continue;
      }
      if(fx.kind==="arrow"){
        ctx.translate(0,-270*Math.max(0,1-t*5));ctx.rotate(.35);
        ctx.beginPath();ctx.moveTo(0,-224);ctx.lineTo(0,0);ctx.lineTo(-18,-38);ctx.lineTo(18,-38);ctx.lineTo(0,0);ctx.stroke();
      }else if(fx.kind==="dragon"){
        const art=enemyArt("ossaryn");
        if(art)ctx.drawImage(art.sprite,-47-150*t,-140-60*t,192,192);
        ctx.strokeStyle="#c881ff";
      }else if(fx.kind==="spin")ctx.rotate(t*tau);
      if(fx.kind==="shards"){
        ctx.fillStyle="#c29cff";
        ctx.beginPath();
        for(let j=0;j<5;j++){
          const a=j*tau/5,dx=Math.cos(a),dy=Math.sin(a);
          ctx.moveTo(dx*r*t,dy*r*t);
          ctx.lineTo(dx*r*t*.61-5*dy,dy*r*t*.61+5*dx);
          ctx.lineTo(dx*r*t*.61+5*dy,dy*r*t*.61-5*dx);
        }
        ctx.fill();ctx.restore();continue;
      }
      if(fx.kind==="quake"||fx.kind==="sun"){
        ctx.lineWidth=3;
        for(let j=0;j<11;j++){
          ctx.rotate(tau/11);ctx.beginPath();ctx.moveTo(40,0);
          ctx.lineTo(r*.37,18);ctx.lineTo(r*.52,-8);ctx.lineTo(r*(.7+.3*t),12);ctx.stroke();
        }
      }
      for(let i=0;i<3;i++){
        const a=i*tau/3;
        ctx.beginPath();ctx.arc(0,0,r*(.3+.7*Math.sqrt(t)),a,a+1.93);ctx.stroke();
        if(fx.kind==="spin"){ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(r*.7,-60,r,0);ctx.stroke();ctx.rotate(tau/3);}
      }
      ctx.restore();
    }
    ctx.restore();
  }
  input(g){
    if(g.input.wasKeyJustPressed("KeyV")||g.input.consumeUiClick(skill))this.cast(g);
  }
  hud(ctx,g){
    ctx.save();
    const legend=this.legendary&&legends[this.role];
    const color=legend?.color??this.spec.color,ready=this.charge===100;
    if(legend&&this.active>0){
      ctx.save();ctx.globalAlpha=Math.min(1,this.active*4);
      frame(ctx,rect(1674,362,132,132),"#160e19",color,12);
      painting(ctx,"legends",this.role,1682,370,116,116);
      ctx.restore();
    }
    frame(ctx,skill,ready?"#78283c":"#120d1ddd",ready?"#fff1b2":color,18);
    text(ctx,legend?.name??this.spec.move,1740,536,34,color,"center",true,256);
    const msg=this.active>0?this.active.toFixed(1)+"s":ready?(g.ui.mobile?"TAP":"V   CAST"):Math.floor(this.charge)+"%";
    text(ctx,msg,1740,579,29,"#fff0d6");
    ctx.fillStyle=color;ctx.fillRect(1623,605,235*(this.active>0?this.active/(this.active+this.elapsed):this.charge/100),6);
    if(this.lootTime>0){
      frame(ctx,rect(617,275,686,74),"#1e1027ef","#ffd072",13);
      text(ctx,this.loot,960,312,33,"#ffda86","center",true,656);
    }
    ctx.restore();
  }
}
