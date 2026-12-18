import { chooseBanner,colorsAtHome } from "./BannerArt.js";
import { Rematch,practiceButton } from "./Rematch.js";
import { drawResident,residentArt } from "../assets/patrol/Residents.js";
import { frame,rect,text } from "./DenHall.js";
import { button } from "./MenuPanels.js";
import { orders,board,ready,sign } from "./Hearth.js";
import { gallery,painting,legends,empowered } from "./Legend.js";
import { TrainingYard } from "./TrainingYard.js";
import { petInfo,slots,fittedPose,icon,types } from "./Armory.js";
import { petPose,baseSheet,activeSlot } from "../assets/patrol/PetSkins.js";
import { warmPatrolImages } from "../assets/patrol/PatrolImages.js";
import { guardians } from "../config/BiomeBosses.js";
import { chapters } from "../config/ShatteredKingdom.js";
import { enemyArt } from "../assets/patrol/PatrolArt.js";
import { projects } from "./Kingdom.js";

const gold="#ffcf80",ivory="#fff1d0",jade="#91fbd6",soft="#dbc9bf";
const back=rect(42,36,261,98),door=rect(373,962,234,93);
const tabs=["Tavern","Yard","Home","Memorial"].map((name,i)=>({...rect(349+382*i,36,364,98),name}));
const choices=slots.map((_,i)=>rect(178+i*395,176,380,94));
const jobs=[0,1,2].map(i=>rect(1098,352+i*171,704,152));
const next=rect(736,848,235,98),action=rect(1100,863,698,103);
const targets=rect(1617,635,265,101);
const toggle=rect(339,858,525,116),cast=rect(1063,858,531,116);
const tributeLink=rect(257,165,505,104);
const stones=guardians.map((_,i)=>rect(1037+(i%5)*159,331+Math.floor(i/5)*158,145,146));
const panel=(ctx,b,color="#aa7845")=>frame(ctx,b,"#130e1ced",color,18);
const title=(ctx,str,x,y,max,size=33,color=ivory)=>text(ctx,str,x,y,size,color,"center",true,max);
const left=(ctx,str,x,y,max,size=29,color=ivory)=>text(ctx,str,x,y,size,color,"left",true,max);
const shade=(ctx,x,y,w,h)=>{
  ctx.fillStyle="#0d051072";ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,Math.PI*2);ctx.fill();
};
function pet(ctx,info,x,y,h,time,dir="down"){
  const {base,p,skin}=info,img=skin?.skin??baseSheet(base);
  if(!img?.width)return;
  const pose=petPose(img,base,dir,1);
  const body=fittedPose(pose,p,base,dir,1);
  shade(ctx,x,y,h*.34,h*.065);
  const dy=h*(1+.01*Math.sin(time*2.7+x));
  ctx.drawImage(body,x-h*.65,y-dy,h*1.3,dy);
}
const hosts=[
  {name:"Rowan",id:"reedwhisker",line:"The first bowl of stew is free.",reply:"The second costs a good story."},
  {name:"Sable",id:"nightshade",line:"My candles keep blowing out.",reply:"The bells ring even when the air is still."}
];
const tales=[
  [4],
  [0,"I left my shield at the gate.","Someone had to keep the rain off the pups."],
  [1,"I took the high road back.","You can see all ten towers from there."],
  [2,"I raced the bell home. I won.","The bell wants a rematch."],
  [3,"The wolves followed me home again.","Could we set three more places?"],
  [1,"Who took my best arrow?","It had a feather from the Moonwell."],
  [0,"Check the roof. I saw a raven","building a very expensive nest."],
  [5],
  [3,"I asked the dead for directions.","They still call this road a river."],
  [2,"Then we’d better build a bridge.","Hand me the big hammer."],
];
const reactions=[
  ["The gate held. I’m proud of you.","The shield can wait. Sit by the fire."],
  ["I heard that bell from the ridge.","Next time I’ll cover the high ground."],
  ["Save me a dance when the music starts.","We go again. After supper."],
  ["Even the ghosts are singing tonight.","The pack kept your seat warm."],
];
function dialogue(save){
  const h=save.hearth,l=h.last;
  if(l&&h.stories%11===0){
    const role=(l.role+1)%4;
    const win=l.result==="win"||l.result==="home"&&l.boss>=0;
    const first=l.result==="win"?chapters[l.chapter]?.name+" is safe.":
      l.result==="loss"?"That was a hard fight.":l.boss>=0?guardians[l.boss].name+" fell.":l.kills+" down on the road today.";
    return [role,first,reactions[role][win?0:1]];
  }
  const tale=tales[(h.stories-Math.floor(h.stories/11))%tales.length],host=hosts[tale[0]-4];
  if(!host)return tale;
  if(tale[0]===4&&h.seals)return [4,h.seals<2?"I’ve sewn your first banner.":"Your banner’s up by the gate.",h.seals<2?"One more seal and I’ll hang it.":h.seals+" sealed. Your table’s by the fire."];
  if(tale[0]===5&&save.journey.cleared)return [5,"I counted "+save.journey.cleared+" notes last night.",save.journey.cleared===10?"It sounded like home.":"Can you hear the next one?"];
  return [tale[0],host.line,host.reply];
}
export function visitTavern(input){
  return input.consumeUiClick(door)||input.wasKeyJustPressed("KeyH");
}
export function drawDoor(ctx,input,h){
  button(ctx,input,door,ready(h)?"Claim   ›":"Tavern   ›",ready(h),32);
}

