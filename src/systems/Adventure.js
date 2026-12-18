import { districtAt } from "../assets/environment/courtyard/CourtyardLayout.js";
import { GameConfig } from "../config/GameConfig.js";
import { courtyardPositionBlocked } from "./CourtyardNavigation.js";
import { poolAt } from "../assets/environment/Bastions.js";
import { Warband } from "./Warband.js";
import { SpellTable } from "./SpellTable.js";
import { adventureButton, loadAtlas, loadCrypt } from "./AdventureArt.js";
import { guardianByWorld } from "../config/BiomeBosses.js";

const layouts={
  village:{title:"The Silent Ward",color:"#ffcb72",art:0,offsets:[[-204,50],[204,-45]]},
  bridge:{title:"Shardfall Bridge",color:"#dda6ff",art:1,offsets:[[-259,0],[259,0]]},
  grave:{title:"Whispering Graves",color:"#82ffd1",art:2,offsets:[[-200,68],[200,68],[0,0]]},
  keep:{title:"The Ember Keep",color:"#ffa47d",art:3,offsets:[[0,0]]}
};
const regions={
  castleCourtyard:"village",summerForest:"bridge",moonlitForest:"village",
  ancientCrypt:"grave",graveyard:"grave",cursedRuins:"keep",royalArchive:"keep",
  plagueVault:"grave",frostBarrow:"bridge",boneCrypt:"keep"
};
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const at=(p,x,y)=>({x:p.x+x,y:p.y+y});
const clear=(id,p,r=52)=>!courtyardPositionBlocked(p.x,p.y,r,id)&&!poolAt(id,p);

// Check the approach and lane as well as the destinations. Never bury a
// required marker in an existing wall. Try again as the player explores.
function openLane(id,a,b){
  const n=Math.ceil(distance(a,b)/37);
  for(let j=1;j<n;j++){
    const t=j/n;
    if(courtyardPositionBlocked(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t,41,id))return false;
  }
  return true;
}
function place(g,kind){
  const id=g.worldMap.activeWorldId,p=g.player.position;
  const a=Math.atan2(g.player.velocity.y,g.player.velocity.x);
  const start=kind==="village"&&id==="castleCourtyard"&&Math.hypot(p.x,p.y)<280;
  for(let i=start?-2:0;i<60;i++){
    const angle=a+i*2.4,r=428+i%4*98;
    const o=i<0?{x:i===-2?204:-204,y:-619}:at(p,Math.cos(angle)*r,Math.sin(angle)*r*.8);
    const nodes=layouts[kind].offsets.map(([x,y])=>at(o,x,y));
    if(id==="castleCourtyard"&&districtAt(o.x,o.y).places.some(site=>
      nodes.some(q=>Math.abs(q.x-site.x)<143&&q.y<site.y+42&&q.y>site.y-221)))continue;
    if(g.wilds.bells.some(b=>distance(b,o)<280||nodes.some(q=>distance(b,q)<175)))continue;
    if(g.campaign?.points.some(q=>distance(q,o)<407))continue;
    if(kind!=="bridge"&&!clear(id,at(o,0,-139),123))continue;
    if(!clear(id,o,78)||!nodes.every(q=>clear(id,q,65)))continue;
    if(kind!=="keep"&&[-152,-80,84,150].some(x=>!clear(id,at(o,x,0))))continue;
    if(nodes.length>1&&distance(nodes[0],p)>distance(nodes[1],p))[nodes[0],nodes[1]]=[nodes[1],nodes[0]];
    if(!openLane(id,p,nodes[0]))continue;
    if(nodes.some((q,j)=>j>0&&!openLane(id,nodes[j-1],q)))continue;
    return {kind,...layouts[kind],o,nodes,stage:0,tiles:[]};
  }
}

