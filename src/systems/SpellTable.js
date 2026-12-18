import { landscapeTips } from "./LivingGround.js";
import { runeMoves } from "./RuneDash.js";
import { illustration } from "./AdventureArt.js";
import { guardianByWorld } from "../config/BiomeBosses.js";
import { getPlayableCatDefinition } from "../config/PlayableCatDefinitions.js";
import { spellBook, runeRows, weave } from "../config/SpellRunes.js";
import { creature, kingdomArt } from "../assets/patrol/KingdomArt.js";
import { drawCreature } from "../assets/patrol/CreatureMotion.js";
import { wornPet, petPose, baseSheet } from "../assets/patrol/PetSkins.js";
import { frame, rect, text } from "./DenHall.js";
import { Spellcraft } from "./Spellcraft.js";
import { drawSpell, dial, runeIcon } from "./SpellArt.js";
import { glow } from "./LegendaryArt.js";

const gold="#f7cf86",paper="#fff2d9",mint="#95ffe1",muted="#c5bacc";
const still=matchMedia("(prefers-reduced-motion: reduce)").matches;
const back=rect(58,40,220,106),mix=rect(723,40,325,106);
const pages=[0,1,2].map(i=>rect(1090+i*260,40,245,106));
const slots=runeRows.map((row,i)=>row.map((r,j)=>rect(60+j*251,245+i*275,235,198)));
const arena=rect(1090,188,765,370),confirm=rect(1090,892,765,120);
const offer=rect(1460,110,388,124);

export function canLearn(g){
  return g.state==="levelUp"&&g.combat&&!g.combat.craft.spell&&!g.subBiomeSystem.stash&&
    g.player.level>=5&&!g.upgradeSystem.relicDraft&&g.levelUpChoices.length>0;
}
export function drawOffer(c,g){
  if(!canLearn(g))return;
  const book=g.saveData.spellBook,spell=weave(book.pages[book.slot]);
  c.save();c.imageSmoothingEnabled=true;
  frame(c,offer,g.input.isMouseOver(offer)?"#463056":"#1a162d","#ddb27b",19);
  runeIcon(c,spell.element,1520,172,92);
  text(c,"Spellcraft  ›",1694,150,37,paper,"center",true);
  text(c,(g.ui.mobile?"":"C   ·   ")+"Instead of a card",1695,198,23,gold);
  c.restore();
}

function button(c,b,input,label,color=gold,active=false){
  const hot=input.isMouseOver(b);
  frame(c,b,active?"#19473f":hot?"#372638":"#141222e8",hot?paper:active?mint:"#926b4c",16);
  text(c,label,b.x+b.width/2,b.y+b.height/2,36,hot||active?paper:color,"center",true,b.width-26);
}

// Preview and patrol share the simulation, but no enemies, rewards or save writes.
function preview(ids,level,evolved,pet){
  const dummy=(x,y,hp,index)=>({
    position:{x,y},velocity:{x:-1,y:0},radius:29,maxHealth:hp,health:hp,index,speed:120,
    flash:0,isDead:false,applyKnockback(dir,force){
      this.position.x+=dir.x*force*.09;
      this.position.y+=dir.y*force*.09;
    }
  });
  const foes=[dummy(426,234,15,1),dummy(587,153,115,0),dummy(632,285,134,2)];
  const cast=new Spellcraft();cast.bind(ids,evolved);
  const player={position:{x:142,y:253},level};
  const g={player,pet,collisionSystem:{enemyGrid:{query:()=>foes}},
    previewHit(e,power){
      e.health=Math.max(0,e.health-Math.round(power));
      e.flash=.21;e.hit=Math.round(power);e.number=.56;e.isDead=e.health===0;
      return e.isDead;
    }};
  return {cast,g,foes,elapsed:0};
}