export class District {
  tab=0;
  t=0;
  trial=true;
  solo=false;
  scores=new Map();
  get matchup(){return this.slot+(this.solo?"1":"3");}
  constructor(g){
    gallery("district");gallery("regalia");
    this.slot=activeSlot(g.saveData.selectedCharacter)??"guardian";
    const found=guardians.findIndex(b=>g.saveData.kingdom.restored.includes(b.id));
    this.stone=Math.max(0,found);
    this.animated=g.saveData.settings.campLife!==false&&!globalThis.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
  }
  train(g,go=false){
    gallery("legends");
    this.yard=new TrainingYard(g,petInfo(g.saveData,this.slot),this.trial,this.solo);
    if(go)this.yard.cast();
  }
  update(input,g,dt){
    this.t+=dt;
    if(this.practice){
      const action=this.practice.pick(g);
      if(action==="back")this.practice=null;
      else return action;
      return;
    }
    if(input.consumeUiClick(back)||input.wasPauseJustPressed())return "close";
    for(const [i,b] of tabs.entries()){
      if(input.consumeUiClick(b)){
        this.tab=i;
        if(i===3)warmPatrolImages();
        if(i===1)this.train(g);
        return;
      }
    }
    const save=g.saveData,h=save.hearth;
    if(this.tab===0){
      if(input.consumeUiClick(next)){
        h.stories++;g.saveSystem.save(save);g.feedback.audio.play("xpPickup");return;
      }
      const list=board(h);
      for(const [i,b] of jobs.entries())if(input.consumeUiClick(b)){
        if(h.order<0){sign(g,list[i]);g.feedback.audio.play("chestOpen");}
        return;
      }
      if(input.consumeUiClick(action)){
        if(ready(h)){this.award=orders[h.order][4];sign(g,h.order);this.until=this.t+2.5;}
        else if(h.order>=0){
          if(this.confirm>this.t){h.order=-1;h.progress=0;g.saveSystem.save(save);this.confirm=0;}
          else this.confirm=this.t+3;
        }
      }
      return;
    }
    if(this.tab===2)chooseBanner(g);
    if(this.tab===3){
      if(input.consumeUiClick(tributeLink)||input.wasKeyJustPressed("KeyR"))return "tribute";
      for(const [i,b] of stones.entries())if(input.consumeUiClick(b))this.stone=i;
      return;
    }
    for(const [i,b] of choices.entries())if(input.consumeUiClick(b)){
      this.slot=slots[i];
      if(this.tab===1)this.train(g);
      return;
    }
    if(this.tab===1){
      if(input.consumeUiClick(practiceButton)||input.wasKeyJustPressed("KeyR")){this.practice=new Rematch(g);return;}
      if(input.consumeUiClick(targets)){this.solo=!this.solo;this.train(g);}
      if(input.consumeUiClick(toggle)){this.trial=!this.trial;this.train(g);}
      if(input.consumeUiClick(cast)||input.wasKeyJustPressed("KeyV"))this.train(g,true);
      this.yard.update(dt);
      if(this.yard.finished&&!this.yard.recorded){
        this.scores.set(this.matchup+this.trial,this.yard.runTracker.damageDealt);
        this.yard.recorded=true;
      }
    }
  }

