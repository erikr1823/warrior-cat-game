import { huntPortrait } from "./WildHunt.js";
import { drawCombos } from "./ComboView.js";
import { drawPlan, drawFortifications } from "./BuildView.js";
import { frame, rect, text } from "./DenHall.js";
import { button } from "./MenuPanels.js";

const mint = "#91ffeb", gold = "#ffd58d", cream = "#fff3de", red = "#ff826a";
const pulse = rect(862,976,251,80);
const primary = rect(979,665,400,109), town = rect(541,665,400,109);
const retire=rect(1265,875,408,122), rankBox=rect(691,798,538,116);
const options = [
  {id:"repair", name:"Field repairs", lines:["+45 HP  ·  +15 max","+35 hero HP"],icon:"heart",color:mint},
  {id:"tower", name:"Heart bolt", lines:["Auto-fire at raiders","+19 damage per bolt"],icon:"shell",color:gold},
  {id:"resonance", name:"Echo pulse", lines:["Wider, stronger Pulse","1.75s less cooldown"],icon:"fox",color:"#d5b2ff"},
].map((o,i)=>({...o,box:rect(252+480*i,363,456,466)}));

export function defenseAction(game) {
  const input = game.input;
  if (game.state==="playing") {
    if ((!game.ui.mobile && input.consumeUiClick(pulse)) || input.wasKeyJustPressed("KeyQ")) return "pulse";
  } else if (game.state==="defenseChoice") {
    if (game.defense.endless && (input.consumeUiClick(retire) || input.wasKeyJustPressed("KeyB"))) return "retire";
    for (const [i,o] of options.entries()) {
      if (input.consumeUiClick(o.box) || input.wasKeyJustPressed("Digit"+(i+1))) return o.id;
    }
  } else {
    const paused = game.state==="paused";
    if (game.defense.endless) {
      if (!paused && (input.consumeUiClick(rankBox) || input.wasKeyJustPressed("KeyL"))) return "board";
      if (paused && game.killCount && input.consumeUiClick(town)) return "retire";
    }
    if (input.consumeUiClick(town)) return "town";
    if (input.wasPauseJustPressed()) return paused ? "resume" : "town";
    if (input.consumeUiClick(primary) || input.wasActionJustPressed()) return paused ? "resume" : "retry";
  }
}

function ring(ctx,x,y,r,color,width=5,portion=1) {
  ctx.beginPath();ctx.arc(x,y,r,-Math.PI/2,(2*portion-.5)*Math.PI);
  ctx.strokeStyle = color;ctx.lineWidth = width;ctx.stroke();
}

function paintGates(ctx,game) {
  const d = game.defense;
  const pack = d.packs[d.next];
  if (!pack || d.timer>1.85) return;
  for (const [index,{gate,kind}] of pack.entries()) {
    if (pack.findIndex(a=>a.gate===gate)!==index) continue;
    const {x,y:entry} = d.gates[gate];
    // Keep the southern countdown above the skill row and boss meter.
    const y = Math.min(910,entry);
    const boss = kind==="lion";
    const hunt=pack.find(a=>a.gate===gate && a.hunt)?.hunt;
    const color = boss ? "#ff4731" : hunt ? "#90ffdb" : kind==="shell" ? "#ffab45" : "#eb9fff";
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(gate*Math.PI/2);
    ctx.lineJoin = "round";
    for (let n=0;n<3;n++) {
      const v = 51+n*39;
      ctx.globalAlpha = .58+.37*Math.cos(9*d.timer+n*1.6);
      ctx.beginPath();ctx.moveTo(-32,v);ctx.lineTo(0,v+16);ctx.lineTo(32,v);
      ctx.lineWidth = 10;ctx.strokeStyle = "#230d24";ctx.stroke();
      ctx.lineWidth = 6;ctx.strokeStyle = color;ctx.stroke();
    }
    ctx.restore();
    const r = 42;
    ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle="#110b1eee";ctx.fill();
    ring(ctx,x,y,r,"#603e41");
    ring(ctx,x,y,r,color,7,1-d.timer/1.86);
    ctx.drawImage((!boss && hunt ? huntPortrait(hunt) : null)??d.art[kind].sprite,x-38,y-38,76,76);
    if (pack.some((a,i)=>i!==index && a.gate===gate)) text(ctx,"×2",x+50,y-27,34,cream);
  }
}

