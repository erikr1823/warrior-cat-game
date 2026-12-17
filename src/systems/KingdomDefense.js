import { huntAttack,promote,promoteEnemy,interrupt } from "./WildHunt.js";
import { trigger } from "./DefenseCombos.js";
import { assault, checkpoint, siegeKey } from "./EndlessSiege.js";
import { Fortifications } from "./Fortifications.js";
import { updateBuild } from "./BuildView.js";
import { Enemy } from "../entities/Enemy.js";
import { damageEnemy } from "./EnemyDamage.js";
import { defenseAction } from "./DefenseView.js";

// Gates run clockwise from north. Each group arrives together, after a visible warning.
// Lower case is a swift fox, upper case an armored shell. The lion leads the final push.
const gates = [{x:960,y:183},{x:1810,y:520},{x:960,y:958},{x:110,y:520}];
const waves = [
  ["we","ns","Wne","esw","Nws"],
  ["Esw","nse","Wen","SNe","wse","nWE","Snew"],
  ["Nwe","eSw","nwEs","Lwe","nes","Ws","esN","Swn","new"],
];
const actors = {
  fox:   {name:"Duskfox", hp:34, speed:174, radius:32, size:105, strike:6, contact:7},
  shell: {name:"Cinderback", hp:106, speed:101, radius:46, size:134, strike:12, contact:11},
  lion:  {name:"Ashmane", hp:530, speed:73, radius:72, size:222, strike:18, contact:16},
};
const center = {x:0,y:0};
const distance = p => Math.hypot(p.x,p.y);
function clamp(p,x,y) {
  p.x = Math.min(x,Math.max(-x,p.x));
  p.y = Math.min(y,Math.max(-y,p.y));
}

// Place the second ember across the hero's path, leaving the other side open.
function emberfall(game,side) {
  const {x,y}=game.player.position;
  const damage=game.nightmare ? 17 : 10;
  if (Math.abs(x+side*278)>960) side*=-1;
  game.hazardSystem.spawnExplosion(x,y,{radius:123,warnTime:1.28,damage,color:"#ff6941"});
  game.hazardSystem.spawnExplosion(x+side*278,y,{radius:114,warnTime:1.69,damage,color:"#ffa241"});
}

// Three delayed embers, staggered from the middle to the wings.
function fan(game) {
  const {x,y}=game.player.position;
  for (const n of [0,-1,1]) {
    const px=x+n*363;
    if (Math.abs(px)>1000) continue;
    game.hazardSystem.spawnExplosion(px,y+(y>0?-1:1)*Math.abs(n)*97,{
      radius:108, warnTime:n?1.6:1.23,damage:game.nightmare?22:14,color:"#ff754f",
    });
  }
}

function advance(enemy,dt,player,game) {
  const siege = game.defense;
  if (enemy.frozen>0) {
    enemy.frozen-=dt;enemy.velocity.x=enemy.velocity.y=0;return true;
  }
  const d = distance(enemy.position);
  const closing = d > 76 + enemy.radius;
  enemy.snared = Math.max(0,enemy.snared-dt);
  enemy.chill = Math.max(0,enemy.chill-dt);
  const slow = enemy.snared || enemy.chill ? (enemy.isBoss ? .79 : .42) : 1;
  const speed = closing ? enemy.speed*slow/d : 0;
  enemy.velocity.x = -enemy.position.x*speed;
  enemy.velocity.y = -enemy.position.y*speed;
  if (enemy.isBoss) {
    // Keep sustained auto-fire from pinning Ashmane behind the north HUD.
    const drag = Math.pow(.5,dt*60);
    enemy.knockbackVelocity.x *= drag;
    enemy.knockbackVelocity.y *= drag;
    enemy.flare -= dt;
    if (enemy.flare <= 0) {
      const enraged = enemy.health <= enemy.maxHealth/2;
      enemy.flare = enraged ? 2 : 3.2;
      if (enraged && enemy.fanNext) fan(game);
      else game.hazardSystem.spawnExplosion(player.position.x,player.position.y,{
        warnTime:1.15, radius:enraged ? 162 : 118, damage:game.nightmare ? 22 : 14, color:"#ff6941",
      });
      enemy.fanNext = !enemy.fanNext;
    }
  }
  if (siege.fort.block(enemy,dt,game)) {interrupt(enemy);return true;}
  if (enemy.hunt && !enemy.pullTime && closing) huntAttack(enemy,dt,game);
  enemy.wallTime = 0;
  if (enemy.pullTime>0) {
    enemy.pullTime = Math.max(0,enemy.pullTime-dt);
    const force = enemy.isBoss ? 1.1 : 4.1;
    enemy.velocity.x = (enemy.gravityWell.x-enemy.position.x)*force;
    enemy.velocity.y = (enemy.gravityWell.y-enemy.position.y)*force;
    enemy.windup = 0;
  } else if (closing && d > 94+enemy.radius) {
    // Landing a push before the strike breaks the windup.
    enemy.windup = 0;
  } else if ((enemy.windup += dt) >= enemy.interval) {
    enemy.windup = 0;
    siege.breached = siege.everBreached = true;
    siege.hp = Math.max(0,siege.hp-enemy.strike);
    siege.hurt = .48;
    game.feedback.spawnBurst(0,0,"#ff6d56",12);
    game.feedback.audio.play("playerDamage");
    game.startScreenShake(5,.16);
  }
  return true;
}

