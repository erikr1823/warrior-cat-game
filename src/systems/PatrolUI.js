import { sigil } from "./LegendaryArt.js";
import { asTime, medal } from "./BeaconRun.js";
import { MIN_SURVIVAL_TIME } from "./LeaderboardSystem.js";
import { guardianByWorld } from "../config/BiomeBosses.js";
import { patrolImage } from "../assets/patrol/PatrolImages.js";
import { drawMagnetCard } from "../assets/patrol/RecallMagnet.js";
import { formatTime } from "../core/MathUtils.js";
import { iconFor, stamp } from "../assets/patrol/PatrolArt.js";
import { drawWrappedText } from "../config/UITheme.js";
import { BOSS_PHASE_MARKERS } from "../config/BossPhaseDefinitions.js";
import { routeFor } from "../config/Arsenal.js";

const painting = patrolImage("arsenal");
const branches = ["steel", "sorcery"].map(patrolImage);
const gold = "#f4cc84", ivory = "#fff4d7", muted = "#beb7ba";
const font = (size, serif=false) => serif ? "bold "+size+"px Georgia" : "600 "+size+"px Arial";

function plate(ctx,x,y,w,h,edge="#ae854a",fill="#110f1ced",r=10) {
  ctx.beginPath();
  ctx.moveTo(x+r,y);
  ctx.lineTo(x+w-r,y);
  ctx.lineTo(x+w,y+r);
  ctx.lineTo(x+w,y+h-r);
  ctx.lineTo(x+w-r,y+h);
  ctx.lineTo(x+r,y+h);
  ctx.lineTo(x,y+h-r);
  ctx.lineTo(x,y+r);
  ctx.closePath();
  ctx.fillStyle=fill;
  ctx.fill();
  ctx.strokeStyle=edge;
  ctx.lineWidth=1.5;
  ctx.stroke();
}

function label(ctx, text, x, y, size, color=ivory, align="center", serif=false, max=800) {
  ctx.textAlign=align;
  ctx.textBaseline="middle";
  ctx.fillStyle=color;
  ctx.font=font(size,serif);
  ctx.fillText(text,x,y,max);
}

function meter(ctx,x,y,w,h,ratio,base,shine) {
  ctx.fillStyle="#090711";
  ctx.fillRect(x,y,w,h);
  const length=w*Math.min(1,Math.max(0,ratio));
  ctx.fillStyle=base;
  ctx.fillRect(x,y,length,h);
  ctx.fillStyle=shine;
  ctx.fillRect(x,y,length,Math.min(3,h));
}

function icon(ctx, index, x, y, size) {
  const img = stamp("relics", index, 128);
  if (img) ctx.drawImage(img,x,y,size,size);
}

export function drawGroveHud(ctx,width,h) {
  const x=width/2, mint="#8ffac6", seconds=Math.max(0,Math.ceil(h.timeLimit-h.elapsed));
  ctx.save();
  plate(ctx,x-494,22,988,170,mint,"#081922f2",19);
  label(ctx,"Herb Grove",x-448,67,42,ivory,"left",true);
  label(ctx,h.expired?"Time up":h.reward?"Grove restored":h.count+" / "+h.required+" herbs",x+90,66,34,mint,"center",true);
  label(ctx,h.reward?"":seconds+"s",x+447,66,35,seconds<15?"#ff927b":gold,"right");
  const line=h.reward?"Return through the purple portal in the center":"Walk over the glowing plants to heal 6% each";
  label(ctx,line,x,119,30,ivory,"center",false,926);
  const reward="Finish for 25% more health and +8 RiverClan reputation";
  label(ctx,h.reward??(reward+(h.canRescue?"   ·   Chance to rescue Mistleaf":"")),x,158,26,gold,"center",false,928);
  ctx.restore();
}

export function drawPatrolHeader(ctx,width,wave,time,boss,weather,nightmare,target,mobile=false) {
  const x=width/2;
  ctx.save();
  if (nightmare) {
    if (target != null) {
      const won = Math.floor(time) > target;
      plate(ctx,x-592,14,171,52,won ? "#93deaf" : gold);
      label(ctx,won ? "Target beaten" : "Beat " + formatTime(target),x-506,41,20,won ? "#93deaf" : gold,"center",false,151);
    }
    plate(ctx,x-410,14,179,52,"#f07664","#491421");
    label(ctx,"NIGHTMARE",x-321,41,20,"#ffb797","center",true,157);
  }
  plate(ctx,x-222,14,444,52);
  label(ctx, (wave?.waveName ?? wave?.worldName ?? "Patrol").toUpperCase(),x-55,41,mobile?26:21,gold,"center",true,284);
  label(ctx,formatTime(time),x+155,41,28);
  if (weather) {
    const title = [weather.timeLabel,weather.weatherLabel, weather.fullMoon ? "Full moon" : weather.seasonLabel].filter(Boolean).join("  /  ");
    plate(ctx,width-405,18,312,40,"#9b7952","#110f1ccf");
    label(ctx,title,width-249,39,17,ivory,"center",false,286);
  }
  if (boss) {
    const y=78;
    const tint=boss.guardian?.color??"#e89367";
    plate(ctx,x-326,y,652,66,tint);
    if (boss.guardian && !boss.trial && boss.windup>0) {
      plate(ctx,x-178,y+70,356,43,tint);
      label(ctx,boss.guardian.move.toUpperCase(),x,y+91,21,tint,"center",true,328);
    }
    label(ctx,boss.name.toUpperCase(),x-308,y+21,mobile?27:23,tint,"left",true,294);
    label(ctx,"PHASE "+(boss.bossPhase ?? 1),x+54,y+21,mobile?21:15,muted);
    label(ctx,Math.ceil(boss.health)+" / "+boss.maxHealth,x+308,y+21,mobile?23:18,ivory,"right",false,173);
    meter(ctx,x-308,y+40,616,12,boss.health/boss.maxHealth,"#c42d49","#ff936c");
    if(boss.trial){
      const warn=boss.windup>0;
      ctx.fillStyle=warn?"#ffb471":tint;
      ctx.fillRect(x-309,y+61,618*(warn?1-boss.windup:Math.min(1,boss.trial.exposed/4.2)),4);
      for(const side of [-1,1]){
        ctx.save();ctx.translate(x+side*328,y+33);ctx.rotate(.785);
        ctx.fillStyle="#231728";ctx.fillRect(-14,-14,28,28);
        ctx.strokeStyle=tint;ctx.lineWidth=3;ctx.strokeRect(-14,-14,28,28);
        ctx.fillStyle=warn?"#ff8158":tint;ctx.fillRect(-7,-7,14,14);ctx.restore();
      }
    }
    for (const marker of BOSS_PHASE_MARKERS) {
      ctx.fillStyle=ivory;
      ctx.fillRect(x-308+616*marker,y+38,2,16);
    }
  }
  ctx.restore();
}

