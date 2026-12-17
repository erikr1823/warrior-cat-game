import { huntPortrait } from "./WildHunt.js";
import { updateLinks,drawLinkButton,drawLinks } from "./ComboView.js";
import { gem, runeButton, updateRuneCards, drawRuneCards, runeSprite } from "./RuneCards.js";
import { baseRange, runes, frostRange, wallRange } from "./DefenseRunes.js";
import { frame,rect,text } from "./DenHall.js";
import { button } from "./MenuPanels.js";
import { defenses,types,sites,fits } from "./Fortifications.js";

const ivory="#fff2dc",gold="#ffcf81",mint="#94ffe3";
const palette = types.map((type,i)=>({type,box:rect(30+i*463,902,445,156)}));
const start = rect(1420,902,470,156),undo = rect(1117,12,224,107),auto = rect(1362,12,388,107);
const pads = sites.map(p=>rect(p.x-99,p.y-97,198,194));
const forecasts = [[960,174],[1716,508],[960,809],[204,508]];
const parts = {
  tower:[59,0,203,320],wall:[320,67,320,200],trap:[7,380,306,219],supply:[334,328,291,296],
};

function sprite(ctx,sheet,id,x,y,size) {
  const [sx,sy,sw,sh] = parts[id];
  const k = size/Math.max(sw,sh);
  ctx.drawImage(sheet,sx,sy,sw,sh,x-sw*k/2,y-sh*k/2,sw*k,sh*k);
}

function disc(ctx,x,y,r,fill,stroke,width=3) {
  ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);
  if (fill) {ctx.fillStyle=fill;ctx.fill();}
  if (stroke) {ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}
}

export function updateBuild(game) {
  const {input,defense:d} = game;
  const f = d.fort;
  if (updateLinks(game)) return;
  if (f.selected!==null) {
    if (updateRuneCards(game)) return;
  } else if (input.consumeUiClick(start) || input.wasActionJustPressed()) {
    // The Done button occupied this area before the drawer closed.
    if (performance.now()<f.guardLaunch) return;
    return d.launch(game);
  }
  let edited = false;
  if (input.consumeUiClick(undo) || input.wasKeyJustPressed("KeyZ")) {
    edited = f.undo();
  } else if (input.consumeUiClick(auto)) {
    if (f.selected!==null) {
      if (!(performance.now()<f.guardRefund)) edited = f.refund();
    } else if (f.canBuild()) edited = f.fill();
    else if (f.runesLeft) {
      f.suggest();
      // Upgrade and Refund share a slot. Ignore the second half of a double tap.
      if (game.ui.mobile) f.guardRefund=performance.now()+290;
    }
  } else if (input.consumeUiClick(runeButton) || input.wasKeyJustPressed("KeyU")) {
    if (f.selected===null) f.suggest();
  } else {
    if (f.selected===null) {
      for (const [i,{box,type}] of palette.entries()) {
        if (input.consumeUiClick(box) || input.wasKeyJustPressed("Digit"+(i+1))) {
          f.pick(type);
          return;
        }
      }
    }
    const site = pads.findIndex(p=>input.consumeUiClick(p));
    if (site>=0) edited = f.tap(site);
  }
  if (edited) game.feedback.audio.play("xpPickup");
}

function showForecast(ctx,d) {
  for (const [i,[x,y]] of forecasts.entries()) {
    const lane = d.fort.incoming[i];
    const kinds = ["lion","stag","shard","rime","shell","fox"].filter(k=>lane[k]);
    const span=Math.min(118,364/kinds.length),width=kinds.length*span+24;
    frame(ctx,rect(x-width/2,y-33,width,66),lane.lion?"#581521ed":"#180e1eed",lane.lion?"#ff7055":"#bd8b5c",22);
    for (const [j,kind] of kinds.entries()) {
      const left=x-width/2+12+span*j, side=Math.min(60,span*.51);
      const id={rime:"fox",shard:"shell",stag:"stag"}[kind];
      const art=id?huntPortrait(id)??d.art[id==="fox"?"fox":"shell"].sprite:d.art[kind].sprite;
      ctx.drawImage(art,left,y-side/2,side,side);
      text(ctx,"×"+lane[kind],left+span*.735,y,35,id?"#93ffe1":kind==="lion"?"#ffc281":ivory,"center",false,span*.49);
    }
  }
}

