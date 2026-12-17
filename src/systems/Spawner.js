import { guardianController } from "./GuardianBehavior.js";
import { createBossController } from "./BossBehavior.js";
import { distanceBetween, randomBetween, clamp } from "../core/MathUtils.js";
import { GameConfig } from "../config/GameConfig.js";
import { Enemy } from "../entities/Enemy.js";
import { WaveDirector } from "./WaveDirector.js";
import { BossDirector } from "./BossDirector.js";
import { RunDirector } from "./RunDirector.js";
import { pickModifierForTime, applyEnemyModifier, ENEMY_MODIFIERS } from "../config/EnemyModifiers.js";
import { isLateGameTime, getLateGameEliteChanceBonus } from "../config/LateGameBiomeDefinitions.js";
import { pickBiomePreferredModifier } from "../config/BiomeEnemyThemes.js";
import { pickEnemySpawn } from "./EnemySpawnDirector.js";
import { applyEnemyRole } from "./EnemyRoleBehaviors.js";
import { roleConflictsWithModifier } from "../config/EnemyRoleDefinitions.js";
import { courtyardPositionBlocked, resolveCourtyardCircle } from "./CourtyardNavigation.js";

export class Spawner {
  constructor(camera) {
    this.camera = camera;
    this.spawnTimer = 0;
    this.overtime = 0;
    this.hordeCredit = 0;
    this.nextBreach=10;
    this.breaches=[];
    this.nextPack = 5;
    this.nextPursuitCheck = 0;
    this.nextMark = 633;
    this.markLeft = false;
    this.followUp = null;
    this.spawnPadding = GameConfig.spawn.padding;
    this.minSpawnDistance = GameConfig.spawn.minSpawnDistance;
    this.waveDirector = new WaveDirector();
    this.bossDirector = new BossDirector(this);
    this.runDirector = new RunDirector(this);
  }

  reset() {
    this.spawnTimer = 0;
    this.overtime = 0;
    this.hordeCredit = 0;
    this.nextBreach=10;
    this.breaches=[];
    this.nextPack = 6;
    this.nextPursuitCheck = 0;
    this.nextMark = 633;
    this.markLeft = false;
    this.followUp = null;
    this.waveDirector.reset();
    this.bossDirector.reset();
    this.runDirector.reset();
  }