export function drawVitals(ctx,ui,data) {
  const { hero,heroId,playerHealth:hp,playerMaxHealth:max,playerLevel:level,playerXP:xp,
    playerXPToNextLevel:goal,dashCooldownProgress:dash,manualShotCooldownProgress:aim }=data;
  const x=ui.width/2, y=ui.height-110, odin=heroId==="odin";
  const skill=ui.skillButton;
  ctx.save();
  ctx.imageSmoothingEnabled=true;
  if(ui.mobile) {
    ui.skillTime=hero?.remaining||0;
    ui.skillName=odin?"Iron Oath":"Starfall";
    ui.dash=dash;
    plate(ctx,x-320,y-24,640,122);
    label(ctx,"LV "+level,x-244,y+14,29,gold);
    meter(ctx,x-165,y-4,457,33,hp/max,"#b82946","#ff8973");
    label(ctx,Math.ceil(hp)+" / "+max,x+63,y+12,24);
    meter(ctx,x-165,y+40,457,14,xp/goal,"#225bdd","#63ebff");
    label(ctx,xp+" / "+goal+" XP",x-165,y+75,22,muted,"left");
    label(ctx,"Tap to fire",x+291,y+75,22,muted,"right");
    meter(ctx,x-286,y+43,84,9,aim,"#ffce76","#ffe297");
    ctx.restore();
    return;
  }
  plate(ctx,x-410,y,820,92);
  icon(ctx,5,x-400,y+17,57);
  label(ctx,ui.dashStyle?.name??"DASH",x-295,y+33,17,ui.dashStyle?.color??gold,"center",true,91);
  label(ctx,"Space",x-295,y+56,16,ivory);
  meter(ctx,x-335,y+72,80,5,dash,"#73dec7","#ccffe9");
  label(ctx,"LV "+level,x-215,y+26,19,gold);
  meter(ctx,x-167,y+15,320,23,hp/max,"#b82946","#ff8973");
  label(ctx,Math.ceil(hp)+" / "+max,x-7,y+27,17);
  meter(ctx,x-167,y+48,320,10,xp/goal,"#225bdd","#63ebff");
  if(data.xpFlash>0) {
    ctx.save();
    const glow=data.xpFlash/.19, width=320*Math.min(1,xp/goal), px=x-167+width;
    ctx.globalAlpha=glow;ctx.fillStyle=data.xpTint;
    ctx.fillRect(x-167,y+48,width,10);
    ctx.fillStyle="#fff";ctx.fillRect(px-2,y+45,4,16);
    ctx.restore();
  }
  label(ctx,xp+" / "+goal+" XP",x-167,y+73,15,muted,"left");
  label(ctx,"Click   ·   Aim",x+153,y+73,15,muted,"right");
  meter(ctx,x+57,y+85,96,3,aim,"#ffe297","#ffe297");
  skill.x=x+177; skill.y=y+6; skill.width=224; skill.height=80;
  const ready = !hero?.remaining;
  plate(ctx,skill.x,skill.y,224,80,ready ? gold : "#695d59",ready ? "#402536" : "#201c28");
  icon(ctx,odin?6:7,x+188,y+16,60);
  label(ctx,(odin?"Iron Oath":"Starfall")+(hero?.mastery>1?" "+["","I","II","III","IV","V"][hero.mastery]:""),x+320,y+33,22,ivory,"center",true,146);
  label(ctx,ready?"E   ·   READY":hero.remaining.toFixed(1)+" s",x+320,y+60,16,gold);
  ctx.restore();
}

