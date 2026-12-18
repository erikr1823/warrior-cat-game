import { frame,rect,text } from "./DenHall.js";
import { button } from "./MenuPanels.js";
import { activeSlot,petProfile,defaults } from "../assets/patrol/PetSkins.js";
import { formatTime } from "../core/MathUtils.js";

const gold="#ffcf82",ivory="#fff0d7",mint="#92edd4";
const review=rect(1300,87,303,103),chapterReview=rect(1218,202,318,105),back=rect(1374,93,310,112);
const causes={
  shade:["Hollow Moon","Dash through the shade to banish it for five seconds."],
  wave:["Crown wave","Run through the gold gap, or dash into the red rim to stun the guardian."],
  camp:["Standing still","Leave the red circle completely. Each hit inside it gets stronger."],
  projectile:["Enemy shot","Dash toward a shot just before impact to earn a counterattack."],
  lava:["Lava","Take the long way around a lava pool. Dash across its narrow edge."],
  trial:["Guardian ward","Follow the hint under the guardian’s health bar to break its ward."],
  rift:["Rift crystal","Shatter crystals with a dash, a shot or a hero skill before they burst."],
  blast:["Ground attack","Step clear of the warning area. Save your dash for a second strike."],
  contact:["Enemy contact","Cut across the pack’s path. Dash through a thin edge before it closes."]
};
const groups={
  dawn:["Shots","#ffda88"],blade:["Blades","#6ff4ce"],ember:["Fire","#ff9473"],
  storm:["Lightning","#9fcaff"],rune:["Spellcraft","#ddaeff"],status:["Lingering damage","#ed97c9"],
  other:["Other hits","#ceb795"]
};
const lines={
  guardian:["I was guarding that very specific patch of grass.","I volunteer to inspect the victory snacks."],
  bruce:["I still have eight lives. You’re keeping count, right?","I meant to do every bit of that."],
  odin:["Who put that wall in my way?","Did you see me? I was incredibly fast."],
  bramblepaw:["I have decided that was a practice run.","The skeletons went back to bed."]
};

export class BattleReport {
  hits=[];
  damage=Object.create(null);
  open=false;
  dealt(impact,value){
    if(!(value>0))return;
    const id=Object.hasOwn(groups,impact)?impact:"other";
    this.damage[id]=(this.damage[id]||0)+value;
  }
  hit(g,hp,at,source){
    const id=source??(at===g.combat?.hunt.camp?"camp":at?.kind==="lava"?"lava":
      at?.kind==="crownWave"?"wave":at?.vx!=null?"projectile":"blast");
    const [name,tip]=causes[id]||causes.contact;
    if(this.hits.length===3)this.hits.shift();
    this.hits.push({when:g.survivalTime,hp,tip:at?.curse?.tip??tip,name:at?.curse?.name??(causes[id]?name:id)});
  }
  finish(g){
    const slot=activeSlot(g.saveData.selectedCharacter);
    this.name=petProfile(slot)?.name??defaults[slot]?.name??"Scout";
    const fallen=g.player.isDead||g.player.downed;
    const quote=(lines[slot]??lines.bruce)[Number(!fallen)];
    this.quote=this.name+"   “"+quote+"”";
    this.tip=g.runSummary.missedGate?"Watch the gate timer. Bring both partners into the ring to escape.":
      g.runSummary.duoLoss?"Stand close to your fallen partner until the revive ring fills.":
      this.hits.at(-1)?.tip??"Bait a guardian’s charge or break its ward to open a damage window.";
    this.groups=Object.keys(this.damage).sort((a,b)=>this.damage[b]-this.damage[a]);
    this.earned=g.combat?.adventure.count??0;
  }
  update(g){
    const i=g.input;
    if(this.open){
      if(i.wasPauseJustPressed()||i.consumeUiClick(back)||i.wasActionJustPressed())this.open=false;
      i.clearClick();return true;
    }
    if(!i.consumeUiClick(g.campaign?chapterReview:review))return false;
    this.open=true;
    return true;
  }
  draw(g){
    const c=g.context;
    c.save();
    if(!this.open){
      button(c,g.input,g.campaign?chapterReview:review,"Battle report  ›",false,32);
      c.restore();return;
    }
    const stats=g.runSummary.combat;
    c.fillStyle="#080512ed";c.fillRect(0,0,1920,1080);
    const bg=c.createLinearGradient(0,74,0,1000);
    bg.addColorStop(0,"#351a29");bg.addColorStop(.32,"#181323");bg.addColorStop(1,"#100e1c");
    frame(c,rect(180,56,1560,948),bg,gold,30);
    button(c,g.input,back,"‹   Results",false,37);
    text(c,"Battle report",237,133,60,ivory,"left",true);
    text(c,this.quote,240,220,33,gold,"left",true,1360);
    for(const x of [234,986])frame(c,rect(x,280,699,433),"#100c19d9","#855437",18);
    text(c,"Damage by attack",276,339,38,ivory,"left",true);
    if(!this.groups.length)text(c,"No damage dealt",276,470,33,gold,"left");
    const total=this.groups.reduce((sum,id)=>sum+this.damage[id],0);
    this.groups.forEach((id,i)=>{
      const y=402+44*i,[name,color]=groups[id];
      text(c,name,276,y,29,color,"left",false,240);
      c.fillStyle="#382739";c.fillRect(526,y-8,212,16);
      c.fillStyle=color;c.fillRect(526,y-8,212*this.damage[id]/total,16);
      text(c,Math.round(this.damage[id]).toLocaleString(),890,y,29,ivory,"right",false,141);
    });
    text(c,"Last hits taken",1028,339,38,ivory,"left",true);
    if(!this.hits.length)text(c,"No hits taken",1028,461,35,mint,"left",true);
    this.hits.forEach(({name,when,hp},i)=>{
      const y=418+65*i;
      text(c,formatTime(when),1028,y,27,gold,"left");
      text(c,name,1138,y,30,ivory,"left",true,342);
      text(c,"−"+hp+" HP",1640,y,28,"#ff9b8b","right",false,143);
    });
    if(stats){
      text(c,stats.perfects+" perfect dodges     ·     "+stats.reversals+" waves turned",1336,619,28,mint,"center",false,620);
      text(c,stats.crossings+" rune dashes     ·     "+this.earned+" adventures cleared",1336,667,28,mint,"center",false,620);
    }
    text(c,"Next time",960,810,40,gold,"center",true);
    text(c,this.tip,960,899,37,ivory,"center",false,1420);
    c.restore();
  }
}