export class Adventure {
  found=false;
  count=0;
  age=0;
  next=4.5;
  messageTime=0;
  reset(){
    this.band?.retire();
    this.band=null;this.site=null;this.next=4.5;this.age=0;
    this.messageTime=0;
  }
  get target(){
    const s=this.site;
    if(!s||s.done)return;
    if(s.kind==="keep"&&this.band?.leader&&!this.band.leader.isDead)return this.band.leader.position;
    return s.nodes[s.stage];
  }
  hint(){
    const s=this.site;
    if(s.kind==="keep")return this.band?"Slay the crowned captain":"Approach the gate";
    if(s.kind==="village")return "Touch gold bells   "+s.stage+"/2";
    if(s.kind==="bridge")return s.stage?"Reach the far bank":"Touch the first flame";
    return s.stage===2?"Enter the crypt":"Dash through seals   "+s.stage+"/2";
  }
  // One shared rune persists between floors, never between runs.
  finish(g){
    const s=this.site;
    if(!s||s.done)return;
    s.done=true;this.count++;
    this.patrolAt=this.age+(g.nightmare?18:26);
    const prize=!this.found;
    this.found=true;
    const coins=(prize?0:6)+(s.swift?4:0);
    g.coins+=coins;
    this.message=prize?(g.combat.craft.spell?"Forbidden rune":"Rune banked · Learn a spell"):"Ward restored";
    if(coins)this.message+="  +"+coins+" coins";
    this.messageTime=2.75;
    g.feedback.audio.play("evolution");
    g.feedback.spawnBurst(g.player.position.x,g.player.position.y,"#ffd576",14);
    g.combat.fx("finish",g.player.position,s.color,158,.63);
  }
  action(g){
    if(g.bossActive||g.entrance||g.combat.roads?.pending||g.expedition?.gate||
       g.state!=="playing"||g.player.isDead||g.player.downed||g.subBiomeSystem.stash)return;
    const s=this.site;
    if(s?.kind==="grave"&&!s.done&&s.stage===2&&distance(g.player.position,s.o)<136)return "crypt";
    if(this.found&&g.combat.craft.spell&&!g.combat.craft.spell.evolved)return "evolve";
  }
  input(g){
    const action=this.action(g);
    if(!action||(!g.input.wasKeyJustPressed("KeyC")&&!g.input.consumeUiClick(adventureButton)))return false;
    if(action==="crypt"){
      return g.subBiomeSystem.beginEnter(g,{instanceId:"whisper",adventure:true},{id:"undercroft"});
    }
    g.spellTable=new SpellTable(g,true);
    return true;
  }
  fallen(g,e){
    this.band?.fallen(g,e);
    if(this.site?.kind==="keep"&&!this.site.done){
      if(this.band?.leader===e){
        this.site.swift=!this.site.missed;this.finish(g);
      }else this.site.missed=true;
    }
  }
  // Each shortcut is optional. The ordinary route must work with any build.
  react(g,p,element){
    const s=this.site;
    if(!s||s.done||g.bossActive||g.combat.roads?.pending)return;
    const d=distance(p,s.o);
    let line;
    if(s.kind==="bridge"&&element==="ice"&&Math.abs(s.o.x-p.x)<353&&Math.abs(s.o.y-p.y)<152){
      if(!s.frozen)line="Bridge frozen";
      s.frozen=4.5;
    }else if(s.kind==="village"&&!s.stage&&element==="storm"&&distance(p,s.nodes[0])<=215){
      // Remote toll starts the same six-second clock as a physical crossing.
      s.first=this.age;s.stage=1;
      g.combat.fx("storm",s.nodes[0],"#9ceeff",152,.6);
      line="Thunder bell";
    }else if(s.kind==="grave"&&element==="shade"&&d<334&&this.band){
      if(!s.silenced)line="Graves sealed";
      s.silenced=5;
      this.band.ritual=this.band.channel=null;
      this.band.raise=Math.max(5,this.band.raise);
    }else if(s.kind==="keep"&&element==="ember"&&d<286&&this.band&&!s.scorched){
      s.scorched=true;line="Barricade burned";
      for(const e of this.band.troops){
        if(e.isDead)continue;
        e.order.cover=null;
        if(e.order.job!=="guard")continue;
        e.shield=null;e.order.attack=null;e.order.stagger=1.6;
        g.combat.hunt.specialists.delete(e);
        g.combat.fx("ember",e.position,"#ff9a55",104,.58);
      }
    }
    if(!line)return;
    g.combat.notice(g,s.o,line,s.color);
    g.combat.fx("finish",s.o,s.color,195,.8);
    g.feedback.audio.play("sanctuaryBell");
  }
  bridge(g,s,dt){
    const p=g.player.position;
    s.elapsed+=dt;
    const sign=Math.sign(s.nodes[1].x-s.o.x);
    for(let i=0;i<3;i++){
      const tile=s.tiles[i];
      if(tile.gone||s.frozen>0)continue;
      tile.t-=dt;
      if(tile.t>0)continue;
      tile.gone=true;
      g.combat.fx("pulse",tile,"#d993ff",89,.4);
      g.feedback.audio.play("shatter");
      g.hazardSystem.spawnExplosion(tile.x,tile.y,{radius:95,warnTime:.55,damage:g.nightmare?26:17,color:"#ff7754"});
    }
    if(Math.abs(p.y-s.o.y)>104)s.detour=true;
    s.missed=s.detour||s.elapsed>=1.65;
    if(sign*(p.x-s.o.x)>-65&&Math.abs(p.y-s.o.y)<=104)s.crossed=true;
    if(distance(p,s.nodes[1])<96){
      s.swift=!s.detour&&s.crossed&&s.elapsed<1.65;
      this.finish(g);
    }
  }
  update(g,dt,from){
    this.age+=dt;
    this.messageTime=Math.max(0,this.messageTime-dt);
    if(this.age>=1.8&&!this.loaded){this.loaded=true;loadAtlas();}
    this.band?.update(g,dt);
    if(g.player.downed||g.player.isDead||g.combat.roads?.pending||g.expedition?.gate)return;
    const id=g.worldMap.activeWorldId,p=g.player.position;
    if(!guardianByWorld[id])return;
    if(!this.site&&this.age>=this.next&&!g.bossActive){
      this.next=this.age+2;
      let kind=regions[id]??"keep";
      if(this.last===kind)kind=kind==="grave"?"keep":kind==="keep"?"bridge":"village";
      if(kind==="grave")loadCrypt();
      this.site=place(g,kind);
      if(this.site){this.last=kind;g.feedback.audio.play("crossroads");}
    }
    const s=this.site;
    if(g.bossActive||g.entrance||!s)return;
    // On long floors, a patrol can intercept the hero even after the site is cleared.
    if(s.done){
      if(this.age>=this.patrolAt&&(!this.band||!this.band.troops.length)&&
        g.enemies.length<=GameConfig.spawn.maxEnemies-8){
        this.patrolAt=this.age+(g.nightmare?25:35);
        const dir=this.age*2.4;
        this.band=new Warband(g,at(p,535*Math.cos(dir),535*Math.sin(dir)),"patrol");
        g.combat.notice(g,p,"Warband approaching","#ffe192");
      }
      return;
    }
    if(s.frozen)s.frozen=Math.max(0,s.frozen-dt);
    if(s.silenced)s.silenced=Math.max(0,s.silenced-dt);
    if(!this.band&&distance(p,s.o)<345&&g.enemies.length<=GameConfig.spawn.maxEnemies-8){
      this.band=new Warband(g,s.o,s.kind);
      if(!this.band.leader){this.band.retire();this.band=null;}
      else g.combat.notice(g,s.o,s.kind==="grave"||s.kind==="keep"?"Silence the necromancer":"Flank the shields",s.color);
    }
    if(s.kind==="keep"){
      // Retirement by the pursuit system is never a victory.
      if(this.band?.leader?.isDead){this.band.retire();this.band=null;}
      return;
    }
    if(s.kind==="village"&&s.stage===1&&this.age-s.first>6)s.missed=true;
    if(s.kind==="bridge"&&s.stage===1)return this.bridge(g,s,dt);
    const q=this.target;
    if(s.kind==="grave"&&(s.stage===2||!from))return;
    if(distance(p,q)>97&&(!from||distance(from,q)>97))return;
    s.stage++;
    if(s.kind==="village"){
      if(s.stage===1)s.first=this.age;
      else s.swift=!s.missed;
    }
    g.combat.fx("pulse",q,s.color,144,.52);
    g.feedback.audio.play(s.kind==="grave"?"shatter":"sanctuaryBell");
    if(s.kind==="bridge"){
      s.elapsed=0;
      const sign=Math.sign(s.nodes[1].x-s.o.x);
      s.tiles=[-1,0,1].map((i,j)=>({...at(s.o,sign*135*i,0),t:.43+.42*j}));
    }
    if(s.stage===s.nodes.length)this.finish(g);
  }
}