export class KingdomDefense {
  constructor(game,endless=false) {
    this.endless=endless;
    this.cleared=0;
    if (endless) this.previous=game.saveData.siege[siegeKey(game.nightmare)];
    this.previousZoom = game.camera.zoom;
    game.camera.zoom = .8;
    game.camera.snapTo(center);
    this.gates = gates;
    this.art = game.menu.defense.art;
    this.heroName = game.menu.defense.heroName(game);
    this.max = this.hp = 100+game.saveData.kingdom.restored.length*2;
    this.wave = 0;
    this.everBreached = false;
    this.fort = new Fortifications();
    this.towers = this.resonance = 0;
    this.lock = 0;
    // The closer-range starters have much less time on target across four gates.
    const starter = game.saveData.startingWeapon;
    const extra = {holyPulse:3,orbitingBlade:3,lightningMark:2}[starter] ?? 0;
    for (let i=0;i<extra;i++) game.weaponSystem.levelUpWeapon(starter);
    game.input.touch.setDefense(true);
    this.planWave(game);
  }

  planWave(game) {
    this.assault = this.endless ? assault(this.wave,game.nightmare) : null;
    this.packs = this.assault?.packs ?? waves[this.wave].map((pack,i) => {
      // Fill an empty gate first. For a double breach, separate the two silhouettes.
      const occupied = pack.toLowerCase().replace("l","n");
      const extra = Array.from("eswn").find(g=>!occupied.includes(g)) ?? "eswn"[i%4];
      const group = game.nightmare ? pack+extra : pack;
      return Array.from(group,(code,j) => ({
        gate:code==="L" ? 0 : "nesw".indexOf(code.toLowerCase()),
        kind:code==="L" ? "lion" : code===code.toUpperCase() ? "shell" : "fox",
        offset:game.nightmare && occupied.includes(extra) && code.toLowerCase()===extra ?
          (j===pack.length ? 79 : -79) : ((i*53+j*37)%3-1)*54,
      }));
    });
    promote(this,game.nightmare);
    this.raiders=this.packs.reduce((n,p)=>n+p.length,0);
    this.next = 0;
    this.newWave = 2;
    this.timer = 2.6;
    this.hurt = this.pulseTime = this.pulseCooldown = this.boltTime = this.towerTimer = 0;
    this.boss = null;
    game.hazardSystem.reset();
    for (const shot of game.projectiles) game.projectilePool.release(shot);
    game.projectiles.length = 0;
    game.weaponSystem.levelUpWeapon(game.saveData.startingWeapon);
    game.weaponSystem.hero.remaining = 0;
    const p = game.player;
    p.position.x = 0;p.position.y = 176;
    p.dashCooldown = p.dashDuration = 0;
    this.breached = false;
    this.fort.prepare(this.wave,this.packs,this.endless);
    game.input.clearClick();
    game.state = "defenseBuild";
  }

  launch(game) {
    this.fort.deploy(game.camera);
    game.wilds.deploy(game,this);
    // Keep the hero clear of a device built across the southern approach.
    if (this.fort.active[2]) game.player.position.x = -175;
    game.input.clearClick();
    game.feedback.audio.play("chestOpen");
    game.state = "playing";
  }

