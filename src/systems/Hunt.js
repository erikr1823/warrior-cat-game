import { hurtPlayer } from "./HazardSystem.js";
import { applyEnemyRole } from "./EnemyRoleBehaviors.js";
import { getLegendaryRelicDefinition } from "../config/LegendaryRelicDefinitions.js";
import { GuardianTrial } from "./GuardianTrial.js";
import { drawHunt, drawHuntHud } from "./HuntArt.js";

const pacts=[
  ["glass","Glass Cannon","Double your damage. Lose half your maximum HP.",5,"#89ecff"],
  ["blood","Blood Pact","Deal 45% more damage. Spend 1 HP per volley. Kills restore 1 HP.",8,"#ff8993"],
  ["treasure","Cursed Treasure","Gain a legendary relic. A Thornking immediately hunts you.",0,"#ffce73"],
  ["heavy","Heavy Armor","Take 35% less damage. Walk 20% slower. Dash speed stays the same.",7,"#c3bbff"]
].map(([id,name,description,artIndex,tint])=>({id,name,description,artIndex,tint,type:"pact",theme:"Optional pact"}));

function flank(e,dt,player,g){
  const s=e.flank,v=e.velocity,p=player.position;
  const dx=p.x-e.position.x,dy=p.y-e.position.y,d=Math.hypot(dx,dy);
  const a=Math.atan2(dy,dx);
  s.time-=dt;
  if(s.mode==="circle"){
    const angle=a+s.side*(d<400?1.06:.48);
    v.x=Math.cos(angle)*e.speed*1.6;
    v.y=Math.sin(angle)*e.speed*1.6;
    if(d>355||s.time>0)return true;
    s.mode="tell";s.time=.68;s.a=a;
    g.hazardSystem.spawnWarningLine(e.position.x,e.position.y,{x:Math.cos(a),y:Math.sin(a)},390,.68,{width:21,color:"#ff886d"});
  }
  v.x=v.y=0;
  if(s.mode==="tell"){
    e.attackAnticipation=Math.max(0,s.time);
    if(s.time<=0){s.mode="rush";s.time=.36;}
  }else if(s.mode==="rush"){
    v.x=Math.cos(s.a)*1080;v.y=Math.sin(s.a)*1080;
    if(s.time<=0){s.mode="rest";s.time=.86;}
  }else if(s.time<=0){s.mode="circle";s.time=1.2;s.side*=-1;}
  return true;
}

