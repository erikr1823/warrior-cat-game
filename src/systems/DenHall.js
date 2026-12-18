import { residentArt, drawResidentPortrait } from "../assets/patrol/Residents.js";
import { favorFor } from "./Kingdom.js";
import { openingArt } from "../assets/patrol/PatrolImages.js";
import { petPose, activeSlot, wornPet, petSlots, petProfile } from "../assets/patrol/PetSkins.js";
import { masteryPaths, masteryRank, milestones } from "./HeroMastery.js";
import { guardians } from "../config/BiomeBosses.js";
import { getWorldDefinition } from "../config/WorldDefinitions.js";
import { enemyArt, stamp, iconFor } from "../assets/patrol/PatrolArt.js";
import { formatTime } from "../core/MathUtils.js";
import { drawStartingCards, drawBranchIcon, lootArt } from "./PatrolUI.js";
import { routeFor } from "../config/Arsenal.js";
import { getAllWeaponIds } from "../config/WeaponDefinitions.js";
import { CAMP_BUILDINGS } from "../config/CampBuildingDefinitions.js";
import { computeDenLayout } from "./WarriorsDenUI.js";
import { drawWrappedText } from "../config/UITheme.js";

const sheet = new Image();
sheet.src = new URL(openingArt("../assets/patrol/heroes.webp"), import.meta.url).href;
const gold = "#f2c477", white = "#fff1d3", soft = "#d3bdad";
const art = { odin:0, bramblepaw:1 };
const campSections = [
  ["TRAINING", "trainingHollow","medicineCatDen","merchantStall"],
  ["CLAN", "leadersDen","clanMembers","eldersTree"],
  ["COLLECTION", "relicShrine","discoveryJournal","trophyHall"],
];
export const rect = (x,y,width,height) => ({x,y,width,height});

// Coordinates are in the same fixed resolution as the game canvas and pointer.
export function hallLayout(width,height,tab="overview") {
  const layout = computeDenLayout(width,height);
  layout.contentRect = rect(345,112,width-380,height-144);
  layout.backButton = rect(34,912,246,62);
  layout.mainMenuButton = rect(370,30,190,52);
  layout.tabs = campSections.flatMap(([, ...ids],section) => ids.map((id,i) => ({
    ...rect(20,211+section*239+i*60,280,56), id,
    name:CAMP_BUILDINGS.find(b=>b.id===id).name,
  })));
  if (tab === "overview") return homeLayout(layout);
  if (tab === "mastery") return masteryLayout(layout);
  if (tab !== "loadout") return layout;
  layout.backButton = {...rect(1650,54,166,62),name:"Back"};
  layout.tabs = [{...rect(1450,54,180,62),name:"Mastery",id:"mastery"}];
  layout.info = rect(1050,773,624,62);
  layout.cards = getAllWeaponIds().map((id,i) => ({
    ...rect(906+(i%2)*465,302+Math.floor(i/2)*236,445,216),id,
  }));
  layout.start = rect(1017,872,690,92);
  return layout;
}

export function heroButtons(game) {
  const entries=game.playableCatSystem.getDisplayEntries(game.saveData).filter(e=>e.canSelect);
  const result=[];
  function card(id,column,slot=null) {
    const pet=slot?petProfile(slot):null;
    const base=entries.find(e=>e.id===(pet?.base??id));
    const selected=base.selected && slot===activeSlot(base.id);
    const name=slot?pet?.name??base.name:base.name;
    result.push({...rect(37+column*185,851,175,139),entry:{...base,selected,slot,pet,name}});
  }
  card("bramblepaw",0,petSlots[0]);
  card("bramblepaw",1,"bruce");
  card("odin",2,"guardian");
  card("odin",3,petSlots[1]);
  const extra=entries.filter(e=>!petSlots.includes(e.id));
  extra.forEach((entry,i)=>result.push({...rect(37+i*185,740,175,100),entry}));
  return result;
}

export function text(ctx,value,x,y,size,color=white,align="center",serif=false,max=900) {
  ctx.textAlign=align;
  ctx.textBaseline="middle";
  ctx.fillStyle=color;
  ctx.font=serif ? "bold "+size+"px Georgia" : "600 "+size+"px Arial";
  ctx.fillText(value,x,y,max);
}

function line(ctx,x,y,w,color="#846345") {
  ctx.fillStyle=color;
  ctx.fillRect(x,y,w,1.5);
}