  draw(ctx,input,g){
    ctx.save();ctx.imageSmoothingEnabled=true;
    const save=g.saveData,time=this.animated?this.t:0;
    ctx.fillStyle="#231628";ctx.fillRect(0,0,1920,1080);
    painting(ctx,"district",this.tab,0,0,1920,1080);
    const fade=ctx.createLinearGradient(0,0,0,1080);
    fade.addColorStop(0,"#0c0715ed");fade.addColorStop(.36,"#10061709");
    fade.addColorStop(.62,"#08041600");fade.addColorStop(1,"#0e0718dd");
    ctx.fillStyle=fade;ctx.fillRect(0,0,1920,1080);
    if(this.animated){
      ctx.fillStyle=this.tab===3?"#b9ffff":"#ffdd8e";
      for(let i=0;i<34;i++){
        const r=(i*.618+time*.19)%1;
        ctx.globalAlpha=Math.sin(Math.PI*r)*.75;
        ctx.beginPath();ctx.arc(50+i*163%1820+14*Math.sin(time+i),878-520*r,2+i%3,0,Math.PI*2);ctx.fill();
      }
      ctx.globalAlpha=1;
    }
    if(this.practice){this.practice.draw(g,time);ctx.restore();return;}
    button(ctx,input,back,"‹  Square",false,36);
    tabs.forEach((b,i)=>button(ctx,input,b,b.name,i===this.tab,39));
    if(this.tab===1||this.tab===2)choices.forEach((b,i)=>{
      const info=petInfo(save,slots[i]);
      button(ctx,input,b,info.name,info.slot===this.slot,35);
    });
    if(this.tab===0)this.tavern(ctx,input,save,time);
    if(this.tab===1)this.training(ctx,input);
    if(this.tab===2)this.home(ctx,save,time);
    if(this.tab===3)this.memorial(ctx,input,save);
    ctx.restore();
  }

