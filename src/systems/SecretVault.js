import { kingdomArt } from "../assets/patrol/KingdomArt.js";
import { stamp } from "../assets/patrol/PatrolArt.js";
import { applyPlayerHeal } from "./BuildFamilyEffects.js";
import { frame,rect,text } from "./DenHall.js";
import { button } from "./MenuPanels.js";
import { courtyardPositionBlocked } from "./CourtyardNavigation.js";
import { poolAt } from "../assets/environment/Bastions.js";

const rooms={
  castleCourtyard:["The Crown Vault","#ffc861"],
  summerForest:["The Root Treasury","#9bec70"],
  moonlitForest:["The Silver Cache","#b284fd"],
  ancientCrypt:["The Jackal’s Hoard","#41e5de"],
  graveyard:["Chamber of Souls","#74f9ae"],
  cursedRuins:["The Cinder Vault","#ff6134"],
  royalArchive:["The King’s Reliquary","#ffbe47"],
  plagueVault:["The Apothecary’s Cache","#b3f137"],
  frostBarrow:["The Frozen Hoard","#8cdeff"],
  boneCrypt:["The Dragon’s Tribute","#ff628b"]
};
const gold="#ffda87",ivory="#fff0ce",tau=2*Math.PI;
const enter=rect(812,635,394,110),exit=rect(54,48,298,108),take=rect(647,916,626,122);
const treasures=[
  {name:"Royal purse",gift:"18 memory coins",color:gold,x:465},
  {name:"Heart of the den",gift:"+5 max HP and heal 35%",color:"#ffada4",x:960},
  {name:"Star crystal",gift:"Gain a level",color:"#8bf2ff",x:1455}
];
const boxes=treasures.map(t=>rect(t.x-215,369,430,323));
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);

// A vault is a separate interactive scene. The overworld stays intact and its
// simulation clock stops, so a held objective, pickup or warning cannot expire.
export class SecretVault {
  claimed=new Set();
  props=0;
  next=null;
  selected=-1;
  time=0;
  enabled(g){
    return g.state==="playing"&&!g.defense&&!g.beacon&&!g.expedition&&!g.coop?.started&&
      !g.subBiomeSystem.stash&&!g.player.isDead;
  }
  sync(g){
    this.next??=g.campaign?45:100;
    const id=g.worldMap.activeWorldId;
    if(this.world!==id){
      if(this.guard)this.guard.vaultGuard=false;
      this.world=id;this.props=0;this.guard=null;this.door=null;this.notice=0;
    }
  }
  discover(g,elite){
    if(!this.enabled(g))return;
    this.sync(g);
    if(this.door||this.claimed.has(this.world)||g.bossActive||g.survivalTime<this.next)return;
    this.props=Math.min(4,this.props+(elite?2:1));
    this.notice=3;
    if(this.props<4)return;
    this.next=g.survivalTime+210+Math.random()*60;
    const p=g.player.position;
    this.door={...p};
    // Keep the entrance within reach even for a ranged kill across a wall.
    for(let i=0;i<12;i++){
      const a=i*tau/12-.6;
      const x=p.x+200*Math.cos(a),y=p.y+200*Math.sin(a);
      if([.25,.5,.75,1].every(t=>!courtyardPositionBlocked(p.x+(x-p.x)*t,p.y+(y-p.y)*t,50,this.world))&&!poolAt(this.world,{x,y})){
        this.door={x,y};break;
      }
    }
    this.guard=g.wilds.summon(g,"shell",this.door);
    this.guard.name="Vault sentinel";
    this.guard.vaultGuard=true;
    this.image=kingdomArt("vault");
    g.feedback.audio.play("sanctuaryBell");
  }
  near(g){return this.door&&this.guard?.isDead&&distance(this.door,g.player.position)<156;}
  check(g,dt){
    this.sync(g);
    this.notice=Math.max(0,(this.notice||0)-dt);
    if(!this.enabled(g)||!this.near(g)||g.entrance||g.bossActive)return false;
    if(!g.input.wasKeyJustPressed("KeyF")&&!g.input.consumeUiClick(enter))return false;
    this.selected=-1;this.time=0;this.walk=0;this.pet={x:960,y:880};this.target=null;
    g.state="vault";
    g.input.clearClick();
    return true;
  }
  leave(g,claim){
    const p=g.player;
    if(claim&&!this.claimed.has(this.world)){
      this.claimed.add(this.world);
      this.door=null;this.notice=0;
      if(this.selected===0)g.coins+=18;
      if(this.selected===1){
        p.maxHealth+=5;applyPlayerHeal(g,Math.ceil(p.maxHealth*.35));
      }
      if(this.selected===2)p.xp+=p.xpToNextLevel;
      g.feedback.audio.play("sanctuaryBell");
    }
    g.state="playing";
    g.input.clearClick();
    if(claim){
      p.invincibilityTime=Math.max(p.invincibilityTime,1);
      if(this.selected===2)g.processLevelUps();
    }
  }
  update(g,dt){
    this.time+=dt;
    const input=g.input;
    if(input.consumeUiClick(exit)||input.wasPauseJustPressed())return this.leave(g,false);
    for(let i=0;i<3;i++){
      if(input.consumeUiClick(boxes[i])||input.wasKeyJustPressed("Digit"+(i+1))){
        this.selected=i;
        this.target={x:treasures[i].x,y:872};
        g.feedback.audio.play("xpPickup");
      }
    }
    const v=input.getKeyboardMovementVector();
    if(v.x||v.y){
      this.target=null;
      this.pet.x=Math.max(290,Math.min(1630,this.pet.x+v.x*820*dt));
      this.pet.y=Math.max(864,Math.min(882,this.pet.y+v.y*820*dt));
      this.selected=treasures.findIndex(t=>Math.abs(t.x-this.pet.x)<180);
      this.walk+=dt;
    }else if(this.target){
      const d=distance(this.pet,this.target),k=Math.min(1,dt*1360/(d||1));
      this.pet.x+=(this.target.x-this.pet.x)*k;this.pet.y+=(this.target.y-this.pet.y)*k;
      this.walk+=dt;
      if(k===1)this.target=null;
    }else this.walk=0;
    if(this.selected>=0&&(input.consumeUiClick(take)||input.wasActionJustPressed()))this.leave(g,true);
  }