function showPreview(c,scene,pet,t){
  const {cast,g,foes,elapsed}=scene;
  const {color,trigger}=cast.spell;
  const {x,y,width:w,height:h}=arena;
  c.save();
  frame(c,arena,"#13172a","#ae8254",24);c.clip();
  c.translate(x,y);
  const art=kingdomArt("vault");
  if(art.naturalWidth)c.drawImage(art,0,-26,w,432);
  c.fillStyle="#09062052";c.fillRect(0,0,w,h);
  const p=g.player.position;
  c.save();c.globalAlpha=.58;dial(c,p.x,p.y,88,t,color);c.restore();
  glow(c,p.x,p.y-64,176,color,.27);
  const base=getPlayableCatDefinition(pet).spriteSetId;
  const sheet=wornPet(pet)?.skin??baseSheet(base);
  if(sheet.width){
    const pose=petPose(sheet,base,"right",1);
    c.drawImage(pose,p.x-111,p.y-155,222,171);
  }
  if(trigger.id==="hit"&&elapsed<.34){
    const a=elapsed/.34;
    glow(c,p.x+275*a,p.y-53,31,"#ffdc80",.85);
  }
  if(trigger.id==="skill")runeIcon(c,trigger,p.x,p.y-175,71);
  if(trigger.id==="kill"&&elapsed<.63){
    c.save();c.globalAlpha=1-elapsed/.63;
    runeIcon(c,trigger,330,253-95*elapsed,93);c.restore();
  }
  for(const e of foes){
    const {x:X,y:Y}=e.position;
    const sprite=creature(e.index);
    if(e.number>0){
      c.save();c.globalAlpha=Math.min(1,e.number*5);c.lineWidth=6;c.strokeStyle="#110915";
      c.font="bold 31px Georgia";c.textAlign="center";c.textBaseline="middle";
      const h=Y-139+e.number*52;
      c.strokeText(e.hit,X,h);text(c,""+e.hit,X,h,31,"#fff2ba","center",true);
      c.restore();
    }
    if(e.isDead&&e.flash<=0)continue;
    c.save();if(e.isDead)c.globalAlpha=e.flash/.21;
    c.fillStyle="#0504188a";c.beginPath();c.ellipse(X,Y,52,12,0,0,Math.PI*2);c.fill();
    if(sprite)drawCreature(c,sprite,{velocity:e.velocity,isMoving:false,animTime:t,hitFlashTime:e.flash-.145},X,Y-39,128);
    if(e.slowTime)glow(c,X,Y,85,color,.48);
    c.restore();
  }
  drawSpell(c,cast);
  frame(c,rect(16,15,242,56),"#0e0b1be6",gold,9);
  text(c,"▶   Test cast",137,44,29,paper);
  c.restore();
}

function runeCard(c,b,r,active,input,t){
  const {x,y,width:w,height:h}=b,X=x+w/2,Y=y+78;
  const hot=input.isMouseOver(b),ink=r.color;
  frame(c,b,active?"#21192f":"#0c0b1bef",active?ink:hot?gold:"#755336",21);
  if(active||hot){
    frame(c,rect(x+7,y+7,w-14,h-14),"#0000",active?ink+"90":"#89613e",17);
    glow(c,X,Y,107,ink,.2);
  }
  const drift=active&&!still?Math.sin(t*2.7)*3:0;
  c.save();
  c.beginPath();c.arc(X,Y+drift,65,0,Math.PI*2);
  c.strokeStyle=active?ink+"ab":"#93705175";c.lineWidth=2;c.stroke();c.clip();
  runeIcon(c,r,X,Y+drift,active?137:121);
  c.restore();
  text(c,r.name,X,y+165,34,active?paper:hot?gold:"#dfd5db","center",true,w-30);
  if(active){
    c.save();c.translate(x+w-19,y+19);
    c.rotate(Math.PI/4);c.fillStyle=ink;c.fillRect(-16,-16,32,32);c.rotate(-Math.PI/4);
    text(c,"✓",0,0,24,"#0c1020");c.restore();
  }
}

