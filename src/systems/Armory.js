import { ready } from "../assets/patrol/PatrolImages.js";
import { guardians } from "../config/BiomeBosses.js";
import { activeSlot,petProfile,defaults,petPose,baseSheet } from "../assets/patrol/PetSkins.js";

export const slots=["guardian","bruce","odin","bramblepaw"];
export const classes=[
  {name:"Guardian",color:"#ffd278",move:"Fault line",passive:"+12 maximum health",detail:"Charge through a crowd and send out a shockwave.",paths:[
    ["Bulwark","Extend the shield by 1 second.","+10 maximum health.","Heal 15% on impact."],
    ["Quake","Impact reaches 25% farther.","+6% damage.","A second shockwave follows."]]},
  {name:"Ranger",color:"#83ffd6",move:"Skyfall",passive:"+8% movement speed",detail:"Rain arrows on enemies, prioritizing guardians.",paths:[
    ["Hawkeye","Focus 50% more damage on bosses.","+8% movement speed.","Each volley fires a second boss shot."],
    ["Tempest","Strike three more targets.","+15% pickup range.","Add three volleys."]]},
  {name:"Berserker",color:"#ff9281",move:"Frenzy",passive:"+8% damage",detail:"Whirl through enemies and steal life on each pulse.",paths:[
    ["Blood oath","Heal twice as much per pulse.","+10 maximum health.","Frenzy lasts two seconds longer."],
    ["Ravager","Widen the blade arc by 35%.","+6% damage.","Double damage below half HP."]]},
  {name:"Necromancer",color:"#cbb0ff",move:"Bone pack",passive:"+15% pickup range",detail:"Raise skeletal wolves to hunt nearby enemies.",paths:[
    ["Pack lord","Summon a fourth wolf.","+8% movement speed.","A fifth wolf joins the hunt."],
    ["Soul keeper","Wolves stay three extra seconds.","+10 maximum health.","Wolf attacks heal you once per second."]]}
];
export const thresholds=[60,300,900];
export const sets=["Bronze","Tide","Solar","Eclipse"];
export const colors=["#f1ce9b","#67ead9","#ffc453","#d4a0ff"];
export const bonuses=["+8 max health","−15% dash cooldown","+12% damage","+25% ultimate charge"];
export const types=["Helm","Armor","Collar","Cape","Weapon"];
const names=["Copper Sallet","Trail Plate","Amber Collar","Scout Mantle","Keeper Blade",
  "Gale Visor","Tideguard","Jade Fang","Rivercloak","Wavecutter",
  "Gatebreaker","Briar Plate","Moonfire","Burial Shroud","Flame of Souls",
  "Caldera Horns","Inksteel","Blight Fang","Winter’s End","Dragonbone"];
const metrics=["% XP"," max HP","% pickup range","% speed","% damage"];
export const rarity=["Common","Rare","Legendary","Legendary"];
export const items=names.map((name,id)=>{
  const set=Math.floor(id/5),type=id%5;
  return {id,name,type,set,boss:guardians[id-10],cost:[3,8,14,18][set]};
});
export const score=(item,lv)=>[3,6,8,3,5][item.type]+(item.set+lv)*[1,3,4,1,2][item.type];
export const stat=(item,lv)=>"+"+score(item,lv)+metrics[item.type];
export const tier=(item,lv)=>lv===3?"Mythic":lv>=2&&item.set<2?"Epic":rarity[item.set];
export const price=(item,lv)=>item.cost+lv*4;
const safe=(n,max=99999999)=>Number.isSafeInteger(n)?Math.max(0,Math.min(n,max)):0;
export function normalizeArmory(raw){
  const levels=items.map(({id})=>raw?.levels?.[id]===-1?-1:
    Number.isInteger(raw?.levels?.[id])?safe(raw.levels[id],3):id===4?0:-1);
  const learned=items.map(({id})=>id<10||levels[id]>=0||raw?.learned?.[id]===true);
  const pets={};
  for(const slot of slots){
    const p=raw?.pets?.[slot];
    pets[slot]={xp:safe(p?.xp),role:safe(p?.role??slots.indexOf(slot),3),path:safe(p?.path,1),
      equipped:types.map((_,i)=>{
        const id=p?.equipped?.[i];
        return Number.isInteger(id)&&levels[id]>=0&&items[id]?.type===i?id:-1;
      })};
  }
  return {levels,learned,pets,ore:raw?.ore===undefined?12:safe(raw.ore)};
}
export function petInfo(save,slot=activeSlot(save.selectedCharacter)){
  const skin=petProfile(slot),p=save.armory.pets[slot];
  if(!p)return null;
  const custom=!!skin&&!skin.preset;
  const role=custom?p.role:slots.indexOf(slot);
  return {slot,p,role,custom,skin,base:skin?.base??defaults[slot].base,name:skin?.name??defaults[slot].name,
    spec:classes[role],rank:thresholds.filter(n=>p.xp>=n).length};
}
export function matches(p,row){return p.equipped.filter(id=>items[id]?.set===row).length;}
export function transaction(a,p,id,action){
  const item=items[id];
  if(!item||!Number.isInteger(id)||!a.learned[id])return false;
  const lv=a.levels[id];
  if(action==="equip"&&lv>=0){
    p.equipped[item.type]=p.equipped[item.type]===id?-1:id;
  }else if(action==="craft"&&lv===-1&&a.ore>=item.cost){
    a.ore-=item.cost;a.levels[id]=0;
  }else if(action==="temper"&&lv>=0&&lv<3&&a.ore>=price(item,lv)){
    a.ore-=price(item,lv);a.levels[id]++;
  }else if(action==="salvage"&&lv>=0&&!slots.some(slot=>a.pets[slot].equipped.includes(id))){
    a.ore+=Math.floor(item.cost/2)+lv;a.levels[id]=-1;
  }else return false;
  return true;
}