export function frame(ctx,box,fill,stroke,r=12) {
  const {x,y,width:w,height:h}=box;
  ctx.beginPath();
  ctx.moveTo(x+r,y);
  ctx.lineTo(x+w-r,y);ctx.lineTo(x+w,y+r);ctx.lineTo(x+w,y+h-r);
  ctx.lineTo(x+w-r,y+h);ctx.lineTo(x+r,y+h);ctx.lineTo(x,y+h-r);
  ctx.lineTo(x,y+r);ctx.closePath();
  ctx.fillStyle=fill;ctx.fill();
  ctx.strokeStyle=stroke;ctx.lineWidth=2;ctx.stroke();
}

export function portrait(ctx,entry,previews,box,small=false) {
  const {x,y,width:w,height:h}=box;
  const pet=entry.pet;
  if(pet){
    const pose=petPose(pet.skin,entry.id,"down",1);
    ctx.save();
    ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();
    if(small) {
      ctx.fillStyle="#35212b";ctx.fillRect(x,y,w,h);
      ctx.drawImage(pose,172,0,176,176,x,y,w,h);
    } else {
      ctx.drawImage(pose,x+w/2-h*.79,y+26,h*1.58,h*1.215);
    }
    ctx.restore();
    return;
  }
  if (residentArt(entry.id)) return drawResidentPortrait(ctx,entry.id,box,small);
  const half=art[entry.id];
  if (sheet.complete && sheet.naturalWidth && half != null) {
    const W=sheet.naturalWidth/2,H=sheet.naturalHeight;
    if (small) ctx.drawImage(sheet,W*(half+0.17),H*0.02,W*0.66,H*0.50,x,y,w,h);
    else ctx.drawImage(sheet,half*W+2,0,W-4,H,x,y,w,h);
  } else {
    previews.ensurePreview(entry.spriteSetId);
    const img=previews.previews[entry.spriteSetId];
    if (!img?.width) return;
    const side=Math.min(w,h)*0.9;
    ctx.drawImage(img,x+(w-side)/2,y+(h-side)/2,side,side);
  }
}

function drawHero(ctx,game,previews,input) {
  const buttons=heroButtons(game);
  const hero=buttons.find(b=>b.entry.selected)?.entry ?? buttons[0].entry;
  portrait(ctx,hero,previews,rect(0,0,805,1080));
  const light=ctx.createLinearGradient(0,430,0,1040);
  light.addColorStop(0,"#100a1700");
  light.addColorStop(0.54,"#100a17de");
  light.addColorStop(1,"#0d0a15");
  ctx.fillStyle=light;ctx.fillRect(0,430,805,650);
  const odin=hero.id==="odin";
  ctx.save();
  ctx.shadowColor="#050308";ctx.shadowBlur=12;
  const lifted=buttons.length>4?106:0;
  text(ctx,hero.name,403,634-lifted,78,white,"center",true,680);
  text(ctx,hero.passiveLabel,403,705-lifted,25,gold);
  text(ctx,(odin?"Iron Oath":"Starfall")+(input.isTouchEnabled()?"":"   ·   E"),403,760-lifted,34,white,"center",true);
  text(ctx,odin?"Slam the ground and shield yourself.":"Fire a fan of piercing shots.",403,809-lifted,24,soft);
  ctx.restore();
  for (const b of buttons) {
    const entry=b.entry, hover=input.isMouseOver(b);
    frame(ctx,b,entry.selected?"#59252a":"#151320",entry.selected?gold:hover?white:"#7a5648");
    if (entry.slot && !entry.pet && !["guardian","bruce"].includes(entry.slot)) {
      text(ctx,"+",b.x+b.width/2,b.y+48,63,gold);
      text(ctx,"Add pet "+(petSlots.indexOf(entry.slot)+1),b.x+b.width/2,b.y+105,28,white,"center",true,158);
      continue;
    }
    if (b.height===139) {
      portrait(ctx,entry,previews,rect(b.x+47,b.y+6,81,81),true);
      text(ctx,entry.name,b.x+b.width/2,b.y+110,31,entry.selected?gold:white,"center",true,157);
      continue;
    }
    const named=b.width>=195;
    portrait(ctx,entry,previews,rect(b.x+(named?10:(b.width-78)/2),b.y+8,78,78),true);
    if(named) text(ctx,entry.name,b.x+95+(b.width-95)/2,b.y+47,31,entry.selected?gold:white,"center",true,b.width-108);
    else if(hover) text(ctx,entry.name,403,1002,22,gold);
  }
}

