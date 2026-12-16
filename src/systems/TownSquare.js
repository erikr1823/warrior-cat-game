import { GameConfig } from "../config/GameConfig.js";
import { getPlayableCatDefinition } from "../config/PlayableCatDefinitions.js";
import { baseSheet, petPose, wornPet } from "../assets/patrol/PetSkins.js";
import { frame, rect, text } from "./DenHall.js";
import { button } from "./MenuPanels.js";

const ground=rect(0,0,1920,1080), leave=rect(45,42,220,70);
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const distance=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y);
const face=(x,y)=>Math.abs(x)>Math.abs(y)?(x<0?"left":"right"):(y<0?"up":"down");
const station=(id,title,x,y,w,doorX,doorY,area)=>({
  id,title,plaque:rect(x-w/2,y-32,w,64),x:doorX,y:doorY,area,
});
const stations=[
  station("den","Warrior’s Den",350,160,292,361,452,rect(218,145,277,259)),
  station("start","Begin Patrol",960,213,352,960,367,rect(845,110,230,231)),
  station("clans","Clans",1614,103,212,1582,461,rect(1477,125,283,285)),
  station("merchantStall","Merchant",176,870,256,389,767,rect(0,552,318,295)),
  station("leaderboard","Leaderboards",1730,870,319,1515,760,rect(1600,550,320,292)),
];
const directions=["up","down","left","right"];
const coords=(x,y)=>{
  x=clamp(x,328,1592);
  const north=345+Math.min(115,Math.max(0,Math.abs(x-960)-53)*.63);
  return {x,y:clamp(y,north,928-Math.max(0,Math.abs(x-960)-425)*.43)};
};
function resident(id,x,y,wander=0,name,action) {
  const hero=getPlayableCatDefinition(id);
  return {id,name:name||hero.name,x,y,homeX:x,homeY:y,wander,action,dir:"down",phase:1};
}

// A short-lived presence signal between tabs on this origin. Never broadcast
// save data, workshop images, custom names or any private profile identifiers.
class Visitors {
  peers=new Map();
  id=Math.random().toString(36).slice(2);
  open(hero) {
    if(this.channel || !globalThis.BroadcastChannel)return;
    try { this.channel=new BroadcastChannel("warrior-pets.square.v1"); }
    catch { return; }
    this.channel.onmessage=({data})=>{
      if(!this.channel || !data || typeof data.id!=="string" || data.id.length>18 || data.id===this.id)return;
      if(data.left){this.peers.delete(data.id);return;}
      if(!Number.isFinite(data.x)||!Number.isFinite(data.y)||!directions.includes(data.dir))return;
      let pet=this.peers.get(data.id);
      if(!pet && this.peers.size>=6)return;
      const target=coords(data.x,data.y);
      if(!pet){
        pet=resident(getPlayableCatDefinition(data.hero).id,target.x,target.y,0,"Visitor");
        this.peers.set(data.id,pet);
        this.send(hero);
      }
      Object.assign(pet,{target,dir:data.dir,seen:performance.now(),visitor:true});
    };
    this.send(hero);
    this.onHide=()=>this.close();
    window.addEventListener("pagehide",this.onHide,{once:true});
  }
  close() {
    if(!this.channel)return;
    this.channel.postMessage({id:this.id,left:true});
    this.channel.close();
    window.removeEventListener("pagehide",this.onHide);
    this.channel=null;
    this.peers.clear();
  }
  send({x,y,dir,id}) {
    this.last=performance.now();
    this.channel.postMessage({id:this.id,x,y,dir,hero:id});
  }
  update(dt,hero) {
    if(!this.channel)return;
    const now=performance.now();
    if(now-this.last>(hero.moving?70:950) || (this.moving && !hero.moving))this.send(hero);
    this.moving=hero.moving;
    for(const [id,pet] of this.peers) {
      if(now-pet.seen>5500){this.peers.delete(id);continue;}
      const {x,y}=pet.target;
      const moving=distance(pet,pet.target)>2;
      pet.x+=(x-pet.x)*Math.min(1,dt*16);
      pet.y+=(y-pet.y)*Math.min(1,dt*16);
      pet.phase=moving?pet.phase+dt*9:1;
    }
  }
}

