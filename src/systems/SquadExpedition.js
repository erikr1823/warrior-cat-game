import { castTalents,shockwave } from "./DuoDraft.js";
import { rescue,drawLife,hurtPartner } from "./DuoLife.js";
import { poolAt } from "../assets/environment/Bastions.js";
import { pressure,drawTrial } from "./CoopPressure.js";
import { interrupt } from "./WildHunt.js";
import { bondLevels, bondRank } from "../config/ExpeditionRoles.js";
import { squadRoster } from "./ExpeditionRoster.js";
import { applyPlayerHeal } from "./BuildFamilyEffects.js";
import { damageEnemy } from "./EnemyDamage.js";
import { resolveCourtyardCircle, courtyardPositionBlocked } from "./CourtyardNavigation.js";
import { FloatingLabel } from "../entities/FloatingLabel.js";
import { drawSquad } from "./SquadView.js";

const dist2=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2;
const unit=(x,y)=>{const d=Math.hypot(x,y)||1;return {x:x/d,y:y/d};};
const face=(x,y)=>Math.abs(x)>Math.abs(y)?(x>0?"right":"left"):(y>0?"down":"up");
const readyToTrain=game=>!game.debugRun && !game.godMode && !game.player.isDead;


function member(role,game){
  const dx=-178,dy=56;
  const origin=game.player.position;
  const position={x:origin.x+dx,y:origin.y+dy};
  if (courtyardPositionBlocked(position.x,position.y,23,game.worldMap.activeWorldId))Object.assign(position,origin);
  return {...role,position,dx,dy,phase:1,dir:"down",cooldown:.4,casts:0,hits:0,kills:0,
    healed:0,earned:0,stuck:0,recoil:0,healIn:role.rank>=3?2:3};
}

export class SquadExpedition {
  effects=[];
  time=0;
  boost=0;
  saveIn=0;
  constructor(game) {
    this.arena=game.subBiomeSystem.stash;
    const roster=squadRoster(game.saveData);
    this.leader=roster.find(p=>p.leader);
    if(!this.leader)throw new Error("Choose a squad leader before starting an expedition.");
    const key=game.coop?.partner??game.partnerKey;
    const role=roster.find(p=>!p.leader&&p.key===key)??roster.find(p=>!p.leader);
    game.partnerKey=role.key;
    this.partner=member(role,game);
    if(game.coop?.started){
      const pos=game.player.position;
      for(const offset of [-132,132,-92,92]){
        if(!courtyardPositionBlocked(pos.x+offset,pos.y,24,game.worldMap.activeWorldId)){
          Object.assign(this.partner.position,{x:pos.x+offset,y:pos.y});break;
        }
      }
    }
    const maxHealth=role.id==="odin"?125:105;
    Object.assign(this.partner,{health:maxHealth,maxHealth,invincibilityTime:0,radius:23});
    this.pets=[this.partner];
  }

  // Shared progress is deliberately smaller than individual contributions.
  reward(game,enemy) {
    if(!readyToTrain(game))return;
    const points=enemy.isBoss?15:enemy.isElite||enemy.isEliteModified?2:(game.killCount+1)%10===0?1:0;
    for(const m of this.pets){
      const bonus=this.strike?.target===enemy && this.strike.member===m?1:0;
      if(points+bonus>0)this.train(game,m,points+bonus);
    }
  }

  train(game,m,points) {
    const earned=Math.min(bondLevels.at(-1)-m.xp,points);
    if(!earned)return;
    m.xp+=earned;
    m.earned+=earned;
    game.saveData.bonds[m.key]=m.xp;
    const rank=bondRank(m.xp);
    if(m.rank!==rank) {
      m.rank=rank;
      if(rank===3)m.healIn=Math.min(2,m.healIn);
      m.notice=2.1;
      this.saveIn=.1;
    } else if (this.saveIn<=0)this.saveIn=12;
  }