function drawLoadout(ctx,input,layout,selected,details,night) {
  const route=routeFor({weaponId:selected});
  text(ctx,"Loadout",906,85,49,white,"left",true);
  line(ctx,906,150,910);
  for(const button of [layout.tabs[0],layout.backButton]) {
    const hot=input.isMouseOver(button);
    frame(ctx,button,hot?"#512532":"#19121f",hot?gold:"#986548");
    text(ctx,button.name,button.x+button.width/2,button.y+32,25,hot?white:gold,"center",true);
  }
  text(ctx,details?route.base.name:"Choose your starting power",1362,232,40,white,"center",true);
  if(!details) drawStartingCards(ctx,layout.cards,selected,input);
  else {
    route.branches.forEach((branch,i)=>{
      const y=313+142*i;
      drawBranchIcon(ctx,route,i,967,y+42,96);
      text(ctx,"Rank 2    /    "+branch[1],1048,y+8,30,route.color,"left",true);
      ctx.font="25px Arial";ctx.fillStyle=white;ctx.textAlign="left";ctx.textBaseline="top";
      drawWrappedText(ctx,branch[2],1048,y+39,747,30,3);
    });
    line(ctx,906,580,910);
    text(ctx,"Rank "+route.evolution.requiredLevel+"   +   "+route.relic.name,1362,623,22,gold);
    text(ctx,route.evolution.evolvedName,1362,672,38,route.color,"center",true);
    text(ctx,route.evolution.description,1362,726,24,soft,"center",false,895);
  }
  const b=layout.info;
  text(ctx,details?"‹   Back to powers":"View "+route.base.name+" upgrades   ›",1362,b.y+31,25,input.isMouseOver(b)?white:gold,"center",true);
  const start=layout.start,hot=input.isMouseOver(start);
  const gloss=ctx.createLinearGradient(0,start.y,0,start.y+92);
  gloss.addColorStop(0,hot?"#df6427":"#af3720");gloss.addColorStop(1,"#551421");
  frame(ctx,start,gloss,hot?white:gold,21);
  frame(ctx,rect(start.x+6,start.y+6,678,80),"#0000","#ffcf7866",18);
  text(ctx,night?"Begin Nightmare":"Begin Patrol",1362,start.y+46,38,white,"center",true);
  if(!input.isTouchEnabled())text(ctx,"Press Enter to begin",1362,1015,20,soft);
}

const hearth = new Image();
hearth.src = new URL(openingArt("../assets/patrol/hearth.webp"),import.meta.url).href;

function homeLayout(layout) {
  layout.backButton = rect(94,39,158,96);
  layout.expedition = rect(1052,915,664,112);
  layout.spellcraft=rect(790,39,368,96);
  layout.armory=rect(265,39,183,96);
  layout.workshop = rect(461,39,309,96);
  layout.start = rect(108,704,662,102);
  layout.tabs = [
    {...rect(108,322,662,126),id:"loadout",name:"Loadout"},
    {...rect(108,833,318,103),id:"mastery",name:"Hero Mastery"},
    {...rect(452,833,318,103),id:"trainingHollow",name:"Manage Camp"},
  ];
  layout.modes = [
    {...rect(108,512,331,81),nightmare:false,name:"Normal"},
    {...rect(439,512,331,81),nightmare:true,name:"Nightmare"},
  ];
  return layout;
}