  update(deltaTime, game) {
    this.camera = game.camera;
    // A late kill must never cause a skipped guardian. Only hold the
    // biome clock, keeping the run clock and combat timers live.
    const gate=game.expedition?.gate;
    const end=gate?.end??this.bossDirector.floorEnd;
    if (game.biomeTime>=end && (gate || game.enemies.some(e=>e.guardian && !e.isDead))) {
      this.overtime=game.survivalTime-end+.001;
    }
    if (GameConfig.world.endless && game.survivalTime >= this.nextPursuitCheck) {
      this.maintainPursuit(game);
      this.nextPursuitCheck = game.survivalTime+0.4;
    }
    this.waveDirector.update(game.biomeTime, deltaTime);
    if (game.campaign) this.waveDirector.enemyRotationTime = 0;
    this.bossDirector.update(deltaTime, game);
    if(!game.campaign)this.runDirector.update(deltaTime, game);
    if (game.state === 'playing') this.markTrail(game);
    if (game.survivalTime >= this.nextPack) {
      const horizontal = Math.random() < 0.5;
      this.spawnFlank(game, horizontal);
      const pressure = Math.min(1, Math.max(0, (game.survivalTime - 300) / 900));
      this.nextPack = game.survivalTime + Math.max(9.5, 12 - game.survivalTime / 100) - pressure * 3;
      const secondSize = 3 + Math.floor(pressure * 4);
      if (game.survivalTime >= 32 && Math.random() < 0.68 + pressure*0.25) {
        this.followUp = { at: game.survivalTime + 3.15 - pressure, horizontal: !horizontal, size: secondSize };
      }
    } else if (this.followUp && game.survivalTime >= this.followUp.at) {
      if (!game.enemies.some(e => e.isBoss && !e.isDead)) this.spawnFlank(game, this.followUp.horizontal, this.followUp.size);
      this.followUp = null;
    }
    this.updateBreaches(game);
    this.spawnTimer -= deltaTime;

    if (this.spawnTimer > 0) {
      return;
    }

    if (game.enemies.length >= GameConfig.spawn.maxEnemies) {
      this.spawnTimer = GameConfig.spawn.maxEnemyDelay;
      return;
    }

    this.spawnTimer = this.waveDirector.getSpawnInterval(game.survivalTime, game.bossDefeatedCount);
    this.spawnTimer *= game.runEventSpawnIntervalMultiplier ?? 1;
    // Accumulate fractional pack sizes so the ramp is independent of FPS.
    const t=game.survivalTime;
    const ratio=game.enemies.length/GameConfig.spawn.maxEnemies;
    const pressure=1.65+Math.min(1.05,t/265)+Math.min(.85,t/1250);
    // Ramp in after the first few seconds, preserving the live population limit.
    const intensity=1+Math.min(.10,Math.max(0,(t-4)/200))+(game.beacon && !game.beacon.result ? .06 : 0);
    const duo=game.coop?.started && game.expedition;
    this.hordeCredit+=pressure*intensity*(game.campaign?1+game.campaign.index*.055:1)*(duo?1.95+Math.min(.65,t/360):game.expedition?1.4:1)*(game.nightmare ? 1.85 : 1)*(ratio>.72 ? .64 : 1);
    const count=Math.floor(this.hordeCredit);
    this.hordeCredit-=count;
    for (let i=0;i<count && game.enemies.length<GameConfig.spawn.maxEnemies;i++) {
      this.spawnEnemy(game);
    }
  }

  // Telegraph close reinforcements. Skip occupied footprints and leave
  // a safe circle even if the hero moves into the marker before it opens.
  updateBreaches(game) {
    const t=game.survivalTime, cap=GameConfig.spawn.maxEnemies;
    const {position:p,velocity:v}=game.player;
    if (t>=this.nextBreach) {
      this.nextBreach=t+(game.nightmare ? 4.9 : Math.max(5.9,9.6-t/145));
      if(game.enemies.length<cap*.75 && game.biomeTransition.time<=0) {
        const bearing=Math.hypot(v.x,v.y)>20?Math.atan2(v.y,v.x):t;
        const count=game.nightmare ? (t<70?2:3) : (t<55?1:t<360?2:3);
        for(let i=0;i<count;i++){
          const a=bearing+(i-(count-1)/2)*1.93+Math.sin(t)*.85;
          const x=p.x+Math.cos(a)*704, y=p.y+Math.sin(a)*490;
          if(courtyardPositionBlocked(x,y,65,game.worldMap.activeWorldId))continue;
          this.breaches.push({x,y,start:t,amount:7+Math.min(5,Math.floor(t/125))});
        }
      }
    }
    for(let i=this.breaches.length-1;i>=0;i--){
      const b=this.breaches[i];
      if(t-b.start<1.15)continue;
      this.breaches.splice(i,1);
      for(let j=0;j<b.amount && game.enemies.length<cap;j++){
        const a=j*2.39996, r=37*Math.sqrt(j);
        const x=b.x+Math.cos(a)*r,y=b.y+Math.sin(a)*r;
        if(Math.hypot(x-p.x,y-p.y)<223||courtyardPositionBlocked(x,y,46,game.worldMap.activeWorldId))continue;
        const pursuer=this.spawnEnemy(game,{x,y});
        // The first pair pull ahead, separating the pack into two waves.
        if(j<2) pursuer.speed*=1.35;
      }
    }
  }

