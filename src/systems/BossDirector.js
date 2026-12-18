import { meetGuardian } from "./TrialBook.js";
import { GuardianEntrance } from "./GuardianEntrance.js";
import { startGate } from "./Extraction.js";
import { GameConfig } from "../config/GameConfig.js";
import { Enemy } from "../entities/Enemy.js";
import { initBossPhase } from "./BossPhaseSystem.js";
import { guardianController } from "./GuardianBehavior.js";
import { guardians, guardianByWorld, guardianHealth } from "../config/BiomeBosses.js";


export class BossDirector {
  constructor(spawner) {
    this.spawner = spawner;
    this.bossSpawnCount = 0;
    this.encounterFloor = 0;
    this.floorEnd = Infinity;
    this.nextBossTime = GameConfig.bosses.firstSpawnTime;
    this.announcement = null;
  }

  reset() {
    this.bossSpawnCount = 0;
    this.encounterFloor = 0;
    this.floorEnd = Infinity;
    this.nextBossTime = GameConfig.bosses.firstSpawnTime;
    this.announcement = null;
  }

  update(deltaTime, game) {
    if (this.announcement) {
      this.announcement.time -= deltaTime;

      if (this.announcement.time <= 0) {
        this.announcement = null;
      }
    }

    if(game.campaign||game.combat?.roads?.pending)return;
    const wave=this.spawner.getWaveDirector().waveAt(game.biomeTime);
    const def=guardianByWorld[wave.worldId];
    if (!def || wave.id===this.encounterFloor) return;
    const due=wave.startTime+(wave.isLateGame ? 49 : GameConfig.bosses.firstSpawnTime)-(game.nightmare ? 10 : 0);
    this.nextBossTime=due+this.spawner.overtime;
    if (game.biomeTime<due || game.enemies.some(e=>e.isBoss && !e.isDead)) return;
    this.spawnBoss(game);
  }

  spawnBoss(game, echo = null) {
    const wave=this.spawner.getWaveDirector().waveAt(game.biomeTime);
    const world=this.spawner.getWaveDirector().getCurrentWorld(game.biomeTime);
    const def=echo ?? guardianByWorld[world.id];
    if (!def || game.enemies.some(e=>e.isBoss && !e.isDead)) return;
    this.encounterFloor=wave.id;
    this.floorEnd=wave.endTime;
    this.nextBossTime=Infinity;
    const position=this.spawner.getSpawnPosition(game.player.position,game.camera,game);
    // Route order determines health. The destination still owns the attack pattern.
    const curve=!echo&&game.combat?.roads?.active ? guardians[Math.min(wave.id,guardians.length)-1] : def;
    const boss=new Enemy(position.x,position.y,def.id,{
      healthMultiplier:guardianHealth(curve,wave.id)*(game.nightmare ? 1.6 : 1)/def.maxHealth,
      bossIndex:++this.bossSpawnCount,enemyPack:world.enemyPack,worldId:world.id,isBoss:true,
    });
    const pressure=Math.min(1,Math.max(0,(wave.id-9)/15));
    boss.damage=Math.round(boss.damage*(1+pressure*.56)*(game.nightmare ? 1.5 : 1));
    boss.speed*=(1+pressure*.23)*(game.nightmare ? 1.24 : 1);
    boss.guardian=def;
    boss.huntRank=curve.index;
    if(echo)boss.isEcho=true;
    boss.controller=guardianController();
    initBossPhase(boss);
    game.combat?.hunt.begin(game,boss);
    meetGuardian(game,def);
    game.enemies.push(boss);
    startGate(game,boss,wave);
    game.feedback.onBossSpawn(boss);
    if(!game.coop?.started && !game.expedition?.gate && !game.beacon && !game.defense && !game.seenIntros?.has(def.id)){
      game.seenIntros?.add(def.id);
      game.entrance=new GuardianEntrance(boss);
    }
    game.questSystem?.onBossSpawned();
    this.announcement={
      text:def.name.toUpperCase()+" APPROACHES",subtitle:def.move,
      time:GameConfig.bosses.announcementDuration,alpha:1,
    };
    return boss;
  }

  onBossDefeated(enemy, restored) {
    this.floorEnd = Infinity;
    this.nextBossTime = Infinity;
    this.announcement = {
      text: restored ? restored.name.toUpperCase() + " RESTORED" : "BOSS DEFEATED",
      subtitle: restored ? enemy.name + " defeated   ·   Visit Town Square" : enemy.name,
      time: GameConfig.bosses.defeatAnnouncementDuration ?? 2.4,
      alpha: 1,
    };
  }

  onBossPhaseChange(phaseDef) {
    this.announcement = {
      text: phaseDef.label?.toUpperCase() ?? "PHASE SHIFT",
      subtitle: phaseDef.subtitle,
      time: GameConfig.bosses.phaseAnnouncementDuration ?? 1.8,
      alpha: 1,
    };
  }

  getAnnouncement() {
    if (!this.announcement) {
      return null;
    }

    const duration =
      this.announcement.text === "BOSS DEFEATED"
        ? GameConfig.bosses.defeatAnnouncementDuration ?? 2.4
        : GameConfig.bosses.announcementDuration;
    const progress = this.announcement.time / duration;

    return {
      text: this.announcement.text,
      subtitle: this.announcement.subtitle,
      alpha: Math.min(1, progress * 2.5),
    };
  }
}