// The hearth is a quiet backdrop. Keep navigation together, away from the
// faces. Repaint the large illustration only when its source or mode changes.
let backdrop, backdropKey;
function drawHearth(ctx,input,game,layout) {
  const night=game.warriorsDen.nightmare;
  // Dimensions can be available while a WebP is still streaming. Never cache
  // the unfinished image as the final backdrop for a direct invitation.
  const ready = hearth.complete && hearth.naturalWidth > 0;
  const key = ready + "-" + night;
  if (key!==backdropKey) {
    backdrop??=document.createElement("canvas");
    backdrop.width=1920; backdrop.height=1080;
    const brush=backdrop.getContext("2d",{alpha:false});
    brush.fillStyle="#0d0b14";brush.fillRect(0,0,1920,1080);
    if (ready) brush.drawImage(hearth,220,-86,2304,1296);
    if (night) {
      brush.fillStyle="#a8003650";brush.fillRect(0,0,1920,1080);
    }
    const edge=brush.createLinearGradient(0,0,0,1080);
    edge.addColorStop(0,"#07040a77");edge.addColorStop(.34,"#13091600");
    edge.addColorStop(.78,"#11061400");edge.addColorStop(1,"#080410bb");
    brush.fillStyle=edge;brush.fillRect(0,0,1920,1080);
    const veil=brush.createLinearGradient(0,0,1080,0);
    veil.addColorStop(0,night?"#190912":"#100e18");
    veil.addColorStop(.48,night?"#180910":"#100e18");
    veil.addColorStop(.69,night?"#180910ed":"#100e18f7");
    veil.addColorStop(.88,"#160a174d");veil.addColorStop(1,"#13091600");
    brush.fillStyle=veil;brush.fillRect(0,0,1080,1080);
    backdropKey=key;
  }
  ctx.drawImage(backdrop,0,0);
  const t=performance.now()*.00018;
  for (let i=0;i<24;i++) {
    const p=(t*(.65+i%4*.16)+i*.61)%1;
    ctx.globalAlpha=.84*Math.sin(p*Math.PI);
    ctx.fillStyle=night?"#ff5256":"#ffe39a";
    ctx.fillRect(878+((i*173)%1020)+16*Math.cos(i+p*6),970-730*p,2+i%3,4+i%4);
  }
  ctx.globalAlpha=1;
  text(ctx,"‹  Back",108,86,33,input.isMouseOver(layout.backButton)?white:soft,"left",true);
  const forgeHot=input.isMouseOver(layout.armory);
  frame(ctx,layout.armory,forgeHot?"#663c26":"#402126",gold,13);
  text(ctx,"Armory",356,87,32,white,"center",true);
  const shopHot=input.isMouseOver(layout.workshop);
  frame(ctx,layout.workshop,shopHot?"#5c2728":"#211523",shopHot?white:"#b78650");
  text(ctx,"Pet Workshop",615,87,32,shopHot?white:gold,"center",true);
  const accent=night?"#ff847e":gold;
  text(ctx,"Warrior’s Den",104,218,85,white,"left",true,693);

  const save=game.saveData;
  const id=save.selectedCharacter;
  const entry=heroButtons(game).find(b=>b.entry.selected)?.entry;
  const favor=favorFor(save.kingdom.favor);
  const power=routeFor({weaponId:save.startingWeapon}).base.name + (favor?"  ·  "+favor.favor:"");
  const rank=masteryRank(save.heroMastery[id]?.xp??0);
  const hot=input.isMouseOver(layout.tabs[0]);
  frame(ctx,layout.tabs[0],hot?"#462730":"#211522dc",hot?gold:"#845d46",14);
  if (entry) {
    ctx.save();
    ctx.beginPath();ctx.arc(177,384,51,0,2*Math.PI);ctx.clip();
    portrait(ctx,entry,game.warriorsDen.characterSelect,rect(116,327,122,125),true);
    ctx.restore();
    ctx.strokeStyle=gold;ctx.lineWidth=2;
    ctx.beginPath();ctx.arc(177,384,52,0,2*Math.PI);ctx.stroke();
  }
  const name=entry?.name??"Odin";
  text(ctx,name+"   ·   Rank "+rank,252,362,34,white,"left",true,296);
  text(ctx,power,252,410,29,soft,"left",false,296);
  text(ctx,"Loadout  ›",747,384,33,hot?white:gold,"right",true);

  frame(ctx,rect(108,511,662,83),"#06060e99","#745444",10);
  for(const b of layout.modes) {
    const active=night===b.nightmare, hover=input.isMouseOver(b);
    const color=b.nightmare?"#ff8074":gold;
    if(active||hover)frame(ctx,b,active?(night?"#60202b":"#443021"):"#241922",active?color:"#9f7d67",9);
    const x=b.x+b.width/2;
    text(ctx,(active?"◆   ":"")+b.name,x,553,33,active?color:hover?white:soft,"center",true);
  }
  if(night) {
    const target = game.challengeTarget;
    const description = target == null ? "Faster hordes, deadly hits and earlier guardians."
      : "Friend challenge    /    Survive longer than " + formatTime(target);
    text(ctx,description,108,629,29,white,"left",false,660);
    const best=save.nightmareBest;
    text(ctx,"+50% Spirit Shards"+(best?"     ·     Best  "+formatTime(best.seconds):""),108,669,27,accent,"left",false,660);
  } else {
    const seals=save.heroMastery[id]?.seals??[];
    const next=guardians.find(b=>!seals.includes(b.id));
    text(ctx,next?"Next seal   ·   Defeat "+next.name:"All guardian seals earned",109,647,30,soft,"left",false,504);
    text(ctx,seals.length+" / "+guardians.length,764,647,30,gold,"right",true);
  }
  const squadHot=input.isMouseOver(layout.expedition);
  frame(ctx,layout.expedition,squadHot?"#2e5054":"#101e2afa",squadHot?white:gold,18);
  frame(ctx,rect(1059,922,650,98),"#0000","#ffcf8059");
  text(ctx,"Squad Expedition   ›",1384,971,40,white,"center",true);
  const b=layout.start, startHot=input.isMouseOver(b);
  const enamel=ctx.createLinearGradient(0,b.y,0,b.y+b.height);
  enamel.addColorStop(0,startHot?"#dd542d":night?"#b92742":"#b13c27");
  enamel.addColorStop(1,night?"#560822":"#761927");
  frame(ctx,b,enamel,startHot?white:accent,16);
  frame(ctx,rect(b.x+6,b.y+6,b.width-12,b.height-12),"#0000","#ffd18e70",13);
  text(ctx,night?"Begin Nightmare":"Begin Patrol",439,755,40,white,"center",true);
  if(!input.isTouchEnabled()) text(ctx,"↵",717,753,29,"#ffe5b9");
  for (const item of layout.tabs.slice(1)) {
    const over=input.isMouseOver(item);
    frame(ctx,item,over?"#482332":"#211523dc",over?gold:"#855f49",13);
    text(ctx,item.name,item.x+item.width/2,884,32,over?white:gold,"center",true);
  }
  const castHot=input.isMouseOver(layout.spellcraft);
  frame(ctx,layout.spellcraft,castHot?"#413052":"#241b37","#bc98e3",17);
  text(ctx,"✦   Spellcraft   ›",974,87,36,"#f2deff","center",true);
}