  // After ten minutes, punish predictable movement. Lock the mark to the
  // floor for the entire warning so turning, braking or dashing clears it.
  markTrail(game) {
    const time=game.survivalTime;
    if (time<this.nextMark) return;
    if (game.hazardSystem.hazards.length>=5 || game.biomeTransition.time>0 ||
        Math.abs(this.bossDirector.nextBossTime-time)<3 ||
        game.enemies.some(e=>e.isBoss && (e.attackAnticipation>0 || e.phaseTransitionTime>0))) {
      this.nextMark=time+1.5;
      return;
    }
    const pressure=game.nightmare ? Math.min(1,.24+time/680) : Math.min(1,Math.max(0,(time-600)/1320));
    const warning=1.32-pressure*.32;
    const {position,velocity}=game.player;
    const speed=Math.hypot(velocity.x,velocity.y);
    const dx=speed?velocity.x/speed:1, dy=speed?velocity.y/speed:0;
    const lead=Math.min(speed*warning*.88,455);
    const x=position.x+lead*dx, y=position.y+lead*dy;
    const radius=117+pressure*28;
    const side=this.markLeft?-1:1;
    const mark=(mx,my,delay=0)=>{
      if(courtyardPositionBlocked(mx,my,18,game.worldMap.activeWorldId)) return;
      game.hazardSystem.spawnExplosion(mx,my,{
        radius,damage:Math.round(19+pressure*22),warnTime:warning+delay,color:"#ff4a50",trail:true,
      });
    };
    mark(x,y);
    if (time>=(game.nightmare?90:900)) mark(x-side*dy*radius*1.72-dx*70,y+side*dx*radius*1.72-dy*70,.17);
    if (time>=(game.nightmare?240:1500)) mark(x+side*dy*radius*1.72+dx*55,y-side*dx*radius*1.72+dy*55,.28);
    this.markLeft=!this.markLeft;
    this.nextMark=time+(game.nightmare ? 9-3*pressure : 18-9*pressure);
  }

  // Enemies stranded in old sections cannot occupy the spawn budget forever.
  // Retire them without rewarding a kill. A living boss keeps its HP and phase.
  maintainPursuit(game) {
    const {camera,player} = game;
    const cx = camera.position.x + camera.viewWidth/2;
    const cy = camera.position.y + camera.viewHeight/2;
    for (const enemy of game.enemies) {
      if (enemy.isDead || enemy.isTreasureGoblin || enemy.warden || enemy.vaultGuard) continue;
      const dx=enemy.position.x-cx, dy=enemy.position.y-cy;
      const margin = enemy.isBoss ? 440 : 700;
      if (Math.abs(dx) < camera.viewWidth/2+margin && Math.abs(dy) < camera.viewHeight/2+margin) continue;
      if(enemy.cursed){
        const spawn=this.getSpawnPosition(player.position,camera,game);
        Object.assign(enemy.position,spawn);
        enemy.cast=1.4;
        continue;
      }
      if (!enemy.isBoss) {
        enemy.isDead = true;
        enemy.deathLinger = 0;
        continue;
      }
      const v=player.velocity;
      const across = Math.abs(v.x)>Math.abs(v.y);
      const radius=enemy.collisionRadius ?? 62;
      const side = Math.sign(across ? v.x : v.y) || 1;
      const x=cx+(across ? side*(camera.viewWidth/2+170) : 0);
      const y=cy+(across ? 0 : side*(camera.viewHeight/2+170));
      for (const offset of [0,180,-180,360,-360,540,-540]) {
        const px=x+(across?0:offset), py=y+(across?offset:0);
        if (courtyardPositionBlocked(px,py,radius,game.worldMap.activeWorldId)) continue;
        enemy.position.x=px;
        enemy.position.y=py;
        // Never carry a charged attack through a reposition.
        enemy.controller=enemy.guardian ? guardianController() : createBossController(enemy.type);
        enemy.windup=0;
        enemy.charging=false;
        enemy.velocity.x=enemy.velocity.y=0;
        enemy.knockbackVelocity.x=enemy.knockbackVelocity.y=0;
        enemy.attackAnticipation=0;
        break;
      }
    }
  }

