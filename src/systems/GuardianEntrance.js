import { enemyArt } from "../assets/patrol/PatrolArt.js";
import { kingdomArt } from "../assets/patrol/KingdomArt.js";
import { chapters } from "../config/ShatteredKingdom.js";
import { text } from "./DenHall.js";

const tells=[
  "Dodge sideways when the charge line appears.",
  "Step between the spreading roots.",
  "Watch the gaps between volleys.",
  "Leave the center before the seals close.",
  "Find the opening in the flock.",
  "Move across the fault before it erupts.",
  "Slip between the crossing lines.",
  "Keep moving as the spores bloom.",
  "Escape through the gap in the ice.",
  "Circle with the spiral and leave the marked ground."
];
const full={x:0,y:0,width:1920,height:1080};
const clamp=x=>Math.min(1,Math.max(0,x));
const ease=x=>1-(1-clamp(x))**3;

export class GuardianEntrance {
  constructor(boss){
    this.boss=boss;
    this.still=globalThis.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    this.age=0;
    this.duration=boss.isEcho?2.35:3.15;
    this.map=kingdomArt("map");
  }

  // Own the frame while playing, leaving level-up choices and pause menus intact.
  play(game,dt){
    const {input}=game;
    if(this.boss.isDead||game.state!=="playing")return false;
    this.age+=dt;
    if(input.wasPauseJustPressed()){game.openPause();return true;}
    const skip=input.consumeUiClick(full)||input.wasActionJustPressed();
    if(this.age>=this.duration || (skip&&this.age>.16)){
      game.entrance=null;
      game.spawner.getBossDirector().announcement=null;
    }
    return true;
  }

  draw(game){
    const ctx=game.context,def=this.boss.guardian,c=chapters[def.index],t=this.age;
    const enter=this.still?1:ease(t/.56);
    const drift=this.still?0:t/this.duration;
    const color=def.color;
    ctx.save();
    ctx.fillStyle="#090711";ctx.fillRect(0,0,1920,1080);
    ctx.imageSmoothingEnabled=true;
    const img=this.map;
    if(img.naturalWidth){
      const w=714-50*drift,h=w*.56;
      const x=Math.max(0,Math.min(img.naturalWidth-w,c.x-w*.5));
      const y=Math.max(0,Math.min(img.naturalHeight-h,c.y-h*.5));
      ctx.globalAlpha=.62;
      ctx.drawImage(img,x,y,w,h,0,0,1920,1080);ctx.globalAlpha=1;
    }
    const shade=ctx.createLinearGradient(0,0,1610,400);
    shade.addColorStop(0,"#0e071369");shade.addColorStop(.36,"#10091738");
    shade.addColorStop(.65,"#0d0714ed");shade.addColorStop(1,"#0a0710f7");
    ctx.fillStyle=shade;ctx.fillRect(0,0,1920,1080);

    ctx.save();
    ctx.translate(478,540);
    const glow=ctx.createRadialGradient(0,0,10,0,0,485);
    glow.addColorStop(0,color+"cb");glow.addColorStop(1,color+"00");
    ctx.fillStyle=glow;ctx.fillRect(-485,-485,970,970);
    ctx.strokeStyle=color;ctx.lineWidth=3;ctx.globalAlpha=.78;
    ctx.rotate(drift*.55);
    for(const r of [336,362,368]){
      ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.stroke();
    }
    ctx.fillStyle="#fff1bc";
    for(let j=0;j<48;j++){
      ctx.rotate(Math.PI/24);
      ctx.fillRect(-2,342,4,j%4?8:30);
    }
    ctx.restore();
    const art=enemyArt(def.id);
    const side=798+drift*60;
    if(art)ctx.drawImage(art.sprite,478-side/2-(1-enter)*380,540-side/2,side,side);
    for(let j=0;j<40;j++){
      const v=(j*.618+drift*.75)%1;
      ctx.globalAlpha=Math.sin(v*Math.PI);
      ctx.fillStyle=j%3?color:"#fff0b8";
      ctx.fillRect((j*543)%1900+Math.sin(j+drift*6)*28,980-870*v,4+j%5,4+j%5);
    }
    ctx.globalAlpha=1;
    const bar=96+110*(1-enter);
    for(const y of [0,1080-bar]){
      ctx.fillStyle="#09070f";ctx.fillRect(0,y,1920,bar);
      ctx.fillStyle="#d5a367";ctx.fillRect(0,y?y:y+bar,1920,3);
    }
    ctx.translate((1-enter)*210,0);
    const x=1360;
    text(ctx,this.boss.isEcho?"E C H O   O F   T H E   C R O W N":c.name.toUpperCase()+"    /    GUARDIAN",x,310,38,color,"center",true,885);
    text(ctx,def.name,x,453,144,"#fff1cf","center",true,900);
    ctx.fillStyle=color;
    for(const sign of [-1,1])ctx.fillRect(x+sign*20,556,sign*333*enter,3);
    ctx.save();ctx.translate(x,558);ctx.rotate(Math.PI/4);ctx.fillRect(-9,-9,18,18);ctx.restore();
    text(ctx,def.move,x,645,62,color,"center",true,860);
    text(ctx,this.boss.trial?.hint()??tells[def.index],x,744,38,"#fff3e1","center",false,908);
    text(ctx,game.input.isTouchEnabled()?"Tap to continue   ›":"Space or click to continue   ›",1595,1034,33,"#f3d097","center",true);
    ctx.restore();
  }
}