export function drawArsenal(ctx,width,weapons,passives,mobile=false) {
  const x=width-306;
  ctx.save();
  ctx.imageSmoothingEnabled=true;
  for (let i=0;i<weapons.length;i++) {
    const weapon=weapons[i], route=routeFor({weaponId:weapon.id});
    const y=(mobile?120:70)+i*57;
    const color=route?.color ?? gold;
    plate(ctx,x,y,288,52,"#8c785c","#0e0c19d4",6);
    icon(ctx,route?.art ?? iconFor(weapon),x+6,y+3,46);
    const linked=route && passives.some(p=>p.id===route.relic.id);
    if (linked) label(ctx,"◆",x+220,y+26,16,gold);
    const branch=route?.branches.find(b=>b[0]===weapon.branch);
    const atMilestone=route && !weapon.isEvolved && weapon.level>=route.evolution.requiredLevel;
    const hint=atMilestone ? (linked ? "Ready to evolve" : "Find "+route.relic.name) : branch?.[1];
    label(ctx,weapon.name,x+57,y+(hint?16:26),mobile?25:19,color,"left",true,linked?150:166);
    label(ctx,weapon.isEvolved?"EVO":"R"+weapon.level,x+277,y+26,mobile?21:16,ivory,"right",false,45);
    if(hint) label(ctx,hint,x+57,y+39,mobile?19:15,atMilestone?gold:muted,"left",false,linked?151:169);
  }
  ctx.restore();
}

export function draftLayout(width,height,count) {
  const w=444,gap=32;
  return Array.from({length:count},(_,i)=>({
    x:(width-count*w-(count-1)*gap)/2+i*(w+gap),y:height/2-250,width:w,height:560,
  }));
}

export function drawDraft(ctx,ui,choices,input,category,rank,accent,redraw) {
  ctx.save();
  ctx.imageSmoothingEnabled=true;
  const center=ui.width/2;
  const y=ui.height/2;
  ctx.fillStyle="#070511ef";
  ctx.fillRect(0,0,ui.width,ui.height);
  const relic=choices[0]?.type==="combatRelic";
  const forge=choices.some(c=>c.type==="legendaryForm");
  const fork=choices.find(c=>c.type==="specialize");
  label(ctx,"W A R R I O R   P E T S     /     L E V E L   U P",center,y-392,18,gold);
  label(ctx,forge?"A legend awakens":relic?"Choose a run relic":fork?"Shape "+fork.route.base.name:"Choose your power",center,y-332,60,ivory,"center",true);
  choices.forEach((c,i)=>{
    const card=ui.upgradeChoiceCards[i];
    const {x,width:w,height:h}=card;
    const hover=input?.isMouseOver(card);
    const top=card.y;
    const mid=x+w/2;
    const route=c.route, tint=c.tint ?? route?.color ?? accent(c) ?? gold;
    const special=c.type==="specialize", evolve=c.type==="weaponEvolution";
    if (redraw) {
      const b=ui.redrawButtons[i], hot=input?.isMouseOver(b);
      plate(ctx,b.x,b.y,b.width,b.height,hot?ivory:"#907347",hot?"#512b24":"#241d2a");
      label(ctx,"Keep this  ·  Redraw others",mid,b.y+b.height/2,ui.mobile?23:19,hot?ivory:gold);
    }
    ctx.save();
    ctx.globalAlpha=0.5+0.5*Math.min(1,ui.levelUpAnim*1.4);
    choiceFrame(ctx,card,c,i,tint,hover,route);
    // Keep the category readable even against the brightest painting.
    plate(ctx,x+44,top+207,w-88,46,tint,"#120f20eb",16);
    for(const edge of [x+27,x+w-27]){
      ctx.save();ctx.translate(edge,top+230);ctx.rotate(Math.PI/4);
      ctx.fillStyle=tint;ctx.fillRect(-6,-6,12,12);ctx.restore();
    }
    if(c.type==="legendaryForm"){
      sigil(ctx,c,mid,top+124,74);
      label(ctx,c.recipe,mid,top+230,24,tint,"center",false,w-116);
      label(ctx,c.name,mid,top+283,39,ivory,"center",true,w-32);
      plate(ctx,x+22,top+313,w-44,47,tint,"#183335",13);
      label(ctx,c.trigger.toUpperCase(),mid,top+337,23,tint,"center",true);
      ctx.font="26px Arial";ctx.textBaseline="top";ctx.textAlign="center";ctx.fillStyle="#fff5da";
      drawWrappedText(ctx,c.description,mid,top+379,w-50,32,4);
      label(ctx,"ONE LEGEND PER RUN",mid,top+526,22,tint);
      ctx.restore();return;
    }
    if(relic||c.type==="pact"){
      label(ctx,c.theme.toUpperCase(),mid,top+230,23,tint,"center",false,w-116);
      label(ctx,c.name,mid,top+283,39,ivory,"center",true,w-32);
      ctx.font="28px Arial";ctx.textBaseline="top";ctx.textAlign="center";ctx.fillStyle="#fff0df";
      drawWrappedText(ctx,c.description,mid,top+321,w-52,34,5);
      ctx.fillStyle=tint+"83";ctx.fillRect(x+48,top+497,w-96,2);
      label(ctx,"THIS RUN ONLY",mid,top+526,21,tint);
      ctx.restore();
      return;
    }
    const tag=special?"BRANCH  /  "+route.base.name:evolve?"EVOLUTION":
      c.passiveId?"RELIC":route?route.kind.toUpperCase()+"  /  "+rank(c):category(c);
    label(ctx,tag.toUpperCase(),mid,top+230,22,tint,"center",false,w-116);
    label(ctx,c.name,mid,top+283,38,ivory,"center",true,w-40);
    ctx.font="22px Arial";ctx.textBaseline="top";ctx.textAlign="center";
    ctx.fillStyle="#eee6db";
    const linking = route && c.type==="newPassive";
    const description = linking ? c.description+"  "+route.base.name+" · "+route.link : c.description;
    if(description?.length<94)ctx.font="26px Arial";
    drawWrappedText(ctx,description,mid,top+316,w-44,28,4);
    if(c.combatHint)plate(ctx,x+20,top+433,w-40,42,tint,"#17282f",13);
    else{ctx.fillStyle="#75604d";ctx.fillRect(x+28,top+431,w-56,1);}
    const detail=c.combatHint??(linking?"RELIC BOND":special?c.stat:evolve?(c.branchName ?? "Final form"):
      c.type==="newWeapon"?"Choose a branch at rank 2":c.branchName ??
      (c.nextRankPreview!==c.description?c.nextRankPreview:null) ?? rank(c));
    if (detail !== rank(c) || route) label(ctx,detail,mid,top+455,c.combatHint?23:21,c.combatHint?tint:ivory,"center",false,w-58);
    if(route && !routeIsDone(c)) {
      const {base,relic,evolution}=route;
      label(ctx,base.name+" "+Math.min(c.pathRank,evolution.requiredLevel)+"/"+evolution.requiredLevel+"  +  "+relic.name+(c.paired?" ✓":""),mid,top+497,21,muted,"center",false,w-32);
      label(ctx,"◆   "+evolution.evolvedName,mid,top+529,24,tint,"center",true);
    } else {
      label(ctx,evolve?"Keep your chosen branch":c.requirementsText ?? rank(c),mid,top+508,20,tint,"center",false,w-34);
    }
    ctx.restore();
  });
  const keys=choices.map((_,i)=>i+1).join(" / ");
  if(relic)label(ctx,ui.mobile?"Tap a relic   ·   Review your build in Pause":"Choose with 1 / 2 / 3   ·   Review your build in Pause",center,y+390,29,muted);
  else if(ui.mobile)label(ctx,"Tap a card to equip it",center,y+456,25,muted);
  else label(ctx,"Select with "+keys+"     ·     "+(redraw?"Hover + R to keep a card and redraw once per biome":"Redraw returns next biome"),center,y+412,20,muted);
  ctx.restore();
}

