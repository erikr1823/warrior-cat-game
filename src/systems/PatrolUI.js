import { formatTime } from "../core/MathUtils.js";
import { iconFor, stamp } from "../assets/patrol/PatrolArt.js";
import { drawWrappedText } from "../config/UITheme.js";
import { BOSS_PHASE_MARKERS } from "../config/BossPhaseDefinitions.js";
import { routeFor } from "../config/Arsenal.js";

const painting = new Image();
painting.src = new URL("../assets/patrol/arsenal.png", import.meta.url).href;
const branches = ["steel","sorcery"].map(name => {
  const image = new Image();
  image.src = new URL("../assets/patrol/"+name+".png", import.meta.url).href;
  return image;
});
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

export function drawPatrolHeader(ctx,width,wave,time,boss,weather) {
  const x=width/2;
  ctx.save();
  plate(ctx,x-222,14,444,52);
  label(ctx, (wave?.waveName ?? wave?.worldName ?? "Patrol").toUpperCase(),x-55,41,21,gold,"center",true,284);
  label(ctx,formatTime(time),x+155,41,28);
  if (weather) {
    const title = [weather.timeLabel,weather.weatherLabel, weather.fullMoon ? "Full moon" : weather.seasonLabel].filter(Boolean).join("  /  ");
    plate(ctx,width-405,18,312,40,"#9b7952","#110f1ccf");
    label(ctx,title,width-249,39,17,ivory,"center",false,286);
  }
  if (boss) {
    const y=78;
    plate(ctx,x-326,y,652,66,"#e89367");
    label(ctx,boss.name.toUpperCase(),x-308,y+21,20,"#ffbd8b","left",true,340);
    label(ctx,"PHASE "+(boss.bossPhase ?? 1),x+68,y+21,15,muted);
    label(ctx,Math.ceil(boss.health)+" / "+boss.maxHealth,x+308,y+21,18,ivory,"right");
    meter(ctx,x-308,y+40,616,12,boss.health/boss.maxHealth,"#c42d49","#ff936c");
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
  plate(ctx,x-410,y,820,92);
  icon(ctx,5,x-400,y+17,57);
  label(ctx,"DASH",x-295,y+33,17,gold);
  label(ctx,"Space",x-295,y+56,16,ivory);
  meter(ctx,x-335,y+72,80,5,dash,"#73dec7","#ccffe9");
  label(ctx,"LV "+level,x-215,y+26,19,gold);
  meter(ctx,x-167,y+15,320,23,hp/max,"#b82946","#ff8973");
  label(ctx,Math.ceil(hp)+" / "+max,x-7,y+27,17);
  meter(ctx,x-167,y+50,320,7,xp/goal,"#4087fc","#70d5ff");
  label(ctx,xp+" / "+goal+" XP",x-167,y+73,15,muted,"left");
  label(ctx,"Click   ·   Aim",x+153,y+73,15,muted,"right");
  meter(ctx,x+57,y+85,96,3,aim,"#ffe297","#ffe297");
  skill.x=x+177; skill.y=y+6; skill.width=224; skill.height=80;
  const ready = !hero?.remaining;
  plate(ctx,skill.x,skill.y,224,80,ready ? gold : "#695d59",ready ? "#402536" : "#201c28");
  icon(ctx,odin?6:7,x+188,y+16,60);
  label(ctx,odin?"Iron Oath":"Starfall",x+320,y+33,22,ivory,"center",true);
  label(ctx,ready?"E   ·   READY":hero.remaining.toFixed(1)+" s",x+320,y+60,16,gold);
  ctx.restore();
}

export function drawArsenal(ctx,width,weapons,passives) {
  const x=width-306;
  ctx.save();
  ctx.imageSmoothingEnabled=true;
  for (let i=0;i<weapons.length;i++) {
    const weapon=weapons[i], route=routeFor({weaponId:weapon.id});
    const y=70+i*57;
    const color=route?.color ?? gold;
    plate(ctx,x,y,288,52,"#8c785c","#0e0c19d4",6);
    icon(ctx,route?.art ?? iconFor(weapon),x+6,y+3,46);
    const linked=route && passives.some(p=>p.id===route.relic.id);
    if (linked) label(ctx,"◆",x+220,y+26,16,gold);
    const branch=route?.branches.find(b=>b[0]===weapon.branch);
    const atMilestone=route && !weapon.isEvolved && weapon.level>=route.evolution.requiredLevel;
    const hint=atMilestone ? (linked ? "Ready to evolve" : "Find "+route.relic.name) : branch?.[1];
    label(ctx,weapon.name,x+57,y+(hint?17:26),19,color,"left",true,172);
    label(ctx,weapon.isEvolved?"EVO":"R"+weapon.level,x+274,y+26,16,ivory,"right");
    if(hint) label(ctx,hint,x+57,y+37,15,atMilestone?gold:muted,"left",195);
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
  ctx.fillStyle="#070511e6";
  ctx.fillRect(0,0,ui.width,ui.height);
  const fork=choices.find(c=>c.type==="specialize");
  label(ctx,"W A R R I O R   P E T S     /     L E V E L   U P",center,y-392,18,gold);
  label(ctx,fork?"Shape "+fork.route.base.name:"Choose your power",center,y-332,60,ivory,"center",true);
  choices.forEach((c,i)=>{
    const card=ui.upgradeChoiceCards[i];
    const {x,width:w,height:h}=card;
    const hover=input?.isMouseOver(card);
    const top=card.y;
    const mid=x+w/2;
    const route=c.route, tint=route?.color ?? accent(c) ?? gold;
    const special=c.type==="specialize", evolve=c.type==="weaponEvolution";
    ctx.save();
    ctx.globalAlpha=0.5+0.5*Math.min(1,ui.levelUpAnim*1.4);
    if (hover) { ctx.shadowColor=tint; ctx.shadowBlur=24; }
    plate(ctx,x,top,w,h,hover?ivory:tint,hover?"#302235":"#191523",16);
    ctx.shadowBlur=0;
    ctx.save();
    ctx.clip();
    if (route && painting.naturalWidth) {
      const id=route.art, row=id>1;
      const sheet = branches[Math.floor(id/2)];
      if (special && sheet.naturalWidth) {
        const side = route.branches.findIndex(b => b[0] === c.branch);
        ctx.drawImage(sheet,side*768+4,(id%2)*512+4,760,504,x,top,w,227);
      } else {
        ctx.drawImage(painting,(id%2)*768+3,row?474:3,762,row?544:463,x,top,w,227);
      }
    } else {
      const glow=ctx.createRadialGradient(mid,top+103,5,mid,top+103,w/2);
      glow.addColorStop(0,tint); glow.addColorStop(1,"#15111e");
      ctx.globalAlpha*=0.45;ctx.fillStyle=glow;ctx.fillRect(x,top,w,227);
      ctx.globalAlpha=1;
      icon(ctx,iconFor(c),mid-78,top+26,156);
    }
    const fade=ctx.createLinearGradient(0,top+147,0,top+228);
    fade.addColorStop(0,"#19152300");fade.addColorStop(1,hover?"#302235":"#191523");
    ctx.fillStyle=fade;ctx.fillRect(x,top+147,w,81);
    ctx.restore();
    plate(ctx,x+16,top+16,46,46,tint,"#100e1ae8",9);
    label(ctx,String(i+1),x+39,top+40,24,ivory);
    const tag=special?"BRANCH  /  "+route.base.name:evolve?"EVOLUTION":
      c.passiveId?"RELIC":route?route.kind.toUpperCase()+"  /  "+rank(c):category(c);
    label(ctx,tag.toUpperCase(),mid,top+238,17,tint,"center",false,w-32);
    label(ctx,c.name,mid,top+282,34,ivory,"center",true,w-40);
    ctx.font="22px Arial";ctx.textBaseline="top";ctx.textAlign="center";
    ctx.fillStyle="#eee6db";
    const linking = route && c.type==="newPassive";
    const description = linking ? c.description+"  "+route.base.name+" · "+route.link : c.description;
    drawWrappedText(ctx,description,mid,top+316,w-54,27,4);
    ctx.fillStyle="#75604d";ctx.fillRect(x+28,top+431,w-56,1);
    const detail=linking?"RELIC BOND":special?c.stat:evolve?(c.branchName ?? "Final form"):
      c.type==="newWeapon"?"Choose a branch at rank 2":c.branchName ??
      (c.nextRankPreview!==c.description?c.nextRankPreview:null) ?? rank(c);
    if (detail !== rank(c) || route) label(ctx,detail,mid,top+455,18,ivory,"center",false,w-40);
    if(route && !routeIsDone(c)) {
      const {base,relic,evolution}=route;
      label(ctx,base.name+" "+Math.min(c.pathRank,evolution.requiredLevel)+"/"+evolution.requiredLevel+"  +  "+relic.name+(c.paired?" ✓":""),mid,top+497,19,muted,"center",false,w-32);
      label(ctx,"◆   "+evolution.evolvedName,mid,top+529,22,tint,"center",true);
    } else {
      label(ctx,evolve?"Keep your chosen branch":c.requirementsText ?? rank(c),mid,top+508,20,tint,"center",false,w-34);
    }
    ctx.restore();
    if (redraw) {
      const b=ui.redrawButtons[i], hot=input?.isMouseOver(b);
      plate(ctx,b.x,b.y,b.width,b.height,hot?ivory:"#907347",hot?"#512b24":"#241d2a");
      label(ctx,"Keep this  ·  Redraw others",mid,b.y+24,19,hot?ivory:gold);
    }
  });
  label(ctx,redraw?"Choose 1, 2 or 3     /     Hover + R to keep one and redraw the others once per biome":"Choose 1, 2 or 3     /     Redraw returns next biome",center,y+412,20,muted);
  ctx.restore();
}

function routeIsDone(choice) {
  return choice.evolved || choice.type==="weaponEvolution";
}

export function drawStartingCards(ctx, cards, active, input) {
  ctx.save();
  ctx.imageSmoothingEnabled=true;
  const hints=["Piercing shots", "Orbiting steel", "Fire pulses", "Lightning strikes"];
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
    label(ctx,route.kind+"   /   "+hints[id],x+18,y+h-20,19,route.color,"left");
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
