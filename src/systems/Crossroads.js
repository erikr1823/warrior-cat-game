import { CursedRoad,wagerInput } from "./CursedRoad.js";
import { chapters } from "../config/ShatteredKingdom.js";
import { getWaveForTime } from "../config/WaveDefinitions.js";
import { kingdomArt } from "../assets/patrol/KingdomArt.js";
import { enemyArt } from "../assets/patrol/PatrolArt.js";
import { items } from "./Armory.js";
import { roadCards, enterRoad, blessingBox, drawRoads } from "./RoadArt.js";

export const paths={
  wild:{name:"Cursed Forest",risk:"HASTE",danger:"The horde moves 18% faster.",reward:"Earn 4 bonus coins every 25 kills.",color:"#ff9e7a"},
  crypt:{name:"Forgotten Crypt",risk:"AMBUSH",danger:"Two skeletal packs stalk you.",reward:"Hunt both captains for a rare chest.",color:"#c7abff"},
  haven:{name:"Warrior’s Sanctuary",risk:"REFUGE",danger:"Rest now or offer 12 coins.",reward:"Restore 25% HP on arrival.",color:"#94f5c8"},
  elite:{name:"Elite Territory",risk:"BLOOD HUNT",danger:"Two elite hunters enter together.",reward:"Defeat both for Tide gear or 8 ore.",color:"#ffc66e"}
};
const roll=list=>list[Math.floor(Math.random()*list.length)];
const forest=c=>[1,2].includes(c.index);
const crypt=c=>[3,4,7,9].includes(c.index);