let atlas;
export function forgeArt(){
  if(!atlas){atlas=new Image();atlas.src=new URL("../assets/patrol/forge.webp",import.meta.url).href;}
  return atlas;
}
const icons=new Map();
export function icon(id){
  if(icons.has(id))return icons.get(id);
  const source=forgeArt();
  if(!ready(source)||!items[id])return null;
  const cuts=[[0,285,568,833,1132,1402],[0,285,568,830,1134,1402],[0,285,568,819,1137,1402],[0,286,568,818,1130,1402]];
  const {type:i,set:j}=items[id],col=cuts[j];
  const ys=[0,274,555,833,1122];
  const c=document.createElement("canvas");c.width=c.height=196;
  const ctx=c.getContext("2d");ctx.imageSmoothingQuality="high";
  ctx.drawImage(source,col[i],ys[j],col[i+1]-col[i],ys[j+1]-ys[j],0,0,196,196);
  icons.set(id,c);
  return c;
}

// Material masks come from the original pose so a custom cloak or photo
// never changes which pixels are treated as metal. Keep one fit per frame.
const fitted=new WeakMap();
const metal=[[1.45,.92,.56],[.68,1.16,1.34],[1.72,1.03,.31],[1.16,.78,1.53]];
const cloth=[[1.19,.58,.29],[.09,1.06,1.03],[1.45,.14,.18],[.78,.24,1.26]];
// Brooch, brow and sword hand in the 260 by 200 reference poses.
const fittings={
  odin:[
    [[126,80,128,24,178,119],[127,83,130,29,179,137],[122,80,129,26,151,114]],
    [[164,83,154,29,111,126],[159,78,143,27,133,133],[160,88,157,35,94,115]],
    [[0,0,130,25,177,120],[0,0,131,29,175,130],[0,0,130,26,173,118]]],
  bramblepaw:[
    [[135,81,130,34,172,128],[131,81,129,34,166,140],[126,81,129,33,150,120]],
    [[150,81,151,36,88,120],[152,80,150,36,131,131],[152,84,151,37,117,123]],
    [[0,0,132,37,177,124],[0,0,132,39,170,133],[0,0,132,37,169,123]]]
};
export function fittedPose(source,p,base,dir,phase){
  if(!p||!fittings[base]||!source?.getContext||!p.equipped.some(id=>id>=0))return source;
  const key=p.equipped.join("/");
  const old=fitted.get(source);
  if(old?.key===key)return old.image;
  const dog=base==="odin",back=dir==="up",side=dir==="left"||dir==="right";
  const [bx,by,hx,brow,wx,wy]=fittings[base][back?2:side?1:0][phase===3?1:phase];
  const hy=dog&&!side&&!back?brow-5:brow;
  const [helm,plate,collar,cape,blade]=p.equipped;
  const image=document.createElement("canvas"),w=image.width=source.width,h=image.height=source.height;
  const ctx=image.getContext("2d");
  ctx.drawImage(source,0,0);
  if(plate>=0||cape>=0||(!dog&&helm>=0)){
    const pixels=ctx.getImageData(0,0,w,h),out=pixels.data;
    const original=petPose(baseSheet(base),base,dir,phase);
    ctx.clearRect(0,0,w,h);
    ctx.drawImage(original,0,0,w,h);
    const mask=ctx.getImageData(0,0,w,h).data;
    const steel=metal[items[plate]?.set],fabric=cloth[items[cape]?.set];
    const hood=metal[items[helm]?.set];
    for(let i=0;i<mask.length;i+=4){
      if(!mask[i+3])continue;
      const y=Math.floor(i/4/w)*200/h;
      const u=(i/4%w)*260/w,x=dir==="left"?260-u:u;
      const r=mask[i],g=mask[i+1],b=mask[i+2];
      const fold=dog?r>g*1.65&&b>g*.64&&r>b*1.25:g>=r&&g>b*1.04;
      if(fold){
        if(!dog&&y<52){
          if(hood&&x>83&&x<174){
            for(let j=0;j<3;j++)out[i+j]=g*1.64*hood[j];
          }
          continue;
        }
        if(!fabric||y<40)continue;
        const light=(dog?r*.75:g*1.44);
        for(let j=0;j<3;j++)out[i+j]=light*fabric[j]+Math.max(0,light-150)*.5;
      }else if(steel&&y>(back?51:side?64:70)&&r>7&&r>g&&g>=b*.87){
        // Preserve paws and the tabby's striped tail.
        if(!dog&&((side&&x<100&&y>132)||(back&&Math.abs(x-130)<11&&y>120&&y<167)||
          (!back&&!side&&x<103&&y>136&&y<159)))continue;
        if(!back&&((x-wx)**2+(y-wy)**2<100||
          (side&&x>156&&y<121)||
          (!side&&x<125&&y>103&&y<150&&b>g*.61&&g>55)))continue;
        // Keep gilded edges, the original engraving and reflected highlights.
        const light=.34*r+.49*g+.17*b;
        const mix=r>g*1.35&&g>b*1.7 ? .14 : .78;
        for(let j=0;j<3;j++)out[i+j]+=(light*steel[j]+Math.max(0,light-125)*.6-out[i+j])*mix;
      }
    }
    ctx.putImageData(pixels,0,0);
  }
  ctx.scale(w/260,h/200);
  if(dir==="left"){ctx.translate(260,0);ctx.scale(-1,1);}
  ctx.imageSmoothingQuality="high";
  const gem=(id,x,y,r)=>{
    ctx.save();ctx.translate(x,y);ctx.scale(r,r);
    ctx.beginPath();ctx.moveTo(0,-1.2);ctx.lineTo(.87,0);ctx.lineTo(0,1.2);ctx.lineTo(-.87,0);ctx.closePath();
    ctx.strokeStyle="#361907";ctx.lineWidth=.55;ctx.stroke();
    ctx.strokeStyle="#ffca65";ctx.lineWidth=.29;ctx.stroke();
    const gradient=ctx.createRadialGradient(-.25,-.45,0,0,0,1);
    gradient.addColorStop(0,"white");gradient.addColorStop(.42,["#ff8d25","#37ffec","#ff3021","#ce67ff"][items[id].set]);gradient.addColorStop(1,"#240f28");
    ctx.fillStyle=gradient;ctx.fill();ctx.restore();
  };
  if(helm>=0){
    if(!side&&!back){
      const hat=icon(helm);
      if(!hat)return source;
      ctx.save();ctx.beginPath();ctx.moveTo(hx-49,hy+5);ctx.quadraticCurveTo(hx,hy-7,hx+49,hy+5);
      ctx.lineTo(hx+49,0);ctx.lineTo(hx-49,0);ctx.clip();
      if(dog)ctx.drawImage(hat,hx-42,1,84,(hy+1)*2);
      else ctx.drawImage(hat,hx-36,4,72,58);
      ctx.restore();
    }
    if(dog){
      const mid=side?hx-6:hx,span=side?12:26;
      ctx.save();ctx.translate(0,side?-2:0);
      ctx.beginPath();ctx.moveTo(mid-span,hy+4);ctx.quadraticCurveTo(mid,hy-6,mid+span,hy+3);
      for(const [color,width] of [["#27111a",7],["#d69545",5],["#604127",3],["#ffda89",1]]){
        ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
      }
      ctx.restore();
    }
    gem(helm,hx,side&&dog?hy-3:hy-1,5);
  }
  if(collar>=0&&!back)gem(collar,bx,by,side?4:dog?7:5);
  if(blade>=0&&!back){
    const sword=icon(blade);
    if(!sword)return source;
    ctx.drawImage(sword,wx-20,wy-66,86,86);
  }
  fitted.set(source,{key,image});
  return image;
}

export const perks=[
  "Charging your ultimate grants a 1 s shield.",
  "Heal 3 HP after every 40 kills.",
  "Begin each run with 50% charge.",
  "Dash recharges 12% faster.",
  "Gain 1 charge on every hit against a boss.",
  "Elites grant twice the charge.",
  "Gain an extra 15 maximum HP.",
  "Each elite restores 4 HP.",
  "Casting your ultimate resets Dash.",
  "Every fifth hit calls a bone dragon."
];