function description(c,spell,inRun,level){
  const {element,trigger,modifier,color}=spell,x=1472;
  const power=Math.round(spell.powerAt(level));
  const gradient=c.createLinearGradient(1090,0,1855,0);
  gradient.addColorStop(0,"#19142bee");gradient.addColorStop(.5,"#21152cf5");gradient.addColorStop(1,"#19142bee");
  frame(c,rect(1090,570,765,306),gradient,"#876348",20);
  text(c,spell.name,x,618,53,paper,"center",true,687);
  frame(c,rect(1114,659,716,55),"#101424",color+"af",14);
  text(c,trigger.detail+"   ·   "+power+" base dmg   ·   "+spell.cooldown+"s cooldown",x,686,28,color,"center",false,677);
  text(c,spell.evolved?spell.detail:element.detail,x,739,28,spell.evolved?color:"#fff0d6","center",true,702);
  text(c,modifier.detail,x,774,28,"#fff0d6","center",false,708);
  text(c,landscapeTips[element.id],x,809,27,paper,"center",false,708);
  text(c,runeMoves[element.id][1],x,846,29,mint,"center",false,708);
  const enabled=c.createLinearGradient(0,892,0,1012);
  enabled.addColorStop(0,"#21635c");enabled.addColorStop(1,"#133338");
  frame(c,confirm,enabled,mint,23);frame(c,rect(1098,900,749,104),"#0000","#e2c28180",17);
  text(c,spell.evolved?"Seal evolution":inRun?"Learn this spell":"Save spellbook",x,938,43,paper,"center",true);
  text(c,spell.evolved?"Spend the rune   ·   Lasts this run":inRun?"Replaces this upgrade  ·  One spell per run":"Choose it at a level-up from level 5",x,981,26,mint);
}

