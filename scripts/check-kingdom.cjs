// Chromium touch test for restoration, migration, effects and persistence.
// Only in-memory browser profiles. Real game code, accelerated boss spawns.
// Block all off-origin requests including the leaderboard.
const assert=require("node:assert/strict");
const {chromium}=require("playwright");
const origin="http://127.0.0.1:8765";
async function run(){
  const browser=await chromium.launch({executablePath:process.env.PATROL_CHROMIUM||undefined});
  try{
    const p=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true});
    const errors=[];
    p.setDefaultTimeout(7500);
    p.on("pageerror",e=>errors.push(e.message));
    p.on("console",m=>{if(m.type()==="error"&&!m.text().startsWith("Failed to load resource"))errors.push(m.text());});
    await p.route("**/*",async route=>{
      const url=new URL(route.request().url());
      if(url.origin!==origin)return route.abort();
      if(url.pathname!=="/src/main.js")return route.continue();
      const response=await route.fetch();
      const body=(await response.text()).replace("game.start();","window.game=game; game.start();");
      await route.fulfill({response,body});
    });
    const wait=(s,m)=>p.waitForFunction(([s,m])=>window.game?.running && game.state===s &&
      (!m || game.menu.page===m),[s,m]);
    const tap=async(x,y)=>{
      const r=await p.locator("#game-canvas").boundingBox();
      const [a,b]=r.width>r.height?[x/1920,y/1080]:[1-y/1080,x/1920];
      await p.touchscreen.tap(r.x+a*r.width,r.y+b*r.height);
      await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
    };
    const ready=()=>p.waitForFunction(()=>[game.menu.town.art,game.menu.town.projectArt].every(i=>i?.complete && i.naturalWidth));
    const data=()=>p.evaluate(()=>game.saveData.kingdom);
    await p.goto(origin);await wait("menu","main");
    assert.deepEqual((await data()).restored,[]);
    await tap(960,667);await wait("menu","town");await ready();
    await tap(1677,1005);await wait("menu","kingdom");
    await tap(1417,870);
    assert.equal((await data()).favor,null);
    await tap(276,134);await wait("menu","town");
    await tap(966,222);await wait("playing");
    const restorations=await p.evaluate(async()=>{
      const {damageEnemy}=await import("/src/systems/EnemyDamage.js");
      const {guardians}=await import("/src/config/BiomeBosses.js");
      const director=game.spawner.getBossDirector();
      function clear(i){
        game.survivalTime+=4;
        const enemy=director.spawnBoss(game);
        if(enemy?.type!==guardians[i].id)throw Error("Unexpected guardian "+i);
        game.entrance=null;
        damageEnemy(game,enemy,100000);
        if(!enemy.isDead)throw Error("Guardian survived");
      }
      game.debugRun=true;clear(0);game.debugRun=false;
      const roads=game.combat.roads;
      roads.reset(game);
      if(game.saveSystem.load().kingdom.restored.length)throw Error("Debug credit");
      for(let i=0;i<guardians.length;i++){
        clear(i);
        const saved=game.saveSystem.load().kingdom;
        if(saved.restored.length!==i+1 || !saved.restored.includes(guardians[i].id))throw Error("Missing credit "+i);
        if(!director.announcement.text.includes("RESTORED"))throw Error("Missing announcement");
        // Biome time stops at the exit until the player chooses a destination.
        game.survivalTime+=3;
        if(!roads.open(game))throw Error("Missing crossroads "+i);
        roads.selected=roads.options.findIndex(o=>o.chapter.index===(i+1)%guardians.length);
        if(roads.selected<0)throw Error("Missing route after "+i);
        roads.travel(game);
      }
      clear(0);
      game.endRun();
      return game.runSummary.restorations;
    });
    assert.equal(restorations.length,10);
    await wait("gameOver");await p.waitForFunction(()=>game.ui.townReportButton);
    await tap(859,366);await wait("menu","town");await ready();
    assert.equal((await data()).unseen.length,10);
    await tap(503,419);await wait("menu","kingdom");
    assert.equal(await p.evaluate(()=>game.menu.kingdom.selected.id),"briarhart");
    await tap(1417,868);assert.equal((await data()).favor,"briarhart");
    await tap(274,135);await wait("menu","town");
    await tap(1408,391);await wait("menu","kingdom");
    await tap(1280,869);assert.equal((await data()).favor,"vesper");
    await tap(1550,869);assert.equal((await data()).favor,"moonveil");
    await p.setViewportSize({width:390,height:844});await p.waitForTimeout(240);
    await tap(869,873);await tap(1418,872);
    const worn=await data();assert.equal(worn.crown,true);assert.equal(worn.favor,"moonveil");
    await p.reload();await wait("menu","main");assert.deepEqual(await data(),worn);
    await tap(960,666);await wait("menu","town");await ready();
    await tap(965,216);await wait("playing");
    assert(await p.evaluate(()=>{
      const g=game;
      g.player.invincibilityTime=0;
      g.weaponSystem.hero.cast(g,true);
      return g.player.royalCrown && g.player.invincibilityTime===1.4;
    }));
    const checks=await p.evaluate(async()=>{
      const {normalizeKingdom}=await import("/src/systems/Kingdom.js");
      const g=game;
      const equip=(id)=>{
        g.saveData.kingdom.favor=id;
        g.startRun(true);
        g.weaponSystem.hero.update(g,0);
        return {dash:g.player.dashCooldownScale, speed:g.player.speed, health:g.player.maxHealth,
          pickup:g.player.pickupRadius, cd:g.weaponSystem.hero.duration, ...g.runModifiers};
      };
      const base=equip(null);
      const near=(a,b)=>Math.abs(a-b)<1e-6;
      const results=[
        near(equip("ironmane").dash,base.dash*.9),
        near(equip("vesper").cd,base.cd*.84),
        near(equip("akhru").pickup,base.pickup*1.2),
        near(equip("mourningWing").health,base.health+12),
        near(equip("caldera").speed,base.speed*.95),
        near(equip("caldera").damageMultiplier,base.damageMultiplier*1.12),
        near(equip("lexara").attackSpeedMultiplier,base.attackSpeedMultiplier*1.07),
        near(equip("blighttail").xpMultiplier,base.xpMultiplier*1.08),
        near(equip("rimehide").speed,base.speed*1.09),
      ];
      equip("briarhart");
      const hero=g.player;
      hero.invincibilityTime=0;
      hero.takeDamage(hero.health-15,{x:0,y:1},g);
      results.push(hero.health===15+Math.round(hero.maxHealth*.2));
      hero.invincibilityTime=0;hero.takeDamage(hero.health-10,{x:0,y:1},g);
      results.push(hero.health===10);
      const corrupt=normalizeKingdom({restored:["ironmane","ironmane","other"],favor:"moonveil",crown:true});
      results.push(corrupt.restored.length===1 && !corrupt.favor && !corrupt.crown);
      // Exercise the real old-save loader with shared and overlapping seals.
      const old=g.saveSystem.load(); delete old.kingdom;old.totalCoins=651;
      old.heroMastery.odin.seals=["ironmane","briarhart"];old.heroMastery.bramblepaw.seals=["ironmane","vesper"];
      localStorage.setItem("lanternfallSaveV1",JSON.stringify(old));
      const loaded=g.saveSystem.load();
      results.push(loaded.kingdom.restored.join(",")==="ironmane,briarhart,vesper" && loaded.totalCoins===651);
      return results;
    });
    assert(checks.every(Boolean),JSON.stringify(checks));assert.deepEqual(errors,[]);
    console.log("PASS 10 boss restorations, debug and duplicate exclusions, legacy migration, reload, phone rotation, both spells, crown and all favors.");
  }finally{await browser.close();}
}
run().catch(error=>{console.error(error);process.exitCode=1;});
