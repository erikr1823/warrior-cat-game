import { CLAN_IDS, getClanDefinition } from "../config/ClanDefinitions.js";
import { getRankProgress } from "../config/ClanRankDefinitions.js";
import { frame, rect, text } from "./DenHall.js";
import { button, cycle, pageFrame } from "./MenuPanels.js";

const gold="#efc27c", ivory="#fff0d2", soft="#d7c2bd";
const rows=CLAN_IDS.map((id,i)=>({...rect(202,221+i*145,461,130),id}));
const visit=rect(1175,849,526,78);
const guides = {
  thunderClan:"Defeat a boss to earn 20 reputation.",
  riverClan:"Visit the Herb Grove or help RiverClan on patrol.",
  windClan:"Carry messages for the scouts you meet on patrol.",
  shadowClan:"Defeat a boss to earn 12 reputation.",
  starClan:"Choose a shrine blessing to earn 10 reputation.",
};

function crest(ctx,x,y,color,i) {
  ctx.save();
  ctx.translate(x,y);
  ctx.beginPath();
  ctx.moveTo(-37,-38);ctx.lineTo(0,-30);ctx.lineTo(37,-38);
  ctx.lineTo(34,5);ctx.quadraticCurveTo(32,25,0,43);
  ctx.quadraticCurveTo(-32,25,-34,5);ctx.closePath();
  ctx.fillStyle="#160f20";ctx.fill();
  ctx.fillStyle=color+"30";ctx.fill();ctx.strokeStyle=color;ctx.lineWidth=3;ctx.stroke();
  ctx.lineCap="round";ctx.lineWidth=4;
  ctx.beginPath();
  if(i===1 || i===2) {
    for(let k=-1;k<=1;k++) {
      const y=k*11;
      ctx.moveTo(-19,y);
      ctx.bezierCurveTo(-6,y-12,5,y+10,17,y-1);
      if(i===2)ctx.quadraticCurveTo(24,y-9,14,y-7);
    }
    ctx.stroke();
  } else {
    ctx.fillStyle=color;
    if(i===0) {
      ctx.moveTo(12,-24);ctx.lineTo(-18,5);ctx.lineTo(-3,4);
      ctx.lineTo(-9,25);ctx.lineTo(18,-5);ctx.lineTo(4,-4);
    } else if(i===3) {
      ctx.arc(0,0,21,-1.34,1.34,true);
      ctx.bezierCurveTo(-13,13,-13,-14,5,-20);
    } else {
      for(let j=0;j<16;j++) {
        const r=j%2?8:j%4?16:25;
        ctx.lineTo(r*Math.cos(j*Math.PI/8),r*Math.sin(j*Math.PI/8));
      }
    }
    ctx.fill();
  }
  ctx.restore();
}

export class ClanScreenSystem {
  index=0;
  get id(){return rows[this.index].id;}
  set id(value){this.index=Math.max(0,CLAN_IDS.indexOf(value));}

  update(input) {
    this.index=cycle(input,rows,this.index);
    return input.consumeUiClick(visit) || input.wasActionJustPressed() ? "leadersDen":null;
  }
  draw(ctx,input,game) {
    pageFrame(ctx,input,"Clans",input.isTouchEnabled()?"Choose a clan to review its rewards.":"↑ ↓   Choose a clan      /      Enter   Visit the Leader’s Den      /      Esc   Back");
    const rep=id=>game.clanReputationSystem.getReputation(id);
    rows.forEach((row,i)=>{
      const {name,color}=getClanDefinition(row.id);
      const active=this.index===i;
      frame(ctx,row,active?"#39222f":input.isMouseOver(row)?"#312335":"#1d1826",active?color:"#624638");
      crest(ctx,264,row.y+64,color,i);
      text(ctx,name,328,row.y+45,33,active?color:ivory,"left",true,293);
      text(ctx,getRankProgress(rep(row.id)).current.name,328,row.y+88,24,soft,"left");
    });
    const {name,color}=getClanDefinition(this.id);
    const tree=game.clanRewardSystem.getClanTree(game.saveData,this.id,rep);
    const progress=getRankProgress(tree.reputation);
    text(ctx,name,735,257,45,color,"left",true);
    text(ctx,tree.reputation+" reputation",1693,260,28,ivory,"right");
    text(ctx,tree.rank.name,735,330,29,ivory,"left",true);
    text(ctx,progress.next?progress.remaining+" to "+progress.next.name:"Highest rank reached",1693,330,25,soft,"right");
    ctx.fillStyle="#463542";ctx.fillRect(735,364,958,12);
    ctx.fillStyle=color;ctx.fillRect(735,364,958*progress.progress,12);
    text(ctx,guides[this.id],735,420,26,soft,"left",false,960);
    text(ctx,"CLAN REWARDS",735,495,22,gold,"left");
    text(ctx,tree.purchasedCount+" / "+tree.totalCount+" owned",1693,495,23,gold,"right");
    tree.rewards.forEach((reward,i)=>{
      const y=558+74*i;
      ctx.fillStyle=i%2?"#201928":"#2c2030";ctx.fillRect(722,y-34,983,68);
      text(ctx,reward.name,744,y,26,ivory,"left",true,319);
      text(ctx,reward.effectLabel,1085,y,23,soft,"left",false,318);
      const status=reward.purchased?"Owned":!reward.implemented?"Coming soon":!reward.unlocked?
        reward.requiredReputation+" rep":reward.costLabel;
      text(ctx,status,1682,y,23,reward.purchased||reward.canBuy?"#9ce0be":reward.unlocked?gold:soft,"right",false,257);
    });
    button(ctx,input,visit,"Visit the Leader’s Den  ›",true);
  }
}
