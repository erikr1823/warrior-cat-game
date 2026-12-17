import { branches, runes } from "./DefenseRunes.js";
import { frame,rect,text } from "./DenHall.js";
import { button } from "./MenuPanels.js";

const cream="#fff4dc", rose="#ffc1ee";
const slots=[rect(22,897,700,167),rect(740,897,678,167)];
const reset=rect(1458,897,226,167), done=rect(1702,897,196,167), wide=rect(1458,897,440,167);
export const runeButton=rect(774,12,317,107);

export function gem(ctx,x,y,r,color=rose) {
  ctx.save();
  ctx.translate(x,y);
  ctx.beginPath();
  ctx.moveTo(0,-r);ctx.lineTo(r*.7,-r*.2);ctx.lineTo(r*.56,r*.4);
  ctx.lineTo(0,r);ctx.lineTo(-r*.56,r*.4);ctx.lineTo(-r*.7,-r*.2);ctx.closePath();
  ctx.fillStyle="#752d83";ctx.fill();
  ctx.strokeStyle=color;ctx.lineWidth=Math.max(2,r*.09);ctx.stroke();
  ctx.beginPath();ctx.moveTo(0,-r*.82);ctx.lineTo(r*.51,-r*.18);
  ctx.lineTo(0,r*.15);ctx.lineTo(-r*.51,-r*.18);ctx.fillStyle=color;ctx.fill();
  ctx.beginPath();ctx.moveTo(0,-r*.82);ctx.lineTo(0,r*.1);ctx.lineTo(-r*.53,-r*.18);
  ctx.fillStyle=cream;ctx.fill();
  ctx.restore();
}

export function runeSprite(ctx,atlas,path,x,y,size) {
  const [sx,sy,sw,sh]=runes[path].art;
  const k=size/Math.max(sw,sh);
  ctx.drawImage(atlas,sx,sy,sw,sh,x-sw*k/2,y-sh*k/2,sw*k,sh*k);
}

export function updateRuneCards(game) {
  const {input,defense:{fort:f}}=game;
  if (input.consumeUiClick(f.upgrades[f.selected] ? done : wide) || input.wasActionJustPressed()) {
    f.tap(f.selected);
    if (game.ui.mobile) f.guardLaunch=performance.now()+290;
    return true;
  }
  if (input.consumeUiClick(reset) || input.wasKeyJustPressed("KeyR")) {
    if (f.reclaim()) {
      if (game.ui.mobile) f.guardLaunch=performance.now()+290;
      game.feedback.audio.play("xpPickup");
    }
    return true;
  }
  for (let i=0;i<slots.length;i++) {
    if (!input.consumeUiClick(slots[i]) && !input.wasKeyJustPressed("Digit"+(i+1))) continue;
    const path=branches[f.tool][i];
    if (f.upgrade(path)) {
      const {level}=f.upgrades[f.preview];
      game.feedback.audio.play(level===2 ? "evolution" : "volley");
      f.note = runes[path].name+(level===2 ? " II" : " I")+"   ·   "+runes[path].tiers[level-1];
      f.spark = {site:f.preview,started:performance.now()};
    }
    return true;
  }
  return false;
}

export function drawRuneCards(ctx,game) {
  const {input,defense:{fort:f}}=game;
  const applied=f.upgrades[f.selected];
  const sheet=game.menu.defense.assets[3];
  for (const [i,path] of branches[f.tool].entries()) {
    const data=runes[path],box=slots[i];
    const {x,y}=box;
    const rank=applied?.path===path ? applied.level : 0;
    const switching=!!applied && rank===0;
    const hot=!game.ui.mobile && input.isMouseOver(box);
    const enabled=switching || (rank<2 && f.runesLeft>0);
    const glow=ctx.createLinearGradient(x,y,x+box.width,y+box.height);
    glow.addColorStop(0,data.color+(hot||rank ? "59" : "38"));
    glow.addColorStop(.72,"#1c1529");
    frame(ctx,box,glow,rank ? cream : data.color,18);
    if (rank) frame(ctx,rect(x+6,y+6,box.width-12,box.height-12),"transparent",data.color,14);
    runeSprite(ctx,sheet,path,x+87,y+84,146);
    text(ctx,data.name,x+173,y+38,40,data.color,"left",true,335);
    const action=switching ? "Swap free" : rank===2 ? "Max" : enabled ? "1 rune" : rank ? "Active" : "No runes";
    text(ctx,action,x+666,y+38,31,enabled?cream:"#baaabd","right",false,143);
    for (let tier=0;tier<2;tier++) {
      const owned=tier<rank;
      const next=switching ? tier<applied.level : tier===rank;
      const tone=owned ? data.color : next ? cream : "#c9b8cc";
      const line=y+87+42*tier;
      text(ctx,tier?"II":"I",x+191,line,32,tone,"center",true);
      text(ctx,data.tiers[tier],x+226,line,32,tone,"left",false,440);
    }
  }
  if (applied) {
    button(ctx,input,reset,"Reclaim",false,36);
    button(ctx,input,done,"Done",true,36);
  } else {
    button(ctx,input,wide,"Done",false,41);
  }
}
