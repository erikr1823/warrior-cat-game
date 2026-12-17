import { openingArt } from "../assets/patrol/PatrolImages.js";
import { drawCrown } from "../assets/patrol/RoyalCrown.js";
import { frame, text, rect } from "./DenHall.js";
import { pageFrame, button } from "./MenuPanels.js";
import { guardianById } from "../config/BiomeBosses.js";
import { getWorldDefinition } from "../config/WorldDefinitions.js";
import { projects, projectFor, favorFor } from "./Kingdom.js";

const gold="#f4c57f", ivory="#fff1d8", muted="#cebab6", mint="#96e7ba";
const atlas = [
  [8,18,403,372], [434,0,375,394], [835,0,415,390],
  [85,395,258,409], [428,399,348,414], [835,394,418,414],
  [55,805,329,442], [421,816,394,417], [945,797,188,447],
];
let image;
export function loadTownArt() {
  if (!image) {
    image=new Image();
    const full=new URL("../assets/patrol/kingdom.webp",import.meta.url).href;
    image.src=openingArt(full);
    if(image.src!==full)image.addEventListener("error",()=>{image.src=full;},{once:true});
  }
  return image;
}
function sprite(ctx,index,x,y,size,flip=false) {
  if (index===9) return drawCrown(ctx,x,y-size*.5,size*.89);
  if (!image?.complete || !image.naturalWidth) return;
  const [sx,sy,w,h]=atlas[index], scale=size/Math.max(w,h);
  ctx.save();
  ctx.translate(x,y);if(flip)ctx.scale(-1,1);
  const unit=image.naturalWidth/1254;
  ctx.drawImage(image,sx*unit,sy*unit,w*unit,h*unit,-w*scale*.5,-h*scale,w*scale,h*scale);
  ctx.restore();
}

export function drawObelisk(ctx,x,y,size) {
  if(image?.complete && image.naturalWidth)return sprite(ctx,3,x,y,size);
  // A visible, usable signal even if the optional town atlas is offline.
  ctx.save();ctx.translate(x,y-size*.48);ctx.rotate(Math.PI/4);
  ctx.fillStyle="#80ffea";ctx.strokeStyle="#ffda7e";ctx.lineWidth=5;
  ctx.fillRect(-25,-25,50,50);ctx.strokeRect(-25,-25,50,50);ctx.restore();
}

export const kingdomButton=rect(1427,962,447,93);
export function townProjects(town) {
  const items=[];
  const add=(id,x,y,size,mirror=false)=>items.push({id,x,y,size,mirror});
  const owns=id=>town.restored.includes(id);
  if(!owns("ironmane")) {
    add("ironmane",698,390,215);
    add("ironmane",1222,390,215,true);
  }
  if(owns("briarhart"))add("briarhart",499,514,214);
  if(owns("vesper"))add("vesper",1414,511,243);
  if(owns("akhru"))add("akhru",628,360,164);
  if(owns("mourningWing"))add("mourningWing",759,414,158);
  if(owns("caldera"))add("caldera",405,1017,214);
  if(owns("lexara"))add("lexara",1161,414,158);
  if(owns("blighttail"))add("blighttail",1484,977,188);
  if(owns("rimehide")) {
    add("rimehide",282,526,177);
    add("rimehide",1640,526,177);
  }
  return items.sort((a,b)=>a.y-b.y);
}
export function projectAt(input,items) {
  for (const item of items) {
    const {id,x,y,size}=item;
    const w=size*(id==="rimehide" ? .53 : .83);
    if(input.consumeUiClick(rect(x-w/2,y-size*.93,w,size*.93)))return id;
  }
}

