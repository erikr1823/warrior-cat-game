import { frame, rect, text } from "./DenHall.js";
import { button } from "./MenuPanels.js";
import { siegeKey } from "./EndlessSiege.js";

const close=rect(205,101,240,116), normal=rect(545,242,404,116), hard=rect(973,242,404,116);
const gold="#ffd48b",cream="#fff0d7",mint="#91ffea";

export class SiegeBoard {
  open(nightmare,rank=0) {
    this.visible=true;
    this.nightmare=this.lastMode=nightmare;
    this.rank=rank;
  }

  update(input) {
    if (input.consumeUiClick(close) || input.wasPauseJustPressed() || input.wasActionJustPressed()) {
      this.visible=false;
    } else if (input.consumeUiClick(normal) || input.wasKeyJustPressed("ArrowLeft")) this.nightmare=false;
    else if (input.consumeUiClick(hard) || input.wasKeyJustPressed("ArrowRight")) this.nightmare=true;
  }

  draw(ctx,input,game) {
    ctx.fillStyle="#070416de";ctx.fillRect(0,0,1920,1080);
    const wash=ctx.createLinearGradient(0,60,0,1000);
    wash.addColorStop(0,this.nightmare?"#4c172d":"#183b41");wash.addColorStop(.48,"#191326");wash.addColorStop(1,"#160f1e");
    frame(ctx,rect(142,46,1636,988),wash,"#cb9c60",36);
    frame(ctx,rect(154,58,1612,964),"transparent","#80553d",29);
    button(ctx,input,close,"‹  Back",false,39);
    text(ctx,"Endless Siege",960,120,68,cream,"center",true);
    text(ctx,"Leaderboard    ·    Top 5 on this device",960,196,34,gold);
    button(ctx,input,normal,"Normal",!this.nightmare,39);
    button(ctx,input,hard,"Nightmare",this.nightmare,39);
    const rows=game.saveData.siege[siegeKey(this.nightmare)];
    if (!rows.length) {
      // Three pennants mark an empty board without inventing scores.
      for (const [i,tone] of [mint,gold,"#ea80a9"].entries()) {
        const x=788+i*172,y=i===1?431:470;
        ctx.fillStyle=tone;ctx.beginPath();ctx.moveTo(x-55,y);ctx.lineTo(x+55,y);
        ctx.lineTo(x+55,y+116);ctx.lineTo(x,y+157);ctx.lineTo(x-55,y+116);ctx.closePath();ctx.fill();
        ctx.fillStyle="#372037";ctx.fillRect(x-44,y+10,88,95);
        text(ctx,"✦",x,y+61,59,tone);
      }
      text(ctx,"The first watch awaits",960,727,56,cream,"center",true);
      text(ctx,"Defeat a raider in Endless Siege to claim a spot.",960,804,36,mint);
    } else {
      const xs=[330,637,987,1282,1547];
      ["RANK","HERO","CLEARED","KILLS","COMBOS"].forEach((title,i)=>text(ctx,title,xs[i],420,32,gold));
      rows.forEach((row,i)=>{
        const y=500+i*93;
        const own=this.nightmare===this.lastMode && this.rank===i+1;
        const color=[gold,"#dae9ff","#edaa7c"][i]??cream;
        frame(ctx,rect(215,y-41,1490,82),own?"#155050":i===0?"#49302b":i%2?"#271d30":"#20192b",own?mint:i?"#382940":"#a27243",13);
        [i+1,row.hero,row.cleared,row.kills,row.combos].forEach((value,j)=>
          text(ctx,value,xs[j],y,42,j===0?color:j===2?mint:cream,"center",j<2,238));
        if (own) text(ctx,"✦",422,y,45,mint);
      });
    }
    text(ctx,"Ranked by waves cleared, then kills, then combos",960,965,34,"#e5c8ad","center",false,1380);
  }
}
