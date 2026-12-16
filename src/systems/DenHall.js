import { drawStartingCards, drawBranchIcon } from "./PatrolUI.js";
import { routeFor } from "../config/Arsenal.js";
import { getAllWeaponIds } from "../config/WeaponDefinitions.js";
import { CAMP_BUILDINGS } from "../config/CampBuildingDefinitions.js";
import { computeDenLayout } from "./WarriorsDenUI.js";
import { drawWrappedText } from "../config/UITheme.js";

const sheet = new Image();
sheet.src = new URL("../assets/patrol/heroes.png", import.meta.url).href;
const gold = "#f2c477", white = "#fff1d3", soft = "#d3bdad";
const art = { odin:0, bramblepaw:1 };
const rect = (x,y,width,height) => ({x,y,width,height});

// Coordinates are in the same fixed resolution as the game canvas and pointer.
export function hallLayout(width,height) {
  const layout = computeDenLayout(width,height);
  layout.contentRect = rect(345,112,width-380,height-144);
  layout.backButton = rect(34,912,246,62);
  layout.mainMenuButton = rect(370,30,190,52);
  layout.tabs = CAMP_BUILDINGS.map((building,i) => ({
    ...rect(21,185+i*70,278,62), id:building.id,
    name:i===0 ? "Patrol" : building.name,
  }));
  layout.cards = getAllWeaponIds().map((id,i) => ({
    ...rect(1142+(i%2)*372,178+Math.floor(i/2)*188,354,172),id,
  }));
  layout.start = rect(1162,932,690,92);
  return layout;
}

export function heroButtons(game) {
  const entries=game.playableCatSystem.getDisplayEntries(game.saveData);
  const gap=Math.min(119,692/entries.length);
  return entries.map((entry,i)=>({
    ...rect(715+(i-entries.length/2)*gap+6,909,gap-12,106),entry,
  }));
}

