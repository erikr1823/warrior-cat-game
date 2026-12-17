import { GameConfig } from "../config/GameConfig.js";

const SCORE = {
  castleCourtyard: "hope", summerForest: "fairy", moonlitForest: "heart",
  ancientCrypt: "labyrinth", graveyard: "final", cursedRuins: "heavy",
  royalArchive: "house", plagueVault: "hard", frostBarrow: "winter",
  boneCrypt: "depths", fallenParade: "heavy", pixelCrawler: "house", unwritten: "final",
};

export class AudioSystem {
  constructor() {
    this.context = null;
    this.muted = false;
    this.masterVolume = 1;
    this.shootCooldown = 0;
    this.hitDelay = this.xpDelay = this.dropDelay = 0;
    this.tracks = new Map();
    this.failed = new Set();
    this.lastMix = performance.now();
    this.musicState = "menu";
  }

  setVolume(volume) {
    this.masterVolume = Math.max(0, Math.min(1, volume));
    this.applyMusicVolume();
  }

  getVolume() {
    return this.masterVolume;
  }

  setMuted(muted) {
    this.muted = muted;
    this.applyMusicVolume();
  }

  isMuted() {
    return this.muted;
  }

  ensureContext() {
    if (!this.context) {
      this.context = new (window.AudioContext || window.webkitAudioContext)();
    }

    if (this.context.state === "suspended") {
      this.context.resume();
    }
  }

  ensureMusic() {
    const slot = this.tracks.get(this.musicState);
    if (!slot || this.muted || !this.masterVolume || slot.pending ||
        !slot.audio.paused || performance.now() < slot.retryAt) return;
    slot.pending = true;
    slot.audio.play().catch(() => {
      slot.retryAt = performance.now() + 400;
    }).finally(() => { slot.pending = false; });
  }

  syncMusicState(state, game) {
    // Wait for the first gesture instead of polling blocked playback on the title.
    if (navigator.userActivation?.hasBeenActive === false) return;
    const now = performance.now();
    const step = Math.min(0.12, Math.max(0, (now - this.lastMix) / 1000));
    this.lastMix = now;
    const home = (state==="spellcraft"&&!game.spellTable?.inRun) || state === "menu" || state === "warriorsDen" || state === "shop" || state === "gameOver";
    const world = game?.cachedRenderWorld?.id ?? game?.worldMap?.activeWorldId;
    const floor = home ? "menu" : SCORE[world] ?? "hope";
    let key = !home && game?.enemies.some(e => e.isBoss && !e.isDead) ? "boss" : floor;
    if (this.failed.has(key)) key = this.failed.has(floor) ? "menu" : floor;
    if (!this.tracks.has(key)) {
      const audio = new Audio(key === "menu" ? GameConfig.audio.music.menu :
        new URL("../assets/audio/patrol/" + key + ".mp3", import.meta.url).href);
      audio.loop = true;
      audio.volume = 0;
      audio.addEventListener("error", () => this.failed.add(key), {once:true});
      this.tracks.set(key, { audio, gain:0, pending:false, retryAt:0 });
    }
    this.musicState = key;
    this.ensureMusic();
    // Keep the outgoing track audible while the next track buffers.
    const current = this.tracks.get(key).audio;
    if (current.readyState < 2 && !this.muted && this.masterVolume && !current.error) return;
    for (const [name,slot] of this.tracks) {
      slot.gain = name === key ? Math.min(1,slot.gain+step) : Math.max(0,slot.gain-step);
      if (!slot.gain && name !== key) {
        slot.audio.pause();
        // A boss interrupts the floor track. Keep its playhead for the return.
        if (name !== floor && name !== "menu") this.tracks.delete(name);
      }
    }
    this.applyMusicVolume();
  }

  applyMusicVolume() {
    const config = GameConfig.audio.music;
    for (const [key,slot] of this.tracks) {
      const base = key === "menu" ? config.volume : config.gameplayVolume;
      const volume = this.getEffectiveVolume(base) * slot.gain;
      if (slot.audio.volume !== volume) slot.audio.volume = volume;
    }
  }

  getEffectiveVolume(baseVolume) {
    if (this.muted || this.masterVolume <= 0) {
      return 0;
    }

    return baseVolume * this.masterVolume;
  }

  scaleVolume(volume) {
    return this.getEffectiveVolume(volume);
  }

  update(deltaTime) {
    this.hitDelay = Math.max(0,this.hitDelay-deltaTime);
    this.xpDelay = Math.max(0,this.xpDelay-deltaTime);
    this.dropDelay = Math.max(0,this.dropDelay-deltaTime);
    this.shootCooldown = Math.max(0, this.shootCooldown - deltaTime);
  }

