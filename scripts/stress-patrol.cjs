// Run with the local game on port 8765 and Playwright available to Node.
// Uses a temporary browser profile. The test hook only exists in this page.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");

// --expedition exercises a duo with touch controls at phone size.
async function benchmark() {
  const expedition=process.argv.includes("--expedition");
  // --front uses phone dimensions with a continuous storm and elite deaths.
  const trials=process.argv.includes("--trials");
  const combat=trials||process.argv.includes("--combat");
  const front=combat||process.argv.includes("--front");
  const browser = await chromium.launch({executablePath: process.env.PATROL_CHROMIUM || undefined});
  try {
    const page = await browser.newPage(expedition||front?{viewport:{width:844,height:390},isMobile:true,hasTouch:true,deviceScaleFactor:2}:{viewport:{width:1920,height:1080}});
    const errors = [];
    page.on("pageerror",e => errors.push(e.message));
    const origin = "http://127.0.0.1:8765";
    await page.route("**/*",async route => {
      const url = new URL(route.request().url());
      if (url.origin !== origin) return route.abort();
      if (url.pathname !== "/src/main.js") return route.continue();
      const response = await route.fetch();
      const source = await response.text();
      const body = source.replace("game.start();","window.benchGame = game;");
      await route.fulfill({response, body});
    });
    await page.goto(origin);
    await page.waitForFunction(() => window.benchGame);
    await page.waitForTimeout(800);
    const result = await page.evaluate(async ({squad,front,combat,trials}) => {
      const g = window.benchGame;
      const { XPGem } = await import("/src/entities/XPGem.js");
      const { DamageNumber } = await import("/src/entities/DamageNumber.js");
      let seed=831;
      Math.random=() => (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
      if (squad) {
        const {warmPatrolImages}=await import("/src/assets/patrol/PatrolImages.js");
        const {squadArt}=await import("/src/systems/ExpeditionRoster.js");
        await Promise.all([...warmPatrolImages(),...squadArt(g.saveData)].map(img=>img.decode()));
      }
      g.startRun(true,null,squad);
      if(combat){
        const {relics}=await import("/src/config/CombatPaths.js");
        for(const id of ["orbitingBlade","holyPulse","lightningMark"])g.weaponSystem.addWeapon(id,g);
        for(const w of g.weaponSystem.weapons.values())w.branch=({arcaneBolt:"fan",orbitingBlade:"tide",holyPulse:"echo",lightningMark:"fork"})[w.id];
        for(const r of relics)if(["moon","echo"].includes(r.id))g.combat.relics.set(r.id,r);
        g.input.wasDashJustPressed=()=>g.player.dashCooldown<=0;
        g.combat.stones.next=1;
        g.player.level=8;
        g.weaponSystem.levelUpWeapon("orbitingBlade");
        g.weaponSystem.levelUpWeapon("lightningMark");
        g.combat.legend.take(g,{id:"wire"});
        g.combat.craft.bind(["ember","hit","echo"],true);
        if(!g.combat.legend.form)throw Error("Missing legendary form");
      }
      g.feedback.audio.setMuted(true);
      g.survivalTime=front?0:810;
      g.camera.snapTo(g.player.position);
      const {spawner,player,hazardSystem:hazards}=g;
      spawner.waveDirector.update(g.biomeTime,.1);
      g.applyWorldTheme(spawner.waveDirector.getCurrentWorld(g.biomeTime));
      spawner.waveDirector.announcementTime=0;
      g.biomeTransition.time=0;
      if(front){
        const {kingdomArt}=await import("/src/assets/patrol/KingdomArt.js");
        await kingdomArt("foes").decode();
        g.front.update(g,10);
        g.vault.next=0;
        for(let i=0;i<4;i++)g.vault.discover(g,false);
      }else{
        const boss=spawner.bossDirector.spawnBoss(g);
        Object.assign(boss.position,{x:-340,y:-84});
        boss.spawnTime=0;
      }
      spawner.bossDirector.announcement=null;
      if(combat){
        const {Warband}=await import("/src/systems/Warband.js");
        const ad=g.combat.adventure;
        ad.age=5;ad.update(g,.016);
        ad.band=new Warband(g,{x:411,y:50},"keep");
        if(!ad.site||ad.band.troops.length<6)throw Error("Missing encounter or squad");
        for(const e of ad.band.troops)e.health=e.maxHealth=2000;
      }
      if(trials){
        const {CursedRoad}=await import("/src/systems/CursedRoad.js");
        const {curses}=await import("/src/systems/TrialBook.js");
        const roads=g.combat.roads;
        roads.arrived=g.survivalTime;
        roads.curse=new CursedRoad(curses.find(c=>c.id==="thorn"));
        roads.curse.next=.5;
      }
      const particles=g.feedback.particles;
      for(let j=0;j<239;j++) {
        const a=j*2.39996, r=.21+.77*Math.sqrt(j/239);
        const x=Math.cos(a)*933*r, y=Math.sin(a)*530*r;
        const foe=spawner.spawnEnemy(g,{x,y});
        foe.spawnTime=0;
        foe.animTime=j*.32;
        if(j%3===0) foe.health*=.64;
        if(j%4===0) foe.hitFlashTime=.1;
        if(j%2===0) g.xpGems.push(new XPGem(x,y,["small","red","green"][j%3]));
        if(j%5===1) g.damageNumbers.push(new DamageNumber(x,y,30+j%12,{isCrit:j%6===1}));
        if(j%7===0) {
          particles.emitBurst(x,y,"#ffdb97",12,{speed:20,life:3});
          g.feedback.finishes.trigger(foe,{impact:"dawn",direction:{x:.5,y:.7}},g.feedback.audio);
        }
        if(j%5===3) hazards.spawnProjectile(x,y,{x:Math.sin(a),y:Math.cos(a)});
      }
      for(let j=0;j<6;j++) hazards.spawnExplosion((j-3)*162,-130,{warnTime:1,trail:true});
      // Isolate frame time. Prevent modal screens and death ending the test.
      player.invincibilityTime=600;
      player.xpToNextLevel=1e8;
      g.chestDropSystem.tryDrop=()=>false;
      g.collisionSystem.handleChestCollisions=()=>{};
      g.input.getMovementVector=()=>({x:Math.cos(g.survivalTime),y:Math.sin(g.survivalTime)});
      g.render();
      await new Promise(resolve=>setTimeout(resolve,500));
      const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
      let last=await frame(), minEnemies=Infinity, minParticles=Infinity;
      let minAreas=Infinity,peakThorns=0;
      const intervals=[], sizes={};
      for(let i=0;i<400;i++) {
        if(g.state!=="playing") throw Error("Interrupted by "+g.state);
        if(trials&&i%38===0){
          for(let j=0;j<5;j++){
            const a=j*Math.PI*.4;
            g.combat.ground.touch(g,{x:player.position.x+365*Math.cos(a),y:player.position.y+245*Math.sin(a)},j%2?"ember":"shade");
          }
        }
        g.update(1/60);
        if(trials){
          minAreas=Math.min(minAreas,g.combat.ground.areas.length);
          peakThorns=Math.max(peakThorns,hazards.hazards.filter(h=>h.curse).length);
        }
        if(front){
          if(!g.front.active||!g.vault.door)throw Error("Missing storm or entrance");
          if(i%8===0){
            const foe=g.enemies.find(e=>!e.isDead);
            if(foe)g.feedback.finishes.trigger({...foe,isEliteModified:true,position:{x:player.position.x+300*Math.sin(i),y:player.position.y+145*Math.cos(i)}},{impact:"storm"},g.feedback.audio);
          }
        }
        while(g.enemies.length<240) {
          const a=Math.random()*2*Math.PI, r=.4+Math.random()*.6;
          spawner.spawnEnemy(g,{
            x:player.position.x+Math.cos(a)*923*r,
            y:player.position.y+Math.sin(a)*504*r,
          });
        }
        if(hazards.projectiles.length<45) {
          hazards.spawnProjectile(player.position.x+500,player.position.y+Math.sin(i)*410,{x:-1,y:0},{speed:328});
        }
        for(let j=0;j<2;j++) {
          particles.emitSparkles(player.position.x+640*Math.sin(i*1.77+j),player.position.y+370*Math.cos(i*.84+j),"#9fdcff",6);
        }
        // Synchronized bursts can expire together. Refill every vacant slot
        // before measuring the fully occupied pool on each frame.
        if(particles.pool.length) particles.emitSparkles(player.position.x,player.position.y,'#91d9ff',particles.pool.length);
        g.render();
        const now=await frame(), ms=now-last;
        last=now;
        const width=g.surface.canvas.width;
        g.surface.sample(ms,true);
        if(i<90) continue;
        sizes[width]=(sizes[width]||0)+1;
        intervals.push(ms);
        minEnemies=Math.min(minEnemies,g.enemies.length);
        minParticles=Math.min(minParticles,new Set(particles.particles).size);
      }
      intervals.sort((a,b)=>a-b);
      return {
        companions:g.expedition?.pets.map(m=>({role:m.key,casts:m.casts,hits:m.hits})),
        combat:combat?{formation:g.combat.adventure.band?.troops.length,dashes:g.combat.dashes,combos:g.combat.combos,legend:g.combat.legend.casts,spells:g.combat.craft.casts}:undefined,
        trials:trials?{minAreas,peakThorns}:undefined,
        frames:intervals.length, minEnemies, minParticles, framesByWorldWidth:sizes,
        fps:+(intervals.length*1000/intervals.reduce((a,b)=>a+b)).toFixed(2),
        p95ms:+intervals[Math.floor(intervals.length*.95)].toFixed(2),
        over22ms:intervals.filter(ms=>ms>22).length,
      };
    },{squad:expedition,front,combat,trials});
    console.log(result);
    if(expedition)assert.ok(result.companions.length===1 && result.companions.every(m=>m.hits>0));
    if(combat)assert.ok(result.combat.spells>0,"Custom spell never cast");
    if(combat)assert.ok(result.combat.legend>0,"Legendary attack never fired");
    if(trials){
      assert.equal(result.trials.minAreas,5);
      assert.ok(result.trials.peakThorns>0);
    }
    assert.deepEqual(errors,[]);
    assert.ok(result.minEnemies>=240);
    assert.ok(result.minParticles>=220);
  } finally {
    await browser.close();
  }
}
benchmark().catch(e=>{console.error(e);process.exitCode=1;});
