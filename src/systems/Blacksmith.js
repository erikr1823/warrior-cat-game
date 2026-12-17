import { legends, painting, gallery, empowered, pieces, requiredXP } from "./Legend.js";
import { slots,petInfo,classes,thresholds,sets,colors,types,items,bonuses,matches,transaction,price,icon,fittedPose,perks,stat,tier } from "./Armory.js";
import { activeSlot,selectMember,baseSheet,petPose } from "../assets/patrol/PetSkins.js";
import { frame,text,rect } from "./DenHall.js";
import { button } from "./MenuPanels.js";
import { kingdomArt } from "../assets/patrol/KingdomArt.js";

const gold="#ffda90",white="#fff0d3",soft="#d8c4b7",mint="#9ffacc";
const back=rect(43,40,245,96),smith=rect(399,35,394,104),tree=rect(817,35,388,104),forms=rect(1229,35,265,104);
const petBoxes=slots.map((_,i)=>rect(54+i*456,176,438,98));
const grid=items.map(o=>rect(621+o.type*146,384+o.set*149,134,137));
const primary=rect(1398,697,437,99),temper=rect(1398,813,437,95),salvage=rect(1398,926,437,89);
const roles=classes.map((_,i)=>rect(609+i*315,320,298,90));
const paths=[rect(613,619,599,382),rect(1236,619,599,382)];
const label=(ctx,str,x,y,w,size=32,color=white)=>text(ctx,str,x,y,size,color,"center",true,w);
const chip=(ctx,b,on)=>frame(ctx,b,on?"#5e2632f9":"#170f1de8",on?gold:"#896244",15);
function paint(ctx,id,x,y,size){
  const img=icon(id);
  if(img)ctx.drawImage(img,x-size/2,y-size/2,size,size);
}
function avatar(ctx,info,x,y,h,t){
  const {base,skin,p}=info;
  const img=skin?.skin??baseSheet(base);
  if(!img?.width)return;
  const pose=petPose(img,base,"down",1);
  if(!pose)return;
  const w=h*pose.width/pose.height;
  ctx.save();ctx.imageSmoothingEnabled=true;
  ctx.fillStyle="#0008";ctx.beginPath();ctx.ellipse(x,y,w*.23,24,0,0,Math.PI*2);ctx.fill();
  const bob=h*(1+.009*Math.sin(t*3));
  ctx.drawImage(fittedPose(pose,p,base,"down",1),x-w/2,y-bob,w,bob);
  ctx.restore();
}
export class Blacksmith{
  constructor(g){
    this.slot=activeSlot(g.saveData.selectedCharacter)??"guardian";
    this.id=4;this.tab=0;
    this.t=0;this.confirm=false;
    this.bg=kingdomArt("vault");
  }
  update(den,input,g,dt){
    this.t+=dt;
    if(input.consumeUiClick(back)||input.wasPauseJustPressed()){
      const direct=den.directPanel==="armory";den.reset();return direct?"back":"tab";
    }
    const a=g.saveData.armory;
    if(input.consumeUiClick(smith)){this.tab=0;this.confirm=false;return;}
    if(input.consumeUiClick(forms)){gallery("legends");this.tab=2;this.confirm=false;return;}
    if(input.consumeUiClick(tree)){this.tab=1;this.confirm=false;return;}
    for(const [i,b] of petBoxes.entries())if(input.consumeUiClick(b)){
      const slot=slots[i],info=petInfo(g.saveData,slot);
      if(selectMember(g,info.base,slot)){this.slot=slot;this.confirm=false;}
      return;
    }
    const {p,custom}=petInfo(g.saveData,this.slot);
    if(this.tab===2)return;
    if(this.tab){
      for(const [i,b] of roles.entries())if(custom&&input.consumeUiClick(b)){
        p.role=i;g.saveSystem.save(g.saveData);return;
      }
      for(const [i,b] of paths.entries())if(input.consumeUiClick(b)){
        p.path=i;g.saveSystem.save(g.saveData);g.feedback.audio.play("xpPickup");return;
      }
      return;
    }
    for(const [i,b] of grid.entries())if(input.consumeUiClick(b)){
      this.confirm=false;this.id=i;return;
    }
    const id=this.id,lv=a.levels[id];
    let action;
    if(input.consumeUiClick(primary))action=lv<0?"craft":"equip";
    else if(input.consumeUiClick(temper))action="temper";
    else if(input.consumeUiClick(salvage)&&lv>=0&&!slots.some(s=>a.pets[s].equipped.includes(id))){
      if(!this.confirm){this.confirm=true;return;}
      action="salvage";
    }
    if(action){
      this.confirm=false;
      if(transaction(a,p,id,action)){
        g.saveSystem.save(g.saveData);
        g.feedback.audio.play(action==="equip"?"xpPickup":"sanctuaryBell");
      }
    }
  }
  draw(ctx,input,g){
    const save=g.saveData,a=save.armory,info=petInfo(save,this.slot),{spec,p}=info;
    ctx.save();
    ctx.fillStyle="#120d19";ctx.fillRect(0,0,1920,1080);
    if(this.bg.naturalWidth){
      ctx.globalAlpha=.48;ctx.drawImage(this.bg,0,0,1920,1080);ctx.globalAlpha=1;
    }
    ctx.fillStyle="#10091bbd";ctx.fillRect(0,0,1920,294);
    button(ctx,input,back,g.warriorsDen.directPanel==="armory"?"‹  Town":"‹  Den",false,36);
    button(ctx,input,smith,"Blacksmith",!this.tab,41);
    button(ctx,input,tree,"Awakening",this.tab===1,39);
    button(ctx,input,forms,"Legend",this.tab===2,39);
    label(ctx,a.ore+" forge ore",1680,91,353,36,gold);
    petBoxes.forEach((b,i)=>{
      const pet=petInfo(save,slots[i]);
      chip(ctx,b,this.slot===slots[i]);
      label(ctx,pet.name,b.x+219,b.y+32,391,34);
      label(ctx,pet.spec.name,b.x+219,b.y+72,391,27,pet.spec.color);
    });
    frame(ctx,rect(54,308,515,671),"#140d1be8","#b68850",20);
    label(ctx,info.name,311,364,460,50,gold);
    label(ctx,spec.name+"   ·   "+p.xp+" class XP",311,423,454,30,spec.color);
    avatar(ctx,info,311,776,292,this.t);
    const row=sets.findIndex((_,i)=>matches(p,i)>=3);
    label(ctx,row<0?"Wear 3 matching pieces":sets[row]+"   ·   "+bonuses[row],311,829,465,28,row<0?soft:mint);
    label(ctx,"Active solo hero",311,895,420,31,white);
    label(ctx,"Patrol   ·   Nightmare   ·   Campaign",311,943,470,24,soft);
    if(this.tab===2)this.legend(ctx,info);
    else if(this.tab)this.skills(ctx,info);
    else this.shop(ctx,input,a,info);
    ctx.restore();
  }
  legend(ctx,{p,role}){
    const f=legends[role],ok=empowered(p);
    frame(ctx,rect(600,308,1264,705),"#130f1df7",f.color,20);
    painting(ctx,"legends",role,613,321,616,679);
    const x=1542;
    label(ctx,"LEGENDARY FORM",x,396,528,28,gold);
    label(ctx,f.name,x,476,557,60,f.color);
    const [one,two]=f.detail.split(". ");
    label(ctx,one+".",x,567,550,32);
    label(ctx,two,x,614,550,32);
    label(ctx,Math.min(p.xp,requiredXP)+" / "+requiredXP+" class XP",x,713,540,34,p.xp>=requiredXP?mint:gold);
    label(ctx,Math.min(3,pieces(p))+" / 3 matching pieces worn",x,771,535,32,pieces(p)>=3?mint:gold);
    label(ctx,ok?"Ready   ·   Cast a full ultimate":"Meet both goals before a run",x,867,550,36,ok?mint:white);
    label(ctx,"Try it in Town Square › Tavern › Yard",x,935,550,27,soft);
  }
  shop(ctx,input,a,{p}){
    frame(ctx,rect(599,308,758,722),"#100d19f5","#987048",16);
    types.forEach((name,i)=>label(ctx,name,688+i*146,348,134,28,gold));
    for(const item of items){
      const {id,set,type}=item,b=grid[id],lv=a.levels[id],on=p.equipped[type]===id;
      frame(ctx,b,on?"#174438":"#221823",id===this.id?white:on?mint:colors[set]+"88",12);
      ctx.globalAlpha=lv<0 ? .76:1;
      paint(ctx,id,b.x+67,b.y+64,102);
      ctx.globalAlpha=1;
      if(id===this.id)frame(ctx,rect(b.x+5,b.y+5,124,127),"#0000",gold,10);
      const flag=on?"✓":lv<0?(a.learned[id]?"+":"◆"):lv?"+"+lv:"";
      if(flag){
        frame(ctx,rect(b.x+84,b.y+94,44,38),"#120c19ef",on?mint:gold,7);
        label(ctx,flag,b.x+106,b.y+112,40,23,on?mint:gold);
      }
    }
    label(ctx,"Earn ore from elites, guardians and every 40 kills",977,1002,702,26,soft);
    const id=this.id,item=items[id],lv=a.levels[id],row=item.set,known=a.learned[id],color=colors[row];
    frame(ctx,rect(1374,308,489,722),"#130f1df7","#b68850",16);
    label(ctx,sets[row]+"   ·   "+tier(item,lv),1618,355,427,30,color);
    label(ctx,item.name+(lv>0?" +"+lv:""),1618,416,439,45);
    label(ctx,stat(item,Math.max(0,lv))+(lv>=0&&lv<3?"  ›  "+stat(item,lv+1):""),1618,477,432,34,mint);
    label(ctx,perks[id-10]??"Shared across your pets",1618,535,429,26,soft);
    label(ctx,sets[row]+(matches(p,row)>=3?"   ✓ Active":"   "+matches(p,row)+"/3"),1618,597,420,29,color);
    label(ctx,bonuses[row],1618,640,415,29,white);
    if(!known){
      label(ctx,"Defeat "+item.boss.name,1618,773,428,35,gold);
      label(ctx,"Chapter "+(item.boss.index+1)+" guardian",1618,838,433,30,soft);
      label(ctx,"First drop guaranteed",1618,915,429,28,mint);return;
    }
    const on=p.equipped[item.type]===id;
    button(ctx,input,primary,lv>=0?(on?"Unequip":"Equip"):"Craft   ·   "+item.cost+" ore",lv>=0||a.ore>=item.cost,36);
    if(lv<0){
      label(ctx,a.ore>=item.cost?"Craft to unlock":"Need "+(item.cost-a.ore)+" more ore",1618,865,404,30,soft);return;
    }
    button(ctx,input,temper,lv===3?"Mythic   ·   Max":"Upgrade   ·   "+price(item,lv)+" ore",lv<3&&a.ore>=price(item,lv),32);
    if(slots.some(s=>a.pets[s].equipped.includes(id)))label(ctx,"Protected while worn",1618,968,420,29,soft);
    else button(ctx,input,salvage,this.confirm?"Confirm dismantle":"Dismantle   +"+(Math.floor(item.cost/2)+lv)+" ore",this.confirm,30);
  }