  // A broken line presses in from one side. Keep an escape gap, skip dense
  // battles, and never clamp the formation back onto the visible playfield.
  spawnFlank(game, horizontal, size = Math.min(14, 6 + Math.floor(game.survivalTime / 60))) {
    if (game.enemies.length >= GameConfig.spawn.maxEnemies * 0.72) return;
    if (game.nightmare) size += 4;
    const camera = game.camera;
    const side = Math.random() < 0.5 ? -1 : 1;
    const gap = game.survivalTime < 300 ? Math.floor(size / 2) : 2+Math.floor(Math.random()*(size-3));
    const drift = randomBetween(-100, 100);
    for (let i=0; i<=size && game.enemies.length<GameConfig.spawn.maxEnemies; i++) {
      if (i===gap) continue;
      const cross = (i-size/2)*104 + drift;
      const front = side * (112 + Math.abs(i-gap)*15 + (horizontal ? camera.viewHeight : camera.viewWidth)/2);
      const position = {
        x: camera.position.x + camera.viewWidth/2 + (horizontal ? cross : front),
        y: camera.position.y + camera.viewHeight/2 + (horizontal ? front : cross),
      };
      const bounded = clampSpawnToWorld(position);
      if (position.x!==bounded.x || position.y!==bounded.y ||
        courtyardPositionBlocked(position.x, position.y, 42, game.worldMap.activeWorldId)) continue;
      const flanker = this.spawnEnemy(game, position);
      const rush=Math.min(1,Math.max(0,(game.survivalTime-300)/1080));
      // The wings converge first. Keep the formation's escape gap open.
      if (i===0 || i===size || i%3===0) flanker.speed*=1+.36*rush;
    }
  }

  spawnEnemy(game, spawnPosition = this.getSpawnPosition(game.player.position, game.camera, game)) {
    const spawn = pickEnemySpawn(game.biomeTime,this.waveDirector.waveAt(game.biomeTime));
    const healthMultiplier = this.waveDirector.getHealthMultiplier(
      game.survivalTime,
      game.bossDefeatedCount,
    );
    const speedMultiplier = this.waveDirector.getSpeedMultiplier(game.survivalTime);
    const world = this.waveDirector.getCurrentWorld(game.biomeTime);

    const enemy = new Enemy(spawnPosition.x, spawnPosition.y, spawn.type, {
      healthMultiplier: healthMultiplier * (game.coop?.started && game.expedition ? 1.48+Math.min(.62,game.survivalTime/480) : game.expedition ? 1.18 : 1) * (game.nightmare ? 1.48 : 1),
      speedMultiplier: speedMultiplier * (game.nightmare ? 1.23 : 1),
      enemyPack: world.enemyPack,
      worldId: world.id,
    });

    if(game.coop?.started && game.expedition){
      enemy.huntsGuest=game.enemies.length%3===1;
      enemy.speed*=1.12;
    }
    applyEnemyRole(enemy, spawn.role, { floor: spawn.floor, worldId: spawn.worldId });
    this.maybeApplyEliteModifier(enemy, game);
    game.combat?.hunt.enlist(enemy,game);
    game.combat?.roads?.modify(enemy);
    const pressure=Math.min(1,Math.max(0,(game.survivalTime-240)/1440));
    enemy.damage=Math.round(enemy.damage*(1+pressure*.85)*(game.nightmare ? 1.65 : 1));
    enemy.speed*=1+Math.min(.04,game.survivalTime/600)+pressure*.19;
    game.enemies.push(enemy);
    return enemy;
  }