function routeIsDone(choice) {
  return choice.evolved || choice.type==="weaponEvolution";
}

export function drawStartingCards(ctx, cards, active, input) {
  ctx.save();
  ctx.imageSmoothingEnabled=true;
  const hints=["Dash fires a piercing bolt","Dash slashes a crowd","Dash ignites your landing","Dash chains lightning"];
  for (const card of cards) {
    const route=routeFor({weaponId: card.id});
    const {x,y,width:w,height:h}=card, id=route.art;
    const selected=card.id===active;
    const edge=selected?gold:input.isMouseOver(card)?ivory:"#6e5a57";
    plate(ctx,x,y,w,h,edge,"#0d0b18");
    ctx.save();
    ctx.clip();
    if (painting.naturalWidth) {
      ctx.drawImage(painting,(id%2)*768+3,id>1?474:3,762,id>1?544:463,x,y-22,w,h+60);
    }
    const shade=ctx.createLinearGradient(0,y,0,y+h);
    shade.addColorStop(0,selected?"#00000015":"#05041a5e");
    shade.addColorStop(0.3,"#09051d36");
    shade.addColorStop(1,"#090616fd");
    ctx.fillStyle=shade;
    ctx.fillRect(x,y,w,h);
    ctx.restore();
    if(selected) {
      ctx.strokeStyle=gold;
      ctx.lineWidth=4;
      ctx.stroke();
      plate(ctx,x+10,y+9,118,30,gold,"#20182a",5);
      label(ctx,"EQUIPPED",x+69,y+25,16,gold);
    }
    label(ctx,route.base.name,x+18,y+h-52,30,ivory,"left",true,w-36);
    label(ctx,hints[id],x+18,y+h-20,22,route.color,"left",false,w-36);
  }
  ctx.restore();
}

export function drawBranchIcon(ctx,route,side,x,y,size) {
  const sheet=branches[Math.floor(route.art/2)];
  if (!sheet?.naturalWidth) return;
  ctx.save();
  ctx.beginPath();
  ctx.arc(x,y,size/2,0,Math.PI*2);
  ctx.clip();
  ctx.drawImage(sheet,side*768+134,route.art%2*512+6,500,500,x-size/2,y-size/2,size,size);
  ctx.lineWidth=3;
  ctx.strokeStyle=route.color;
  ctx.stroke();
  ctx.restore();
}

const treasure = patrolImage("treasures");
const market = patrolImage("village");

// The same image, bevel, key badge and type sizes carry across all patrol choices.
function treasureIndex(item) {
  const id = [item.id, item.type, item.name, item.label].join(" ").toLowerCase();
  if (item.artIndex != null) return item.artIndex;
  if (/donate|trade|steal|merchant/.test(id)) return 2;
  if (/ignore|neutral|refuse|leave|alone|cross/.test(id)) return 6;
  if (/protect|escort|guard|shelter|warn|patrol/.test(id)) return 7;
  if (/herbs|gather|share|tea/.test(id)) return 3;
  if (/challenge|synergy|blessing/.test(id)) return 8;
  if (/help hunt|message|intel|search|trait/.test(id)) return 4;
  if (/chest/.test(id)) return 0;
  if (/coin|gilded|gold|tithe/.test(id)) return 2;
  if (/heal|moonsbargain|restore|life|rescue|heart/.test(id)) return 3;
  if (/speed|boots|stride|dash|leave|swift/.test(id)) return 6;
  if (/pact|guard|armor|shield|defen|ward/.test(id)) return 7;
  if (/evolutionhint|scholar|ability|tuning|experience|book|wisdom/.test(id)) return 4;
  if (/evolution|legendary|magnet|hunter|crit|spell|nova/.test(id)) return 8;
  if (/relic|passive|crystal|gem/.test(id)) return 5;
  return 1;
}

