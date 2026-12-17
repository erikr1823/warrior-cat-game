import { warmPatrolImages } from "../assets/patrol/PatrolImages.js";
import { chapters } from "../config/ShatteredKingdom.js";
import { kingdomArt,creature } from "../assets/patrol/KingdomArt.js";
import { enemyArt } from "../assets/patrol/PatrolArt.js";
import { projects } from "./Kingdom.js";
import { rect,frame,text } from "./DenHall.js";
import { button } from "./MenuPanels.js";
import { drawWrappedText } from "../config/UITheme.js";

const gold="#ffd68b",ivory="#fff0d5",mint="#9af8d4";
const begin=rect(1326,859,523,117),atlas=rect(35,179,1230,820);
const left=rect(389,864,475,114),right=rect(896,864,635,114);
const coords=chapters.map(c=>({x:atlas.x+c.x*atlas.width/1536,y:atlas.y+c.y*atlas.height/1024}));
const format=s=>Math.floor(s/60)+":"+String(Math.floor(s%60)).padStart(2,"0");
const Roman=["I","II","III","IV","V","VI","VII","VIII","IX","X"];
function paragraph(ctx,copy,x,y,w,size,lines=5){
  ctx.textAlign="left";ctx.textBaseline="top";ctx.fillStyle="#efdfd0";ctx.font=size+"px Georgia";
  drawWrappedText(ctx,copy,x,y,w,size+7,lines);
}
function background(ctx){
  const fill=ctx.createLinearGradient(0,0,0,1080);
  fill.addColorStop(0,"#2b1627");fill.addColorStop(.4,"#130f1b");fill.addColorStop(1,"#090917");
  ctx.fillStyle=fill;ctx.fillRect(0,0,1920,1080);
}
function map(ctx,j,selected){
  const img=kingdomArt("map");
  frame(ctx,rect(30,174,1240,830),"#17111e","#cf975a",16);
  if(img.naturalWidth)ctx.drawImage(img,atlas.x,atlas.y,atlas.width,atlas.height);
  else text(ctx,"Tracing the old roads…",650,575,42,ivory);
  const t=performance.now()/1000;
  ctx.save();
  ctx.lineCap="round";
  for(let i=1;i<coords.length;i++){
    const a=coords[i-1],b=coords[i],lit=j.cleared>=i;
    ctx.beginPath();ctx.moveTo(a.x,a.y);
    ctx.quadraticCurveTo((a.x+b.x)/2+(a.y-b.y)*.17,(a.y+b.y)/2+(b.x-a.x)*.14,b.x,b.y);
    ctx.lineWidth=11;ctx.strokeStyle="#130e1db8";ctx.stroke();
    ctx.setLineDash([5,15]);ctx.lineDashOffset=lit?-t*9:0;
    ctx.lineWidth=6;ctx.strokeStyle=lit?"#ffdf87":"#e1cba480";ctx.stroke();ctx.setLineDash([]);
  }
  for(const [i,p] of coords.entries()){
    const active=selected===i,done=i<j.cleared;
    const color=active?gold:done?mint:"#cdbaa9";
    ctx.save();ctx.translate(p.x,p.y);
    if(active){
      const halo=ctx.createRadialGradient(0,0,29,0,0,92);
      halo.addColorStop(0,"#ffbd39da");halo.addColorStop(1,"#ff982000");
      ctx.fillStyle=halo;ctx.fillRect(-92,-92,184,184);
      ctx.strokeStyle=gold;ctx.lineWidth=4;ctx.beginPath();ctx.arc(0,0,49+4*Math.sin(t*3),0,Math.PI*2);ctx.stroke();
    }
    ctx.beginPath();ctx.arc(0,0,active?40:33,0,Math.PI*2);ctx.fillStyle=active?"#761b32":done?"#10302c":"#18111ceb";
    ctx.fill();ctx.strokeStyle=color;ctx.lineWidth=4;ctx.stroke();
    text(ctx,done?"✓":Roman[i],0,2,active?34:27,color,"center",true);
    ctx.restore();
  }
  ctx.restore();
}
export class CampaignHall{
  backBox=rect(42,45,226,92);
  open(game){
    warmPatrolImages();
    kingdomArt("map");kingdomArt("foes");kingdomArt("sites");
    this.selected=Math.min(game.saveData.journey.cleared,9);
  }
  update(input,game){
    for(const [i,p] of coords.entries()){
      if(input.consumeUiClick(rect(p.x-68,p.y-68,136,136))){
        this.selected=i;game.feedback.audio.play("xpPickup");return;
      }
    }
    if(input.wasKeyJustPressed("ArrowLeft"))this.selected=Math.max(0,this.selected-1);
    if(input.wasKeyJustPressed("ArrowRight"))this.selected=Math.min(9,this.selected+1);
    if(input.consumeUiClick(begin)||input.wasActionJustPressed()){
      if(this.selected<=game.saveData.journey.cleared)return "story";
      this.selected=game.saveData.journey.cleared;
    }
  }
  draw(ctx,input,game){
    background(ctx);
    const j=game.saveData.journey,i=this.selected,c=chapters[i],locked=i>j.cleared;
    button(ctx,input,this.backBox,"‹  Back");
    text(ctx,"The Shattered Kingdom",786,76,67,gold,"center",true);
    text(ctx,j.cleared+" / 10 bells    ·    "+j.rescues+" / 3 villagers rescued",786,137,29,ivory);
    map(ctx,j,i);
    frame(ctx,rect(1293,175,590,831),"#1a1321","#b87e54",21);
    text(ctx,"CHAPTER  "+Roman[i]+(i<j.cleared?"    ·    CLEARED":locked?"    ·    LOCKED":""),1588,230,26,gold);
    text(ctx,c.name,1588,295,52,ivory,"center",true,535);
    const portraits=[creature(c.foes[0]),enemyArt(c.boss.id),creature(c.foes[2]===c.foes[0]?c.foes[1]:c.foes[2])];
    portraits.forEach((art,k)=>{
      const side=k===1?187:119;
      if(art)ctx.drawImage(art.sprite,1588+(k-1)*181-side/2,417-side/2,side,side);
    });
    text(ctx,c.boss.name+"   ·   "+c.boss.move,1588,536,28,c.color,"center",true,535);
    paragraph(ctx,locked?"Recover the bell at "+chapters[i-1].name+" to open this road.":c.story,1334,565,510,28,4);
    text(ctx,c.task,1588,729,31,ivory,"center",true,510);
    text(ctx,c.sites+" sites   ·   "+c.hold+"s each   ·   "+(c.echoes.length?1+c.echoes.length+" bosses":"1 boss"),1588,767,29,c.color,"center",true,515);
    text(ctx,j.best[i]?"Best  "+format(j.best[i])+"   ·   "+projects[i].name:"First clear    +"+c.reward+" coins",1588,817,27,gold);
    button(ctx,input,begin,locked?"Show current chapter":i<j.cleared?"Replay chapter   ›":"Begin chapter   ›",!locked,38);
    text(ctx,"Dash or shoot glowing props for coins and XP    ·    Progress saves after each chapter",1000,1044,26,"#d7c2b7","center",false,1110);
  }
}

