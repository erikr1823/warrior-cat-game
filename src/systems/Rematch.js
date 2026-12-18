import { getXPRequirement } from "../entities/Player.js";
import { guardians } from "../config/BiomeBosses.js";
import { chapters } from "../config/ShatteredKingdom.js";
import { getWaveForTime } from "../config/WaveDefinitions.js";
import { getPlayableCatDefinition } from "../config/PlayableCatDefinitions.js";
import { kingdomArt } from "../assets/patrol/KingdomArt.js";
import { enemyArt } from "../assets/patrol/PatrolArt.js";
import { warmPatrolImages } from "../assets/patrol/PatrolImages.js";
import { petInfo } from "./Armory.js";
import { button } from "./MenuPanels.js";
import { frame,rect,tactics,text } from "./DenHall.js";
import { unlocked } from "./TrialBook.js";
import { formatTime } from "../core/MathUtils.js";
import { courtyardPositionBlocked } from "./CourtyardNavigation.js";
import { poolAt } from "../assets/environment/Bastions.js";

const gold="#ffd387",paper="#fff3d8",mint="#86f7d1";
export const practiceButton=rect(38,598,273,158);
const plaques=guardians.map((_,i)=>rect(910+i%5*182,333+Math.floor(i/5)*166,164,151));
const close=rect(59,48,337,108),start=rect(1310,843,496,126),drill=rect(914,843,370,126);
const modes=[rect(913,692,433,112),rect(1367,692,439,112)];
const retry=rect(988,714,484,124),exit=rect(448,714,484,124),resume=rect(658,552,604,115);
function portrait(c,b,x,y,h){
  const img=enemyArt(b.id)?.sprite;
  if(!img)return;
  const lamp=c.createRadialGradient(x,y,h*.08,x,y,h*.54);
  lamp.addColorStop(0,b.color+"90");lamp.addColorStop(1,b.color+"00");
  c.fillStyle=lamp;c.fillRect(x-h*.55,y-h*.55,h*1.1,h*1.1);
  c.drawImage(img,x-h/2,y-h/2,h,h);
}
export class Rematch {
  constructor(g){
    warmPatrolImages();
    this.map=kingdomArt("map");
    const last=g.saveData.trials?.last;
    this.boss=guardians.find(b=>b.id===last)??guardians.slice().reverse().find(b=>unlocked(g.saveData,b.id));
    this.hard=false;
    this.leader=petInfo(g.saveData)?.name??getPlayableCatDefinition(g.saveData.selectedCharacter).name;
  }
  pick(g){
    const i=g.input,key=k=>i.wasKeyJustPressed(k);
    if(i.consumeUiClick(close)||i.wasPauseJustPressed())return "back";
    for(const [n,b] of plaques.entries())if(i.consumeUiClick(b)){this.boss=guardians[n];return;}
    const dir=key("ArrowLeft")?-1:key("ArrowRight")?1:0;
    if(dir)this.boss=guardians[(this.boss.index+10+dir)%10];
    for(const [n,b] of modes.entries())if(i.consumeUiClick(b))this.hard=!!n;
    if(!unlocked(g.saveData,this.boss.id))return;
    this.drill=i.consumeUiClick(drill)||key("KeyD");
    if(this.drill||i.consumeUiClick(start)||key("Enter"))return "rematch";
  }
  draw(g,time){
    const c=g.context,i=g.input,b=this.boss,ch=chapters[b.index],ok=unlocked(g.saveData,b.id);
    c.save();c.imageSmoothingEnabled=true;
    c.fillStyle="#080715c9";c.fillRect(0,0,1920,1080);
    button(c,i,close,"‹   Training Yard",false,35);
    text(c,"Guardian rematches",959,101,63,paper,"center",true);
    text(c,"Practice   ·   No loot",1630,101,32,mint,"center",true);
    frame(c,rect(69,205,758,802),"#170f21",b.color,30);
    c.save();c.clip();
    const m=this.map;
    if(m?.naturalWidth){
      const k=m.naturalWidth/1536;
      const left=Math.max(0,Math.min(966,ch.x-285)),top=Math.max(0,Math.min(409,ch.y-308));
      c.drawImage(m,left*k,top*k,570*k,615*k,69,205,758,802);
    }
    const fade=c.createLinearGradient(0,200,0,915);
    fade.addColorStop(0,"#140e2080");fade.addColorStop(.26,"#150b1b22");
    fade.addColorStop(.72,"#100b1de0");fade.addColorStop(1,"#120b1c");
    c.fillStyle=fade;c.fillRect(69,205,758,802);
    portrait(c,b,447,446+Math.sin(time*1.65)*5,500);
    c.restore();
    text(c,b.name,449,717,65,paper,"center",true,710);
    text(c,ch.name+"    ·    "+b.move,449,788,34,b.color,"center",true,699);
    const words=tactics[b.id].split(" ");
    const mid=words.reduce((best,_,j)=>Math.abs(words.slice(0,j).join(" ").length-tactics[b.id].length/2)<
      Math.abs(words.slice(0,best).join(" ").length-tactics[b.id].length/2)?j:best,1);
    for(const n of [0,1])text(c,(n?words.slice(mid):words.slice(0,mid)).join(" "),449,876+n*49,36,paper,"center",false,676);
    text(c,"Choose a rival",909,255,47,gold,"left",true);
    text(c,"Lead pet   ·   "+this.leader,1806,258,33,paper,"right",true,440);
    plaques.forEach((r,n)=>{
      const o=guardians[n],active=o===b,known=unlocked(g.saveData,o.id);
      frame(c,r,active?"#543040":"#151221",active?gold:known?o.color:"#694953",17);
      c.globalAlpha=known?1:.39;portrait(c,o,r.x+82,r.y+72,141);c.globalAlpha=1;
      if(!known)text(c,"Locked",r.x+82,r.y+124,27,paper,"center",true);
      if(active){c.fillStyle=gold;c.fillRect(r.x+28,r.y+147,108,6);}
    });
    modes.forEach((r,n)=>button(c,i,r,n?"Nightmare":"Normal",this.hard===!!n,37));
    if(ok){
      button(c,i,drill,"Wave drill",false,38);
      button(c,i,start,"Fight   ›",true,44);
      text(c,"Drill   ·   Counter three red waves with Dash",1361,1016,30,mint);
    }else text(c,"Meet "+b.name+" in battle to unlock practice.",1360,902,35,gold,"center",true,898);
    c.restore();
  }