function paintHeart(ctx,game) {
  const d = game.defense;
  const bob = Math.sin(game.survivalTime*3);
  const tint = d.hurt>0 ? "#ff664d" : mint;
  if (d.pulseTime>0) {
    ctx.save();
    ctx.globalAlpha = d.pulseTime/.46;
    ring(ctx,960,540,d.radius*game.camera.zoom*(1-(d.pulseTime/.46)**3),mint,15);
    ctx.restore();
  }
  if (d.pulseCooldown<=0 && game.state==="playing") {
    ctx.save();
    ctx.setLineDash([15,21]);
    ring(ctx,960,540,d.radius*game.camera.zoom,"#8ffff379",4);
    ctx.restore();
  }
  ring(ctx,960,540,83+bob*3,tint+"85",6);
  ctx.drawImage(d.art.heart.sprite,863,392+4*bob,194,194);
  if (d.boltTime>0) {
    const p = game.camera.worldToScreen(d.bolt);
    const dx=p.x-960,dy=p.y-474;
    ctx.beginPath();ctx.moveTo(960,474);ctx.lineTo(960+dx*.44+dy*.06,474+dy*.44-dx*.06);
    ctx.lineTo(960+dx*.52-dy*.06,474+dy*.52+dx*.06);ctx.lineTo(p.x,p.y);
    ctx.strokeStyle="#66edff88";ctx.lineWidth=15;ctx.stroke();
    ctx.strokeStyle="#fff9c6";ctx.lineWidth=5;ctx.stroke();
  }
}

function bar(ctx,x,y,w,label,value,maximum,color) {
  frame(ctx,rect(x,y,w,93),"#110d20ed","#926442",16);
  text(ctx,label,x+25,y+34,35,cream,"left",true,w*.58);
  text(ctx,Math.ceil(value)+" / "+maximum,x+w-22,y+34,30,color,"right",false,w*.39);
  ctx.fillStyle="#463341";ctx.fillRect(x+24,y+64,w-48,13);
  ctx.fillStyle=color;ctx.fillRect(x+24,y+64,(w-48)*Math.max(0,value)/maximum,13);
}

function drawHud(game) {
  const {context:ctx,player,ui,input,defense:d} = game;
  bar(ctx,34,22,439,d.heroName,player.health,player.maxHealth,"#ffa48c");
  bar(ctx,638,22,644,"Heartstone",d.hp,d.max,d.hurt || d.hp<=30 ? red : mint);
  frame(ctx,rect(1376,22,388,93),"#140e20ed","#956c47",16);
  text(ctx,d.endless?(game.nightmare?"Nightmare ":"Siege ")+(d.wave+1)+"   ·   "+game.killCount+" KO":(game.nightmare ? "Nightmare" : "Wave")+"   "+(d.wave+1)+" / 3",1570,68,39,game.nightmare?red:gold,"center",true,348);
  ui.drawPauseButton();
  if (d.boss && !d.boss.isDead) {
    bar(ctx,ui.mobile ? 532 : 300,967,ui.mobile ? 618 : 536,d.boss.health<=d.boss.maxHealth/2 ? "Ashmane  ·  Fury" : "Ashmane",d.boss.health,d.boss.maxHealth,red);
  }
  if (d.newWave>0) {
    ctx.save();
    ctx.globalAlpha = Math.min(1,d.newWave*2);
    frame(ctx,rect(600,217,720,80),"#150c20db","#9a684e");
    text(ctx,d.invasion?"Invasion   ·   Defeat Thornking to recharge":d.assault?.hint ?? ["Use Pulse inside the ring","Dodge the flame circles","Ashmane approaches"][d.wave],960,258,37,gold,"center",true,673);
    ctx.restore();
  }
  ui.pulseTime = d.pulseCooldown;
  ui.dash = player.getDashCooldownProgress();
  ui.skillName = player.characterId==="odin" ? "Iron Oath" : "Starfall";
  ui.skillTime = game.weaponSystem.hero.remaining;
  if (ui.mobile) {
    // Let the hero remain visible when crossing behind a thumb.
    const p = game.camera.worldToScreen(player.position);
    ctx.save();
    if ((p.x<404 || p.x>1160) && p.y>722) ctx.globalAlpha = .56;
    input.touch.draw(ctx,ui);
    ctx.restore();
  } else {
    button(ctx,input,pulse,"Q   Pulse"+(d.pulseCooldown ? "  "+d.pulseCooldown.toFixed(1) : ""),!d.pulseCooldown);
    const skill = ui.skillButton;
    button(ctx,input,skill,"E   "+(ui.skillTime ? ui.skillTime.toFixed(1)+"s" : ui.skillName),!ui.skillTime);
    frame(ctx,rect(1383,976,245,80),"#180f23d9","#735439");
    text(ctx,"Shift   Dash",1505,1015,29,ui.dash>=1 ? mint : "#ae9d98","center",true);
    ui.drawAudioControls(game.feedback.isMuted(),game.feedback.getVolume());
  }
}