  // Gradually introduces elite behavior modifiers as the run goes on, capped so
  // there are never too many special enemies at once.
  maybeApplyEliteModifier(enemy, game) {
    const config = GameConfig.eliteModifiers;

    if (!config || game.survivalTime < config.firstSpawnTime) {
      return;
    }

    let modifiedCount = 0;

    for (const existing of game.enemies) {
      if (existing.isEliteModified && !existing.isDead) {
        modifiedCount += 1;
      }
    }

    if (modifiedCount >= config.maxModifiedEnemies) {
      return;
    }

    const minutes = game.survivalTime / 60;
    let chance = Math.min(config.maxChance, config.baseChance + config.chancePerMinute * minutes);

    if (isLateGameTime(game.survivalTime)) {
      chance = Math.min(config.maxChance + 0.08, chance + getLateGameEliteChanceBonus(game.survivalTime));
    }

    chance += game.worldSimulation?.getRareEnemyChanceBonus?.() ?? 0;

    if (Math.random() >= chance) {
      return;
    }

    if (enemy.role && enemy.role !== "chaser" && enemy.role !== "tank" && Math.random() < 0.72) {
      return;
    }

    const allowed = Object.keys(ENEMY_MODIFIERS).filter(
      (id) =>
        game.survivalTime >= (ENEMY_MODIFIERS[id].minTime ?? 0) &&
        !roleConflictsWithModifier(enemy.role, id),
    );
    let modifierId = null;

    if (isLateGameTime(game.survivalTime)) {
      const world = this.waveDirector.getCurrentWorld(game.biomeTime);
      modifierId = pickBiomePreferredModifier(world.id, game.survivalTime, allowed);
    }

    if (!modifierId) {
      modifierId = pickModifierForTime(game.survivalTime);
    }

    if (modifierId) {
      applyEnemyModifier(enemy, modifierId);
    }
  }

  getSpawnPosition(playerPosition, camera, game = null) {
    for (let attempt = 0; attempt < 8; attempt += 1) {
      const position = this.getOffscreenSpawnPosition(playerPosition, camera);

      if (distanceBetween(position, playerPosition) < this.minSpawnDistance) {
        continue;
      }

      const worldId = game?.worldMap?.activeWorldId;

      if (!courtyardPositionBlocked(position.x, position.y, 36, worldId)) {
        return position;
      }
    }

    const fallback = this.getOffscreenSpawnPosition(playerPosition, camera);
    resolveCourtyardCircle(fallback, 36, game?.worldMap?.activeWorldId);
    return fallback;
  }

  getOffscreenSpawnPosition(playerPosition, camera) {
    const halfWidth = camera.viewWidth / 2;
    const halfHeight = camera.viewHeight / 2;
    const side = Math.floor(Math.random() * 4);
    let x = playerPosition.x;
    let y = playerPosition.y;

    if (side === 0) {
      x += randomBetween(-halfWidth, halfWidth);
      y -= halfHeight + this.spawnPadding;
    } else if (side === 1) {
      x += halfWidth + this.spawnPadding;
      y += randomBetween(-halfHeight, halfHeight);
    } else if (side === 2) {
      x += randomBetween(-halfWidth, halfWidth);
      y += halfHeight + this.spawnPadding;
    } else {
      x -= halfWidth + this.spawnPadding;
      y += randomBetween(-halfHeight, halfHeight);
    }

    return clampSpawnToWorld({ x, y });
  }

  getWaveDirector() {
    return this.waveDirector;
  }

  getBossDirector() {
    return this.bossDirector;
  }

  getRunDirector() {
    return this.runDirector;
  }
}

function clampSpawnToWorld(position) {
  if (GameConfig.world.endless) return position;
  const bounds = GameConfig.world.bounds;
  const margin = 80;

  return {
    x: clamp(position.x, bounds.minX + margin, bounds.maxX - margin),
    y: clamp(position.y, bounds.minY + margin, bounds.maxY - margin),
  };
}