// The story and timed expeditions keep their own itineraries. An endless
// patrol deals unseen destinations until Ossaryn, then starts a new circuit.
export class Crossroads{
  visited=new Set();
  kills=0;
  reset(g){
    this.release(g);
    this.pending=this.limit=this.active=null;
    this.earned=this.preview=null;this.choosing=false;
    this.visited.clear();
    g.spawner.waveDirector.route=null;
  }
  release(g){
    this.curse?.clear(g);
    this.curse=this.bound=null;
    if(this.blessed)g.player.dashCooldownScale/=.76;
    this.blessed=false;
    this.captains=0;
    this.waves=[];
  }
  victory(g,boss){
    if(this.pending)return;
    this.earned=this.curse?.finish(g);
    this.curse=this.bound=null;this.choosing=false;
    const wave=g.spawner.waveDirector.waveAt(g.biomeTime);
    this.visited.add(boss.guardian.index);
    const next=getWaveForTime(wave.endTime+.02);
    if(this.visited.size>=10)this.visited.clear();
    const pool=chapters.filter(c=>c.index!==9&&!this.visited.has(c.index)&&c.index!==boss.guardian.index);
    // Keep the early choices approachable without fixing the order of every run.
    const left=pool[0]??chapters[9];
    const right=roll(pool.slice(1,4))??left;
    const first=forest(left)?"wild":crypt(left)?"crypt":roll(["haven","elite"]);
    const other=forest(right)&&first!=="wild"?"wild":crypt(right)&&first!=="crypt"?"crypt":
      roll(["haven","elite"].filter(id=>id!==first));
    this.options=[{chapter:left,id:first},{chapter:right,id:other}];
    for(const o of this.options){
      o.path=paths[o.id];
      o.art=enemyArt(o.chapter.boss.id);
    }
    this.map=kingdomArt("map");
    this.limit=wave.endTime-.001;
    this.pending={boss,at:g.survivalTime+2.25,next};
    this.selected=-1;this.offer=false;
    g.player.invincibilityTime=Math.max(g.player.invincibilityTime,2.8);
  }
  open(g){
    if(!this.pending||g.survivalTime<this.pending.at||g.subBiomeSystem.stash||g.state!=="playing")return false;
    g.state="crossroads";
    this.time=0;
    g.input.clearClick();
    g.feedback.audio.play("crossroads");
    return true;
  }
  menu(g,dt){
    this.time+=dt;
    const input=g.input,key=k=>input.wasKeyJustPressed(k);
    if(this.time<.22){input.clearClick();return;}
    if(wagerInput(g,this))return;
    for(let i=0;i<2;i++){
      if(input.consumeUiClick(roadCards[i])||key("Digit"+(i+1))||key(i?"ArrowRight":"ArrowLeft")){
        if(this.selected!==i)this.bound=null;
        this.selected=i;this.offer=false;
        g.feedback.audio.play("xpPickup");
        return;
      }
    }
    if(this.selected<0)return;
    if(this.options[this.selected].id==="haven"&&(input.consumeUiClick(blessingBox)||key("KeyB"))){
      if(g.coins>=12)this.offer=!this.offer;
      return;
    }
    if(input.consumeUiClick(enterRoad)||key("Enter")||key("Space"))this.travel(g);
  }
  travel(g){
    const choice=this.options[this.selected];
    if(!choice||!this.pending||g.state!=="crossroads")return;
    const floor=this.pending.next,sp=g.spawner;
    const o=this.bound;
    this.release(g);
    if(o)this.curse=new CursedRoad(o);
    this.active=choice;
    this.pending=null;this.limit=null;this.kills=0;
    sp.waveDirector.setRoute(floor,choice.chapter);
    // Skipping the quiet tail of a floor must never award survival time.
    sp.overtime=g.survivalTime-floor.startTime-.001;
    sp.bossDirector.floorEnd=Infinity;
    sp.bossDirector.announcement=null;
    sp.waveDirector.update(g.biomeTime,0);
    const world=sp.waveDirector.getCurrentWorld(g.biomeTime);
    g.applyWorldTheme(world);
    g.front.reset(world.id);
    g.resolveCourtyardActors();
    const p=g.player;
    // Preserve loot and open quests. Leave attacks and ordinary pursuers behind.
    for(const e of g.enemies){
      if(e.road){e.isDead=true;e.deathLinger=0;continue;}
      if(e.isDead||e.cursed||e.isBoss||e.tag||e.poiTag||e.eventId||e.isTreasureGoblin)continue;
      if(e.role&&!e.isEliteModified){e.isDead=true;e.deathLinger=0;}
    }
    g.hazardSystem.reset();
    for(const b of g.projectiles){b.alive=false;b.isDead=true;}
    for(const chest of g.chests)if(!chest.isDead&&chest.tier==="boss"){
      Object.assign(chest.position,p.position);
      chest.baseY=p.position.y;
    }
    g.bossActive=false;
    g.state="playing";g.input.clearClick();
    this.arrived=g.survivalTime;
    p.invincibilityTime=Math.max(p.invincibilityTime,1.4);
    if(choice.id==="haven"){
      if(this.offer&&g.coins>=12){
        this.blessed=true;g.coins-=12;p.dashCooldownScale*=.76;
      }else p.health=Math.min(p.maxHealth,p.health+Math.ceil(p.maxHealth*.25));
    }
    if(choice.id==="elite")this.waves=[4,4];
    if(choice.id==="crypt")this.waves=[4,14];
    g.feedback.audio.play("sanctuaryBell");
    g.combat.legend.arrive(g,choice);
  }
  modify(e){
    if(this.pending||!this.active)return;
    if(this.active.id==="wild")e.speed*=1.18;
  }
  update(g,dt,from){
    this.curse?.update(g,dt,from);
    if(this.pending||!this.waves?.length)return;
    while(this.waves.length&&g.survivalTime-this.arrived>=this.waves[0]){
      this.waves.shift();
      const place=()=>g.spawner.getSpawnPosition(g.player.position,g.camera,g);
      const elite=this.active.id==="elite";
      const captain=g.wilds.summon(g,this.waves.length?"shell":"fox",place());
      captain.road=this.active;
      captain.cursed=true;
      captain.health=captain.maxHealth=Math.ceil(captain.health*(elite?1.85:1.15));
      if(!elite)for(let i=0;i<7;i++){
        const e=g.spawner.spawnEnemy(g,place());
        e.worldId="ancientCrypt";e.speed*=1.12;
      }
      g.combat.notice(g,g.player.position,elite?"Elite hunter":"Crypt ambush",this.active.path.color);
    }
  }
  kill(g,e){
    const o=this.active;
    if(!o||this.pending||e.isBoss)return;
    if(o.id==="wild"&&++this.kills%25===0){
      g.coins+=4;
      g.combat.notice(g,e.position,"+4 coins",o.path.color);
    }
    if(e.road!==o)return;
    if(++this.captains<2){
      g.combat.notice(g,e.position,"Hunter down   1 / 2",o.path.color);
      return;
    }
    if(o.id==="crypt"){
      g.chestDropSystem.spawn(g,e.position.x,e.position.y,"rare");
      return;
    }
    const a=g.saveData.armory;
    const item=items.find(i=>i.set===1&&a.levels[i.id]<0);
    if(!g.godMode&&!g.debugRun&&!g.debugStartSurvivalTime){
      if(item){a.levels[item.id]=0;a.learned[item.id]=true;}
      else a.ore+=8;
      g.saveSystem.save(g.saveData);
    }
    g.combat.notice(g,g.player.position,item?.name??"+8 ore",o.path.color);
  }
  draw(g){drawRoads(g.context,g,this);}
}