// Decorations live along the perimeter so the main walkway stays clear.
function glow(ctx,x,y,r,color) {
  const light=ctx.createRadialGradient(x,y,0,x,y,r);
  light.addColorStop(0,color);light.addColorStop(1,"#21163500");
  ctx.fillStyle=light;ctx.fillRect(x-r,y-r,r*2,r*2);
}
export function drawProjects(ctx,items,town,t) {
  ctx.save();
  if(town.restored.includes("ironmane")){
    glow(ctx,960,82,155,"#ffb33f88");
    ctx.fillStyle="#f5bf61";ctx.strokeStyle="#602f26";ctx.lineWidth=3;
    for(const [x,y,r] of [[960,69,13],[942,50,5],[954,44,5],[966,44,5],[978,50,5]]){
      ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.stroke();ctx.fill();
    }
    for(const x of [728,1192])glow(ctx,x,208,123,"#ff8a1860");
  }
  if(town.restored.includes("ossaryn")){
    for(const x of [730,1190]) {
      glow(ctx,x,177,85,"#f59c347e");
      drawCrown(ctx,x,173,56);
    }
  }
  for(const {id,x,y,size,mirror} of items) {
    const art=projectFor(id).art;
    ctx.fillStyle="#130c1f88";ctx.beginPath();
    ctx.ellipse(x,y-size*.06,size*(art===8 ? .23 : .43),size*.092,0,0,2*Math.PI);ctx.fill();
    sprite(ctx,art,x,y,size,mirror);
    const color=({1:"#87ffe74d",2:"#c596ff4c",3:"#5bfff252",5:"#ff852691",7:"#baff5e45",8:"#6edfff91"})[art];
    if(!color)continue;
    const top=y-size*(art===8 ? .73 : art===5 ? .34 : .51);
    glow(ctx,x,top,size*(.48+.04*Math.sin(3*t+y)),color);
    if(t && [1,2,5].includes(art)) {
      ctx.fillStyle=art===5?"#ffb069":art===2?"#f6d1ff":"#adffdb";
      for(let i=0;i<8;i++) {
        const age=(t*.39+i*.381)%1;
        ctx.globalAlpha=.9*Math.sin(age*Math.PI);
        ctx.fillRect(x+Math.sin(i*11+t*.89)*size*.36,top+20-age*size*.75,4,4);
      }
      ctx.globalAlpha=1;
    }
  }
  ctx.restore();
}

// Brief, non-blocking homecoming for the first new restoration in town.
// The persistent "New" badges remain until each project has been visited.
export function drawWelcome(ctx,items,id,elapsed) {
  if(!id || elapsed>=4)return;
  const item=items.find(i=>i.id===id);
  const x=item?.x ?? (id==="ossaryn" ? 730 : 960);
  const y=item ? item.y-item.size*.45 : id==="ossaryn" ? 175 : 78;
  const t=elapsed/4;
  ctx.save();
  ctx.globalAlpha=Math.min(1,elapsed*4,4-elapsed);
  glow(ctx,x,y,172+20*Math.cos(elapsed*3),"#ffc2346b");
  for(let i=0;i<22;i++){
    const age=(t*1.7+i*.379)%1;
    const s=1+3.9*Math.sin(Math.PI*age);
    ctx.fillStyle=i%3?"#fff5aa":"#ffb84a";
    ctx.save();
    ctx.translate(x+Math.sin(19*i+age*.7)*108,y+68-age*186);
    ctx.rotate(Math.PI/4);
    ctx.fillRect(-s,-s,s*2,s*2);
    ctx.restore();
  }
  ctx.restore();
}

const rows=projects.map((p,i)=>({...rect(188+(i%2)*454,255+Math.floor(i/2)*139,438,123),...p}));
const slots=[rect(1151,822,532,100),rect(1151,822,258,100),rect(1425,822,258,100)];
function wrapCentered(ctx,value,x,y,width,size,color){
  ctx.font="600 "+size+"px Arial";
  const lines=[""];
  for(const word of value.split(" ")) {
    const tail=lines.length-1;
    const next=(lines[tail]+" "+word).trim();
    if(ctx.measureText(next).width>width)lines.push(word);
    else lines[tail]=next;
  }
  lines.forEach((line,i)=>text(ctx,line,x,y+34*i,size,color,"center",false,width));
}

export class KingdomPage {
  open(game) {
    loadTownArt();
    const state=game.saveData.kingdom;
    const town=game.menu.town;
    this.choose(game,town.inspectId || state.unseen[0] ||
      projects.find(p=>!state.restored.includes(p.id))?.id || "ossaryn");
    town.inspectId=null;
  }

  choose(game,id) {
    this.selected=projectFor(id);
    const state=game.saveData.kingdom;
    if(state.unseen.includes(id)){
      state.unseen=state.unseen.filter(other=>other!==id);
      game.saveSystem.save(game.saveData);
    }
  }

  update(input,game) {
    for(const row of rows) if(input.consumeUiClick(row))return this.choose(game,row.id);
    const delta=(input.wasKeyJustPressed("ArrowRight")?1:0)-(input.wasKeyJustPressed("ArrowLeft")?1:0)
      +(input.wasKeyJustPressed("ArrowDown")?2:0)-(input.wasKeyJustPressed("ArrowUp")?2:0);
    if(delta)return this.choose(game,projects[(projects.indexOf(this.selected)+delta+projects.length)%projects.length].id);
    const state=game.saveData.kingdom, p=this.selected;
    if(!state.restored.includes(p.id))return;
    const other=p.alternative && (input.consumeUiClick(slots[2])||input.wasKeyJustPressed("Digit2"));
    if(!other && !input.consumeUiClick(slots[p.alternative?1:0]) && !input.wasActionJustPressed())return;
    const id=other?p.alternative.id:p.id;
    if(p.cosmetic)state.crown=!state.crown;
    else state.favor=state.favor===id?null:id;
    game.saveSystem.save(game.saveData);
  }