  spawn(game,{gate,kind,offset,hunt}) {
    const pos = game.camera.screenToWorld(gates[gate]);
    if (kind!=="lion") {
      if (gate%2) pos.y += offset;
      else pos.x += offset;
    }
    const boss = kind==="lion";
    if (boss) pos.y = -332;
    const spec = actors[kind];
    const enemy = new Enemy(pos.x,pos.y,"slime",{isBoss:boss});
    const hp = Math.round(spec.hp*(this.assault?.hp ?? (game.nightmare ? 1.28+this.wave*.035 : 1+this.wave*.115)));
    const speed = this.assault?.speed ?? ((game.nightmare ? 1.15 : 1)*(1.025+this.wave*.015));
    const rushing=this.assault?.kind===0 && kind==="fox";
    Object.assign(enemy,{
      gate,wallTime:0,snared:0,chill:0,pullTime:0,burnTicks:0,
      name:spec.name,type:kind,defenseArt:this.art[kind],controller:advance,
      health:hp,maxHealth:hp,speed:spec.speed*speed*(rushing?1.13:1),
      collisionRadius:spec.radius,radius:spec.radius,renderSize:spec.size,
      damage:spec.contact+(game.nightmare ? 3 : 0),strike:spec.strike+(this.endless?Math.floor(this.wave/3):0),
      windup:0,interval:boss ? 1.85 : 1.23,flare:1.3,fanNext:true,
    });
    if (hunt) promoteEnemy(enemy,hunt,game,hp/spec.hp);
    game.enemies.push(enemy);
    if (boss) {
      this.boss = enemy;
      game.bossActive = true;
      game.feedback.onBossSpawn(enemy);
    }
  }

  get radius() { return 485+Math.min(this.resonance,3)*80; }

  pulse(game) {
    if (this.pulseCooldown > 0) return;
    this.pulseCooldown = Math.max(3.5,8-this.resonance*1.75);
    this.pulseTime = .46;
    game.feedback.audio.play("magnetPickup");
    game.feedback.spawnBurst(0,0,"#8affe8",24);
    trigger(this.fort,game,"eclipse",center);
    for (const e of game.enemies) {
      const d = distance(e.position);
      if (e.isDead || d>this.radius+e.radius) continue;
      const dir = {x:e.position.x/(d||1),y:e.position.y/(d||1)};
      damageEnemy(game,e,33+20*this.resonance,dir,"storm");
      interrupt(e);
      e.applyKnockback(dir,e.isBoss ? 440 : 1450);
      e.windup = 0;
    }
  }

  fireTower(game,dt) {
    if (!this.towers || (this.towerTimer -= dt)>0) return;
    let target, best = 800;
    for (const e of game.enemies) {
      if (e.isDead) continue;
      const d = distance(e.position);
      if (d<best) {best=d;target=e;}
    }
    if (!target) return;
    this.towerTimer = 1.18;
    this.bolt = {...target.position};
    this.boltTime = .19;
    damageEnemy(game,target,19*this.towers,{x:target.position.x/(best||1),y:target.position.y/(best||1)},"storm");
  }

  choose(game,action) {
    if (action==="repair") {
      this.max = Math.min(220,this.max+15);
      this.hp = Math.min(this.max,this.hp+45);
      game.player.health = Math.min(game.player.maxHealth,game.player.health+35);
    } else if (action==="tower") this.towers++;
    else this.resonance++;
    this.wave++;
    this.planWave(game);
  }

  finish(game,result) {
    if (this.result) return;
    this.result = result;
    this.lock = .42;
    game.bossActive = false;
    game.state = "defenseResult";
    game.input.clearClick();
    this.integrity = Math.round(100*this.hp/this.max);
    if (this.endless) return checkpoint(game,this);
    if (result!=="held") return;
    game.feedback.audio.play("chestOpen");
    this.practice = game.debugRun || game.godMode || game.timeScale!==1;
    if (this.practice) return;
    const record = game.saveData.defense[game.nightmare ? "nightmare" : "normal"];
    this.first = !record.wins;
    this.perfect = !this.everBreached;
    this.newCrown = this.perfect && !record.perfect;
    if (this.perfect) record.perfect = true;
    record.wins++;
    record.best = Math.max(record.best,this.integrity);
    try {
      game.saveSystem.save(game.saveData);
    } catch {
      this.unsaved = true;
    }
  }

  updateOverlay(game,dt) {
    if (this.lock>0) {
      this.lock -= dt;
      game.input.clearClick();
      return;
    }
    if (game.menu.siegeBoard.visible) return game.menu.siegeBoard.update(game.input);
    const action = defenseAction(game);
    if (action==="board") return game.menu.siegeBoard.open(game.nightmare,this.rank);
    if (action==="retire") return this.finish(game,"retired");
    if (action==="town") {
      game.pauseMenu.reset();
      game.nightmare = game.warriorsDen.nightmare;
      game.resetRun();
      game.state = "menu";
      game.menu.navigate("town",game);
    } else if (action==="retry") game.startDefense(game.nightmare,this.endless);
    else if (action==="resume") game.resumeFromPause();
    else if (action) this.choose(game,action);
  }