export function drawHall(ctx,input,game,den,currencies) {
  const {layout,activeTab}=den;
  ctx.save();
  ctx.imageSmoothingEnabled=true;
  const bg=ctx.createLinearGradient(0,0,0,1080);
  bg.addColorStop(0,"#261624");bg.addColorStop(0.42,"#130f1a");bg.addColorStop(1,"#0c0a13");
  ctx.fillStyle=bg;ctx.fillRect(0,0,1920,1080);
  if (activeTab==="overview") {
    drawHearth(ctx,input,game,layout,currencies);
    ctx.restore();
    return;
  }
  if (activeTab==="mastery") {
    drawMastery(ctx,input,game,den);
    ctx.restore();
    return;
  }
  if (activeTab==="loadout") {
    drawHero(ctx,game,den.characterSelect,input);
    ctx.fillStyle="#aa8054";ctx.fillRect(804,0,2,1080);
    drawLoadout(ctx,input,layout,game.saveData.startingWeapon,den.showPath,den.nightmare);
    ctx.restore();
    return;
  }
  if(hearth.naturalWidth) {ctx.globalAlpha=.1;ctx.drawImage(hearth,0,0,1920,1080);ctx.globalAlpha=1;}
  ctx.fillStyle="#100c15ed";ctx.fillRect(0,0,320,1080);
  ctx.fillStyle="#9f774f";ctx.fillRect(319,0,2,1080);
  text(ctx,"W A R R I O R   P E T S",160,58,16,gold);
  text(ctx,"Warrior’s Den",160,111,39,white,"center",true,286);
  line(ctx,40,156,240);text(ctx,"◆",160,156,18,gold);
  campSections.forEach(([heading],i)=>text(ctx,heading,42,186+i*239,18,"#c5945c","left"));
  for (const b of layout.tabs) {
    const hot=input.isMouseOver(b),active=b.id===activeTab;
    if (hot||active) frame(ctx,b,active?"#5c2128":"#2a1d27",active?gold:"#86594a");
    if(active)text(ctx,"◆",b.x+18,b.y+28,14,gold);
    text(ctx,b.name,b.x+(active?35:22),b.y+28,24,active||hot?white:soft,"left",true,232);
  }
  line(ctx,40,892,240);
  const previous=den.directPanel===activeTab?(game.menu.page==="clans"?"Clans":"Town Square"):"Warrior’s Den";
  text(ctx,"‹    "+previous,157,942,25,input.isMouseOver(layout.backButton)?white:gold,"center",true);
  const stats=game.saveData.campStats;
  if(!input.isTouchEnabled()) text(ctx,(stats?.totalRuns??0)+" patrols    ·    "+(stats?.totalKills??0)+" kills",160,995,17,soft);
  const labels=[["Coins",currencies.coins,gold],["Spirit Shards",currencies.spiritShards,"#c5a3ff"],["Ancient Bones",currencies.ancientBones,white]];
  labels.forEach(([label,value,color],i)=>{
    const x=1253+i*250;
    text(ctx,"◆   "+label+"   "+value,x,42,21,color,"center",false,238);
  });
  line(ctx,1142,75,726);
  text(ctx,"Main Menu",465,54,24,input.isMouseOver(layout.mainMenuButton)?white:gold,"center",true);
  ctx.restore();
}

