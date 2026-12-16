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
export function hallLayout(width,height,tab="overview") {
  const layout = computeDenLayout(width,height);
  layout.contentRect = rect(345,112,width-380,height-144);
  layout.backButton = rect(34,912,246,62);
  layout.mainMenuButton = rect(370,30,190,52);
  layout.tabs = CAMP_BUILDINGS.map((building,i) => ({
    ...rect(21,185+i*70,278,62), id:building.id,
    name:i===0 ? "Patrol" : building.name,
  }));
  if (tab !== "overview") return layout;
  layout.backButton = {...rect(1650,54,166,62),name:"Back"};
  layout.tabs = [{...rect(1450,54,180,62),name:"Camp",id:"leadersDen"}];
  layout.info = rect(1050,773,624,62);
  layout.cards = getAllWeaponIds().map((id,i) => ({
    ...rect(906+(i%2)*465,302+Math.floor(i/2)*236,445,216),id,
  }));
  layout.start = rect(1017,872,690,92);
  return layout;
}

export function heroButtons(game) {
  const entries=game.playableCatSystem.getDisplayEntries(game.saveData).filter(e=>e.canSelect);
  const gap=Math.min(273,730/entries.length);
  return entries.map((entry,i)=>({
    ...rect(403+(i-entries.length/2)*gap+8,885,gap-16,94),entry,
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
  portrait(ctx,hero,previews,rect(0,0,805,1080));
  const light=ctx.createLinearGradient(0,430,0,1040);
  light.addColorStop(0,"#100a1700");
  light.addColorStop(0.54,"#100a17de");
  light.addColorStop(1,"#0d0a15");
  ctx.fillStyle=light;ctx.fillRect(0,430,805,650);
  const odin=hero.id==="odin";
  ctx.save();
  ctx.shadowColor="#050308";ctx.shadowBlur=12;
  text(ctx,hero.name,403,634,78,white,"center",true,680);
  text(ctx,hero.passiveLabel,403,705,25,gold);
  text(ctx,odin?"Iron Oath   ·   E":"Starfall   ·   E",403,779,34,white,"center",true);
  text(ctx,odin?"Slam the ground and shield yourself.":"Fire a fan of piercing shots.",403,823,24,soft);
  ctx.restore();
  for (const b of buttons) {
    const entry=b.entry, hover=input.isMouseOver(b);
    frame(ctx,b,entry.selected?"#59252a":"#151320",entry.selected?gold:hover?white:"#7a5648");
    const named=b.width>=195;
    portrait(ctx,entry,previews,rect(b.x+(named?10:(b.width-78)/2),b.y+8,78,78),true);
    if(named) text(ctx,entry.name,b.x+95+(b.width-95)/2,b.y+47,31,entry.selected?gold:white,"center",true,b.width-108);
    else if(hover) text(ctx,entry.name,403,1002,22,gold);
  }
}

function drawLoadout(ctx,input,layout,selected,details) {
  const route=routeFor({weaponId:selected});
  text(ctx,"Warrior’s Den",906,85,49,white,"left",true);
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
  text(ctx,"✦    Begin Patrol    ✦",1362,start.y+46,38,white,"center",true);
  text(ctx,"Press Enter to begin",1362,1015,20,soft);
}

export function drawHall(ctx,input,game,den,currencies) {
  const {layout,activeTab}=den;
  ctx.save();
  ctx.imageSmoothingEnabled=true;
  const bg=ctx.createLinearGradient(0,0,0,1080);
  bg.addColorStop(0,"#261624");bg.addColorStop(0.42,"#130f1a");bg.addColorStop(1,"#0c0a13");
  ctx.fillStyle=bg;ctx.fillRect(0,0,1920,1080);
  if (activeTab==="overview") {
    drawHero(ctx,game,den.characterSelect,input);
    ctx.fillStyle="#aa8054";ctx.fillRect(804,0,2,1080);
    drawLoadout(ctx,input,layout,game.saveData.startingWeapon,den.showPath);
    ctx.restore();
    return;
  }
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
  text(ctx,"Main Menu",465,54,24,input.isMouseOver(layout.mainMenuButton)?white:gold,"center",true);
  ctx.restore();
}