export function lootArt(ctx,item,x,y,w,h,index) {
  if (index==null && /magnet/i.test([item.id,item.passiveId,item.name,item.type].join(' '))) {
    return drawMagnetCard(ctx,x,y,w,h);
  }
  if (treasure.naturalWidth) {
    const n=index ?? treasureIndex(item);
    const sw=treasure.naturalWidth/3, sh=treasure.naturalHeight/3;
    const scale=Math.max(w/(sw-10),h/(sh-10));
    ctx.drawImage(treasure, (n%3+0.5)*sw-w/scale/2, (Math.floor(n/3)+0.5)*sh-h/scale/2,
      w/scale,h/scale,x,y,w,h);
  } else icon(ctx,iconFor(item),x+w/2-78,y+26,156);
}

function cardArt(ctx,c,route,x,top,w,h) {
  if(c.duoArt!=null)route={art:c.duoArt};
  if (c.id === "help_hunt") route = routeFor({weaponId:"arcaneBolt"});
  if (!route || c.passiveId || !painting.naturalWidth) return lootArt(ctx,c,x,top,w,h);
  const id=route.art, sheet=branches[Math.floor(id/2)];
  if (c.type==="specialize" && sheet.naturalWidth) {
    const side=route.branches.findIndex(b=>b[0]===c.branch);
    ctx.drawImage(sheet,side*768+4,(id%2)*512+4,760,504,x,top,w,h);
  } else {
    ctx.drawImage(painting,(id%2)*768+3,id>1?474:3,762,id>1?544:463,x,top,w,h);
  }
}

function choiceFrame(ctx,card,item,i,tint,hover,route) {
  const {x,y,width:w,height:h}=card;
  const base=hover?"#302235":"#191523";
  if (hover) {ctx.shadowColor=tint;ctx.shadowBlur=24;}
  plate(ctx,x,y,w,h,hover?ivory:tint,base,16);
  ctx.shadowBlur=0;
  ctx.save();
  ctx.clip();
  if(item.type==="legendaryForm"){
    for(let side=0;side<2;side++){
      ctx.save();ctx.beginPath();
      ctx.rect(x+side*w/2,y,w/2,227);ctx.clip();
      cardArt(ctx,item,{art:item.art[side]},x+(side?0:-w*.05),y,w*1.05,227);
      ctx.restore();
    }
    ctx.fillStyle="#070f2180";ctx.fillRect(x,y,w,227);
  }else cardArt(ctx,item,route,x,y,w,227);
  const fade=ctx.createLinearGradient(0,y+147,0,y+228);
  fade.addColorStop(0,base+"00");fade.addColorStop(1,base);
  ctx.fillStyle=fade;ctx.fillRect(x,y+147,w,81);
  ctx.restore();
  plate(ctx,x+16,y+16,46,46,tint,"#100e1ae8",9);
  label(ctx,String(i+1),x+39,y+40,24,ivory);
}

function modal(ui) {
  const ctx=ui.context;
  ctx.save();
  ctx.imageSmoothingEnabled=true;
  ctx.fillStyle="#070511ef";
  ctx.fillRect(0,0,ui.width,ui.height);
  return ctx;
}

function paragraph(ctx,text,x,y,w,size,lines,color=ivory) {
  ctx.font=size+"px Arial";
  ctx.textBaseline="top";ctx.textAlign="center";ctx.fillStyle=color;
  drawWrappedText(ctx,text,x,y,w,size+5,lines);
}

function action(ctx,rect,title,input,primary=false) {
  const hot=input?.isMouseOver(rect), {x,y,width:w,height:h}=rect;
  plate(ctx,x,y,w,h,hot?ivory:gold,hot?"#733435":primary?"#572128":"#201a29");
  label(ctx,title,x+w/2,y+h/2,25,hot?ivory:gold,"center",true,w-28);
}

export function drawMarketMarker(ctx,x,y,pulse) {
  ctx.save();
  ctx.imageSmoothingEnabled=true;
  ctx.beginPath();ctx.ellipse(x,y+18,77,29,0,0,2*Math.PI);
  ctx.fillStyle="#ffba4829";ctx.fill();
  ctx.strokeStyle=gold;ctx.lineWidth=2;ctx.stroke();
  if(market.naturalWidth) ctx.drawImage(market,15,686,593,539,x-75,y-112,150,136);
  plate(ctx,x-88,y-155-pulse*5,176,41,gold,"#190e1cf7");
  label(ctx,"Trade  ·  Whiskers",x,y-134-pulse*5,19,ivory,"center",true,158);
  ctx.restore();
}