function defenseReport(ctx,stats,y) {
  const cells = [
    [stats.kills,stats.kills===1?"defense kill":"defense kills",gold],
    [stats.blocks,stats.blocks===1?"hit blocked":"hits blocked",mint],
    [stats.caught,stats.caught===1?"trap hit":"trap hits","#e4acff"],
    [stats.combos,stats.combos===1?"combo":"combos","#9bdbff"],
  ];
  for (const [i,[count,label,tone]] of cells.entries()) {
    const x=960+(i-1.5)*261;
    text(ctx,count+" "+label,x,y,33,tone,"center",false,241);
    if (i<3) {ctx.fillStyle="#745141";ctx.fillRect(x+131,y-13,2,26);}
  }
}

function drawOverlay(game) {
  const {context:ctx,defense:d,input,player} = game;
  if (game.menu.siegeBoard.visible) return game.menu.siegeBoard.draw(ctx,input,game);
  const choice = game.state==="defenseChoice", paused = game.state==="paused";
  const held = d.result==="held";
  const planning = paused && game.pauseReturnTo==="defenseBuild";
  ctx.fillStyle="#090715b9";ctx.fillRect(0,0,1920,1080);
  if (choice) {
    text(ctx,d.breached ? "Wave "+(d.wave+1)+" held" : "Perfect wave  ·  "+(d.wave+1)+(d.endless?"":" / 3"),960,123,73,gold,"center",true);
    frame(ctx,rect(418,177,1084,78),"#130e1eee","#765339",23);
    defenseReport(ctx,d.fort.stats,216);
    text(ctx,d.endless?"Next up   ·   "+["Stampede","Emberfall","Ashmane"][d.cleared%3]+"     /     Choose a reward":"Choose a defense for "+(d.wave===1 ? "Ashmane’s assault" : "the next wave"),960,304,38,cream);
    for (const [i,o] of options.entries()) {
      const hot = input.isMouseOver(o.box);
      const x = o.box.x+o.box.width/2;
      frame(ctx,o.box,hot?"#352034":"#161221f7",hot?cream:o.color,26);
      if (!game.ui.mobile) text(ctx,String(i+1),x-174,416,34,o.color);
      ctx.drawImage(d.art[o.icon].sprite,x-100,386,200,200);
      text(ctx,o.name,x,627,47,o.color,"center",true,410);
      const lines=i===2 && d.resonance>=3 ? ["+20 pulse damage","3.5s cooldown"] :
        i===2 && d.resonance===2 ? ["Wider, stronger Pulse","1s less cooldown"] :
        i===0 && d.max>205 ? ["+45 HP  ·  220 cap","+35 hero HP"] : o.lines;
      text(ctx,lines[0],x,710,34,cream,"center",false,420);
      text(ctx,lines[1],x,759,34,cream,"center",false,420);
    }
    text(ctx,"Heartstone  "+d.hp+"/"+d.max+"      ·      "+d.heroName+"  "+Math.ceil(player.health)+"/"+player.maxHealth,d.endless?738:960,923,38,mint);
    if (d.endless) {
      button(ctx,input,retire,"End siege",false,41);
      text(ctx,d.practice?"Practice run":d.unsaved?"Session only":d.rank?"Local rank  #"+d.rank+"     ·     "+game.killCount+" kills":game.killCount+" kills",738,994,33,gold);
    }
    return;
  }
  const title = planning ? "Build paused" : paused ? "Watch paused" : d.result==="retired" ? "Watch complete" : d.perfect ? "Perfect defense" : held ? "Kingdom defended" : d.result==="broken" ? "Heartstone shattered" : "Your hero fell";
  const ranked = d.endless && !paused;
  frame(ctx,rect(390,194,1140,ranked?758:686),"#151122f7","#d5a566",32);
  text(ctx,(game.nightmare?"NIGHTMARE":"NORMAL")+(d.endless?"    /    ENDLESS SIEGE    /    "+d.cleared+" CLEARED":"    /    WAVE "+(d.wave+1)+" OF 3"),960,266,30,gold);
  text(ctx,title,960,353,77,d.perfect?gold:held||paused?cream:red,"center",true,1020);
  const progress = planning ? d.fort.left+" supplies left" : game.killCount+" defeated";
  text(ctx,progress+"     ·     Heartstone "+d.hp+"/"+d.max,960,449,39,mint);
  defenseReport(ctx,d.fort.total,523);
  const detail = ranked ? (d.practice?"Practice run   ·   Unranked":d.unsaved?"Session only   ·   Storage unavailable":d.rank?"Local rank   #"+d.rank+"    ·    "+d.cleared+(d.cleared===1?" wave cleared":" waves cleared"):!game.killCount?"Defeat a raider to enter the rankings":"Outside the local top five") :
    paused && d.endless && game.killCount ? "End the siege to see your final rank." : paused ? "Leaving ends this defense." : !held ? "Your town’s restorations are safe." :
    d.unsaved ? "Storage unavailable   ·   Session only" : d.practice ? "Practice round   ·   No record saved" : d.newCrown ? "Gold crowns earned for your town banners" : d.first ?
    (game.nightmare?"Crimson":"Jade")+" banners earned in Town Square" :
    "Best integrity   "+game.saveData.defense[game.nightmare?"nightmare":"normal"].best+"%";
  text(ctx,detail,960,601,35,gold);
  if (ranked) button(ctx,input,rankBox,"Siege leaderboard    ›",false,38);
  button(ctx,input,town,paused && d.endless && game.killCount ? "End siege" : "Town Square",false,36);
  button(ctx,input,primary,paused ? "Resume" : "Defend again",true,36);
  if (paused) game.ui.drawAudioControls(game.feedback.isMuted(),game.feedback.getVolume());
}