export class SpellTable{
  static offer(g){
    if(!canLearn(g)||!(g.input.consumeUiClick(offer)||g.input.wasKeyJustPressed("KeyC")))return false;
    g.spellTable=new SpellTable(g);
    return true;
  }
  constructor(g,evolving=false){
    this.evolving=evolving;
    this.pet=g.saveData.selectedCharacter;
    this.previous=g.state;
    this.inRun=g.state==="levelUp";
    this.book=spellBook(g.saveData.spellBook);
    this.level=this.inRun||evolving?g.player.level:5;
    if(evolving){
      this.original=g.combat.craft.spell.ids;
      this.book.pages[this.book.slot]=this.original.slice();
    }
    this.row=0;this.time=0;
    this.replay();
    g.input.clearClick();
    g.state="spellcraft";
    g.feedback.audio.play("crossroads");
  }
  get ids(){return this.book.pages[this.book.slot];}
  replay(){
    this.scene=preview(this.ids,this.level,this.evolving,this.pet);
  }
  close(g,confirm){
    g.state=this.previous;
    g.spellTable=null;
    g.input.clearClick();
    if(!confirm)return;
    if(this.evolving){
      const craft=g.combat.craft;
      if(!g.combat.adventure.found||craft.spell.evolved||this.ids.filter((id,i)=>id!==this.original[i]).length>1)return;
      craft.clear();
      craft.bind(this.ids,true);
      g.combat.fx("finish",g.player.position,craft.spell.color,175,.6);
      g.combat.notice(g,g.player.position,craft.spell.name,craft.spell.color);
      g.player.invincibilityTime=Math.max(.66,g.player.invincibilityTime);
    }else if(this.inRun){
      if(!canLearn(g))return;
      g.combat.craft.bind(this.ids);
      const s=g.combat.craft.spell;
      g.combat.notice(g,g.player.position,s.name,s.color);
      g.finishUpgrade();
    }else{
      g.saveData.spellBook=this.book;
      g.saveSystem.save(g.saveData);
    }
    g.feedback.audio.play("ascend");
  }
  update(g,dt){
    this.time+=dt;
    const input=g.input,key=k=>input.wasKeyJustPressed(k);
    if(input.wasPauseJustPressed()||input.consumeUiClick(back))return this.close(g,false);
    if(input.consumeUiClick(confirm)||key("Enter"))return this.close(g,true);
    let changed=false;
    for(let n=0;n<3;n++){
      if(!this.evolving&&(input.consumeUiClick(pages[n])||key("Digit"+(n+1)))){
        this.book.slot=n;changed=true;
      }
      for(let j=0;j<4;j++)if(input.consumeUiClick(slots[n][j])){
        this.row=n;
        if(this.evolving)this.book.pages[this.book.slot]=this.original.slice();
        this.ids[n]=runeRows[n][j].id;changed=true;
      }
    }
    if(input.consumeUiClick(mix)||key("KeyR")){
      if(this.evolving)this.book.pages[this.book.slot]=this.original.slice();
      else for(let n=0;n<3;n++){
        const row=runeRows[n],k=row.findIndex(r=>r.id===this.ids[n]);
        this.ids[n]=row[(k+1+Math.floor(Math.random()*3))%4].id;
      }
      changed=true;
    }
    if(key("ArrowUp")||key("ArrowDown"))this.row=(this.row+(key("ArrowUp")?2:1))%3;
    if(key("ArrowLeft")||key("ArrowRight")){
      const row=runeRows[this.row],k=row.findIndex(r=>r.id===this.ids[this.row]);
      if(this.evolving)this.book.pages[this.book.slot]=this.original.slice();
      this.ids[this.row]=row[(k+(key("ArrowLeft")?3:1))%4].id;changed=true;
    }
    if(changed||key("Space")||input.consumeUiClick(arena)){
      this.replay();g.feedback.audio.play("xpPickup");
    }
    const s=this.scene,trigger=s.cast.spell.trigger.id;
    s.elapsed+=dt;
    if(trigger==="dash")s.g.player.position.x=98+124*Math.min(1,s.elapsed/.34);
    if(s.elapsed>=.34&&!s.cast.casts)s.cast.request(trigger,trigger==="hit"?s.foes[0]:undefined);
    s.cast.update(s.g,dt);
    for(const e of s.foes){e.flash=Math.max(0,e.flash-dt);if(e.number>0)e.number-=dt;}
    if(s.elapsed>(this.evolving?3.22:2.68)&&!still)this.replay();
  }
  draw(g){
    const c=g.context,book=this.book,t=this.time;
    c.save();c.imageSmoothingEnabled=true;
    c.fillStyle="#0b0915";c.fillRect(0,0,1920,1080);
    const bg=kingdomArt("map");
    if(bg.naturalWidth){
      c.globalAlpha=.13;c.drawImage(bg,0,0,1920,1080);c.globalAlpha=1;
    }
    glow(c,407,63,460,"#91424f",.18);
    button(c,back,g.input,"‹  Back");
    text(c,"Spellcraft",319,94,71,paper,"left",true,391);
    button(c,mix,g.input,this.evolving?"Reset swap":"Surprise me");
    if(this.evolving){
      const guardian=guardianByWorld[g.worldMap.activeWorldId];
      const form=this.scene.cast.spell;
      frame(c,rect(1090,38,765,111),"#160f21eb",form.color,18);
      illustration(c,5+form.element.index,1159,91,113);
      text(c,"Forbidden rune   ·   "+form.base,1236,71,32,form.color,"left",true,584);
      text(c,"Guardian   "+guardian.name+"   ·   "+guardian.move,1236,115,26,paper,"left",false,590);
    }else for(let i=0;i<3;i++){
      const b=pages[i],selected=book.slot===i;
      const s=weave(book.pages[i]);
      frame(c,b,selected?"#28233c":"#100f1df4",selected?s.color:g.input.isMouseOver(b)?gold:"#8e714f",15);
      runeIcon(c,s.element,b.x+49,93,78);
      text(c,"Page "+["I","II","III"][i],b.x+155,94,33,selected?paper:muted,"center",true,139);
      if(selected){c.fillStyle=s.color;c.fillRect(b.x+30,138,185,4);}
    }
    for(let i=0;i<3;i++){
      const y=205+i*275,active=this.row===i;
      text(c,["1    Element","2    Trigger","3    Modifier"][i],64,y,38,active?gold:paper,"left",true);
      c.fillStyle="#9a755680";c.fillRect(340,y,702,2);
      for(let j=0;j<4;j++){
        const r=runeRows[i][j];
        const slot=slots[i][j];
        runeCard(c,slot,r,r.id===this.ids[i],g.input,t);
        if(this.evolving&&this.original[i]===r.id){
          c.fillStyle=gold;c.fillRect(slot.x+48,slot.y+slot.height-6,slot.width-96,5);
        }
      }
    }
    showPreview(c,this.scene,g.saveData.selectedCharacter,t);
    description(c,this.scene.cast.spell,this.inRun,this.level);
    const help=this.evolving?"Swap one rune or keep all three   ·   Gold marks originals":this.inRun?"Run only   ·   Your saved pages stay unchanged":"Save all three pages   ·   Your selected page opens first";
    text(c,help,557,1043,25,muted,"center",false,985);
    text(c,g.ui.mobile?"First spell kill calls a wolf if prey is near.":"Arrows to edit   ·   Space to test   ·   Enter to confirm",1472,1043,24,muted,"center",false,765);
    c.restore();
  }
}
