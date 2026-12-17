import { openRoom } from "./Coop.js";
import { rect, text, frame, portrait } from "./DenHall.js";
import { button } from "./MenuPanels.js";
import { showWorkshop } from "./PetWorkshop.js";
import { selectMember } from "../assets/patrol/PetSkins.js";
import { residentArt, drawResident } from "../assets/patrol/Residents.js";
import { squadRoster, rosterReady } from "./ExpeditionRoster.js";
import { bondLevels } from "../config/ExpeditionRoles.js";

const white="#fff1d6",gold="#ffcf80",muted="#d1bec1";
const back=rect(76,54,244,83),workshop=rect(1468,54,367,83);
const coop=rect(836,876,385,109),start=rect(1247,876,575,109);
const modes=[rect(98,876,327,109),rect(429,876,375,109)];
const cards=[0,1,2,3].map(i=>rect(96+i*437,223,414,592));

export function updateExpedition(den,input,game) {
  if(input.consumeUiClick(coop)){openRoom(game);return null;}
  if(input.consumeUiClick(back)||input.wasPauseJustPressed()) {
    const town=den.directPanel==="expedition";
    den.reset();
    return town?"back":"tab";
  }
  if(input.consumeUiClick(workshop)){showWorkshop(game);return null;}
  for(let i=0;i<modes.length;i++)if(input.consumeUiClick(modes[i])){
    den.nightmare=i===1;
    game.feedback.audio.play(den.nightmare?"oath":"xpPickup");
    return null;
  }
  const team=squadRoster(game.saveData);
  for(const [i,m] of team.entries()){
    const b=cards[i];
    if(!m.leader&&input.consumeUiClick(rect(b.x,b.y+464,b.width,128))){
      game.partnerKey=m.key;
      game.feedback.audio.play("xpPickup");
      return null;
    }
  }
  for(const [i,m] of team.entries())if(input.consumeUiClick(cards[i])){
    if (!rosterReady())return null;
    if(m.loan)showWorkshop(game,m.slot);
    else if(selectMember(game,m.id,m.slot))game.feedback.audio.play("xpPickup");
    return null;
  }
  if(input.consumeUiClick(start)||input.wasActionJustPressed()){
    if(rosterReady() && team.some(m=>m.leader))return "expedition";
  }
  return null;
}

function drawCard(ctx,input,den,b,m,partner){
  const {x,y,width:w,height:h}=b;
  const mid=x+w/2,hot=input.isMouseOver(b);
  const c=m.leader?gold:m.tint;
  const base=ctx.createLinearGradient(0,y,0,y+h);
  base.addColorStop(0,m.tint+"47");base.addColorStop(.49,"#211926");base.addColorStop(1,"#100f1b");
  frame(ctx,b,base,hot?white:m.leader?gold:"#8d6959",18);
  if(m.leader)frame(ctx,rect(x+6,y+6,w-12,h-12),"#0000","#ffca7066",14);
  ctx.save();
  ctx.beginPath();ctx.rect(x+10,y+10,w-20,220);ctx.clip();
  const halo=ctx.createRadialGradient(mid,y+130,14,mid,y+130,215);
  halo.addColorStop(0,c+"88");halo.addColorStop(1,c+"00");
  ctx.fillStyle=halo;ctx.fillRect(x,y,w,244);
  if(m.loan){
    if(residentArt(m.id))drawResident(ctx,m.id,mid,y+390,370);
  } else portrait(ctx,m,den.characterSelect,rect(x+10,y+9,w-20,410));
  const veil=ctx.createLinearGradient(0,y+138,0,y+234);
  veil.addColorStop(0,"#21192600");veil.addColorStop(1,"#211926");
  ctx.fillStyle=veil;ctx.fillRect(x,y,w,234);
  ctx.restore();
  const tag=m.leader?"LEADER":partner?"PARTNER":m.loan?"GUEST":m.title.toUpperCase();
  const size=tag.length>8?208:144;
  frame(ctx,rect(mid-size/2,y+180,size,44),m.leader?"#6b2b20":"#161123f0",c,8);
  text(ctx,tag,mid,y+202,21,c);
  text(ctx,m.name,mid,y+262,43,white,"center",true,w-30);
  const dog=m.id==="odin";
  const skill=m.leader?(dog?"Iron Oath":"Starfall"):m.skill;
  const effect=m.leader?(dog?["Slam the ground.","Shield yourself."]:["Fire a volley","of piercing shots."]):m.rank>=3?m.advanced:m.effect;
  text(ctx,skill,mid,y+318,32,m.tint,"center",true);
  for(let j=0;j<2;j++)text(ctx,effect[j],mid,y+359+j*33,26,white);
  const next=bondLevels[m.rank],prev=bondLevels[m.rank-1];
  const fraction=next?(m.xp-prev)/(next-prev):1;
  text(ctx,"Bond "+m.rank,x+30,y+452,25,c,"left",true);
  text(ctx,next?m.xp+" / "+next+" XP":"MAX",x+w-30,y+452,22,muted,"right");
  ctx.fillStyle="#463440";ctx.fillRect(x+30,y+479,w-60,8);
  ctx.fillStyle=c;ctx.fillRect(x+30,y+479,(w-60)*fraction,8);
  const nextPerk=m.rank<3?"Rank 3   ·   "+m.bonus:m.rank<5?"Rank 5   ·   "+m.final:"◆   "+m.final;
  text(ctx,m.leader?(m.rank===5?"Companion bond mastered":"Bond grows when assisting"):nextPerk,mid,y+522,22,m.rank>=3?c:muted,"center",false,w-40);
  text(ctx,m.leader?"You lead":partner?"◆  Your partner":"+  Pick partner",mid,y+562,25,m.leader?gold:hot?white:m.tint,"center",true);
}

export function drawExpedition(ctx,den,input,game) {
  ctx.save();
  ctx.imageSmoothingEnabled=true;
  const bg=ctx.createLinearGradient(0,0,0,1080);
  bg.addColorStop(0,"#34202a");bg.addColorStop(.4,"#160f20");bg.addColorStop(1,"#0b0a14");
  ctx.fillStyle=bg;ctx.fillRect(0,0,1920,1080);
  button(ctx,input,back,"‹  Back");
  button(ctx,input,workshop,"Pet Workshop   ›",false,31);
  text(ctx,"Squad Expedition",960,85,67,gold,"center",true);
  text(ctx,"Tap a portrait to lead. Pick one partner below. Stay close for 1.5s to revive.",960,164,28,white);
  const team=squadRoster(game.saveData);
  const partner=team.find(m=>!m.leader&&m.key===game.partnerKey)??team.find(m=>!m.leader);
  team.forEach((m,i)=>drawCard(ctx,input,den,cards[i],m,m===partner));
  for(const [i,b] of modes.entries()){
    const active=den.nightmare===!!i,c=i?"#ff988b":gold;
    frame(ctx,b,active?i?"#692231":"#47301c":"#15111b",active?c:input.isMouseOver(b)?white:"#775253");
    text(ctx,(active?"◆  ":"")+(i?"Nightmare":"Normal"),b.x+b.width/2,b.y+54,33,active?c:muted,"center",true);
  }
  const ok=rosterReady()&&team.some(m=>m.leader);
  button(ctx,input,coop,"Private Co-op",false,34);
  button(ctx,input,start,!rosterReady()?"Preparing pets…":ok?"Play with AI   ›":"Select a leader",ok,40);
  text(ctx,"Larger hordes    ·    Dash for +30% companion damage    ·    Unranked",960,1032,25,muted);
  ctx.restore();
}