// Camp and the patrol reward screens share the same illustrated item atlas.
export function drawTrainingCard(ctx,input,entry,box) {
  const {x,y,width:w,height:h}=box;
  const currency=entry.currency==="spiritShards"?"shards":entry.currency==="ancientBones"?"bones":"coins";
  const enabled=entry.canBuy&&!entry.isMaxed;
  const hot=enabled&&input.isMouseOver(box);
  const color=entry.isMaxed?"#8ee0b0":currency==="shards"?"#d0a4ff":currency==="bones"?white:gold;
  const btn={...rect(x+w-188,y+h-59,170,44),upgradeId:entry.id,label:entry.name,canBuy:enabled};
  ctx.save();
  frame(ctx,box,hot?"#39212a":"#211a26",hot?gold:enabled?"#896946":"#352936",8);
  const id=entry.id;
  const index=/damage/.test(id)?1:/attack_speed/.test(id)?3:/xp/i.test(id)?2:iconFor(entry);
  const sprite=stamp("relics",index,128);
  if (/magnet/i.test(id+" "+entry.name)) lootArt(ctx,entry,x+20,y+20,h-40,h-40);
  else if(sprite)ctx.drawImage(sprite,x+20,y+20,h-40,h-40);
  text(ctx,entry.name,x+h+10,y+33,28,white,"left",true,w-h-209);
  const rank=entry.isMaxed?"Mastered":"Rank "+entry.level+(entry.maxLevel?"/"+entry.maxLevel:"");
  text(ctx,rank,x+w-22,y+30,20,color,"right");
  ctx.fillStyle=soft;ctx.textAlign="left";ctx.textBaseline="top";
  ctx.font="21px Arial";
  drawWrappedText(ctx,entry.effectLabel||entry.description,x+h+10,y+61,w-h-216,23,2);
  frame(ctx,btn,hot?"#a13a29":enabled?"#6f2226":"#140e18",enabled?color:"#684749",8);
  text(ctx,entry.isMaxed?"Maxed":entry.cost+" "+currency,btn.x+85,btn.y+22,21,enabled?white:color,"center",false,152);
  ctx.restore();
  return input.isTouchEnabled()?{...btn,x:btn.x-28,y:y+25,width:210,height:h-28}:btn;
}

export function ledgerHeading(ctx,x,y,width,title,note) {
  ctx.save();
  text(ctx,title,x+5,y+21,28,gold,"left",true);
  text(ctx,note,x+width-8,y+23,21,soft,"right");
  ctx.restore();
  return y+48;
}

export function drawRecords(ctx,x,y,width,entries) {
  const w=(width-18)/2;
  const emblems=[7,1,4,6,1,8,5,4,2,8];
  for(const [index,entry] of entries.entries()) {
    const left=x+(index%2)*(w+18),top=y+Math.floor(index/2)*151;
    const value=entry.format==="time"?formatTime(entry.value):entry.value.toLocaleString();
    ctx.save();
    line(ctx,left+18,top+135,w-42,"#74544477");
    const symbol=stamp("relics",emblems[index],128);
    if(symbol) ctx.drawImage(symbol,left+22,top+22,90,90);
    text(ctx,entry.label,left+143,top+40,24,soft,"left");
    text(ctx,value,left+143,top+88,36,gold,"left",true,w-180);
    ctx.restore();
  }
  return Math.ceil(entries.length/2)*151;
}

export function drawJournal(ctx,game,x,y,width) {
  let row=y;
  const records=game.discoveryJournalSystem.getDisplayEntries(game.saveData);
  const threats=game.worldBossJournalSystem.getDisplayEntries(game.saveData);
  for(const [title,items] of [["Landmarks",records],["Legendary threats",threats]]) {
    const boss=items===threats;
    const found=items.filter(e=>e.discovered);
    const count=found.length+" / "+items.length+(boss?" sensed":" discovered");
    row=ledgerHeading(ctx,x,row,width,title,count);
    if (!found.length) {
      const help=boss?"Watch for warning signs on patrol.":"Visit a shrine, campsite or grove to record your first discovery.";
      frame(ctx,rect(x,row,width,134),"#211522","#784e43");
      lootArt(ctx,{},x+14,row+12,110,110,boss?1:4);
      text(ctx,help,x+146,row+67,25,white,"left",true,width-164);
      row+=164;
      continue;
    }
    const w=(width-16)/2;
    for (const [index,item] of found.entries()) {
      const left=x+(index%2)*(w+16), top=row+Math.floor(index/2)*196;
      ctx.save();
      frame(ctx,rect(left,top,w,180),"#211622",item.color??"#916b43");
      lootArt(ctx,item,left+15,top+17,121,121,boss?1:undefined);
      text(ctx,item.name,left+152,top+30,27,gold,"left",true,w-171);
      ctx.textAlign="left";ctx.textBaseline="top";ctx.font="21px Arial";ctx.fillStyle=white;
      drawWrappedText(ctx,item.journalFlavor??item.description??"",left+152,top+56,w-174,24,2);
      const date=item.firstDiscoveredAt?new Date(item.firstDiscoveredAt).toLocaleDateString():"";
      const detail=boss?"First sensed on patrol "+(item.firstDiscoveredRun??"–")+"   ·   Sightings "+item.timesSensed:
        "First found "+date+"   ·   Cleared "+item.timesCompleted;
      text(ctx,detail,left+152,top+124,19,soft,"left",false,w-173);
      const reward=item.rewardSummaries?.[0]??item.rewardSummary;
      if(reward) text(ctx,reward,left+152,top+154,19,gold,"left",false,w-173);
      ctx.restore();
    }
    row+=Math.ceil(found.length/2)*196+12;
  }
  return row-y;
}