  gate(ctx,game,x,y,width) {
    const art=game.menu.town.art;
    if(!art?.complete || !art.naturalWidth)return drawCrown(ctx,x,y,width*.58);
    const h=width*.67;
    ctx.save();ctx.beginPath();ctx.roundRect(x-width/2,y-h/2,width,h,10);ctx.clip();
    const unit=art.naturalWidth/1672;
    ctx.drawImage(art,575*unit,0,522*unit,350*unit,x-width/2,y-h/2,width,h);
    ctx.restore();
  }

  draw(ctx,input,game) {
    const state=game.saveData.kingdom;
    const p=this.selected;
    const boss=guardianById[p.id];
    const restored=state.restored.includes(p.id);
    const count=state.restored.length;
    const current=favorFor(state.favor);
    pageFrame(ctx,input,"Rebuild the Kingdom","All your pets share this town. You can equip one favor at a time.",false);
    text(ctx,count===10?"Kingdom restored":count+" of 10 restored",190,207,31,gold,"left",true);
    for(let i=0;i<10;i++){
      const x=503+i*58;
      frame(ctx,rect(x,200,52,15),i<count?"#f3bf60":"#342332",i<count?"#ffd890":"#745143",4);
    }
    for(const row of rows) {
      const {x,y,id,name,art}=row;
      const hot=input.isMouseOver(row), selected=id===p.id, done=state.restored.includes(id);
      const active=row.cosmetic?state.crown:state.favor===id||row.alternative?.id===state.favor;
      const badge=active?"Equipped":state.unseen.includes(id)?"New":done?"Restored":guardianById[id].name;
      frame(ctx,row,selected?"#512332":hot?"#352539":"#181420",selected?gold:hot?"#ad7e50":"#563c38",14);
      ctx.save();
      if(!done)ctx.globalAlpha=.57;
      if(art===0 && done)this.gate(ctx,game,x+61,y+62,99);
      else sprite(ctx,art,x+61,y+109,95);
      ctx.restore();
      text(ctx,name,x+123,y+43,input.isTouchEnabled()?32:28,done?ivory:"#dec8b5","left",true,298);
      text(ctx,badge,x+124,y+84,input.isTouchEnabled()?29:25,active||done?mint:muted,"left",false,292);
    }
    const cx=1417;
    frame(ctx,rect(1108,188,618,756),"#110f1bef","#815840",22);
    glow(ctx,cx,386,240,boss.color+"3b");
    text(ctx,restored?"R E S T O R E D":"D E F E A T   "+boss.name.toUpperCase(),cx,237,26,restored?mint:gold);
    if(p.id==="ironmane"&&restored)this.gate(ctx,game,cx,392,358);
    else sprite(ctx,p.art,cx,511,250);
    text(ctx,p.name,cx,556,42,ivory,"center",true,560);
    text(ctx,getWorldDefinition(boss.world).name+"   /   "+boss.name,cx,611,25,muted,"center",false,552);
    ctx.fillStyle="#6e4839";ctx.fillRect(1166,645,502,2);
    if (p.alternative) {
      text(ctx,"Choose a spell from the moon merchant",cx,686,25,gold);
      text(ctx,"Quickening   ·   Hero skill cooldown −16%",cx,732,25,ivory);
      text(ctx,"Moonveil   ·   1.4 s shield on skill use",cx,770,25,ivory);
    } else {
      text(ctx,(p.cosmetic?"Cosmetic":"Favor")+"   /   "+p.favor,cx,690,30,gold,"center",true);
      wrapCentered(ctx,p.detail,cx,738,531,input.isTouchEnabled()?29:26,ivory);
    }
    if(!restored){
      frame(ctx,slots[0],"#241c29","#674d41");
      text(ctx,"Defeat "+boss.name+" to restore",cx,872,29,muted,"center",true,495);
    } else if(p.alternative) {
      for(const [i,option] of [p,p.alternative].entries()) {
        const used=state.favor===option.id;
        button(ctx,input,slots[i+1],used?"Unequip":option.favor,!used);
      }
    } else {
      const label=p.cosmetic?(state.crown?"Remove crown":"Wear crown"):
        state.favor===p.id?"Unequip favor":"Equip "+p.favor;
      button(ctx,input,slots[0],label,true);
    }
    text(ctx,current?"Favor   /   "+current.favor:"No favor equipped",1715,130,27,current?mint:muted,"right",false,344);
  }
}