export function drawMarketNotice(ui,payload,y) {
  const ctx=ui.context, x=ui.width/2-248;
  ctx.save();ctx.imageSmoothingEnabled=true;
  ctx.globalAlpha=payload.alpha ?? 1;
  plate(ctx,x,y,496,88,gold,"#150e1cef");
  if(market.naturalWidth) ctx.drawImage(market,15,686,593,539,x+12,y+3,90,82);
  label(ctx,"Wandering Merchant",x+114,y+27,27,gold,"left",true);
  label(ctx,"Approach the stall to trade with Whiskers",x+114,y+60,18,ivory,"left",false,366);
  ctx.restore();
}

export function drawEncounter(ui,items,input,options) {
  const ctx=modal(ui), cx=ui.width/2, cy=ui.height/2;
  const {title,kicker,subtitle,leave}=options;
  label(ctx,kicker,cx,cy-447,20,gold);
  label(ctx,title,cx,cy-389,57,ivory,"center",true,1260);
  paragraph(ctx,subtitle,cx,cy-340,1270,23,3,options.merchant?gold:"#e8ddec");
  const cards=draftLayout(ui.width,ui.height,items.length);
  items.forEach((item,i)=>{
    const card=cards[i],{x,y,width:w}=card, mid=x+w/2;
    const tint=item.tint ?? gold;
    const hot=!item.disabled && input?.isMouseOver(card);
    ctx.save();
    if (item.purchased) ctx.globalAlpha=0.54;
    choiceFrame(ctx,card,item,i,tint,hot);
    label(ctx,item.tag,mid,y+240,18,tint,"center",false,w-42);
    label(ctx,item.name,mid,y+284,34,ivory,"center",true,w-42);
    paragraph(ctx,item.description,mid,y+322,w-56,23,4);
    ctx.restore();
    if (options.merchant) {
      plate(ctx,x+24,y+454,w-48,78,item.disabled?"#62525c":gold,hot?"#722e37":"#100e1a");
      label(ctx,item.purchased?"Sold":item.cost+"  memory coins",mid,y+(item.purchased?493:480),27,
        item.purchased?muted:gold,"center",true);
      if(!item.purchased) label(ctx,item.note,mid,y+511,18,item.disabled?"#ffb4a3":ivory);
    } else {
      ctx.fillStyle="#75604d";ctx.fillRect(x+28,y+435,w-56,1);
      label(ctx,item.risk?"TRADE-OFF":"OUTCOME",mid,y+459,16,item.risk?"#ffa994":gold);
      paragraph(ctx,item.risk || item.note || "",mid,y+479,w-44,20,3,item.risk?"#ffc8b7":ivory);
    }
  });
  let skip=null;
  if (leave) {
    skip={x:cx-200,y:cy+360,width:400,height:ui.mobile?88:68};
    action(ctx,skip,ui.mobile?leave:leave+"   ·   Space",input);
  } else if(items.length) label(ctx,"Choose a response",cx,cy+385,22,gold);
  ctx.restore();
  return {cards,skip};
}

export function drawTreasure(ui,bundle,animation,config,input) {
  ui.chestContinueButton=null;
  if (!bundle?.rewards?.length || !animation) return;
  const ctx=modal(ui), cx=ui.width/2, cy=ui.height/2;
  const {tierDef,rewards,revealIndex:i=0}=bundle, reward=rewards[i];
  const t=animation.time, reveal=t>=config.revealDelay, shake=t<config.shakeDuration;
  const accent=reveal?reward.accent ?? gold:tierDef?.color ?? gold;
  const glow=ctx.createRadialGradient(cx,cy,60,cx,cy,590);
  glow.addColorStop(0,accent);glow.addColorStop(1,"#100a1b00");
  ctx.globalAlpha=shake?0.16:reveal?0.46:0.86;ctx.fillStyle=glow;
  ctx.fillRect(cx-590,cy-590,1180,1180);ctx.globalAlpha=1;
  label(ctx,(tierDef?.name ?? "Chest").toUpperCase()+"    /    "+(i+1)+" OF "+rewards.length,cx,cy-442,23,accent);
  const w=660,x=cx-w/2+(shake?Math.sin(t*60)*7:0),y=cy-386;
  plate(ctx,x,y,w,790,accent,"#191523",20);
  ctx.save();ctx.clip();
  if(reveal) {
    const route=reward.weaponId || reward.evolution?.baseWeaponId;
    cardArt(ctx,reward,route && routeFor({weaponId:route}),x,y,w,360);
  } else lootArt(ctx,reward,x,y,w,360,shake?0:1);
  const fade=ctx.createLinearGradient(0,y+255,0,y+360);
  fade.addColorStop(0,"#19152300");fade.addColorStop(1,"#191523");
  ctx.fillStyle=fade;ctx.fillRect(x,y+255,w,106);ctx.restore();
  if(reveal) {
    label(ctx,reward.title.toUpperCase(),cx,y+366,22,accent,"center",false,w-50);
    label(ctx,reward.name,cx,y+425,46,ivory,"center",true,w-56);
    label(ctx,reward.headline,cx,y+482,26,accent,"center",false,w-70);
    paragraph(ctx,reward.description,cx,y+533,w-100,24,5);
    if(t>=config.revealDelay+0.12) {
      ui.chestContinueButton={x:cx-230,y:y+695,width:460,height:ui.mobile?86:68};
      action(ctx,ui.chestContinueButton,(i+1<rewards.length?"Take & reveal next":"Collect reward")+(ui.mobile?"":"   ·   Space"),input,true);
    }
  } else label(ctx,shake?"Opening the chest…":"Treasure found",cx,cy+115,43,ivory,"center",true);
  ctx.restore();
}