function text(ctx,value,x,y,size,color=white,align="center",serif=false,max=900) {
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

function frame(ctx,box,fill,stroke,r=12) {
  const {x,y,width:w,height:h}=box;
  ctx.beginPath();
  ctx.moveTo(x+r,y);
  ctx.lineTo(x+w-r,y);ctx.lineTo(x+w,y+r);ctx.lineTo(x+w,y+h-r);
  ctx.lineTo(x+w-r,y+h);ctx.lineTo(x+r,y+h);ctx.lineTo(x,y+h-r);
  ctx.lineTo(x,y+r);ctx.closePath();
  ctx.fillStyle=fill;ctx.fill();
  ctx.strokeStyle=stroke;ctx.lineWidth=2;ctx.stroke();
}

function portrait(ctx,entry,previews,box,small=false) {
  const {x,y,width:w,height:h}=box;
  const half=art[entry.id];
  if (sheet.naturalWidth && half != null) {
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
  portrait(ctx,hero,previews,rect(321,0,791,1080));
  const light=ctx.createLinearGradient(0,464,0,1055);
  light.addColorStop(0,"#100a1700");
  light.addColorStop(0.54,"#100a17de");
  light.addColorStop(1,"#0d0a15");
  ctx.fillStyle=light;ctx.fillRect(321,460,791,620);
  const t=performance.now()/1000;
  for (let i=0;i<26;i++) {
    const phase=(t*0.2+i*0.213)%1;
    const x=351+(i*83)%711+Math.sin(i+t)*12;
    ctx.fillStyle="rgba(255,189,83,"+Math.sin(phase*Math.PI)*0.75+")";
    ctx.fillRect(x,704-phase*376,2+i%3,4+i%4);
  }
  ctx.save();
  ctx.shadowColor="#050308";ctx.shadowBlur=12;
  const odin=hero.id==="odin";
  text(ctx,hero.clanName.toUpperCase()+"    /    "+(odin?"GUARDIAN":"RANGER"),715,662,20,gold);
  text(ctx,hero.name,715,721,74,white,"center",true,712);
  text(ctx,hero.passiveLabel,715,776,24,gold);
  text(ctx,odin?"E    Iron Oath":"E    Starfall",715,827,30,white,"center",true);
  text(ctx,odin?"Slam the ground and shield yourself.":"Send a fan of piercing shots through the crowd.",715,861,22,soft);
  ctx.restore();
  let hint="Choose your warrior";
  for (const b of buttons) {
    const entry=b.entry, hover=input.isMouseOver(b);
    if (hover) hint=entry.canSelect ? entry.name+"   ·   "+entry.passiveLabel : entry.unlockLabel;
    frame(ctx,b,entry.selected?"#502427":"#151320",entry.selected?gold:hover?white:"#54413d");
    if (entry.canSelect) {
      ctx.save();ctx.clip();
      portrait(ctx,entry,previews,b,true);
      ctx.restore();
      ctx.lineWidth=entry.selected?5:2;
      ctx.stroke();
    } else {
      const x=b.x+b.width/2;
      ctx.beginPath();ctx.arc(x,b.y+46,12,Math.PI,2*Math.PI);
      ctx.strokeStyle="#977e62";ctx.lineWidth=4;ctx.stroke();
      ctx.fillStyle="#977e62";ctx.fillRect(x-17,b.y+45,34,26);
      ctx.fillStyle="#151320";ctx.fillRect(x-3,b.y+53,6,10);
    }
  }
  text(ctx,hint,715,1048,20,soft,"center",false,704);
}

function drawLoadout(ctx,input,layout,selected) {
  const route=routeFor({weaponId:selected});
  text(ctx,"Choose your starting power",1505,120,43,white,"center",true);
  drawStartingCards(ctx,layout.cards,selected,input);
  const x=1142;
  text(ctx,"RANK 2     /     CHOOSE ONE BRANCH",x,585,18,gold,"left");
  line(ctx,1504,585,364);
  route.branches.forEach((branch,i)=>{
    const y=618+101*i;
    drawBranchIcon(ctx,route,i,x+39,y+35,75);
    text(ctx,branch[1],x+99,y+7,27,route.color,"left",true);
    ctx.font="22px Arial";ctx.fillStyle=white;ctx.textAlign="left";ctx.textBaseline="top";
    drawWrappedText(ctx,branch[2],x+99,y+27,610,25,2);
  });
  line(ctx,x,814,726);
  text(ctx,"RANK 5    +    "+route.relic.name.toUpperCase(),x,850,19,gold,"left");
  text(ctx,"◆   "+route.evolution.evolvedName,1867,850,29,route.color,"right",true,361);
  text(ctx,route.evolution.description,x,889,21,soft,"left",false,727);
  const start=layout.start,hot=input.isMouseOver(start);
  const gloss=ctx.createLinearGradient(0,start.y,0,start.y+92);
  gloss.addColorStop(0,hot?"#df6427":"#af3720");gloss.addColorStop(1,"#551421");
  frame(ctx,start,gloss,hot?white:gold,21);
  frame(ctx,rect(start.x+6,start.y+6,678,80),"#0000","#ffcf7866",18);
  text(ctx,"✦    Begin Patrol    ✦",1507,977,38,white,"center",true);
  text(ctx,"Press Enter to begin",1507,1050,18,soft);
}

export function drawHall(ctx,input,game,den,currencies) {
  const {layout,activeTab}=den;
  ctx.save();
  ctx.imageSmoothingEnabled=true;
  const bg=ctx.createLinearGradient(0,0,0,1080);
  bg.addColorStop(0,"#261624");bg.addColorStop(0.42,"#130f1a");bg.addColorStop(1,"#0c0a13");
  ctx.fillStyle=bg;ctx.fillRect(0,0,1920,1080);
  ctx.fillStyle="#100c15";ctx.fillRect(0,0,320,1080);
  ctx.fillStyle="#9f774f";ctx.fillRect(319,0,2,1080);
  text(ctx,"W A R R I O R   P E T S",160,58,16,gold);
  text(ctx,"Warrior’s Den",160,111,39,white,"center",true,286);
  line(ctx,40,156,240);text(ctx,"◆",160,156,18,gold);
  for (const b of layout.tabs) {
    const hot=input.isMouseOver(b),active=b.id===activeTab;
    if (hot||active) frame(ctx,b,active?"#5c2128":"#2a1d27",active?gold:"#86594a");
    text(ctx,active?"◆":"◇",b.x+24,b.y+31,16,active?gold:"#a5825d");
    text(ctx,b.name,b.x+47,b.y+31,25,active||hot?white:soft,"left",true,220);
  }
  line(ctx,40,892,240);
  text(ctx,"‹    Back",157,942,26,input.isMouseOver(layout.backButton)?white:gold,"center",true);
  const stats=game.saveData.campStats;
  text(ctx,(stats?.totalRuns??0)+" patrols    ·    "+(stats?.totalKills??0)+" kills",160,995,17,soft);
  const labels=[["Coins",currencies.coins,gold],["Spirit Shards",currencies.spiritShards,"#c5a3ff"],["Ancient Bones",currencies.ancientBones,white]];
  labels.forEach(([label,value,color],i)=>{
    const x=1253+i*250;
    text(ctx,"◆   "+label+"   "+value,x,42,21,color,"center",false,238);
  });
  line(ctx,1142,75,726);
  if (activeTab==="overview") {
    drawHero(ctx,game,den.characterSelect,input);
    ctx.fillStyle="#aa8054";ctx.fillRect(1110,0,2,1080);
    drawLoadout(ctx,input,layout,game.saveData.startingWeapon);
  } else {
    text(ctx,"Main Menu",465,54,24,input.isMouseOver(layout.mainMenuButton)?white:gold,"center",true);
  }
  ctx.restore();
}