  rally(game) {
    this.boost=.96;
    this.rallies=(this.rallies??0)+1;
    for(const m of this.pets)m.cooldown=Math.max(0,m.cooldown-.24);
    if (this.rallies===1)game.floatingLabels.push(new FloatingLabel(game.player.position.x,game.player.position.y-115,
      "Rally  +30%",{life:1.3,color:"#ffcf73",velocityY:-28}));
  }

  update(game,dt) {
    if (game.player.isDead) return;
    this.time+=dt;
    this.boost=Math.max(0,this.boost-dt);
    for(let i=this.effects.length-1;i>=0;i--) {
      if((this.effects[i].life-=dt)<=0)this.effects.splice(i,1);
    }
    if(this.saveIn>0 && (this.saveIn-=dt)<=0){
      this.saveIn=0;
      if(readyToTrain(game))game.saveSystem.save(game.saveData);
    }
    const hero=game.player.position;
    if(this.arena!==game.subBiomeSystem.stash){
      this.arena=game.subBiomeSystem.stash;
      this.effects.length=0;
      for(const m of this.pets)Object.assign(m.position,hero);
    }
    for(const m of this.pets) {
      m.notice=Math.max(0,(m.notice||0)-dt);
      m.recoil=Math.max(0,m.recoil-dt);
      m.remote=game.coop?.started && game.coop.partner===m.key;
      m.invincibilityTime=Math.max(0,m.invincibilityTime-dt);
      const terrain=poolAt(game.worldMap.activeWorldId,m.position)?.kind;
      m.speedScale=terrain==="water"?.74:terrain==="mud"?.55:1;
      m.heat=terrain==="lava"&&!(m.sprint>0)?(m.heat||0)+dt:0;
      if(m.heat>=.76){m.heat=-.26;hurtPartner(game,game.nightmare?15:10);}
      if(m.downed){
        m.lastDash=game.coop?.input.dash;
        m.lastSpell=game.coop?.input.spell;
        continue;
      }
      if(m.remote)this.control(m,game,dt);
      else this.follow(m,game,dt);
      castTalents(this,game,m,dt);
      m.cooldown-=dt;
      if(m.cooldown>0)continue;
      // A pet searches only at cast time, never once per enemy per frame.
      const first=this.find(game,m.key==="odin"&&!m.remote?hero:m.position,m.range,m.key==="bruce");
      if(!first){m.cooldown=.14;continue;}
      m.casts++;
      m.cooldown=m.cd*(1-.035*(m.rank-1));
      m.recoil=.23;
      m.dir=face(first.position.x-m.position.x,first.position.y-m.position.y);
      this.cast(game,m,first);
      if(readyToTrain(game))this.train(game,m,1);
    }
    pressure(game,this,dt);
    if(game.state!=="gameOver")rescue(game,this,dt);
  }

  control(m,game,dt){
    const room=game.coop,p=m.position,hero=game.player.position;
    const cmd=room.input;
    let x=0,y=0;
    if(performance.now()-room.last<420){
      x=Number.isFinite(cmd.x)?Math.max(-1,Math.min(1,cmd.x)):0;
      y=Number.isFinite(cmd.y)?Math.max(-1,Math.min(1,cmd.y)):0;
    }
    const n=Math.max(1,Math.hypot(x,y));x/=n;y/=n;
    m.dashCD=Math.max(0,(m.dashCD||0)-dt);
    m.spellCD=Math.max(0,(m.spellCD||0)-dt);
    if(cmd.dash && cmd.dash!==m.lastDash){
      m.lastDash=cmd.dash;
      if(!m.dashCD){
        const step=m.talents?.[3]||0;
        m.dashCD=Math.max(.65,1.6-step*.16);m.sprint=.18;
        if(step)shockwave(this,game,m,225,1+step*.35);
        m.heading=x||y?unit(x,y):unit(hero.x-p.x,hero.y-p.y);
        this.rally(game);
      }
    }
    if(cmd.spell && cmd.spell!==m.lastSpell){
      m.lastSpell=cmd.spell;
      if(!m.spellCD){
        const rank=m.talents?.[5]||0,radius=Math.min(540,310+rank*36);
        m.spellCD=Math.max(2.4,5-.45*rank);
        m.cooldown=0;
        this.effect("ring",p,p,"#78f5ff",.46,radius);
        let count=0;
        for(const enemy of game.enemies){
          if(enemy.isDead||dist2(p,enemy.position)>radius**2)continue;
          this.hit(game,m,enemy,p,2.5+.6*rank);
          if(++count>=16)break;
        }
      }
    }
    const rushing=m.sprint>0;
    if(rushing){x=m.heading.x;y=m.heading.y;m.sprint-=dt;}
    const distance=Math.hypot(hero.x-p.x,hero.y-p.y);
    if(distance>880)Object.assign(p,hero);
    if(distance>490){x+=(hero.x-p.x)/265;y+=(hero.y-p.y)/265;}
    const speed=(rushing?1050:430*m.speedScale)*dt;
    const steps=Math.max(1,Math.ceil(speed*Math.hypot(x,y)/20));
    for(let i=0;i<steps;i++){
      p.x+=x*speed/steps;p.y+=y*speed/steps;
      resolveCourtyardCircle(p,24,game.worldMap.activeWorldId);
    }
    if(this.arena)game.subBiomeSystem.clampPlayerToArena(m);
    m.moving=Math.abs(x)+Math.abs(y)>.05;
    if(m.moving){m.dir=face(x,y);m.phase=(m.phase+dt*10)%4;}
  }