export class TownSquare {
  visitors=new Visitors();
  time=0;
  enter(game,fresh=false) {
    if(!this.art) {
      this.keepers=new Image();
      this.keepers.src=new URL("../assets/patrol/keepers.webp",import.meta.url).href;
      this.art=new Image();
      this.art.src=new URL("../assets/patrol/town.webp",import.meta.url).href;
    }
    const id=getPlayableCatDefinition(game.saveData.selectedCharacter).id;
    const pos=fresh||!this.hero?{x:960,y:754}:this.hero;
    this.hero=resident(id,pos.x,pos.y);
    this.hero.dir=pos.dir||"down";
    this.hero.local=true;
    this.destination=null;
    const friend=id==="odin"?"bramblepaw":"odin";
    const rescued=game.rescuedCatSystem.getDisplayEntries(game.saveData)
      .filter(c=>c.unlocked && c.id!=="bramblepaw" && c.id!==id);
    const places=[[1190,868],[760,505],[1135,476],[678,867]];
    this.locals=[
      resident(friend,682,677,140,null,"loadout"),
      resident("bramblepaw",396,760,0,"Market keeper","merchantStall"),
      resident("bramblepaw",1395,555,0,"Clan envoy","clans"),
      ...rescued.slice(0,places.length).map((cat,i)=>resident(cat.id,...places[i],66,cat.name,"clanMembers")),
    ];
    this.locals[1].keeper=0;
    this.locals[2].keeper=1;
    this.locals[2].dir="left";
    this.locals[1].dir="right";
    this.locals[0].dir="right";
    this.animated=game.saveData.settings?.campLife!==false;
    for(const pet of [this.hero,...this.locals])baseSheet(getPlayableCatDefinition(pet.id).spriteSetId);
    this.visitors.open(this.hero);
  }
  close(){this.visitors.close();}
  nearby(){
    return stations.find(s=>distance(s,this.hero)<153)||
      this.locals.find(pet=>distance(pet,this.hero)<111);
  }
  hit(pet){return rect(pet.x-57,pet.y-116,114,125);}
  update(input,game,dt) {
    if(!this.hero)this.enter(game,true);
    const hero=this.hero;
    this.visitors.open(hero);
    if(input.wasPauseJustPressed()||input.consumeUiClick(leave))return "main";
    if(!this.art.complete || !this.art.naturalWidth){
      input.consumeUiClick(ground);
      return null;
    }
    for(const s of stations)if(input.consumeUiClick(s.plaque)||input.consumeUiClick(s.area))return s.id;
    for(const pet of this.locals)if(input.consumeUiClick(this.hit(pet)))return pet.action;
    if(input.wasKeyJustPressed("KeyE") || input.wasActionJustPressed()){
      const near=this.nearby();
      if(near)return near.action||near.id;
    }
    if(input.consumeUiClick(ground))this.destination=coords(input.mousePosition.x,input.mousePosition.y);
    let {x,y}=input.getMovementVector();
    const norm=Math.max(1,Math.hypot(x,y));
    x/=norm; y/=norm;
    const stride=dt*403;
    if(x||y)this.destination=null;
    if(this.destination) {
      const d=distance(hero,this.destination);
      if(d<=stride) {Object.assign(hero,this.destination);this.destination=null;}
      else {x=(this.destination.x-hero.x)/d;y=(this.destination.y-hero.y)/d;}
    }
    if(x||y)hero.dir=face(x,y);
    const pos=coords(hero.x+x*stride,hero.y+y*stride);
    hero.moving=distance(pos,hero)>.01;
    hero.phase=hero.moving?hero.phase+dt*10:1;
    Object.assign(hero,pos);
    this.time+=dt;
    this.visitors.update(dt,hero);
    if(this.animated)this.locals.forEach((pet,i)=>{
      if(!pet.wander)return;
      const t=this.time*.63+i*1.95;
      const px=pet.homeX+Math.sin(t)*pet.wander;
      const py=pet.homeY+Math.sin(2*t)*pet.wander*.34;
      const moving=Math.abs(Math.cos(t))>.22;
      pet.dir=moving?face(Math.cos(t),Math.cos(2*t)*.68):"down";
      pet.phase=moving?pet.phase+dt*6:1;
      pet.x=px;pet.y=py;
    });
    return null;
  }
  drawPet(ctx,input,pet) {
    const hero=getPlayableCatDefinition(pet.id);
    const id=hero.spriteSetId, config=GameConfig.player.spriteSets[id];
    const skin=pet.local?wornPet(id):null;
    const sheet=skin?.skin || baseSheet(id);
    if(!skin && !sheet.naturalWidth)return;
    const h=pet.local?151:pet.visitor?139:123;
    const step=Math.floor(pet.phase)%4;
    const hover=pet.action && input.isMouseOver(this.hit(pet));
    // Offset two windows arriving at the same spawn so both silhouettes are visible.
    const offset=pet.visitor && distance(pet,this.hero)<112?(pet.x>960?-120:120):0;
    ctx.save();
    ctx.translate(Math.round(pet.x+offset),Math.round(pet.y));
    ctx.beginPath();ctx.ellipse(0,0,h*.41,h*.125,0,0,Math.PI*2);
    ctx.fillStyle="#0f0919a8";ctx.fill();
    if(pet.local||hover||pet.visitor) {
      ctx.lineWidth=3;ctx.strokeStyle=pet.visitor?"#81dacb":"#ffe59d";ctx.stroke();
    }
    ctx.save();
    if(pet.keeper!=null && this.keepers.naturalWidth){
      const w=this.keepers.naturalWidth/2;
      ctx.imageSmoothingQuality="high";
      ctx.drawImage(this.keepers,pet.keeper*w,0,w,this.keepers.naturalHeight,-72,-136,144,142);
    } else if(config.painted) {
      const img=petPose(sheet,id,pet.dir,step);
      ctx.drawImage(img,-h*.65,-h,h*1.3,h);
    } else {
      const {frameWidth:w,frameHeight:f,directionRows:rows}=config;
      ctx.drawImage(sheet,[0,1,2,1][step]*w,rows[pet.dir]*f,w,f,-h/3,-h,h*2/3,h);
    }
    ctx.restore();
    if(pet.local||pet.visitor||hover) {
      const name=pet.local?(skin?.name||hero.name):pet.name;
      const color=pet.visitor?"#a1eeee":"#ffdf98";
      ctx.font="600 23px Arial";
      const w=clamp(ctx.measureText(name).width+38,96,258);
      frame(ctx,rect(-w/2,19,w,39),"#100c18dc","#654437",8);
      text(ctx,name,0,39,23,color,"center",false,w-20);
    }
    ctx.restore();
  }
  draw(ctx,input,game){
    ctx.fillStyle="#100e18";ctx.fillRect(0,0,1920,1080);
    if(!this.art?.complete || !this.art.naturalWidth){
      text(ctx,this.art?.complete?"Town artwork unavailable":"Entering town…",960,540,42,"#efc27c","center",true);
      button(ctx,input,leave,"‹  Menu");
      return;
    }
    ctx.drawImage(this.art,0,0,1920,1080);
    const t=this.animated?this.time:0;
    const fade=ctx.createLinearGradient(0,910,0,1080);
    fade.addColorStop(0,"#0b071000");fade.addColorStop(1,"#0b0710f8");
    ctx.fillStyle=fade;ctx.fillRect(0,910,1920,170);
    for(const [x,y] of [[817,169],[1100,169],[220,306],[481,306],[1532,306],[1706,306],[1592,685],[60,706]]) {
      const r=84+Math.sin(t*5+x)*8+5*Math.sin(t*13+y);
      const light=ctx.createRadialGradient(x,y,0,x,y,r);
      light.addColorStop(0,"#fff5a657");light.addColorStop(1,"#ff9c2100");
      ctx.fillStyle=light;ctx.fillRect(x-r,y-r,2*r,2*r);
    }
    if(this.destination){
      ctx.strokeStyle="#fff4a8";ctx.lineWidth=3;
      ctx.beginPath();ctx.ellipse(this.destination.x,this.destination.y,21+Math.sin(t*10)*6,9,0,0,Math.PI*2);ctx.stroke();
    }
    const actors=[...this.visitors.peers.values(),...this.locals,this.hero];
    actors.sort((a,b)=>a.y-b.y);
    for(const pet of actors)this.drawPet(ctx,input,pet);
    for(let i=0;i<34;i++) {
      ctx.save();
      ctx.translate((i*857+t*33)%1960-20+21*Math.sin(i+t),(i*223+t*(44+i%17))%1110-20);
      ctx.rotate(t*1.1+i);
      ctx.fillStyle=i%2?"#d77326dc":"#ca372aca";
      ctx.beginPath();ctx.ellipse(0,0,7,1+3*Math.abs(Math.cos(i+t)),0,0,Math.PI*2);ctx.fill();ctx.restore();
    }
    button(ctx,input,leave,"‹  Menu");
    const near=this.nearby();
    for(const s of stations){
      const b=s.plaque;
      const hot=s===near || input.isMouseOver(b) || input.isMouseOver(s.area);
      const gate=s.id==="start";
      frame(ctx,b,hot?"#853137":gate?"#681826f5":"#140f1bed",hot?"#ffecaa":"#ca9358");
      const caption=gate && game.warriorsDen.nightmare?"Begin Nightmare":s.title;
      text(ctx,caption,b.x+b.width/2,b.y+33,31,hot?"#fffad3":"#ffe1a1","center",true,b.width-42);
      ctx.fillStyle="#ecb669";
      for(const x of [b.x+12,b.x+b.width-12])ctx.fillRect(x-2,b.y+29,5,5);
    }
    let help=input.isTouchEnabled()?"Tap to walk     /     Tap a sign or a pet to visit":
      "WASD   Walk      /      Click a sign or a pet to visit      /      Esc   Menu";
    if(near && !input.isTouchEnabled()){
      const label=near.id==="start"&&game.warriorsDen.nightmare?"Begin Nightmare":near.title||
        ({loadout:"Choose hero & gear",clanMembers:"Clan members",clans:"Clans",merchantStall:"Merchant"})[near.action];
      help="E    "+label+"      /      Esc   Menu";
    }
    frame(ctx,rect(546,991,828,67),"#130e1ce8","#785439");
    text(ctx,help,960,1025,24,"#ffe4b9","center",false,795);
    if(this.visitors.peers.size)text(ctx,"Local visitors  "+this.visitors.peers.size,1710,1024,23,"#9ee7d2");
  }
}