function showPad(ctx,sheet,atlas,f,i,hot) {
  const {x,y} = sites[i];
  const id = f.layout[i];
  const selected = f.selected===i;
  const moving = f.selected!==null;
  const available = f.tool && fits(f.tool,i) && (moving || defenses[f.tool].cost<=f.left);
  const color = id ? defenses[id].color : available ? defenses[f.tool].color : "#ad9478";
  ctx.save();
  if (id) {
    const upgrade=f.upgrades[i];
    const tone=upgrade ? runes[upgrade.path].color : color;
    disc(ctx,x,y,84,"#100b1cc7",selected?ivory:tone,selected?7:3);
    if (selected) disc(ctx,x,y,93,null,tone,3);
    const size=id==="tower"?166:150;
    if (upgrade) {
      runeSprite(ctx,atlas,upgrade.path,x,y,size);
      disc(ctx,x-56,y+54,29,"#140d20",tone,3);
      text(ctx,upgrade.level===1?"I":"II",x-56,y+55,35,tone,"center",true);
      if (f.spark?.site===i) {
        const age=(performance.now()-f.spark.started)/620;
        if (age>=0 && age<1) {
          ctx.save();
          ctx.globalAlpha=1-age;
          disc(ctx,x,y,85+age*58,tone+"21",tone,6);
          for(let n=0;n<8;n++){
            const a=n*Math.PI/4;
            gem(ctx,x+Math.cos(a)*(84+age*75),y+Math.sin(a)*(84+age*75),12,tone);
          }
          ctx.restore();
        }
      }
    } else sprite(ctx,sheet,id,x,y,size);
    if (f.runesLeft && upgrade?.level!==2 && f.selected===null) {
      disc(ctx,x+59,y-56,27,"#421c51","#ffbffe",2);
      gem(ctx,x+59,y-56,21);
    }
  } else {
    if (available) disc(ctx,x,y,85,color+"19",color+"6e",3);
    disc(ctx,x,y,70,available ? "#10152adc" : "#18112694",hot?ivory:color,available?5:3);
    if (available) {
      ctx.strokeStyle=hot?ivory:color;ctx.lineWidth=11;ctx.lineCap="round";
      ctx.beginPath();ctx.moveTo(x-24,y);ctx.lineTo(x+24,y);ctx.moveTo(x,y-24);ctx.lineTo(x,y+24);ctx.stroke();
    } else {
      ctx.globalAlpha=.50;
      sprite(ctx,sheet,sites[i].lanes?"tower":"wall",x,y,86);
    }
  }
  ctx.restore();
}

function hint(f) {
  if (f.note) return f.note;
  if (f.selected!==null) {
    const current=f.upgrades[f.selected];
    if (current && current.level===1 && f.runesLeft) return "Tap "+runes[current.path].name+" for tier II or switch paths for free.";
    if (current) return runes[current.path].name+(current.level===2 ? " II" : " I")+"   ·   Swap paths for free or reclaim your runes.";
    return defenses[f.tool].name+"   ·   Choose an upgrade or tap another spot to move.";
  }
  if (f.links.length) return f.links.map(l=>l.name).join("   +   ")+"   ·   Active across the arena";
  if (f.runeBudget>=2 && !f.layout.some(Boolean)) return "Tap Combos to build a linked pair, or place defenses yourself.";
  if (f.runesLeft && f.layout.some(Boolean)) return "Tap a defense to upgrade it. Each tier costs one rune.";
  if (!f.tool) return "Ready to defend. Tap a defense to move or change it.";
  const name = {tower:"a tower",wall:"a barricade",trap:"a rune trap"}[f.tool];
  return "Tap a glowing + to build "+name+". Tap a defense to upgrade it.";
}