  follow(m,game,dt) {
    const p=m.position,hero=game.player.position,world=game.worldMap.activeWorldId;
    const lag=dist2(p,hero);
    // A stranded companion recalls to the leader, never moving the player.
    if(lag>720*720 || (m.stuck>.65 && lag>275*275)){
      Object.assign(p,hero);m.stuck=0;
      game.feedback.spawnBurst(p.x,p.y,m.tint,4);
    }
    const spread=this.boost>0 ? .87 : 1;
    let tx=hero.x+m.dx*spread,ty=hero.y+m.dy*spread;
    if(game.player.downed || (this.gate&&!this.gate.count&&dist2(hero,this.gate.p)<166**2)){
      tx=hero.x;ty=hero.y;
      if(m.stuck>.65){Object.assign(p,hero);m.stuck=0;}
    } else if (courtyardPositionBlocked(tx,ty,23,world)) {
      // Fold into the open side of the group at a wall or in a narrow lane.
      const side=m.dx<0?-1:1;
      tx=hero.x+side*88;ty=hero.y+(m.dy<0?-119:162);
      if (courtyardPositionBlocked(tx,ty,23,world)){tx=hero.x;ty=hero.y;}
    }
    let dx=tx-p.x,dy=ty-p.y;
    if(lag>285*285 || m.stuck>.2) {dx=hero.x-p.x;dy=hero.y-p.y;}
    const d=Math.hypot(dx,dy);
    m.moving=d>10;
    if (!m.moving){m.stuck=0;if(!m.recoil)m.dir="down";return;}
    const step=Math.min(d,dt*m.speedScale*Math.min(this.boost?980:720,145+4.6*d));
    const x=p.x,y=p.y;
    p.x+=step*dx/d;p.y+=step*dy/d;
    const blocked=resolveCourtyardCircle(p,23,world);
    if (this.arena)game.subBiomeSystem.clampPlayerToArena(m);
    const stride=Math.hypot(p.x-x,p.y-y);
    m.stuck=blocked && stride<step*.4 ? m.stuck+dt : 0;
    m.moving=stride>dt*18;
    if (m.moving) {
      m.phase=(m.phase+stride/39)%4;
      if(m.recoil<=0)m.dir=face(p.x-x,p.y-y);
    }
  }

  find(game,from,range,focus=false,exclude=null) {
    let picked=null,best=Infinity;
    for(const e of game.enemies) {
      if(e.isDead || exclude?.includes(e))continue;
      const d=dist2(from,e.position);
      if(d>range*range)continue;
      const priority=focus && (e.isBoss||e.isElite||e.isEliteModified);
      const score=priority?d-range*range:d;
      if(score<best){picked=e;best=score;}
    }
    return picked;
  }