function reportButton(ctx, input, x, y, w, text, primary = false) {
  const button = {x, y, width: w, height: 76};
  const hover = input.isMouseOver(button);
  const fill = primary ? (hover ? "#b93634" : "#8a2130") : (hover ? "#45303b" : "#211925");
  plate(ctx,x,y,w,76,hover ? ivory : primary ? gold : "#89604e",fill);
  if (primary) plate(ctx,x+6,y+6,w-12,64,"#ef935375","#0000",7);
  label(ctx,text,x+w/2,y+38,28,hover || primary ? ivory : gold,"center",true,w-28);
  return button;
}

// The report starts with personal records. Reading the online board and
// sending a score are two separate actions, both initiated by the player.
function normalRecord(ui,summary,view,input) {
  const ctx=ui.context,x=1340;
  const online=view.online && !view.loadError;
  label(ctx,online?"Global leaders":"Normal   /   Personal bests",x,375,32,gold,"center",true);
  const entries=online?view.entries:view.personal;
  if(view.loading) label(ctx,"Checking global scores…",x,525,26,muted);
  else if(!entries.length) label(ctx,online?"No submissions yet":"No ranked runs yet",x,525,26,muted);
  else entries.slice(0,4).forEach((row,i)=>{
    const y=448+i*50;
    ctx.fillStyle=i%2?"#221927":"#332332";ctx.fillRect(1090,y-22,500,44);
    label(ctx,i+1,1115,y,22,gold);
    label(ctx,row.player_name,1148,y,24,ivory,"left",true,166);
    label(ctx,formatTime(row.survival_time),1400,y,24,gold,"right");
    label(ctx,row.kills+" kills",1568,y,22,muted,"right",false,145);
  });
  if(view.loading)return;
  if(!online) {
    const hint=summary.debugRun?"Test runs are unranked":view.loadError?"Global board offline":!view.configured?
      "Global board unavailable":summary.survivalTime<MIN_SURVIVAL_TIME?"Survive "+MIN_SURVIVAL_TIME+" seconds to submit a score":"Share this run with other players";
    label(ctx,hint,x,676,23,view.loadError?"#ffa291":muted);
    if(view.configured && summary.survivalTime>=MIN_SURVIVAL_TIME)
      ui.globalButton=reportButton(ctx,input,1113,731,454,view.loadError?"Retry connection":"View global scores");
    return;
  }
  label(ctx,view.status || (ui.mobile?"Tap to edit your public name":"Enter your public name to submit"),x,675,24,view.statusError?"#ffa291":muted);
  if(view.submitted)return;
  ui.nameButton={x:1094,y:730,width:276,height:76};
  plate(ctx,1094,730,276,76,input.isMouseOver(ui.nameButton)?gold:"#886044","#100c16");
  const caret=Math.floor(performance.now()/500)%2?"":"_";
  label(ctx,(view.name||"Player")+caret,1232,768,25,ivory,"center",false,250);
  ui.gameOverSubmitButton=reportButton(ctx,input,1390,730,205,view.submitting?"Sending…":"Submit",true);
}

function nightmareRecord(ui, summary, input) {
  const ctx = ui.context, x = 1348;
  const guardian = guardianByWorld[summary.worldId];
  if (guardian) {
    const art = stamp(guardian.index < 6 ? "wardens" : "lords", guardian.index % 6, 160);
    if (art) ctx.drawImage(art,x-80,337,160,160);
  }
  const record = summary.nightmareBest;
  const won = summary.target != null && Math.floor(summary.survivalTime) > summary.target;
  const headline = summary.newBest ? "New personal best" : "Nightmare best";
  label(ctx,headline,x,528,30,"#ff9984","center",true);
  label(ctx,record ? formatTime(record.seconds) : "--",x,593,62,ivory,"center",true);
  if (record) {
    label(ctx,record.kills.toLocaleString()+" kills     /     "+record.guardians+" guardians",x,649,21,muted);
  }
  const caption = summary.target == null ? "Includes 50% extra Spirit Shards"
    : (won ? "Challenge won" : "Time to beat") + "    /    " + formatTime(summary.target);
  label(ctx,caption,x,696,22,summary.target != null && won ? "#93deaf" : gold);
  const copied = summary.copiedUntil > performance.now();
  ui.challengeButton = reportButton(ctx,input,x-219,732,438,
    copied ? "Link copied" : "Copy challenge link");
}

function expeditionRecord(ctx,team) {
  label(ctx,"Partner bond",1340,372,34,gold,"center",true);
  team.forEach((pet,i)=>{
    const y=423+i*130;
    plate(ctx,1091,y,502,111,"#714f45","#100d19",10);
    label(ctx,pet.name,1112,y+34,28,pet.tint,"left",true,265);
    label(ctx,"Bond "+pet.rank,1572,y+34,26,ivory,"right");
    const heal=pet.healed?"   ·   +"+pet.healed+" HP":"";
    label(ctx,pet.casts+" casts   ·   "+pet.kills+" kills"+heal,1112,y+79,22,muted,"left",false,315);
    label(ctx,"+"+pet.earned+" XP",1572,y+79,23,gold,"right");
  });
}

