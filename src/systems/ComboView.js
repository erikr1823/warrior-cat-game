import { links, legendary } from "./DefenseCombos.js";
import { runes } from "./DefenseRunes.js";
import { runeSprite } from "./RuneCards.js";
import { frame,rect,text } from "./DenHall.js";
import { button } from "./MenuPanels.js";

const gold="#ffcf81",white="#fff0db";
const open=rect(39,176,337,127), close=rect(1395,133,282,121);
const pairs=rect(728,119,258,113), trios=rect(1002,119,365,113);
const cards=links.map((_,i)=>rect(220+500*i,303,475,616));

export function updateLinks(game) {
  const {input,defense:{fort:f}}=game;
  if (!f.showLinks) {
    if (!input.consumeUiClick(open) && !input.wasKeyJustPressed("KeyC")) return false;
    f.legendary=false;f.showLinks=true;return true;
  }
  if (input.consumeUiClick(close) || input.wasKeyJustPressed("KeyC") || input.wasActionJustPressed() || input.wasPauseJustPressed()) {
    f.showLinks=false;return true;
  }
  if (input.consumeUiClick(pairs) || input.wasKeyJustPressed("ArrowLeft")) {f.legendary=false;return true;}
  if (input.consumeUiClick(trios) || input.wasKeyJustPressed("ArrowRight")) {f.legendary=true;return true;}
  for (const [i,box] of cards.entries()) {
    if (!input.consumeUiClick(box) && !input.wasKeyJustPressed("Digit"+(i+1))) continue;
    const link=(f.legendary?legendary:links)[i],plan=f.pairPlan(link);
    if (!plan.reason && f.change(plan.next,null,plan.upgrades)) {
      f.note=link.name+" active   ·   "+link.lines.join(" ");
      f.showLinks=false;
      if (game.ui.mobile) f.guardLaunch=performance.now()+290;
      game.feedback.audio.play("evolution");
    }
    break;
  }
  return true;
}

export function drawLinkButton(ctx,game) {
  const active=game.defense.fort.links;
  const count=active.length;
  button(ctx,game.input,open,(active.some(l=>l.paths.length===3)?"✦ ":"")+"Combos"+(count?"   ·   "+count:"   ›"),!!count,42);
}

export function drawLinks(ctx,game) {
  const {input,defense:{fort:f}}=game;
  ctx.fillStyle="#080417bf";ctx.fillRect(0,0,1920,1080);
  frame(ctx,rect(160,88,1600,890),"#151020fc","#c59054",29);
  text(ctx,"Combos",238,174,64,gold,"left",true);
  button(ctx,input,pairs,"Pairs",!f.legendary,41);
  button(ctx,input,trios,"✦ Legendary",f.legendary,41);
  text(ctx,f.legendary?"One tower, one barricade, one trap. Tap a trio to build it.":"Tap a pair to build it. Linked runes work across the arena.",246,267,34,white,"left",false,1118);
  button(ctx,input,close,"‹  Back",false,42);
  for (const [i,box] of cards.entries()) {
    const link=(f.legendary?legendary:links)[i], x=box.x+box.width/2, plan=f.pairPlan(link);
    const active=plan.reason==="Active";
    const wash=ctx.createLinearGradient(0,303,0,919);
    wash.addColorStop(0,link.color+"42");wash.addColorStop(.48,"#241d30");wash.addColorStop(1,"#181323");
    frame(ctx,box,wash,link.color,26);
    text(ctx,link.name,x,364,50,link.color,"center",true,440);
    if (f.legendary) {
      for (const [j,path] of link.paths.entries()) runeSprite(ctx,game.menu.defense.assets[3],path,x+(j-1)*145,478,137);
      text(ctx,link.paths.map(p=>runes[p].name).join("  +  "),x,585,32,link.color,"center",true,432);
    } else for (const [j,path] of link.paths.entries()) {
      const cx=x+(j?1:-1)*111;
      runeSprite(ctx,game.menu.defense.assets[3],path,cx,496,162);
      text(ctx,runes[path].name,cx,603,31,runes[path].color,"center",true,209);
    }
    text(ctx,"+",x,510,54,gold);
    link.lines.forEach((line,j)=>text(ctx,line,x,667+41*j,34,white,"center",false,435));
    const action=rect(box.x+19,793,box.width-38,103);
    if (plan.reason) {
      frame(ctx,action,active?"#164139":"#150e1b",active?link.color:"#655466");
      text(ctx,plan.reason,x,845,36,active?link.color:"#e2c8b5","center",true,391);
    } else {
      button(ctx,input,action,"Build   ·   "+(plan.cost?plan.cost+(plan.cost===1?" supply":" supplies")+" + ":"")+plan.runes+(plan.runes===1?" rune":" runes"),true,34);
    }
  }
}

export function drawCombos(ctx,game) {
  const flashes=game.defense.fort.flashes;
  for (const flash of flashes) {
    const {link,life}=flash;
    const {x,y}=game.camera.worldToScreen(flash);
    const t=life/(flash.rare ? .78 : .52), r=flash.radius*game.camera.zoom*(1-t*t*t);
    ctx.save();ctx.translate(x,y);ctx.globalAlpha=Math.min(1,t*2);
    if (flash.rare) {
      for (const point of flash.bolts) {
        const p=game.camera.worldToScreen(point);
        ctx.strokeStyle=link.color;ctx.lineWidth=10;
        ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(p.x-x,p.y-y);ctx.stroke();
        ctx.lineWidth=4;ctx.strokeStyle=white;ctx.stroke();
      }
      ctx.save();ctx.rotate(t*.89);
      for(let i=0;i<8;i++) {
        ctx.rotate(Math.PI/4);
        ctx.fillStyle=gold;
        ctx.beginPath();ctx.moveTo(0,r+18);ctx.lineTo(12,r);ctx.lineTo(0,r-27);ctx.lineTo(-12,r);ctx.fill();
      }
      ctx.restore();
    }
    const ice=link.id==="shatter", fire=link.id==="vortex";
    ctx.strokeStyle=link.color;ctx.fillStyle=link.color+"23";ctx.lineWidth=5;
    ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill();ctx.stroke();
    if (ice) {
      ctx.strokeStyle="#fff5af";ctx.lineWidth=9;
      ctx.beginPath();ctx.moveTo(28,-186);ctx.lineTo(-16,-84);
      ctx.lineTo(19,-96);ctx.lineTo(0,0);ctx.stroke();
    }
    for(let j=0;j<10;j++) {
      ctx.rotate(Math.PI/5);ctx.fillStyle=j%2?link.color:white;
      ctx.beginPath();ctx.moveTo(-8,r*.73);ctx.lineTo(fire?36:0,r*1.07);ctx.lineTo(9,r*.79);ctx.fill();
    }
    ctx.restore();
    if (flash===flashes.at(-1)) {
      ctx.save();ctx.globalAlpha=Math.min(1,t*3);
      const cy=Math.max(158,y-135+28*t);
      frame(ctx,rect(x-120,cy-28,240,56),"#10091ce0",link.color,16);
      text(ctx,link.name,x,cy,34,link.color,"center",true,220);ctx.restore();
    }
  }
}