  skills(ctx,{spec,custom,p,rank,role}){
    frame(ctx,rect(592,303,1274,725),"#130f1df7","#b68850",20);
    roles.forEach((b,i)=>{
      chip(ctx,b,i===role);
      label(ctx,classes[i].name,b.x+149,b.y+45,278,32,i===role?spec.color:soft);
    });
    label(ctx,custom?"Choose a class for your pet":"Preset classes are fixed   ·   Photo pets can choose any class",1226,445,1170,26,soft);
    label(ctx,spec.move+"   ·   "+spec.passive,1226,503,1140,42,spec.color);
    label(ctx,spec.detail,1226,568,1165,31);
    paths.forEach((b,i)=>{
      const active=p.path===i;
      chip(ctx,b,active);
      label(ctx,(active?"✓  ":"")+spec.paths[i][0],b.x+300,b.y+47,546,41,active?gold:white);
      thresholds.forEach((xp,k)=>{
        const y=b.y+114+k*96;
        label(ctx,(rank>k?(active?"Active":"Unlocked"):xp+" class XP"),b.x+300,y,538,25,rank>k?mint:gold);
        label(ctx,spec.paths[i][k+1],b.x+300,y+38,546,29,white);
      });
    });
    label(ctx,"Pick a path for your next run   ·   Charge on kills and boss hits   ·   Tap the ultimate or press V",1230,1050,1270,24,gold);
  }
}
