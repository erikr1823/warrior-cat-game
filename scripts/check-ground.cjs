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
    p.on("pageerror",e=>errors.push(e.stack));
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
  const shot=async name=>{if(process.env.TRIAL_PREVIEW)await p.screenshot({path:name+".jpg",quality:96});};
  await p.waitForTimeout(450);
  await p.evaluate(async()=>{
    const {enemyFooting}=await import("/src/systems/Footing.js");
    window.testEnemyFooting=enemyFooting;
    const {parcel}=await import("/src/assets/environment/Bastions.js");
    const {trialBook,awardBanner,curses}=await import("/src/systems/TrialBook.js");
    const g=game;
    g.feedback.audio.setMuted(true);g.startRun(false);g.debugRun=true;
    window.check=(ok,msg)=>{if(!ok)throw Error(msg)};
    check(!awardBanner(g,curses[1])&&!g.saveData.trials.banners.length,"Debug reward leaked");
    const invalid=trialBook({last:"x",banners:["ash","ash","evil"],wear:"thorn"});
    check(invalid.wear===null&&invalid.banners.length===1&&!invalid.last,"Save validation");
    window.pools=()=>parcel("castleCourtyard",0,0)?.pools;
    window.scene=index=>{
      g.startRun(false,null,false,index);
      g.debugRun=true;g.player.invincibilityTime=200;
      g.wilds.findBells(g);
      const a=g.combat.adventure;
      a.age=4.7;a.update(g,.02);
      check(!!a.site,"No site");
      return a;
    };
  });
  await p.waitForFunction(()=>window.pools()?.length>2);
  await p.evaluate(()=>{
    const g=game;
    g.running=false;
    g.startRun(false);g.debugRun=true;
    const ground=g.combat.ground, water=pools()[0],mud=pools()[1],lava=pools()[2];
    const hero=g.player,p=hero.position;
    const magnets=g.magnetSystem;
    check(magnets.trySpawn(g,3800,0,"enemy"),"First magnet failed");
    check(magnets.trySpawn(g,250,0,"enemy"),"Distant pickup prevented new drops");
    check(!magnets.trySpawn(g,300,0,"enemy"),"Nearby duplicate magnet");
    g.bossRewardSystem.spawnGuaranteedMagnet(g,450,0);
    const living=magnets.pickups.filter(m=>!m.isDead);
    check(living.length===1&&Math.abs(living[0].position.x-450)<19,"Guaranteed magnet lost");
    magnets.collectMagnetPickup(living[0],g);
    check(magnets.isBurstActive()&&!magnets.hasGroundMagnet(),"Pickup failed");
    for(const x of [water,mud,lava]){
      Object.assign(p,{x:x.x,y:x.y});ground.touch(g,p,"ice");
      g.footing.update(g,1.2);
      check(!g.footing.pool&&g.footing.speed===1&&hero.health===hero.maxHealth,"ice not safe");
      ground.update(g,6);g.footing.update(g,.01);
      check(g.footing.pool===x,"surface did not thaw");
    }
    const e=g.spawner.spawnEnemy(g,{x:water.x,y:water.y});
    e.health=e.maxHealth=2000;
    Object.assign(e.position,{x:lava.x,y:lava.y});
    ground.touch(g,lava,"ice");
    testEnemyFooting(g,e,.8);
    check(e.health===2000,"frozen lava still burned enemies");
    ground.clear();testEnemyFooting(g,e,.8);
    check(e.health<2000,"thawed lava failed to burn enemies");
    Object.assign(e.position,{x:water.x,y:water.y});e.health=2000;
    g.collisionSystem.prepareFrame(g.enemies);
    ground.touch(g,water,"storm");ground.update(g,.01);
    check(e.health<2000,"water did not conduct");
    g.hazardSystem.spawnProjectile(water.x,water.y,{x:1,y:0});
    ground.touch(g,water,"ember");ground.update(g,.01);
    check(!g.hazardSystem.projectiles.length,"steam did not absorb shot");
    ground.touch(g,water,"shade");ground.update(g,.01);
    check(e.slowTime>0,"mire did not slow");
    const health=e.health;ground.clear();
    const q={x:131,y:-85};
    Object.assign(e.position,q);g.collisionSystem.prepareFrame(g.enemies);
    ground.touch(g,q,"ember");ground.update(g,.08);
    check(e.health===health,"embers preempted the primary strike");
    ground.update(g,.59);
    check(e.health<health,"fire did not burn");
    for(let j=0;j<19;j++)ground.touch(g,{x:j*292,y:5},"ember");
    check(ground.areas.length===5,"unbounded areas");
    ground.clear();
    Object.assign(p,{x:0,y:0});g.camera.snapTo(p);
    g.combat.craft.bind(["ice","hit","echo"]);
    g.combat.craft.blast(g,{kind:"strike",point:water,power:20});
    check(ground.frozen(g,water),"spell failed");
    ground.touch(g,q,"ember");g.render();
  });
  await p.waitForTimeout(330);await p.evaluate(()=>game.render());await shot("frozen-pond");
  await p.evaluate(()=>{
    const g=game,a=scene(1),s=a.site;
    const p=g.player.position;
    Object.assign(p,s.nodes[0]);a.update(g,.01);g.camera.snapTo(s.o);
    check(s.stage===1&&s.tiles.length===3,"bridge not triggered");
    g.combat.craft.bind(["ice","dash","pull"]);
    g.combat.dash(g);g.combat.update(g,.04,{...p},false);
    check(s.frozen>4,"dash failed");
    a.update(g,1.4);
    check(!s.tiles.some(t=>t.gone),"bridge broke while frozen");
    g.render();
  });
  await p.waitForTimeout(460);await p.evaluate(()=>game.render());await shot("frozen-bridge");
  await p.evaluate(()=>{
    const g=game;let a=g.combat.adventure;
    a.update(g,5);a.update(g,1.5);
    check(a.site.tiles.every(t=>t.gone),"bridge did not thaw");
    a=scene(null);
    g.combat.ground.touch(g,a.target,"storm");
    check(a.site.stage===1&&a.site.first!==undefined,"bell failed");
    a=scene(4);Object.assign(g.player.position,a.site.o);a.update(g,.1);
    check(a.band,"missing band");a.band.ritual={time:1};
    g.combat.ground.touch(g,a.site.o,"shade");
    check(a.site.silenced&&a.band.raise>=5&&!a.band.ritual,"magus not interrupted");
    a=scene(5);Object.assign(g.player.position,a.site.o);a.update(g,.1);
    check(a.band.troops.some(e=>e.shield!=null),"no shields");
    g.combat.ground.touch(g,a.site.o,"ember");
    check(a.site.scorched&&!a.band.troops.some(e=>e.shield!=null),"shields held");
    g.startRun(false);check(!g.combat.ground.areas.length,"ground persisted");
    check(!g.combat.roads.curse&&!g.combat.roads.bound,"curse persisted");
  });
  console.log("PASS field reactions, ice/thaw, storm, steam, mire, damage, 5-area cap, four sites, reset and save validation");
  assert.deepEqual(errors,[]);
 } finally {await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