export function drawPatrolReport(ui, summary, leaderboard, input) {
  const ctx = ui.context, cx = ui.width / 2;
  const night = summary.nightmare;
  const accent = night ? "#ff9886" : gold;
  ctx.save();
  ctx.fillStyle = "#06040dbd";
  ctx.fillRect(0,0,ui.width,ui.height);
  const backdrop = ctx.createLinearGradient(0,62,0,998);
  backdrop.addColorStop(0,night ? "#431723" : "#382531");
  backdrop.addColorStop(.31,"#171320");
  backdrop.addColorStop(1,"#0d0a13");
  plate(ctx,270,59,1380,954,"#daa751",backdrop,24);
  plate(ctx,279,68,1362,936,"#ac785160","#0000",19);
  label(ctx,summary.duoLoss?summary.duoLoss:summary.missedGate?"Extraction missed":summary.expedition ? (night?"Nightmare Expedition":"Expedition ended") : night ? "Nightmare ended" : "Patrol ended",cx,136,55,ivory,"center",true,640);

  const totals = [
    ["Survived",formatTime(summary.survivalTime)], ["Floor",summary.floorReached],
    ["Vanquished",summary.killCount], ["Guardians",summary.bossDefeatedCount],
    ["Hero mastery","+"+(summary.masteryEarned ?? 0)],
  ];
  plate(ctx,320,200,1280,112,"#67423c","#09071099");
  totals.forEach(([title,value],i) => {
    const x = 448 + 256*i;
    if (i) { ctx.fillStyle = "#734444"; ctx.fillRect(x-128,221,2,70); }
    label(ctx,title,x,232,22,accent);
    label(ctx,(value ?? 0).toLocaleString(),x,276,40,ivory,"center",true,235);
  });

  const details = [
    ["Spirit Shards",summary.spiritShardsEarned], ["Ancient Bones",summary.ancientBonesEarned],
    ["Coins found",summary.coinsEarned], ["Memory Coins",summary.totalCoins],
    ["Elites defeated",summary.eliteKills], ["Chests opened",summary.chestsOpened],
    ["Damage dealt",summary.damageDealt], ["Damage taken",summary.damageTaken],
    ["Quests finished",summary.questsCompleted], ["Reputation",summary.reputationEarnedTotal],
    ["Encounters",summary.clanEncountersCompleted], ["Hero level",summary.finalLevel],
  ];
  label(ctx,"Patrol rewards & stats",328,367,31,gold,"left",true);
  ui.townReportButton = null;
  if (summary.restorations?.length) {
    const box = {x:704,y:333,width:310,height:66};
    ui.townReportButton = box;
    plate(ctx, box.x,box.y,box.width,box.height, gold, input.isMouseOver(box)?"#84353a":"#512336");
    label(ctx,"Town  ·  "+summary.restorations.length+" restored   ›",859,366,25,ivory,"center",true,278);
  }
  details.forEach(([name, value],i) => {
    const x = 328 + (i%2)*365, y = 427 + Math.floor(i/2)*56;
    label(ctx,name,x,y,22,muted,"left");
    label(ctx,(value ?? 0).toLocaleString(),x+320,y,24,i<2 ? gold : ivory,"right",false,125);
    ctx.fillStyle = "#73576666";
    ctx.fillRect(x,y+25,320,1);
  });
  const evolved = summary.evolutions?.length > 0;
  label(ctx,evolved ? "Evolutions" : "Loadout",328,761,24,gold,"left",true);
  if(summary.combat){
    const {perfects,combos,relics}=summary.combat;
    label(ctx,perfects+(perfects===1?" perfect dodge":" perfect dodges")+"    ·    "+combos+(combos===1?" combo":" combos"),1010,761,23,"#94ffe3","right",false,480);
    label(ctx,relics.join("    /    "),328,818,22,gold,"left",true,685);
  }
  const powers = evolved ? summary.evolutions : summary.weapons;
  label(ctx,powers?.join("   /   ") || "None",328,summary.combat?.relics.length?790:805,22,ivory,"left",false,699);

  ctx.fillStyle = "#94714c77";
  ctx.fillRect(1060,354,2,456);
  ui.challengeButton = null;
  ui.gameOverSubmitButton = null;
  ui.globalButton = null;
  ui.nameButton = null;
  if(summary.expedition)expeditionRecord(ctx,summary.expedition);
  else if (night) nightmareRecord(ui,summary,input);
  else normalRecord(ui,summary,leaderboard,input);

  ui.gameOverDenButton = reportButton(ctx,input,320,853,410,"Warrior\u2019s Den");
  ui.gameOverRestartButton = reportButton(ctx,input,755,853,410,summary.expedition ? "Retry Expedition" : summary.race ? "Retry Beacon Run" : night ? "Retry Nightmare" : "New patrol",true);
  ui.gameOverMainMenuButton = reportButton(ctx,input,1190,853,410,"Main menu");
  const race=summary.race;
  const hint = summary.debugRun ? "Test runs do not count toward records." : summary.expedition ? (summary.revives+" revives   ·   "+summary.extractions+" extractions   ·   ")+"Bonds carry over to your next expedition. Squad scores stay off solo boards." : race ?
    "Beacon Run    /    "+(race.finish ? medal(race.finish)+"    ·    "+asTime(race.finish) : race.count+" of 3 lit") : night ? "Records stay on this device. Challenge links share only your time."
    : "Only submitted scores appear on the global leaderboard.";
  label(ctx,hint,cx,967,20,muted);
  ctx.restore();
}