export function storyReport(game){
  const {context:ctx,campaign:run,input}=game,c=run.chapter;
  const win=run.won,last=win&&c.index===9;
  ctx.save();background(ctx);
  const img=kingdomArt("map");
  if(img.naturalWidth){
    const x=Math.max(0,Math.min(768,c.x-384)),y=Math.max(0,Math.min(592,c.y-235));
    ctx.drawImage(img,x,y,768,432,0,0,1920,1080);
    ctx.fillStyle="#0d071583";ctx.fillRect(0,0,1920,1080);
  }
  frame(ctx,rect(344,161,1232,844),"#130e1af2","#e8b46b",34);
  const art=enemyArt(c.boss.id);
  if(art)ctx.drawImage(art.sprite,826,42,268,268);
  text(ctx,"CHAPTER "+Roman[c.index]+"    /    "+c.name.toUpperCase(),960,343,30,gold);
  text(ctx,last?"The kingdom sings again":win?"Bell recovered":"The road still waits",960,434,74,ivory,"center",true,1120);
  paragraph(ctx,win?c.ending:"The bell at "+c.name+" is still silent. Try again with a different loadout or equip a favor in Town Square.",483,510,954,37,5);
  const prize=run.practice?"Practice · No chapter saved":run.first?"+"+c.reward+" coins  ·  "+projects[c.index].name+(game.runTracker.restorations?.includes(projects[c.index].name)?" restored":" already rebuilt"):win?"Chapter cleared":"Earlier chapters are safe";
  text(ctx,prize,960,742,35,win?mint:gold,"center",true,1100);
  text(ctx,format(game.survivalTime)+"   ·   "+game.killCount+" defeated   ·   Level "+game.player.level,960,806,29,ivory);
  if(game.awakening?.loot)text(ctx,game.awakening.loot,960,673,31,gold,"center",true,1070);
  button(ctx,input,left,"Campaign map",false,35);
  button(ctx,input,right,run.practice||!win?"Retry chapter":last?"Return to town   ›":"Next chapter   ›",true,38);
  ctx.restore();
}

export function reportAction(game){
  const {input,campaign:run}=game;
  if(input.consumeUiClick(left)||input.wasPauseJustPressed()){
    game.returnToMainMenu();game.menu.navigate("campaign",game);
  }else if(input.consumeUiClick(right)||input.wasActionJustPressed()){
    if(run.won&&!run.practice&&run.chapter.index===9){
      game.returnToMainMenu();game.menu.navigate("town",game);
    }else game.requestChapter(run.chapter.index+Number(run.won&&!run.practice));
  }
}