export class Hunt {
  ordinary=0;
  packs=0;
  healing=6;
  nextVolley=15;
  specialists=new Set();
  deck=pacts.slice();
  constructor(){
    for(let i=this.deck.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [this.deck[i],this.deck[j]]=[this.deck[j],this.deck[i]];
    }
  }
  resetField(g){
    this.camp=null;
    // A jump to a new floor can introduce its boss before the first update.
    this.trial=g.enemies.find(e=>e.trial&&!e.isDead)?.trial;
    const remaining=new Set(g.enemies);
    for(const e of this.specialists)if(!remaining.has(e))this.specialists.delete(e);
    this.volley.length=0;
  }
  gem(time){
    const n=++this.ordinary;
    if(n<=5)return "small";
    if(n%2)return null;
    const roll=Math.random();
    if(time>=180&&roll<.018)return "red";
    return roll<(time>=90 ? .15 : .1)?"green":"small";
  }
  // Small recurring heals share a budget. A vault or grove can still heal in full.
  heal(amount){
    if(this.camp?.hits)return 0;
    const used=Math.min(amount,Math.floor(this.healing));
    this.healing-=used;
    return used;
  }
  draft(g,choices){
    const n=[6,10,14,18].indexOf(g.player.level);
    if(this.pact||n<0||choices.length<3)return;
    const item=this.deck[n];
    if(item.id==="treasure"&&(!g.legendaryRelicSystem.canOfferLegendaryRelic()||
        (g.wilds.stag&&!g.wilds.stag.isDead)))return;
    // Only use a flex slot. Never displace a branch or an evolution.
    for(let i=choices.length-1;i>0;i--){
      if(/specialize|evolution/i.test(choices[i].type))continue;
      choices[i]={...item};
      return;
    }
  }
  accept(g,item){
    if(this.pact||!pacts.some(p=>p.id===item.id))return;
    this.pact=item;
    const p=g.player;
    if(item.id==="glass"){
      p.maxHealth=Math.ceil(p.maxHealth/2);
      p.health=Math.min(p.health,p.maxHealth);
      g.runModifiers.damageMultiplier*=2;
    }
    if(item.id==="blood")g.runModifiers.damageMultiplier*=1.45;
    if(item.id==="treasure"){
      const id=g.legendaryRelicSystem.pickRandomRelicId(g);
      g.legendaryRelicSystem.addRelic(id);
      const pos=g.spawner.getSpawnPosition(p.position,g.camera,g);
      g.wilds.summon(g,"stag",pos).cursed=true;
      item.description="Claimed "+getLegendaryRelicDefinition(id).name+" and summoned Thornking.";
    }
    g.feedback.audio.play("evolution");
    g.combat.notice(g,p.position,item.name,item.tint);
  }
  spend(g,weapon){
    if(this.pact?.id!=="blood"||g.player.isDead||g.player.downed||g.subBiomeSystem.stash)return;
    // Several contacts in the same blade sweep count as one attack.
    if((weapon?.evolvesFrom??weapon?.id)==="orbitingBlade"){
      if(g.combat.clock<this.nextBladeCost)return;
      this.nextBladeCost=g.combat.clock+.4;
    }
    g.player.health=Math.max(1,g.player.health-1);
  }
  harvest(g){
    const p=g.player;
    if(this.pact?.id==="blood"&&!p.downed&&!p.isDead&&p.health<p.maxHealth)p.health+=this.heal(1);
  }
  enlist(e,g){
    if(e.modifier||g.subBiomeSystem.stash)return;
    if(e.role==="chaser"){
      const n=++this.packs%30;
      if(n===4||n===18)applyEnemyRole(e,"archer");
      if(n===9)applyEnemyRole(e,"healer");
      if(n===14)applyEnemyRole(e,"tank");
      if(n===0||n===22){
        e.flank={time:.6,side:n?1:-1,mode:"circle"};
        e.controller=flank;
        e.damage=Math.ceil(e.damage*1.16);
      }
    }
    if(e.role==="tank"){
      const p=g.player.position;
      e.shield=Math.atan2(p.y-e.position.y,p.x-e.position.x);
    }
    if(e.shield!=null||e.flank||e.role==="healer"||e.role==="archer")this.specialists.add(e);
  }
  adjust(e,damage,dir){
    if(e.trial)return e.trial.adjust(damage);
    const guard=e.order?.cover;
    if(guard&&!guard.isDead&&guard.shield!=null&&dir.x*Math.cos(guard.shield)+dir.y*Math.sin(guard.shield)<-.4){
      guard.block=.2;
      return Math.max(1,Math.round(damage*.35));
    }
    if(e.shield!=null&&dir.x*Math.cos(e.shield)+dir.y*Math.sin(e.shield)<-.4){
      e.block=.2;
      return Math.max(1,Math.round(damage*.25));
    }
    return damage;
  }
  begin(g,boss){
    const factor=g.expedition ? 1.45+boss.guardian.index*.1 : 3.45+(boss.huntRank??boss.guardian.index)*.48;
    boss.maxHealth=boss.health=Math.round(boss.maxHealth*factor);
    this.trial=boss.trial=new GuardianTrial(boss);
  }
  crossfire(g){
    const p=g.player.position;
    let first=null;
    for(const e of g.enemies){
      if(e.isDead||!(e.isEliteModified||e.isElite))continue;
      const q=e.position,dx=p.x-q.x,dy=p.y-q.y,d=Math.hypot(dx,dy);
      if(d>735||d<165)continue;
      if(!first){first=q;continue;}
      if(dx*(p.x-first.x)+dy*(p.y-first.y)>0)continue;
      for(const start of [first,q]){
        const a=Math.atan2(p.y-start.y,p.x-start.x);
        const dir={x:Math.cos(a),y:Math.sin(a)};
        g.hazardSystem.spawnWarningLine(start.x,start.y,dir,800,.94,{width:14,color:"#fc9272"});
        this.volley.push({...start,dir,wait:.94});
      }
      return true;
    }
    return false;
  }
  volley=[];
  update(g,dt,from,skill){
    const p=g.player.position;
    this.healing=Math.min(6,this.healing+dt*1.6);
    for(const e of this.specialists){
      if(e.isDead){this.specialists.delete(e);continue;}
      if(e.shield==null)continue;
      e.block=Math.max(0,(e.block||0)-dt);
      const a=Math.atan2(p.y-e.position.y,p.x-e.position.x)-e.shield;
      e.shield+=Math.max(-dt*1.05,Math.min(dt*1.05,Math.atan2(Math.sin(a),Math.cos(a))));
    }
    if((this.nextVolley-=dt)<=0)this.nextVolley=this.crossfire(g)?7:1;
    for(let i=this.volley.length-1;i>=0;i--){
      const v=this.volley[i];
      if((v.wait-=dt)>0)continue;
      g.hazardSystem.spawnProjectile(v.x,v.y,v.dir,{speed:415,damage:g.nightmare?21:14,radius:14,color:"#fc9272",life:2});
      this.volley.splice(i,1);
    }
    if(this.trial?.boss.isDead)this.trial=null;
    if(g.player.downed||g.player.isDead){this.camp=null;return;}
    if(this.trial)this.trial.update(g,dt,from,skill);
    if(g.player.downed||g.player.isDead)return;
    // A fixed patch of ground, small enough to circle inside a capture site.
    // Stepping out resets both the tell and the escalating damage.
    if(g.rematch?.drill||g.survivalTime<4&&!g.nightmare)return;
    if(!this.camp||(p.x-this.camp.x)**2+(p.y-this.camp.y)**2>106**2){
      this.camp={...p,time:0,hits:0,next:4};
    }
    const c=this.camp;
    c.time+=dt;
    if(c.time>=c.next){
      c.next+=1.9;
      c.hits++;
      g.combat.fx("pulse",c,"#ff5c40",106,.42);
      hurtPlayer(g,Math.ceil(g.player.maxHealth*Math.min(.42,.055+.075*c.hits)),c);
    }
  }
  draw(ctx,g){drawHunt(ctx,g,this);}
  hud(ctx,g){drawHuntHud(ctx,g,this);}
}