export function drawPlan(game,paintHeart) {
  const {context:ctx,defense:d,input} = game;
  const f = d.fort;
  const sheet = game.menu.defense.assets[2];
  ctx.fillStyle="#10092043";ctx.fillRect(0,0,1920,1080);
  const hover = game.ui.mobile ? -1 : pads.findIndex(p=>input.isMouseOver(p));
  const focus = hover>=0 && (f.layout[hover] || (f.tool && fits(f.tool,hover))) ? hover : f.preview;
  if (focus!==null) {
    const id=f.layout[focus] || f.tool;
    const path=f.upgrades[focus]?.path;
    const data=path ? runes[path] : defenses[id];
    const range=baseRange(id,path);
    if (range) {
      ctx.save();
      ctx.setLineDash([14,12]);
      const p = sites[focus];
      disc(ctx,p.x,p.y,range*game.camera.zoom,data.color+"18",data.color+"b8",4);
      ctx.restore();
    }
  }
  paintHeart(ctx,game);
  for (let i=0;i<sites.length;i++) showPad(ctx,sheet,game.menu.defense.assets[3],f,i,i===hover);
  showForecast(ctx,d);
  drawLinkButton(ctx,game);
  if (d.endless || d.invasion) {
    frame(ctx,rect(1542,177,339,122),"#1e1027ef","#ac734d",17);
    text(ctx,d.invasion?"Invasion":d.assault.name,1711,218,41,d.invasion?mint:gold,"center",true,310);
    text(ctx,d.invasion?"Thornking":d.raiders+" raiders",1711,266,32,ivory);
  }

  ctx.fillStyle="#100d1cf7";ctx.fillRect(0,0,1920,131);
  ctx.fillStyle="#a27547";ctx.fillRect(0,130,1920,3);
  text(ctx,d.endless?"Siege "+(d.wave+1):"Wave "+(d.wave+1)+" / 3",46,64,52,gold,"left",true,300);
  sprite(ctx,sheet,"supply",407,65,90);
  text(ctx,f.left+" / "+f.budget+" supplies",464,65,39,f.left?ivory:mint,"left",false,286);
  frame(ctx,runeButton,f.runesLeft?"#351931":"#1c1426",f.runesLeft?"#ed98de":"#735571",20);
  gem(ctx,826,64,34);
  text(ctx,f.runesLeft+(f.runesLeft===1?" rune":" runes"),876,65,39,"#ffcff8","left",false,192);
  if (f.history.length) button(ctx,input,undo,"Undo",false,39);
  else {
    frame(ctx,undo,"#181420","#50404a");
    text(ctx,"Undo",undo.x+undo.width/2,64,39,"#aa99a8","center",true);
  }
  if (f.selected!==null) button(ctx,input,auto,"Refund  +"+defenses[f.tool].cost,true,38);
  else if (f.canBuild()) button(ctx,input,auto,"Auto build",false,39);
  else if (f.runesLeft) button(ctx,input,auto,"Upgrade",true,39);
  else text(ctx,"Ready",1556,65,39,mint,"center",true);
  game.ui.drawPauseButton();

  ctx.fillStyle="#0e0a18f5";ctx.fillRect(0,846,1920,234);
  ctx.fillStyle="#93623c";ctx.fillRect(0,846,1920,2);
  text(ctx,hint(f),960,874,33,f.note?"#ffc490":ivory,"center",false,1790);
  if (f.showLinks) return drawLinks(ctx,game);
  if (f.selected!==null) return drawRuneCards(ctx,game);
  for (const {box,type} of palette) {
    const {name,color,detail,cost} = defenses[type];
    const selected = f.tool===type;
    const x = box.x,y = box.y;
    const hot = !game.ui.mobile && input.isMouseOver(box);
    frame(ctx,box,selected ? color+"33" : "#201927",selected ? color : hot ? ivory : "#765542",20);
    if (selected) frame(ctx,rect(x+6,y+6,box.width-12,box.height-12),"transparent",color,16);
    sprite(ctx,sheet,type,x+70,y+78,113);
    text(ctx,name,x+141,y+52,40,selected?color:ivory,"left",true,218);
    text(ctx,detail,x+141,y+110,31,"#e9d2be","left",false,287);
    disc(ctx,x+392,y+52,31,"#180e1c",gold,2);
    text(ctx,cost,x+392,y+52,34,gold);
  }
  button(ctx,input,start,"Start wave "+(d.wave+1)+"   ›",true,46);
}

function arc(ctx,from,to,tone,lightning) {
  const dx=to.x-from.x,dy=to.y-from.y;
  ctx.beginPath();ctx.moveTo(from.x,from.y);
  if (lightning) {
    ctx.lineTo(from.x+dx*.42+dy*.07,from.y+dy*.42-dx*.07);
    ctx.lineTo(from.x+dx*.52-dy*.07,from.y+dy*.52+dx*.07);
  }
  ctx.lineTo(to.x,to.y);
  ctx.strokeStyle=tone+"ab";ctx.lineWidth=12;ctx.stroke();
  ctx.strokeStyle="#fff7e5";ctx.lineWidth=4;ctx.stroke();
  disc(ctx,to.x,to.y,18,tone+"ad");
}