  drawDoor(ctx,g){
    if(!this.door||g.subBiomeSystem.stash||this.world!==g.worldMap.activeWorldId)return;
    const {x,y}=g.camera.worldToScreen(this.door);
    if(x< -165||x>2085||y< -80||y>1320)return;
    const art=stamp("wood",6,252),t=g.survivalTime;
    ctx.save();ctx.translate(x,y);
    ctx.fillStyle="#130b1aad";ctx.beginPath();ctx.ellipse(0,0,105,32,0,0,tau);ctx.fill();
    const glow=ctx.createRadialGradient(0,-70,5,0,-70,123);
    glow.addColorStop(0,"#fff4a2");glow.addColorStop(.5,"#ffa928ae");glow.addColorStop(1,"#fe882000");
    ctx.fillStyle=glow;ctx.fillRect(-130,-200,260,260);
    if(art)ctx.drawImage(art,-115,-206,230,230);
    ctx.fillStyle=gold;
    for(let i=0;i<16;i++){
      const f=(t*.64+i*.618)%1;
      ctx.globalAlpha=Math.sin(f*Math.PI);ctx.fillRect(Math.sin(i*17+t)*92,-202*f,7,7);
    }
    ctx.restore();
  }
  hud(ctx,g){
    if(!this.enabled(g)||g.bossActive||this.world!==g.worldMap.activeWorldId)return;
    if(this.near(g)){
      button(ctx,g.input,enter,g.input.isTouchEnabled()?"Enter vault  ›":"F   Enter vault",true,36);
    }else if(this.door||this.notice>0){
      let label="Vault seals   "+this.props+"/4";
      const p=g.player.position;
      if(this.door)label=(!this.guard?.isDead?"Slay sentinel   ":"Hidden vault   ")+Math.ceil(distance(this.door,p)/50)+" m";
      ctx.save();
      frame(ctx,rect(37,357,408,76),"#180e1ae9","#e5b764",11);
      text(ctx,label,219,395,30,gold,"center",true,320);
      if(this.door){
        ctx.translate(406,395);ctx.rotate(Math.atan2(this.door.y-p.y,this.door.x-p.x));
        ctx.fillStyle=gold;ctx.beginPath();ctx.moveTo(17,0);ctx.lineTo(-12,-13);ctx.lineTo(-12,13);ctx.fill();
      }
      ctx.restore();
    }
  }

