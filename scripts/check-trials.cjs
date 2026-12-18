const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const origin=process.env.COOP_TEST_ORIGIN||"http://127.0.0.1:8787";
async function run(){
 const browser=await chromium.launch({executablePath:process.env.PATROL_CHROMIUM});
 try{
  const errors=[];
  async function start(){
    const p=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true});
    p.setDefaultTimeout(15000);
    p.on("pageerror",e=>{console.error(e.stack);errors.push(e.stack)});
    p.on("console",m=>{if(m.type()==="error"&&!m.text().includes("Failed to load resource"))console.log(m.text().slice(0,250))});
    await p.route("**/*",async route=>{
      const u=new URL(route.request().url());
      if(!["127.0.0.1","localhost"].includes(u.hostname))return route.abort();
      if(u.pathname!=="/src/main.js")return route.continue();
      const r=await route.fetch();
      await route.fulfill({response:r,body:(await r.text()).replace("game.start();","window.game=game;game.start();")});
    });
    const tap=async(x,y)=>{
      const b=await p.locator("#game-canvas").boundingBox();
      if(b.height>b.width) await p.touchscreen.tap(b.x+b.width*(1-y/1080),b.y+b.height*x/1920);
      else await p.touchscreen.tap(b.x+b.width*x/1920,b.y+b.height*y/1080);
      await p.waitForTimeout(145);
    };
    await p.goto(origin);await p.waitForFunction(()=>window.game?.running);
    return {p,tap};
  }
  const {p,tap}=await start();
  const shot=async name=>{if(process.env.TRIAL_PREVIEW)await p.screenshot({path:name+".jpg",quality:95})};
  const state=async name=>p.waitForFunction(n=>game.state===n,name);
  await p.waitForTimeout(480);
  await p.evaluate(()=>game.feedback.audio.setMuted(true));
  await p.keyboard.press("t");
  await p.waitForFunction(()=>game.menu.page==="town"&&game.menu.town.art.naturalWidth);
  await tap(480,1009);await tap(896,85);await p.waitForTimeout(340);await shot("yard");
  const saves=()=>p.evaluate(()=>[JSON.stringify(game.saveData),localStorage.getItem("lanternfallSaveV1")]);
  const before=await saves();
  await tap(173,671);await p.waitForTimeout(420);await shot("rivals");
  await tap(1713,573);await tap(1570,909);
  assert.equal(await p.evaluate(()=>game.state),"menu");
  await tap(970,383);await tap(1510,910);await state("playing");
  await p.waitForTimeout(770);await shot("spar");
  await p.keyboard.press("Escape");await state("paused");await shot("rest");
  await tap(935,612);await state("playing");
  await p.evaluate(async()=>{
    const {damageEnemy}=await import("/src/systems/EnemyDamage.js");
    window.kill=damageEnemy;
    kill(game,game.rematch.foe,999999);
  });
  await state("gameOver");await shot("victory");
  assert.ok(await p.evaluate(()=>game.rematch.won&&!game.chests.length&&!game.runSummary));
  await tap(1200,774);await state("playing");
  await p.evaluate(()=>{game.endRun()});await state("gameOver");
  assert.equal(await p.evaluate(()=>game.rematch.won),false);
  await tap(690,770);await state("menu");
  assert.deepEqual(await saves(),before);
  await p.setViewportSize({width:390,height:844});await p.waitForTimeout(315);
  await tap(1510,743);await tap(1110,894);await state("playing");
  await p.waitForTimeout(1140);await shot("drill");
  await p.evaluate(()=>{
    const g=game,b=g.rematch.foe,t=b.trial;
    if(!g.rematch.drill||!g.nightmare||g.enemies.length!==1)throw Error("Not a drill");
    kill(g,b,99999);if(b.isDead)throw Error("Drill target died");
    for(let k=0;k<3;k++){
      const p=g.player.position;
      p.x=b.position.x+300;p.y=b.position.y;
      t.wave.current={...b.position,a:Math.PI,width:.4,prev:300,r:289,speed:457,left:-.6};
      g.player.dashDuration=.05;g.player.dashRewarded=false;
      g.update(1/60);
    }
  });
  await state("gameOver");await tap(689,770);await state("menu");
  assert.deepEqual(await saves(),before);
  await p.setViewportSize({width:844,height:390});await p.waitForTimeout(320);
  await p.evaluate(async()=>{
    const g=game,mode=g.menu.town.district.practice;
    const {guardians}=await import("/src/config/BiomeBosses.js");
    for(const def of guardians){
      mode.boss=def;mode.hard=false;mode.drill=false;mode.begin(g);
      if(mode.foe.guardian!==def||g.worldMap.activeWorldId!==def.world)throw Error("Wrong rival "+def.id);
      for(let i=0;i<120;i++)g.update(1/45);
      g.render();if(!g.running||g.enemies.length!==1)throw Error("Stray spawn "+def.id);
      kill(g,mode.foe,999999);g.update(1/45);
      if(!mode.won)throw Error("Failed victory "+def.id);
    }
  });
  await tap(690,770);await state("menu");assert.deepEqual(await saves(),before);
  console.log("PASS all ten rematches, locked rivals, victory/loss, retry, saves, drill, pause and rotation");
  await tap(191,94);await tap(177,86);
  await p.evaluate(()=>{
    const g=game;
    g.startRun(false);g.player.xpToNextLevel=1e6;
    window.victory=()=>{
      g.survivalTime+=5;
      const boss=g.spawner.bossDirector.spawnBoss(g);g.entrance=null;
      if(!boss)throw Error("no guardian");
      kill(g,boss,999999);
      g.chests.length=0; // Boss chests would pause the simulation while testing the wager.
      const r=g.combat.roads;
      if(!r.pending)throw Error("Travel not ready");
      g.survivalTime+=2.4;g.state="playing";r.open(g);
    };
    victory();
  });
  await state("crossroads");await p.waitForTimeout(420);
  for(const [n,id] of ["ash","moon","thorn"].entries()){
    await tap(470,480);await tap(381,936);await tap(379+n*550,533);
    assert.equal(await p.evaluate(()=>game.combat.roads.preview.id),id);
    if(!n)await shot("oaths");
    await tap(1401,919);await shot("road"+n);await tap(965,941);await p.waitForFunction(()=>game.state!=="crossroads");
    assert.equal(await p.evaluate(()=>game.state),"playing");
    await p.evaluate(()=>{game.combat.roads.curse.next=.04;game.player.invincibilityTime=10});
    await p.waitForTimeout(320);await shot("curse"+n);
    await p.evaluate(id=>{
      const g=game,r=g.combat.roads;
      if(r.curse?.info.id!==id)throw Error("wrong curse");
      if(id==="moon"){
        const c=r.curse;if(!c.ghost)throw Error("no pursuer");
        const p=g.player.position;c.ghost={...p};c.update(g,.01,{x:p.x+76,y:p.y});
        if(c.ghost||c.next!==5)throw Error("failed to banish");
      }else if(!g.hazardSystem.hazards.some(h=>h.curse?.id===id))throw Error("missing marks");
      victory();
      if(r.curse||!g.saveData.trials.banners.includes(id))throw Error("missing trophy");
    },id);
    await p.waitForTimeout(304);
  }
  await shot("earned");
  await p.evaluate(()=>{game.returnToMainMenu();game.menu.navigate("town",game)});
  await p.waitForTimeout(490);await shot("square");
  await tap(480,1009);await tap(1243,90);await shot("home");
  await tap(255,388);assert.equal(await p.evaluate(()=>game.saveData.trials.wear),"ash");
  const book=await p.evaluate(()=>game.saveSystem.load().trials);
  assert.deepEqual(book.banners,["ash","moon","thorn"]);assert.equal(book.wear,"ash");
  console.log("PASS three optional curses, pursuit, banishment, banners, saving and equipping");
  assert.deepEqual(errors,[]);
 } finally {await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