function towerShot(ctx,camera,p,tone) {
  ctx.globalAlpha*=p.flash/.21;
  const start={x:p.site.x,y:p.site.y-76};
  let from=start;
  for (const point of p.targets) {
    const to=camera.worldToScreen(point);
    arc(ctx,from,to,tone,p.path==="chain");
    from=p.path==="chain" ? to : camera.worldToScreen(p.targets[0]);
  }
  if (p.path==="frost" && p.level===2) {
    const r=frostRange*camera.zoom*(1-p.flash/.21);
    disc(ctx,from.x,from.y,r,tone+"33",tone,5);
  }
}

function spellField(ctx,p,time,r,tone) {
  const {x,y}=p.site;
  ctx.save();
  if (p.fireTicks) {
    disc(ctx,x,y,r,"#ff4a1221","#ff894479");
    for (let j=0;j<12;j++) {
      const a=j*Math.PI/6;
      const v=r*(.63+.27*Math.cos(j*49));
      const u=x+Math.cos(a)*v,w=y+Math.sin(a)*v;
      const h=17+Math.sin(time*10+j*4)*10;
      ctx.fillStyle=j%3 ? "#ff9044c9" : "#ffd575db";
      ctx.beginPath();ctx.moveTo(u-6,w);ctx.lineTo(u+4,w-h);ctx.lineTo(u+6,w);ctx.fill();
    }
  }
  if (p.path==="gravity" && p.echo>0) {
    ctx.lineWidth=7;ctx.strokeStyle="#d395ffac";
    for (let j=0;j<3;j++) {
      const a=j*2.094-time*6;
      ctx.beginPath();ctx.arc(x,y,r*(.26+.7*p.echo),a,a+1.5);ctx.stroke();
    }
  }
  if (p.flash) {
    ctx.globalAlpha*=p.flash*2;
    const t=p.flash*2;
    const radius=p.path==="gravity" && p.echo>0 ? r*t : r*(1-t*t);
    disc(ctx,x,y,radius,tone+"38",tone,7);
  }
  ctx.restore();
}

export function drawFortifications(ctx,game) {
  const [,,sheet,atlas]=game.menu.defense.assets;
  const player=game.camera.worldToScreen(game.player.position);
  for (const p of game.defense.fort.active) {
    if (!p) continue;
    const {x,y}=p.site;
    const color=p.path ? runes[p.path].color : defenses[p.type].color;
    if (p.burst) {
      const t=p.burst/.45;
      ctx.save();
      ctx.globalAlpha=t;
      disc(ctx,x,y,wallRange*game.camera.zoom*(1-t*t),color+"35",color,9);
      ctx.restore();
    }
    if (!p.hp) continue;
    ctx.save();
    if (Math.abs(player.x-x)<102 && Math.abs(player.y-y)<128) ctx.globalAlpha=.42;
    const tower=p.type==="tower", trap=p.type==="trap";
    const size=(tower ? 160 : 156)+(p.level===2 ? 14 : 0);
    const cy=y-(tower ? 23 : trap ? 0 : 10);
    if (tower) {
      ctx.fillStyle="#110a1c88";ctx.beginPath();ctx.ellipse(x,y+48,62,16,0,0,Math.PI*2);ctx.fill();
    }
    ctx.save();
    if (trap && p.cooldown) ctx.globalAlpha*=.59;
    if (p.level===2) disc(ctx,x,y,70,color+"1f",color+"6e",3);
    if (p.path) runeSprite(ctx,atlas,p.path,x,cy,size);
    else sprite(ctx,sheet,p.type,x,cy,size);
    ctx.restore();
    if (tower) {
      if (p.flash) towerShot(ctx,game.camera,p,color);
    } else if (trap) {
      if (p.cooldown) {
        ctx.beginPath();ctx.arc(x,y,57,-Math.PI/2,(1.5-p.cooldown/2)*Math.PI);
        ctx.strokeStyle=color;ctx.lineWidth=5;ctx.stroke();
      }
      spellField(ctx,p,game.survivalTime,p.range*game.camera.zoom,color);
    } else {
      if (p.shield) {
        disc(ctx,x,y-6,89,"#93ffef1c",color,5);
        for(let j=0;j<p.shield;j++) gem(ctx,x-17+j*34,y-89,18,color);
      }
      for(let j=0;j<3;j++){
        ctx.fillStyle="#130d1c";ctx.fillRect(x-60+j*40,y+43,40,16);
        ctx.fillStyle=j<p.hp ? (p.flash ? ivory : color) : "#52323c";
        ctx.fillRect(x-57+j*40,y+46,34,10);
      }
    }
    ctx.restore();
  }
}