  play(type, options = {}) {
    if (type === 'enemyHit') {
      if (this.hitDelay) return;
      this.hitDelay=.055;
    } else if (type === 'xpPickup') {
      if (this.xpDelay) return;
      this.xpDelay=.065;
    } else if (type === 'enemyDeath') {
      if (this.dropDelay) return;
      this.dropDelay=.04;
    }
    if (this.muted || this.masterVolume <= 0) {
      return;
    }

    this.ensureContext();

    const handlers = {
      weaponDash: () => {
        const tones={dawn:[392,1046],blade:[820,115],ember:[208,48],storm:[110,880]};
        const [start,end]=tones[options.element];
        this.playSweep(start,end,.18,"triangle",.088);
        this.playSweep(160,53,.22,"sine",.072);
      },
      riposte: () => this.playArpeggio([523,784,1047],.047,.076),
      shatter: () => this.playArpeggio([1318,988,659],.035,.048),
      finisher: () => this.playSweep(195,42,.32,"triangle",.14),
      runeCast: () => {
        const base=[330,622,494,220][options.index];
        this.playSweep(base*.6,base*2,.18,"triangle",.05);
        this.playArpeggio([base,base*1.5,base*2],.057,.045);
      },
      runeImpact: () => this.playSweep([230,875,465,145][options.index],65,.23,"triangle",.083),
      crossroads: () => this.playArpeggio([220,330,440,554,659],.088,.073),
      ascend: () => {
        this.playSweep(90,440,.38,"triangle",.105);
        this.playArpeggio([392,494,587,784,988,1175],.067,.078);
      },
      myth: () => {
        const tone=[147,370,196,392,247,523][options.index]??330;
        this.playSweep(tone*2,tone*.5,.24,"sine",.055);
        this.playArpeggio([tone,tone*1.5,tone*2],.038,.044);
      },
      reaction: () => {
        const note=[0,0,0,523,0,330,392,0,0,740,880,0,659][options.pair];
        this.playTone(note,.21,"triangle",.064);
        this.playSweep(note*.5,64,.23,"sine",.08);
      },
      shoot: () => this.playShoot(),
      oath: () => this.playSweep(185, 46, 0.38, "triangle", 0.19),
      legend: () => {
        const notes=[[196,294,392,587,784],[440,659,880,1175],[147,196,233,294],[392,311,247,185,123]];
        this.playSweep(180,46,.52,"triangle",.14);
        this.playArpeggio(notes[options.role],.092,.075);
      },
      volley: () => this.playArpeggio([659, 988, 1318], 0.055, 0.055),
      enemyHit: () => this.playTone(280, 0.05, "square", 0.04),
      enemyDeath: () => {
        const {impact,heavy,chain,isCrit}=options;
        const pitch=({blade:740,storm:1046,ember:330,dawn:659})[impact]??494;
        const step=[1,1.125,1.25,1.5][Math.min(3,Math.floor((chain||0)/5))];
        this.playSweep(heavy?210:168,heavy?42:67,heavy ? .21:.12,"triangle",heavy ? .18:.108);
        this.playTone(pitch*step,isCrit ? .14:.085,impact==="ember"?"triangle":"sine",isCrit ? .051:.031);
      },
      streak: () => this.playArpeggio([659,830,988],.056,.039),
      xpPickup: () => this.playTone(920, 0.07, "sine", 0.05),
      levelUp: () => this.playArpeggio([523, 659, 784], 0.08, 0.06),
      chestOpen: () => this.playSweep(220, 440, 0.18, "triangle", 0.07),
      evolution: () => this.playArpeggio([392, 494, 587, 784], 0.1, 0.08),
      magnetSpawn: () => this.playSweep(180, 420, 0.16, "sine", 0.045),
      sanctuaryBell: () => {
        this.playTone(392,1.32,"sine",.095);
        this.playTone(794,.86,"sine",.041);
        this.playTone(1175,.58,"sine",.029);
        this.playTone(1784,.23,"sine",.016);
      },
      magnetPickup: () => this.playArpeggio([392, 523, 659, 784], 0.09, 0.07),
      magnetCollecting: () => this.playTone(640, 0.05, "triangle", 0.022),
      playerDamage: () => this.playSweep(180, 90, 0.14, "sawtooth", 0.07),
      gameOver: () => this.playSweep(320, 80, 0.45, "triangle", 0.08),
      biomeTransition: () => this.playArpeggio([392, 494], 0.07, 0.035),
    };

    handlers[type]?.();
  }

  playShoot() {
    if (this.shootCooldown > 0) {
      return;
    }

    this.shootCooldown = 0.05;
    this.playTone(760, 0.035, "square", 0.025);
  }

  playTone(frequency, duration, type = "sine", volume = 0.05) {
    const ctx = this.context;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    const now = ctx.currentTime;

    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, now);
    gain.gain.setValueAtTime(this.scaleVolume(volume), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    oscillator.connect(gain);
    gain.connect(ctx.destination);
    oscillator.start(now);
    oscillator.stop(now + duration + 0.02);
  }

  playSweep(startFrequency, endFrequency, duration, type = "sine", volume = 0.05) {
    const ctx = this.context;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    const now = ctx.currentTime;

    oscillator.type = type;
    oscillator.frequency.setValueAtTime(startFrequency, now);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(40, endFrequency), now + duration);
    gain.gain.setValueAtTime(this.scaleVolume(volume), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    oscillator.connect(gain);
    gain.connect(ctx.destination);
    oscillator.start(now);
    oscillator.stop(now + duration + 0.02);
  }

  playArpeggio(frequencies, noteDuration, volume = 0.05) {
    frequencies.forEach((frequency, index) => {
      const ctx = this.context;
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = ctx.currentTime + index * noteDuration * 0.85;

      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(frequency, start);
      gain.gain.setValueAtTime(this.scaleVolume(volume), start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + noteDuration);

      oscillator.connect(gain);
      gain.connect(ctx.destination);
      oscillator.start(start);
      oscillator.stop(start + noteDuration + 0.02);
    });
  }
}