export const tactics={
  ironmane:"Line up a gold pillar behind you. Sidestep as Ironmane charges.",
  briarhart:"Shoot the roots or dash through them before they heal Briarhart.",
  vesper:"Dash through the real guardian’s gold ring to clear both copies.",
  akhru:"Cross the seals in order. You have 7.5 seconds to reach the third.",
  mourningWing:"Stand in the flock’s eye when the circle closes to break the ward.",
  caldera:"Stay inside the shrinking ring. Save a dash for the edge.",
  lexara:"Dash across the sweeping beam to break the ward.",
  blighttail:"Shoot the pods or dash through them before they burst.",
  rimehide:"Dash out of the ice circle before it freezes under your paws.",
  ossaryn:"Break the roots, dash through the real guardian, then stay in the ring."
};

function masteryLayout(layout) {
  layout.backButton=rect(1652,28,180,92);
  layout.seals=guardians.map((g,i)=>({...rect(773+107*i,818,100,109),id:g.id}));
  layout.tabs=[{...rect(1432,28,200,92),id:"loadout",name:"Loadout"}];
  layout.paths=[0,1].map(i=>rect(773+538*i,353,512,166));
  layout.heroes=["bramblepaw","odin"].map((id,i)=>({...rect(82+i*290,859,275,85),id}));
  return layout;
}