  tavern(ctx,input,save,time){
    const h=save.hearth,[speaker,line,reply]=dialogue(save);
    const host=hosts[speaker-4],who=host??petInfo(save,slots[speaker]);
    const other=[1,0,3,2][speaker]??0;
    const friend=petInfo(save,slots[other]);
    pet(ctx,friend,709,698,237,time,"left");
    if(host){
      shade(ctx,378,708,115,20);
      if(residentArt(host.id))drawResident(ctx,host.id,378,708,318+2*Math.sin(time*3));
    }else pet(ctx,who,367,718,310,time);
    panel(ctx,rect(69,715,942,258));
    left(ctx,who.name,112,766,553,41,who.spec?.color??gold);
    left(ctx,line,112,841,607,35);
    left(ctx,reply,112,909,598,33);
    button(ctx,input,next,"Talk  ›",false,34);
    panel(ctx,rect(1051,182,797,827));
    title(ctx,"The Gilded Paw",1450,250,723,53,gold);
    title(ctx,"S O L O    C O N T R A C T S     •     "+h.seals+" sealed",1450,315,707,26,soft);
    const list=board(h);
    jobs.forEach((b,i)=>{
      const id=list[i],[name,task,,goal,reward]=orders[id],on=h.order===id;
      const enabled=h.order<0||on;
      frame(ctx,b,on?"#16413c":enabled?"#321c29":"#1e1923",on?jade:enabled&&input.isMouseOver(b)?gold:"#895e41",13);
      left(ctx,name,b.x+33,b.y+49,435,36,enabled?gold:soft);
      left(ctx,task,b.x+33,b.y+106,445,29,enabled?ivory:soft);
      title(ctx,on?h.progress+" / "+goal:"+"+reward+" ore",b.x+589,b.y+52,183,33,on?jade:ivory);
      title(ctx,on?"+"+reward+" ore":enabled?"Accept  ›":"",b.x+589,b.y+106,184,28,gold);
    });
    if(h.order>=0)button(ctx,input,action,ready(h)?"Claim  +"+orders[h.order][4]+" ore":this.confirm>this.t?"Confirm   ·   Lose progress":"Abandon contract",ready(h),33);
    else title(ctx,this.until>this.t?"Contract sealed   ·   +"+this.award+" ore":"Choose one. Progress carries across runs.",1450,921,704,30,jade);
  }
  training(ctx,input){
    const y=this.yard,a=y.awakening,legend=legends[a.role];
    panel(ctx,rect(331,309,1258,152));
    if(this.trial){panel(ctx,rect(53,321,238,238),legend.color);painting(ctx,"legends",a.role,61,329,222,222);}
    title(ctx,(this.trial?legend.name:a.spec.move)+"    ·    "+y.runTracker.damageDealt+" damage    ·    "+y.hits+(y.hits===1?" hit":" hits"),960,360,1188,45,legend.color);
    title(ctx,this.trial?legend.detail:a.spec.detail,960,419,1195,31);
    y.draw(ctx);
    panel(ctx,rect(1617,309,265,303));
    title(ctx,"Last full cast",1749,356,237,30,gold);
    for(const [i,mode] of [false,true].entries()){
      title(ctx,mode?"Legend":"Base",1749,417+i*103,210,27,soft);
      title(ctx,this.scores.get(this.matchup+mode)??"—",1749,461+i*103,223,39,mode?legend.color:ivory);
    }
    panel(ctx,practiceButton,input.isMouseOver(practiceButton)?ivory:gold);
    title(ctx,"Guardian",174,650,247,39,gold);
    title(ctx,"rematches  ›",174,704,245,34);
    button(ctx,input,targets,this.solo?"1 target   ↻":"3 targets   ↻",false,33);
    button(ctx,input,toggle,this.trial?"Switch to base":"Try legendary",false,37);
    button(ctx,input,cast,a.active>0?"Recast":"Cast ultimate",true,39);
    panel(ctx,rect(877,871,173,91));
    title(ctx,y.time>0?Math.round(y.runTracker.damageDealt/y.time)+" DPS":"V",961,919,179,34,gold);
    title(ctx,"Practice only   ·   Finish a cast to compare damage   ·   No loot",960,1021,1100,27,soft);
  }
  home(ctx,save,time){
    const info=petInfo(save,this.slot),{p,role}=info;
    pet(ctx,info,545,866,save.trials?.banners.length?282:409,time);
    colorsAtHome(ctx,save.trials,time);
    panel(ctx,rect(967,310,856,681));
    title(ctx,info.name+"’s quarters",1395,382,764,50,gold);
    title(ctx,info.spec.name+"   ·   "+p.xp+" XP",1395,450,757,34,info.spec.color);
    p.equipped.forEach((id,i)=>{
      const x=1097+i*148;
      const img=id>=0&&icon(id);
      panel(ctx,rect(x-67,508,134,132));
      if(img)ctx.drawImage(img,x-62,512,124,124);
      title(ctx,id<0?types[i]:"+"+save.armory.levels[id],x,678,136,26,id<0?soft:gold);
    });
    title(ctx,legends[role].name+"   ·   "+(empowered(p)?"Ready":"300 XP + 3 matching pieces"),1395,751,758,32,empowered(p)?jade:ivory);
    const t=save.trophyStats;
    if(save.trials?.banners.length)title(ctx,"Tap a banner to fly or lower it",638,1005,557,29,ivory);
    title(ctx,"KINGDOM RECORDS",1395,838,751,28,gold);
    title(ctx,t.mostKills+" best kills   ·   "+t.bossesDefeated+" bosses   ·   "+save.hearth.seals+" seals",1395,914,765,32);
    const tier=Math.min(3,Math.floor(save.hearth.seals/2));
    if(tier){
      frame(ctx,rect(88,691,244,32),"#4e281c","#dda25e",5);
      for(let i=0;i<tier;i++)painting(ctx,"regalia",3,74+69*i,587,110,115);
    }
    panel(ctx,rect(133,886,705,86));
    title(ctx,["Hearth   ·   2 seals for a trophy","Bronze hearth   ·   Next at 4 seals","Tide hearth   ·   Next at 6 seals","Royal hearth   ·   All trophies"][tier],486,929,665,30,gold);
  }
  memorial(ctx,input,save){
    button(ctx,input,tributeLink,"Paw of Fame   ›",true,37);
    const restored=save.kingdom.restored;
    panel(ctx,rect(993,182,879,811));
    title(ctx,"Hall of the Fallen",1431,251,803,50,gold);
    stones.forEach((b,i)=>{
      const boss=guardians[i],won=restored.includes(boss.id);
      const art=enemyArt(boss.id);
      frame(ctx,b,i===this.stone?"#542132":"#21182a",i===this.stone?gold:won?boss.color:"#624856",14);
      if(art){
        ctx.globalAlpha=won?1:.19;
        ctx.drawImage(art.sprite,b.x+6,b.y+6,133,133);
        ctx.globalAlpha=1;
      }
      if(!won)title(ctx,i+1,b.x+72,b.y+76,100,40);
    });
    const boss=guardians[this.stone],won=restored.includes(boss.id);
    title(ctx,boss.name,1430,709,770,48,boss.color);
    title(ctx,chapters[this.stone].name+"    ·    "+boss.move,1430,773,791,31);
    title(ctx,won?projects[this.stone].name+" restored":"Defeat this guardian to raise a statue",1430,857,790,34,won?jade:soft);
    title(ctx,restored.length+" of 10 memorials",1430,927,701,28,gold);
    if(won){
      const art=enemyArt(boss.id);
      if(art){
        shade(ctx,510,873,271,42);
        painting(ctx,"regalia",2,211,677,598,401);
        ctx.drawImage(statue(art.sprite),251,285,519,519);
        title(ctx,boss.name,510,908,170,30,"#361b17");
      }
    }
  }
}
const statues=new WeakMap();
function statue(img){
  if(!statues.has(img)){
    const c=document.createElement("canvas");
    c.width=c.height=336;
    const g=c.getContext("2d");
    g.filter="grayscale(1) sepia(.23) brightness(1.4)";
    g.drawImage(img,0,0,336,336);
    statues.set(img,c);
  }
  return statues.get(img);
}