  update(game,dt) {
    if (game.state==="defenseBuild") {
      if (this.fort.showLinks || !game.tryOpenPauseFromInput()) updateBuild(game);
      return;
    }
    if (game.state!=="playing") return this.updateOverlay(game,dt);
    if (game.tryOpenPauseFromInput()) return;
    // Bound movement per step on slower phones, consuming each input edge just once.
    const steps = Math.max(1,Math.ceil(dt*30));
    for (let i=0;i<steps && game.state==="playing";i++) this.step(game,dt/steps,i===0);
  }

  step(game,dt,readInput) {
    const {input,player,weaponSystem,ui} = game;
    game.survivalTime += dt;
    game.hitStopTime = Math.max(0,game.hitStopTime-dt);
    game.updateScreenShake(dt);
    game.feedback.update(dt);
    this.newWave = Math.max(0,this.newWave-dt);
    this.hurt = Math.max(0,this.hurt-dt);
    this.pulseTime = Math.max(0,this.pulseTime-dt);
    this.pulseCooldown = Math.max(0,this.pulseCooldown-dt);
    this.boltTime = Math.max(0,this.boltTime-dt);
    if (this.next<this.packs.length && (this.timer -= dt)<=0) {
      for (const attacker of this.packs[this.next++]) this.spawn(game,attacker);
      // Introduce Ashmane’s attack before he arrives. Keep time to sidestep on touch.
      if (this.assault?.kind===1 && this.next%2===0) emberfall(game,this.next%4?1:-1);
      else if (!this.endless && this.wave===1 && this.next===6) emberfall(game,-1);
      else if (!this.endless && this.wave===1 && this.next===3) {
        game.hazardSystem.spawnExplosion(player.position.x,player.position.y,{
          radius:116, warnTime:1.45, damage:game.nightmare ? 15 : 9, color:"#ff6941",
        });
      }
      this.timer = this.assault?.gap ?? (game.nightmare ? 2.65-this.wave*.29 : 2.88-this.wave*.40);
    }

    player.aimDirection = input.getWorldAimDirection(player.position,game.camera).direction;
    if (readInput && input.wasDashJustPressed()) player.tryDash(input);
    player.update(dt,input,game);
    player.updateFeel(dt,game.feedback);
    clamp(player.position,970,410);
    game.wilds.updateBells(game,dt);
    if (readInput) {
      if (defenseAction(game)==="pulse") this.pulse(game);
      if (input.wasKeyJustPressed("KeyE") || (!ui.mobile && input.consumeUiClick(ui.skillButton))) {
        weaponSystem.hero.cast(game,true);
      }
      if (input.consumeManualShootClick()) weaponSystem.fireManualInkFlick(game,player.aimDirection);
    }

    for (const enemy of game.enemies) {
      enemy.update(dt,player,game);
      clamp(enemy.position,1070,525);
      if (enemy.isBoss) enemy.position.y = Math.max(-332,enemy.position.y);
    }
    if (!this.hp) return this.finish(game,"broken");
    this.fort.update(game,dt);
    this.fireTower(game,dt);
    game.hazardSystem.update(dt,game);
    if (game.state!=="playing") return;
    for (const shot of game.projectiles) {
      shot.update(dt);
      if (shot.alive && (Math.abs(shot.position.x)>1260 || Math.abs(shot.position.y)>730)) shot.beginExpire();
    }
    for (const number of game.damageNumbers) number.update(dt);
    for (const label of game.floatingLabels) label.update(dt);
    game.collisionSystem.prepareFrame(game.enemies);
    weaponSystem.update(dt,game);
    game.collisionSystem.update(dt,game);
    if (game.state!=="playing") return;
    game.removeDeadEntities();
    if (this.boss?.isDead) game.bossActive = false;
    if (this.next===this.packs.length && !game.enemies.length) {
      this.cleared=this.wave+1;
      if (this.endless) checkpoint(game,this);
      else if (this.wave===waves.length-1) return this.finish(game,"held");
      game.feedback.audio.play("levelUp");
      this.lock = .32;
      game.input.clearClick();
      game.state = "defenseChoice";
    }
  }
}
