import { back, button } from "./MenuPanels.js";
import { frame, rect, text } from "./DenHall.js";
import { asTime, beaconLink, medal, recordKey } from "./BeaconRun.js";
import { loadTownArt } from "./KingdomView.js";

const gold="#ffd58a", ivory="#fff2d8", teal="#93f6df", soft="#e3ccbf";
const normal=rect(952,526,344,90), nightmare=rect(1307,526,344,90);
const copy=rect(952,754,343,88), trail=rect(1307,754,344,88);
const start=rect(952,865,699,101);
export const beaconButton=rect(625,962,280,93);

export class BeaconHall {
  invite=null;
  copiedUntil=0;
  open(game){
    if(!this.poster){
      this.poster=new Image();
      this.poster.src=new URL("../assets/patrol/beacon-run.webp",import.meta.url).href;
    }
    loadTownArt();
    this.nightmare=this.invite?.nightmare ?? game.warriorsDen.nightmare;
    this.copiedUntil=0;
  }

  target(){
    return this.invite?.nightmare===this.nightmare ? this.invite.target : null;
  }

  async share(best) {
    if(this.copying)return;
    this.copying=true;
    const url=beaconLink(this.nightmare,best);
    try {
      await navigator.clipboard.writeText(url);
      this.copiedUntil=performance.now()+2500;
    } catch {
      window.prompt("Copy the Beacon Run link",url);
    } finally {
      this.copying=false;
    }
  }

  update(input,game) {
    const data=game.saveData.beacons;
    if(input.consumeUiClick(normal)||input.wasKeyJustPressed("ArrowLeft"))this.nightmare=false;
    else if(input.consumeUiClick(nightmare)||input.wasKeyJustPressed("ArrowRight"))this.nightmare=true;
    else if(input.consumeUiClick(copy))this.share(data[recordKey(this.nightmare)]);
    else if(input.consumeUiClick(trail)){
      if(!data.normal && !data.nightmare)return;
      data.trail=!data.trail;
      game.saveSystem.save(game.saveData);
    } else if(input.consumeUiClick(start)||input.wasActionJustPressed())return "race";
  }

  draw(ctx,input,game) {
    const data=game.saveData.beacons;
    const best=data[recordKey(this.nightmare)], target=this.target();
    ctx.fillStyle="#090513de";ctx.fillRect(0,0,1920,1080);
    const wash=ctx.createLinearGradient(0,50,0,1020);
    wash.addColorStop(0,"#15212a");wash.addColorStop(.64,"#141220");wash.addColorStop(1,"#201120");
    frame(ctx,rect(149,58,1622,964),wash,"#d1a361",31);
    const art=rect(169,78,739,924);
    ctx.save();
    frame(ctx,art,"#181526","#9c7450",23);
    ctx.clip();
    if(this.poster.complete && this.poster.naturalWidth)ctx.drawImage(this.poster,art.x,art.y,art.width,art.height);
    else if(game.menu.town.art?.complete && game.menu.town.art.naturalWidth){
      const img=game.menu.town.art;
      ctx.drawImage(img,img.width*.27,0,img.width*.46,img.height,art.x,art.y,art.width,art.height);
    }
    const shade=ctx.createLinearGradient(0,798,0,996);
    shade.addColorStop(0,"#0d091200");shade.addColorStop(1,"#0d0912fc");
    ctx.fillStyle=shade;ctx.fillRect(169,798,739,205);
    text(ctx,"Gold  ≤ 21 s      /      Silver  ≤ 27 s      /      Bronze  ≤ 35 s",538,947,27,gold,"center",false,682);
    ctx.restore();
    button(ctx,input,back,"‹  Back");
    const cx=1302;
    text(ctx,"C A S T L E   C O U R T Y A R D",cx,138,27,teal);
    text(ctx,"Beacon Run",cx,218,78,ivory,"center",true);
    text(ctx,"Light three beacons in 35 seconds.",cx,299,34,gold,"center",true);
    text(ctx,"Follow the arrow through the north gate.",cx,363,30,ivory);
    text(ctx,"Stay in each ring to charge it. Dodge the red marks.",cx,408,29,ivory,"center",false,721);
    text(ctx,"Your patrol continues after the race.",cx,465,28,soft);
    button(ctx,input,normal,(this.nightmare?"":"◆  ")+"Normal",!this.nightmare);
    button(ctx,input,nightmare,(this.nightmare?"◆  ":"")+"Nightmare",this.nightmare);
    text(ctx,best?"Your best   ·   "+asTime(best)+"   ·   "+medal(best):"Finish to unlock the firefly dash trail",cx,664,31,best?teal:gold,"center",true,731);
    const local=["localhost","127.0.0.1"].includes(location.hostname);
    text(ctx,target?"Friend’s time to beat   ·   "+asTime(target):
      local?"Test links open on this computer.":best?"Send your best time to a friend.":"Invite a friend to try the same route.",cx,711,26,soft);
    button(ctx,input,copy,performance.now()<this.copiedUntil?"Link copied":best?"Copy challenge":"Copy invite");
    if(data.normal||data.nightmare)button(ctx,input,trail,data.trail?"◆  Trail on":"Trail off",data.trail);
    else{
      frame(ctx,trail,"#161320","#624639");
      text(ctx,"Trail locked",1479,797,29,"#cdb6a1","center",true);
    }
    button(ctx,input,start,"Start Beacon Run   ›",true);
  }
}