  effect(kind,from,to,tint,duration=.26,radius=0){
    this.effects.push({kind,x:from.x,y:from.y,tx:to.x,ty:to.y,tint,life:duration,duration,radius});
  }

  hit(game,m,target,origin,scale=1) {
    const dir=unit(target.position.x-origin.x,target.position.y-origin.y);
    if(m.rank===5) {
      if(m.key==="odin")interrupt(target);
      if(m.key==="bruce" && (target.isElite || target.isEliteModified || target.isBoss))scale*=1.5;
    }
    const power=m.power*(1+.13*(m.rank-1))*(1+Math.min(2.4,game.survivalTime/320));
    this.strike={member:m,target};
    const killed=damageEnemy(game,target,power*scale*(this.boost?1.3:1),dir,m.key==="storm"?"storm":"dawn");
    this.strike=null;
    m.hits++;
    if(killed)m.kills++;
    return dir;
  }

  cast(game,m,first){
    const from=m.position,hero=m.remote&&m.key==="odin"?from:game.player.position,advanced=m.rank>=3;
    if (m.key==="odin"){
      const radius=advanced?418:350;
      if(dist2(first.position,hero)>radius*radius) {
        // A distant foe draws a lighter echo and leaves the heavy roar available soon.
        m.cooldown*=.42;
        this.effect("guard",from,first.position,m.tint,.3);
        this.effect("ring",first.position,first.position,m.tint,.3,75);
        this.hit(game,m,first,from,.55);
        return;
      }
      this.effect("ring",hero,hero,m.tint,.38,radius);
      this.effect("guard",from,hero,m.tint);
      let hits=0;
      for(const e of game.enemies){
        if(e.isDead || dist2(hero,e.position)>radius*radius)continue;
        const dir=this.hit(game,m,e,hero);
        if(!e.isDead)e.applyKnockback(dir,e.isBoss?110:740);
        if(++hits>=10)break;
      }
    } else if(m.key==="bruce") {
      const seen=[];
      for(let i=0;i<(advanced?3:2);i++){
        const foe=i===0?first:this.find(game,from,m.range,true,seen);
        if(!foe)break;
        seen.push(foe);
        this.effect("arrow",from,foe.position,m.tint,.23);
        this.hit(game,m,foe,from);
      }
    } else if(m.key==="bloom"){
      const center=first.position;
      this.effect("vine",from,center,m.tint,.38);
      this.effect("bloom",center,center,m.tint,.45,139);
      this.hit(game,m,first,from);
      let hits=0;
      for (const e of game.enemies){
        if(e.isDead || e===first || dist2(e.position,center)>139*139)continue;
        this.hit(game,m,e,center,.62);
        if(++hits>=3)break;
      }
      if(--m.healIn<=0) {
        m.healIn=advanced?2:3;
        if(m.rank===5){
          const skill=game.weaponSystem.hero;
          skill.remaining=Math.max(0,skill.remaining-1.5);
        }
        const hp=game.player.health;
        if(!game.player.downed&&hp<game.player.maxHealth){
          applyPlayerHeal(game,4+m.rank);
          const healed=Math.round(game.player.health-hp);
          m.healed+=healed;
          this.effect("vine",from,hero,m.tint,.54);
          game.floatingLabels.push(new FloatingLabel(hero.x,hero.y-92,"+"+healed,{life:.76,color:m.tint,velocityY:-59}));
        }
      }
    } else {
      let prev=from,foe=first;
      const seen=[];
      for(let i=0;foe && i<(advanced?4:3);i++){
        this.effect("arc",prev,foe.position,m.tint,.24+i*.04);
        this.hit(game,m,foe,prev,1-.11*i);
        seen.push(foe);
        prev=foe.position;
        foe=this.find(game,prev,m.rank===5?390:280,false,seen);
      }
    }
  }

  report() {
    return this.pets.map(({name,tint,rank,earned,kills,healed,casts})=>({name,tint,rank,earned,kills,healed,casts}));
  }
  drawCalls(ctx,game){drawTrial(ctx,game,this);drawLife(ctx,game,this);}
  draw(ctx,game){drawSquad(ctx,game,this);}
}