  draw(g){
    const ctx=g.context,t=this.time;
    ctx.save();ctx.imageSmoothingEnabled=true;
    ctx.fillStyle="#130e1a";ctx.fillRect(0,0,1920,1080);
    if(this.image.naturalWidth)ctx.drawImage(this.image,0,0,1920,1080);
    const [title,light]=rooms[this.world]??rooms.castleCourtyard;
    ctx.save();ctx.globalCompositeOperation="lighter";
    for(const x of [675,1245]){
      const r=175+Math.sin(t*6+x)*14;
      const aura=ctx.createRadialGradient(x,265,0,x,265,r);
      aura.addColorStop(0,light+"93");aura.addColorStop(1,light+"00");
      ctx.fillStyle=aura;ctx.fillRect(x-r,265-r,r*2,r*2);
    }
    ctx.restore();
    const shadow=ctx.createLinearGradient(0,0,0,310);
    shadow.addColorStop(0,"#090711e8");shadow.addColorStop(1,"#09071100");
    ctx.fillStyle=shadow;ctx.fillRect(0,0,1920,310);
    text(ctx,title,960,88,76,ivory,"center",true,1120);
    frame(ctx,rect(626,148,668,70),"#130c18ee","#ca975b",16);
    text(ctx,"Choose one treasure",960,183,35,gold,"center",true);
    button(ctx,g.input,exit,"‹  Leave",false,38);
    for(let j=0;j<3;j++){
      const {x,color,name,gift}=treasures[j],active=j===this.selected;
      const art=stamp("relics",8,236);
      const glow=ctx.createRadialGradient(x,501,12,x,501,active?184:126);
      glow.addColorStop(0,color+"ca");glow.addColorStop(1,color+"00");
      ctx.fillStyle=glow;ctx.fillRect(x-194,307,388,388);
      ctx.strokeStyle=color;ctx.lineWidth=active?6:3;ctx.beginPath();ctx.ellipse(x,548,128,34,0,0,tau);ctx.stroke();
      const w=active?222:185;
      if(art)ctx.drawImage(art,x-w/2,464-w/2+Math.sin(t*3+j)*7,w,w);
      if(active){
        const badge=stamp("relics",[6,4,2][j],92);
        if(badge)ctx.drawImage(badge,x-43,290+Math.sin(t*4)*7,86,86);
      }
      for(let k=0;k<17;k++){
        const f=(t*.47+k*.618)%1;
        ctx.globalAlpha=Math.sin(f*Math.PI);
        ctx.fillStyle=color;ctx.fillRect(x+Math.sin(k*7+t)*116,533-f*211,5,7);
      }
      ctx.globalAlpha=1;
      frame(ctx,rect(x-208,576,416,115),active?"#552431fa":"#130f1df2",active?ivory:color,16);
      text(ctx,name,x,610,37,color,"center",true,375);
      text(ctx,gift,x,657,29,ivory,"center",false,381);
    }
    const p=g.player,walk=this.walk;
    const sprite=p.spriteSet.getSprite(walk?"up":"down",walk?Math.floor(walk*10)%p.spriteSet.frameCount:1);
    const w=p.renderWidth*1.12,h=p.renderHeight*1.12;
    ctx.fillStyle="#120b1aca";ctx.beginPath();ctx.ellipse(this.pet.x,this.pet.y,74,22,0,0,tau);ctx.fill();
    const y=this.pet.y-h+13-Math.abs(Math.sin(walk*12))*9;
    if(sprite.image)ctx.drawImage(sprite.image,sprite.sx,sprite.sy,sprite.sw,sprite.sh,this.pet.x-w/2,y,w,h);
    else ctx.drawImage(sprite,this.pet.x-w/2,y,w,h);
    if(this.selected<0){
      frame(ctx,take,"#100a15ed","#8d673e",20);
      text(ctx,g.input.isTouchEnabled()?"Tap a chest to inspect":"Select a chest   ·   1 / 2 / 3",960,977,35,ivory,"center",true,555);
    }else button(ctx,g.input,take,"Claim "+treasures[this.selected].name+"   ›",true,39);
    ctx.restore();
  }
}