export function drawDefense(game) {
  const {renderer:r,camera,weaponSystem,hazardSystem,feedback} = game;
  const ctx = game.surface.context;
  r.context = ctx;
  ctx.drawImage(game.menu.defense.assets[0],0,0,1920,1080);
  if (game.state==="defenseBuild" || (game.state==="paused" && game.pauseReturnTo==="defenseBuild")) {
    r.context = game.context;
    game.context.save();
    game.context.imageSmoothingEnabled = true;
    drawPlan(game,paintHeart);
    if (game.state==="paused") drawOverlay(game);
    game.context.restore();
    return;
  }
  r.setShake(game.screenShake);
  paintGates(ctx,game);
  paintHeart(ctx,game);
  game.wilds.drawBells(ctx,game);
  drawFortifications(ctx,game);
  r.drawHazards(hazardSystem.hazards,camera);
  for (const h of hazardSystem.hazards) {
    if (h.exploded || h.kind!=="circle") continue;
    const p = camera.worldToScreen(h);
    ring(ctx,p.x,p.y,h.radius*camera.zoom,h.color??"#ff663b",7,1-h.warnTime/h.warnMax);
  }
  weaponSystem.hero.draw(ctx,camera);
  r.drawWeaponEffects(weaponSystem,game.player,camera);
  r.drawProjectiles(game.projectiles,camera);
  r.drawEnemies(game.enemies,camera);
  game.wilds.drawThreats(ctx,game);
  r.drawEnemyProjectiles(hazardSystem.projectiles,camera);
  for (const e of game.enemies) {
    if (e.isDead || (!e.windup && !e.wallTime && !e.snared && !e.chill && !e.burnTicks)) continue;
    const p = camera.worldToScreen(e.position);
    if (e.chill) ring(ctx,p.x,p.y,e.renderSize*.46,"#7fe6ff",6,e.chill/1.8);
    if (e.burnTicks) ring(ctx,p.x,p.y,e.renderSize*.41,"#ff803a",7,e.burnTicks/3);
    else if (e.snared) ring(ctx,p.x,p.y,e.renderSize*.42,"#e79bff",5,e.snared/1.65);
    if (e.wallTime) ring(ctx,p.x,p.y,e.renderSize*.48,gold,6,e.wallTime/1.05);
    if (e.windup) ring(ctx,p.x,p.y,e.renderSize*.48,"#ff593f",8,e.windup/e.interval);
  }
  drawCombos(ctx,game);
  r.drawPlayer(game.player,camera);
  r.drawParticles(feedback.particles,camera);
  feedback.finishes.draw(ctx,camera);
  r.drawFloatingLabels(game.floatingLabels,camera);
  r.drawDamageNumbers(game.damageNumbers,camera);
  r.resetTransform();
  r.context = game.context;
  game.context.save();
  game.context.imageSmoothingEnabled = true;
  if (game.state==="playing") drawHud(game);
  else drawOverlay(game);
  game.context.restore();
}
