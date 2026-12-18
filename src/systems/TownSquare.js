import { flyColors } from "./BannerArt.js";
import { PawOfFame } from "./PawOfFame.js";
import { painting } from "./Legend.js";
import { District,drawDoor,visitTavern } from "./District.js";
import { fittedPose } from "./Armory.js";
import { squadRoster } from "./ExpeditionRoster.js";
import { defenseButton, drawStandard } from "./DefenseHall.js";
import { openingArt } from "../assets/patrol/PatrolImages.js";
import { beaconButton } from "./BeaconHall.js";
import { residentArt, drawResident } from "../assets/patrol/Residents.js";
import { projectFor } from "./Kingdom.js";
import { drawWelcome, loadTownArt, drawProjects, townProjects, projectAt, kingdomButton } from "./KingdomView.js";
import { drawCrown } from "../assets/patrol/RoyalCrown.js";
import { GameConfig } from "../config/GameConfig.js";
import { getPlayableCatDefinition } from "../config/PlayableCatDefinitions.js";
import { baseSheet, petPose, wornPet, activeSlot, petSlots, petProfile, selectMember, petsReady } from "../assets/patrol/PetSkins.js";
import { frame, rect, text } from "./DenHall.js";
import { button } from "./MenuPanels.js";

const forgeButton=rect(279,42,236,76);
const campaignButton=rect(532,45,473,88);
const expeditionButton=rect(1038,45,427,88);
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
// A tap on the leader is optional. Keep the ground and every door usable.
const remarks={
  guardian:["I smelled a skeleton. Just the one bone.","Hold my shield. I heard a squirrel.","Red wave? Dash at it. Trust me."],
  bruce:["I pushed a relic off the shelf. It was cursed.","If I fit in the chest, it’s mine.","The gold gap is safe. I checked."],
  odin:["I call dibs on the biggest stick.","Nobody tell Odin I buried his shield.","Dash through the rune. I dare you."],
  bramblepaw:["I trained for this in a cardboard box.","My battle cry is mostly purring.","A frost rune can wipe out their shots."]
};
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
      pet.id=getPlayableCatDefinition(data.hero).id;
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
  tribute=new PawOfFame();
  time=0;
  enter(game,fresh=false) {
    this.district=null;
    this.speech=null;
    this.tribute.prepare();
    this.projectArt=loadTownArt();
    this.welcome=fresh ? game.saveData.kingdom.unseen[0] : null;
    this.welcomeTime=0;
    this.items=townProjects(game.saveData.kingdom);
    if(!this.art) {
      this.keepers=new Image();
      this.keepers.src=new URL("../assets/patrol/keepers.webp",import.meta.url).href;
      this.art=new Image();
      const full=new URL("../assets/patrol/town.webp",import.meta.url).href;
      this.art.fetchPriority="high";
      this.art.src=openingArt(full);
      if(this.art.src!==full)this.art.addEventListener("error",()=>{this.art.src=full;},{once:true});
    }
    const id=getPlayableCatDefinition(game.saveData.selectedCharacter).id;
    const pos=fresh||!this.hero?{x:960,y:754}:this.hero;
    this.hero=resident(id,pos.x,pos.y);
    this.hero.dir=pos.dir||"down";
    this.hero.local=true;
    this.hero.slot=wornPet(id)?.slot??null;
    this.hero.crown=game.saveData.kingdom.crown;
    this.destination=null;
    const friend=id==="odin"?"bramblepaw":"odin";
    const rescued=game.rescuedCatSystem.getDisplayEntries(game.saveData)
      .filter(c=>c.unlocked && c.id!=="bramblepaw" && c.id!==id);
    const places={reedwhisker:[1190,865],nightshade:[1165,549],swiftcloud:[731,861],mistleaf:[723,550]};
    this.sparePlace=places[id];
    this.locals=[
      resident(friend,682,677,54,null,"lead"),
      resident("bramblepaw",357,760,0,"Market keeper","merchantStall"),
      resident("bramblepaw",1395,555,0,"Clan envoy","clans"),
      ...rescued.map(cat=>resident(cat.id,...(places[cat.id]??[1180,828]),0,cat.name,"clanMembers")),
    ];
    if(game.saveData.kingdom.restored.includes("vesper"))this.locals[2].homeY=this.locals[2].y=679;
    this.locals[1].keeper=0;
    this.locals[2].keeper=1;
    this.locals[2].dir="left";
    this.locals[1].dir="right";
    this.locals[0].dir="right";
    this.locals[0].added=true;
    this.syncSquad(game);
    const current=this.hero;
    petsReady.then(()=>{if(this.hero===current)this.syncSquad(game);});
    this.animated=game.saveData.settings?.campLife!==false;
    for(const pet of [this.hero,...this.locals])baseSheet(getPlayableCatDefinition(pet.id).spriteSetId);
    this.visitors.open(this.hero);
  }
  syncSquad(game) {
    const hero=this.hero;
    const team=squadRoster(game.saveData);
    hero.slot=team.find(p=>p.leader)?.slot??null;
    this.locals=this.locals.filter(p=>!p.added);
    const places=[[682,677],[1221,717],[836,505],this.sparePlace??[1130,865]];
    team.filter(p=>!p.leader).forEach(({id,slot,name},index)=>{
      const [x,y]=places[index];
      const pet=resident(id,x,y,24,name,"lead");
      Object.assign(pet,{slot,squad:true,added:true});
      this.locals.push(pet);
      baseSheet(id);
    });
  }
  lead(pet,game) {
    if (!selectMember(game,pet.id,pet.slot??null))return;
    const hero=this.hero;
    if (petSlots.includes(hero.id)) {
      // Swap only the two identities. Other squad members keep their places.
      const previous={id:hero.id,slot:hero.slot,name:petProfile(hero.slot)?.name??getPlayableCatDefinition(hero.id).name};
      Object.assign(hero,{id:pet.id,slot:pet.slot??null,name:pet.name,dir:"down",phase:1,moving:false});
      Object.assign(pet,previous);
      this.destination=null;
      if (distance(hero,pet)<130) {
        const places=[[960,754],[682,677],[1221,717],[836,505]];
        const free=places.find(([x,y])=>[hero,...this.locals].every(p=>p===pet || distance(p,{x,y})>152));
        if (free)Object.assign(pet,{x:free[0],homeX:free[0],y:free[1],homeY:free[1]});
      }
      if (this.visitors.channel)this.visitors.send(hero);
    } else this.enter(game);
    this.speak();
    game.feedback.audio.play("xpPickup");
  }
  visits=Object.create(null);
  speak(){
    const slot=this.hero.slot??activeSlot(this.hero.id);
    const lines=remarks[slot]??remarks.bruce;
    const index=this.visits[slot]??0;
    this.visits[slot]=(index+1)%lines.length;
    this.speech={line:lines[index],until:this.time+2.65};
  }
  drawSpeech(ctx){
    const talk=this.speech;
    if(!talk||talk.until<=this.time||this.hero.moving)return;
    const {x,y}=this.hero;
    ctx.save();
    ctx.font="bold 31px Georgia";
    const w=clamp(ctx.measureText(talk.line).width+68,300,762);
    const left=clamp(x-w/2,32,1888-w),top=Math.max(255,y-248);
    if(this.animated)ctx.globalAlpha=Math.min(1,(talk.until-this.time)*4);
    frame(ctx,rect(left,top,w,76),"#1e1224fa","#f5c477",17);
    ctx.fillStyle="#f5c477";
    ctx.beginPath();ctx.moveTo(x-11,top+75);ctx.lineTo(x,top+89);ctx.lineTo(x+11,top+75);ctx.fill();
    text(ctx,talk.line,left+w/2,top+38,31,"#fff0d1","center",true,w-42);
    ctx.restore();
  }
  close(){this.visitors.close();}
  nearby(){
    // The north squad spot shares an approach with the patrol gate.
    // Pressing E beside a pet should not accidentally launch a run.
    let target=stations.find(s=>distance(s,this.hero)<153);
    let nearest=target?Math.min(111,distance(target,this.hero)):111;
    for (const pet of this.locals) {
      const d=distance(pet,this.hero);
      if(d<nearest){target=pet;nearest=d;}
    }
    return target;
  }
  hit(pet){
    const w=pet.squad?Math.max(128,pet.labelWidth||0):114;
    return rect(pet.x-w/2,pet.y-(pet.squad?139:116),w,pet.squad?200:125);
  }
  update(input,game,dt) {
    if(!this.hero)this.enter(game,true);
    const hero=this.hero;
    if(this.tribute.visible){
      this.tribute.update(input,dt);
      return null;
    }
    if(this.district){
      const action=this.district.update(input,game,dt);
      if(action==="rematch")return action;
      if(action==="close")this.district=null;
      if(action==="tribute")this.tribute.open(input);
      return null;
    }
    if(visitTavern(input)){
      this.destination=null;
      this.district=new District(game);
      return null;
    }
    this.visitors.open(hero);
    if(input.wasPauseJustPressed()||input.consumeUiClick(leave))return "main";
    if(input.consumeUiClick(forgeButton)||input.wasKeyJustPressed("KeyF"))return "armory";
    if(input.consumeUiClick(campaignButton)||input.wasKeyJustPressed("KeyC"))return "campaign";
    if(input.consumeUiClick(expeditionButton)||input.wasKeyJustPressed("KeyX"))return "expedition";
    if(input.consumeUiClick(defenseButton)||input.wasKeyJustPressed("KeyG"))return "defense";
    if(input.consumeUiClick(beaconButton)||input.wasKeyJustPressed("KeyB"))return "beacon";
    if(input.consumeUiClick(kingdomButton)||input.wasKeyJustPressed("KeyK"))return "kingdom";
    if(!this.art.complete || !this.art.naturalWidth){
      input.consumeUiClick(ground);
      return null;
    }
    for(const s of stations)if(input.consumeUiClick(s.plaque)||input.consumeUiClick(s.area))return s.id;
    for(const pet of this.locals)if(input.consumeUiClick(this.hit(pet))) {
      if (pet.squad){this.lead(pet,game);return null;}
      return pet.action;
    }
    if(this.tribute.selected(input)){
      this.destination=null;
      hero.moving=false;
      this.tribute.open(input);
      return null;
    }
    const town=game.saveData.kingdom;
    if(town.restored.includes("ironmane") && input.consumeUiClick(rect(881,0,158,103))){
      this.inspectId="ironmane";return "kingdom";
    }
    if(town.restored.includes("ossaryn") && [730,1190].some(x=>input.consumeUiClick(rect(x-51,138,102,130)))){
      this.inspectId="ossaryn";return "kingdom";
    }
    if(this.projectArt.complete && this.projectArt.naturalWidth){
      this.inspectId=projectAt(input,this.items);
      if(this.inspectId)return "kingdom";
    }
    if(input.wasKeyJustPressed("KeyE") || input.wasActionJustPressed()){
      const near=this.nearby();
      if(near?.squad){this.lead(near,game);return null;}
      if(near)return near.action||near.id;
    }
    if(!hero.moving&&input.consumeUiClick(rect(hero.x-53,hero.y-130,106,113))){
      this.destination=null;
      this.speak();
      return null;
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
    if(hero.moving)this.speech=null;
    hero.phase=hero.moving?hero.phase+dt*10:1;
    Object.assign(hero,pos);
    if(this.welcome && this.projectArt.complete)this.welcomeTime+=dt;
    this.time+=dt;
    this.visitors.update(dt,hero);
    if(this.animated)this.locals.forEach((pet,i)=>{
      if(pet.action==="clanMembers")pet.dir=hero.x<pet.x?"left":"right";
      if(pet.keeper!=null){
        // The merchant and envoy walk to neighbouring stalls, then pause.
        const phase=(this.time*.057+pet.keeper*.42)%1;
        const walk=Math.max(0,Math.min(1,1.6*Math.sin(phase*Math.PI)-.3));
        const dx=pet.keeper?65:23,dy=pet.keeper?175:-204;
        pet.moving=walk>0&&walk<1;
        pet.x=pet.homeX+dx*walk;
        pet.y=pet.homeY+dy*walk;
        return;
      }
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
  drawPet(ctx,input,pet,armory) {
    const hero=getPlayableCatDefinition(pet.id);
    const id=hero.spriteSetId, config=GameConfig.player.spriteSets[id];
    const skin=pet.slot?petProfile(pet.slot):null;
    const sheet=skin?.skin || baseSheet(id);
    const paintedResident=residentArt(pet.id);
    if(!paintedResident && !skin && (!sheet.complete || !sheet.naturalWidth))return;
    const h=pet.local?151:pet.squad||pet.visitor?139:123;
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
    if(paintedResident){
      const bob=pet.moving?Math.abs(Math.sin(pet.phase*2))*6:0;
      const size=h+(this.animated?Math.sin(this.time*2.6+pet.homeX)*1.3:0);
      drawResident(ctx,pet.id,0,2-bob,size,pet.dir==="left");
    } else if(pet.keeper!=null && this.keepers.complete && this.keepers.naturalWidth){
      const w=this.keepers.naturalWidth/2;
      ctx.imageSmoothingQuality="high";
      ctx.drawImage(this.keepers,pet.keeper*w,0,w,this.keepers.naturalHeight,-72,-136-(pet.moving?Math.abs(Math.sin(this.time*9))*7:0),144,142);
    } else if(config.painted) {
      const img=petPose(sheet,id,pet.dir,step);
      const loadout=(pet.local||pet.squad) && armory?.pets[pet.slot];
      ctx.drawImage(fittedPose(img,loadout,id,pet.dir,step),-h*.65,-h,h*1.3,h);
    } else {
      const {frameWidth:w,frameHeight:f,directionRows:rows}=config;
      ctx.drawImage(sheet,[0,1,2,1][step]*w,rows[pet.dir]*f,w,f,-h/3,-h,h*2/3,h);
    }
    ctx.restore();
    if(pet.crown)drawCrown(ctx,0,-h-5,49);
    if(pet.local||pet.squad||pet.visitor||hover) {
      const name=pet.local?(skin?.name||hero.name):pet.name;
      const color=pet.local?"#ffdf98":pet.squad?"#b2f2ec":pet.visitor?"#a1eeee":"#ffdf98";
      ctx.font="600 23px Arial";
      const w=clamp(ctx.measureText(name).width+38,96,258);
      if(pet.squad)pet.labelWidth=w;
      frame(ctx,rect(-w/2,19,w,39),"#100c18dc","#654437",8);
      text(ctx,name,0,39,23,color,"center",false,w-20);
    }
    ctx.restore();
  }
  draw(ctx,input,game){
    if(this.tribute.visible)return this.tribute.draw(ctx,input,this.animated,!!this.district);
    if(this.district)return this.district.draw(ctx,input,game);
    ctx.fillStyle="#100e18";ctx.fillRect(0,0,1920,1080);
    if(!this.art?.complete || !this.art.naturalWidth){
      game.menu.drawMenuBackground();
      ctx.fillStyle="#0e0616bb";ctx.fillRect(0,0,1920,1080);
      text(ctx,this.art?.complete?"Town artwork unavailable":"Entering town…",960,540,48,"#efc27c","center",true);
      button(ctx,input,leave,"‹  Menu");
    button(ctx,input,forgeButton,"Blacksmith",false,32);
    drawDoor(ctx,input,game.saveData.hearth);
      button(ctx,input,kingdomButton,"Kingdom   ›");
      button(ctx,input,campaignButton,"Campaign   ·   "+game.saveData.journey.cleared+"/10   ›",true,33);
      button(ctx,input,expeditionButton,"Squad Expedition   ›",false,32);
      button(ctx,input,beaconButton,"Beacon Run   ›");
      button(ctx,input,defenseButton,"Kingdom Defense   ›",false,34);
      return;
    }
    ctx.drawImage(this.art,0,0,1920,1080);
    const t=this.animated?this.time:0;
    const {seasonId}=game.saveData.worldSimulation;
    const night=game.saveData.hearth.visits%2;
    ctx.fillStyle=night?"#120f4a66":seasonId==="winter"?"#85d4ff24":seasonId==="spring"?"#ffd6e31a":"#ff9d4711";
    ctx.fillRect(0,0,1920,1080);
    drawProjects(ctx,this.items,game.saveData.kingdom,t);
    const seals=game.saveData.hearth.seals;
    // Each pair of sealed contracts hangs a new pair of pennants.
    for(let i=0;i<Math.min(3,Math.floor(seals/2));i++){
      for(const side of [-1,1]){
        const x=960+side*(206+77*i),y=261+12*i;
        ctx.save();ctx.translate(x,y);ctx.rotate(.035*Math.sin(2*t+x));
        painting(ctx,"regalia",1,-49,-10,98,115);
        ctx.restore();
      }
    }
    flyColors(ctx,game.saveData.trials,t);
    drawStandard(ctx,game.saveData.defense);
    if(this.animated)drawWelcome(ctx,this.items,this.welcome,this.welcomeTime);
    const fade=ctx.createLinearGradient(0,910,0,1080);
    fade.addColorStop(0,"#0b071000");fade.addColorStop(1,"#0b0710f8");
    ctx.fillStyle=fade;ctx.fillRect(0,910,1920,170);
    for(const [x,y] of [[817,169],[1100,169],[220,306],[481,306],[1532,306],[1706,306],[1592,685],[60,706]]) {
      const r=(night?164:84)+Math.sin(t*5+x)*8+5*Math.sin(t*13+y);
      const light=ctx.createRadialGradient(x,y,0,x,y,r);
      light.addColorStop(0,night?"#ffeda2ce":"#fff5a657");light.addColorStop(.36,night?"#ff88254d":"#ff9c2119");light.addColorStop(1,"#ff9c2100");
      ctx.fillStyle=light;ctx.fillRect(x-r,y-r,2*r,2*r);
    }
    this.tribute.drawTown(ctx,input,t);
    if(this.destination){
      ctx.strokeStyle="#fff4a8";ctx.lineWidth=3;
      ctx.beginPath();ctx.ellipse(this.destination.x,this.destination.y,21+Math.sin(t*10)*6,9,0,0,Math.PI*2);ctx.stroke();
    }
    const actors=[...this.visitors.peers.values(),...this.locals,this.hero];
    actors.sort((a,b)=>a.y-b.y);
    for(const pet of actors)this.drawPet(ctx,input,pet,game.saveData.armory);
    for(let i=0;i<34;i++) {
      ctx.save();
      const winter=seasonId==="winter";
      ctx.translate((i*857+t*33)%1960-20+21*Math.sin(i+t),(i*223+t*(winter?76:44+i%17))%1110-20);
      ctx.rotate(t*1.1+i);
      ctx.fillStyle=winter?"#ebfaffed":seasonId==="spring"?"#ffbfcde3":seasonId==="summer"?"#ffda62cb":i%2?"#d77326dc":"#ca372aca";
      ctx.beginPath();ctx.ellipse(0,0,winter?3:6,1+3*Math.abs(Math.cos(i+t)),0,0,Math.PI*2);ctx.fill();ctx.restore();
    }
    this.drawSpeech(ctx);
    button(ctx,input,leave,"‹  Menu");
    button(ctx,input,forgeButton,"Blacksmith",false,32);
    drawDoor(ctx,input,game.saveData.hearth);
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
    button(ctx,input,campaignButton,"Campaign   ·   "+game.saveData.journey.cleared+"/10   ›",true,33);
    button(ctx,input,expeditionButton,"Squad Expedition   ›",false,32);
    button(ctx,input,beaconButton,"Beacon Run   ›");
    button(ctx,input,defenseButton,"Kingdom Defense   ›",false,34);
    let help;
    if(near && !input.isTouchEnabled()){
      const label=near.id==="start"&&game.warriorsDen.nightmare?"Begin Nightmare":near.title||
        ({lead:"Lead with "+near.name,loadout:"Choose hero & gear",clanMembers:"Clan members",clans:"Clans",merchantStall:"Merchant"})[near.action];
      help="E    "+label;
    }
    const reveal=this.welcome && this.welcomeTime<4;
    if(reveal)help=projectFor(this.welcome).name+" restored";
    if(reveal || (near && !input.isTouchEnabled())){
      frame(ctx,rect(925,896,466,56),"#130e1ce8","#785439");
      text(ctx,help,1158,924,27,reveal?"#ffdb78":"#ffe4b9","center",!!reveal,440);
    }
    const {restored,unseen}=game.saveData.kingdom;
    const note=unseen.length?"New  ·  Kingdom": "Kingdom";
    button(ctx,input,kingdomButton,note+"   "+restored.length+"/10   ›",unseen.length>0);
    if(this.visitors.peers.size)text(ctx,"Local visitors  "+this.visitors.peers.size,1660,34,23,"#9ee7d2");
  }
}