function drawMastery(ctx,input,game,den) {
  const layout=den.layout;
  const save=game.saveData;
  const id=save.selectedCharacter==="odin"?"odin":"bramblepaw";
  const dog=id==="odin", name=wornPet(id)?.name ?? (dog?"Odin":"Bruce");
  const record=save.heroMastery[id], rank=masteryRank(record.xp);
  const tint=dog?"#f2af57":"#96eccc";
  const hero=heroButtons(game).find(b=>b.entry.id===id && (b.entry.selected || (b.entry.slot===activeSlot(id))));
  if (hero) portrait(ctx,hero.entry,den.characterSelect,rect(-44,0,804,1080));
  const veil=ctx.createLinearGradient(0,290,0,1020);
  veil.addColorStop(0,"#150e1a00");veil.addColorStop(.74,"#140d16e8");veil.addColorStop(1,"#100b15");
  ctx.fillStyle=veil;ctx.fillRect(0,0,754,1080);
  ctx.fillStyle="#140e19";ctx.fillRect(718,0,1202,1080);
  ctx.fillStyle="#aa8054";ctx.fillRect(716,0,2,1080);
  text(ctx,"H E R O    M A S T E R Y",362,652,23,tint);
  text(ctx,name,362,722,78,white,"center",true,635);
  text(ctx,(dog?"Iron Oath":"Starfall")+"    ·    Rank "+rank,362,795,32,tint,"center",true);
  for(const b of layout.heroes) {
    const hot=input.isMouseOver(b);
    frame(ctx,b,b.id===id?"#64242b":"#160f1c",b.id===id?gold:hot?white:"#976148");
    text(ctx,wornPet(b.id)?.name ?? (b.id==="odin"?"Odin":"Bruce"),b.x+b.width/2,b.y+43,32,white,"center",true,b.width-28);
  }
  if(!input.isTouchEnabled())text(ctx,"Choose your hero for the next patrol",362,986,22,soft);
  for(const b of [layout.tabs[0],layout.backButton]) {
    const hot=input.isMouseOver(b);
    frame(ctx,b,hot?"#56232f":"#1d1421",hot?white:"#996c4d");
    text(ctx,b.name??"Back",b.x+b.width/2,b.y+b.height/2,30,hot?white:gold,"center",true);
  }
  text(ctx,"Hero Mastery",773,74,49,white,"left",true);
  line(ctx,773,135,1058);
  text(ctx,"Rank "+rank,773,185,35,tint,"left",true);
  const next=milestones[rank];
  const progress=next?(record.xp-milestones[rank-1])/(next-milestones[rank-1]):1;
  text(ctx,record.xp.toLocaleString()+(next?"  /  "+next.toLocaleString():"")+" mastery",1830,185,26,white,"right");
  ctx.fillStyle="#472736";ctx.fillRect(773,219,1058,12);ctx.fillStyle=tint;ctx.fillRect(773,219,1058*progress,12);
  text(ctx,"Earn 1 per enemy, 4 per elite and 75 per guardian. Ranks follow the hero you equip.",773,261,22,soft,"left",false,1055);
  text(ctx,rank<2?"Choose a path at rank 2":"Choose a path",773,318,31,gold,"left",true);
  if(rank>=2)text(ctx,"Switch freely between patrols",1830,318,21,soft,"right");
  layout.paths.forEach((b,i)=>{
    const chosen=rank>=2&&record.path===i,hot=rank>=2&&input.isMouseOver(b);
    const [title,desc]=masteryPaths[id][i];
    frame(ctx,b,chosen?"#47212c":hot?"#332333":"#211724",chosen?tint:hot?gold:"#6c4c4b");
    text(ctx,title,b.x+24,b.y+37,31,chosen?tint:white,"left",true);
    text(ctx,rank<2?"RANK 2":chosen?"EQUIPPED":"EQUIP",b.x+b.width-22,b.y+37,17,chosen?tint:gold,"right");
    ctx.textAlign="left";ctx.textBaseline="top";ctx.fillStyle=soft;ctx.font="23px Arial";
    drawWrappedText(ctx,desc,b.x+24,b.y+71,b.width-48,29,3);
  });
  const talents=[dog?"Dash impacts reach 50 units farther.":"Each dash fires two additional arrows.",
    (dog?"Iron Oath":"Starfall")+" recharges in 4.2 seconds.",
    "Every third dash triggers a free "+(dog?"Iron Oath.":"Starfall.")];
  talents.forEach((desc,i)=>{
    const y=574+i*58, unlocked=rank>=i+3;
    text(ctx,unlocked?"◆":"◇",788,y,23,unlocked?tint:soft);
    text(ctx,"Rank "+(i+3),816,y,25,unlocked?tint:gold,"left",true);
    text(ctx,desc,941,y,23,white,"left");
    text(ctx,unlocked?"Earned":milestones[i+2].toLocaleString(),1827,y,22,unlocked?tint:soft,"right");
  });
  line(ctx,773,739,1058);
  text(ctx,"Guardian seals",773,785,34,gold,"left",true);
  text(ctx,record.seals.length+"  /  "+guardians.length,1827,785,26,tint,"right");
  const touch=input.isTouchEnabled();
  text(ctx,touch?"Tap a seal for tactics":"Select a seal for tactics",1460,785,25,soft,"center",false,453);
  const hover=touch?null:layout.seals.find(b=>input.isMouseOver(b));
  const focus=guardians.find(g=>g.id===(hover?.id??den.selectedSeal))
    ??guardians.find(g=>!record.seals.includes(g.id))??guardians[0];
  guardians.forEach((g,i)=>{
    const b=layout.seals[i],hot=focus===g,won=record.seals.includes(g.id);
    frame(ctx,b,hot?"#48303b":won?"#3b2125":"#201826",hot?g.color:won?gold:"#533643",10);
    if(hot){ctx.fillStyle=g.color;ctx.fillRect(b.x+18,b.y+b.height-3,64,5);}
    const art=enemyArt(g.id);
    ctx.globalAlpha=won||hot?1:.52;
    if(art)ctx.drawImage(art.sprite,b.x+6,b.y+6,88,88);
    ctx.globalAlpha=1;
    if(won)text(ctx,"✦",b.x+85,b.y+15,29,gold);
  });
  const info=focus.name+"   ·   "+getWorldDefinition(focus.world).name+"   ·   "+focus.move;
  text(ctx,info,775,966,30,focus.color,"left",true,815);
  text(ctx,record.seals.includes(focus.id)?"✦ Seal earned":"Undefeated",1830,966,25,gold,"right",true,196);
  text(ctx,tactics[focus.id],775,1016,30,white,"left",false,1050);
}