  // Use the live combat code with an isolated save and no score submission.
  // Keep the district instance so that returning preserves the training yard.
  begin(g){
    this.original??={data:g.saveData,store:g.saveSystem,night:g.nightmare};
    g.rematch=this;
    g.saveData=structuredClone(this.original.data);
    g.saveSystem={save(){}};
    for(const service of [g.metaCurrencySystem,g.clanReputationSystem])service.bindSaveData(g.saveData);
    g.startRun(this.hard);
    g.debugRun=true;
    g.survivalTime=0;
    g.combat.roads=null;
    const wave=g.spawner.waveDirector;
    wave.setRoute(getWaveForTime(0),this.boss);
    wave.update(0,0);
    g.applyWorldTheme(wave.getCurrentWorld(0));
    g.combat.world=this.boss.world;
    g.player.level=5;
    g.player.xpToNextLevel=getXPRequirement(5);
    if(g.awakening)g.awakening.charge=100;
    g.seenIntros.add(this.boss.id);
    const b=g.spawner.bossDirector.spawnBoss(g);
    this.foe=b;
    b.maxHealth=b.health=Math.round((1400+105*this.boss.index)*(this.hard?1.55:1));
    b.huntRank=this.boss.index;
    const p=g.player.position;
    for(let k=0;k<20;k++){
      const q={x:p.x-395*Math.cos(k*2.4),y:p.y+395*Math.sin(k*2.4)};
      if(!poolAt(this.boss.world,q)&&!courtyardPositionBlocked(q.x,q.y,70,this.boss.world)){
        Object.assign(b.position,q);break;
      }
    }
    if(this.drill){
      b.bossPhase=2;b.health=Math.ceil(.57*b.maxHealth);
      b.controller=()=>true;
    }
    this.won=false;
    g.bossActive=true;
    g.entrance=null;
    g.spawner.bossDirector.announcement=null;
    g.input.clearClick();
  }
  finish(g,won){
    if(g.state==="gameOver")return;
    g.state="gameOver";this.won=won;
    if(won)g.feedback.audio.play("evolution");
    g.input.clearClick();
  }
  menu(g){
    const i=g.input,paused=g.state==="paused";
    if(paused&&(i.wasPauseJustPressed()||i.consumeUiClick(resume)))return g.resumeFromPause();
    if(i.consumeUiClick(exit)||(!paused&&i.wasPauseJustPressed())){
      g.rematch=null;
      g.nightmare=this.original.night;
      g.pauseMenu.reset();
      g.resetRun();
      g.saveData=this.original.data;g.saveSystem=this.original.store;
      this.original=null;this.foe=null;
      for(const service of [g.metaCurrencySystem,g.clanReputationSystem])service.bindSaveData(g.saveData);
      g.state="menu";i.clearClick();
      return;
    }
    if(i.consumeUiClick(retry)||i.wasKeyJustPressed("Enter"))this.begin(g);
  }
  overlay(g){
    const c=g.context,b=this.boss,n=g.combat.reversals;
    c.save();
    if(g.state==="playing"){
      frame(c,rect(18,16,351,108),"#140d21fa",b.color,14);
      text(c,this.drill?"Wave drill":"Practice",193,49,32,gold,"center",true);
      text(c,n+(this.drill?" / 3 counters":" waves turned"),193,93,28,paper);
    }else{
      const paused=g.state==="paused";
      c.fillStyle="#080413cd";c.fillRect(0,0,1920,1080);
      frame(c,rect(339,153,1242,766),"#160f21f7",b.color,33);
      portrait(c,b,547,332,257);
      text(c,paused?"Practice paused":this.won?(this.drill?"Drill complete":"Victory"):"Try again",1076,293,66,paper,"center",true,767);
      text(c,b.name+"   ·   "+formatTime(g.survivalTime)+"   ·   "+n+" counters",1076,399,38,b.color,"center",true,749);
      if(paused)button(c,g.input,resume,"Resume",true,37);
      else {
        text(c,this.drill?"Dash into the red edge as it reaches your paws.":tactics[b.id],960,524,34,gold,"center",true,1150);
        text(c,"Practice only   ·   No rewards or scores",960,618,33,mint);
      }
      button(c,g.input,exit,"‹   Rivals",false,41);
      button(c,g.input,retry,"Retry",!paused,41);
    }
    c.restore();
  }
}
