const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const origin=process.env.COOP_TEST_ORIGIN||"http://127.0.0.1:8787";
async function run(){
 const browser=await chromium.launch({executablePath:process.env.PATROL_CHROMIUM});
 try{
  const errors=[];
  async function start(){
    const p=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true});
    p.setDefaultTimeout(8000);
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

  const shot=async name=>{if(process.env.ROAD_PREVIEW)await p.screenshot({path:"road-"+name+".jpg"});};
  await p.waitForTimeout(400);
  await p.evaluate(async()=>{
    const {damageEnemy}=await import("/src/systems/EnemyDamage.js");
    const g=game;
    g.feedback.audio.setMuted(true);
    g.startRun(false);
    g.player.xpToNextLevel=1e7;
    g.player.invincibilityTime=10;
    g.survivalTime=52;
    const boss=g.spawner.bossDirector.spawnBoss(g);
    g.entrance=null;
    boss.position={x:320,y:72};
    damageEnemy(g,boss,999999);
  });
  await p.waitForTimeout(244);await shot("fall");
  await p.waitForFunction(()=>game.state==="crossroads");
  await p.waitForTimeout(330);
  const before=await p.evaluate(()=>[game.combat.roads.options[1].chapter.world,game.survivalTime]);
  await shot("fork");
  await tap(1335,485);
  assert.equal(await p.evaluate(()=>game.combat.roads.selected),1);
  await shot("chosen");
  await p.setViewportSize({width:390,height:844});await p.waitForTimeout(345);
  await shot("rotated");
  assert.equal(await p.evaluate(()=>game.survivalTime),before[1]);
  await tap(960,939);
  await p.waitForFunction(()=>game.state!=="crossroads");
  assert.equal(await p.evaluate(()=>game.worldMap.activeWorldId),before[0]);
  await p.setViewportSize({width:844,height:390});await p.waitForTimeout(335);
  await p.evaluate(()=>{
    const g=game;
    g.saveData.startingWeapon="holyPulse";
    g.startRun(false);g.player.invincibilityTime=20;g.player.xpToNextLevel=1e6;
    g.weaponSystem.addWeapon("lightningMark",g);
    g.weaponSystem.levelUpWeapon("holyPulse");
    g.weaponSystem.levelUpWeapon("lightningMark");
    g.player.level=3;
    g.player.xp=g.player.xpToNextLevel;g.processLevelUps();g.chooseUpgrade(0);
    g.player.level=6;g.player.xp=g.player.xpToNextLevel;g.processLevelUps();
  });
  await p.waitForTimeout(410);
  assert.equal(await p.evaluate(()=>game.levelUpChoices[2]?.id),"eruption");
  await shot("legend");
  await tap(1433,902);
  assert.ok(await p.evaluate(()=>!game.upgradeSystem.canRedraw()&&game.levelUpChoices[2]?.id==="eruption"),"keep the legend and redraw the other cards");
  await p.waitForTimeout(250);await shot("redraw");
  await tap(1433,530);
  await p.waitForFunction(()=>game.combat.legend.form?.id==="eruption");
  await p.evaluate(()=>{
    for(let i=0;i<15;i++){
      const e=game.spawner.spawnEnemy(game,{x:Math.cos(i*2.4)*355,y:Math.sin(i*2.4)*263});
      e.spawnTime=0;e.health=e.maxHealth=10000;
    }
    for(const w of game.weaponSystem.weapons.values())w.timer=0;
    game.combat.legend.next=0;
  });
  await p.waitForTimeout(430);await shot("storm");
  await p.keyboard.press("Escape");await p.waitForTimeout(320);await shot("pause");
  await p.keyboard.press("Escape");await p.waitForTimeout(170);
  console.log(await p.evaluate(async()=>{
    const g=game;
    const {forms}=await import("/src/systems/LegendaryForms.js");
    const {damageEnemy}=await import("/src/systems/EnemyDamage.js");
    const {paths}=await import("/src/systems/Crossroads.js");
    const {guardians}=await import("/src/config/BiomeBosses.js");
    const check=(ok,msg)=>{if(!ok)throw Error(msg)};
    g.saveSystem.save=()=>{};
    const results={};
    for(const f of forms){
      g.saveData.startingWeapon=f.pair[0];
      g.startRun(false);
      g.weaponSystem.addWeapon(f.pair[1],g);
      for(const id of f.pair)g.weaponSystem.levelUpWeapon(id);
      const l=g.combat.legend;
      l.take(g,f);
      check(!l.form,"premature offer");
      g.player.level=8;
      l.take(g,f);
      check(l.form===f,"form "+f.id);
      const p=g.player.position;
      const foes=[100,150].map(d=>{
        const e=g.spawner.spawnEnemy(g,{x:p.x+d,y:p.y});
        e.spawnTime=0;e.health=e.maxHealth=1e5;
        return e;
      });
      g.collisionSystem.prepareFrame(g.enemies);
      l.dash(g,p,{x:p.x-160,y:p.y});
      for(const w of g.weaponSystem.weapons.values())l.cast(g,w,foes[0].position);
      for(let i=0;i<36;i++){
        g.combat.clock+=.05;l.update(g,.05);
        if(i===0||i===6)g.render();
      }
      results[f.id]=foes.reduce((n,e)=>n+1e5-e.health,0);
      check(results[f.id]>0&&l.casts===1,"hit "+f.id);
      if(f.id==="phoenix"){
        g.player.isDead=true;g.player.health=0;g.endRun();
        check(!g.player.isDead&&g.player.health===Math.ceil(.35*g.player.maxHealth)&&l.spent&&!l.revive(g),"rebirth");
      }
    }
    function fork(n){
      const h=g.combat.roads,b=g.spawner.bossDirector.spawnBoss(g);
      g.entrance=null;
      check(b&&b.guardian.world===g.worldMap.activeWorldId,"guardian "+n);
      const curve=guardians[n-1];
      if(n<=10)check(b.maxHealth===Math.round(curve.maxHealth*(3.45+curve.index*.48)),"floor health "+n+" "+b.maxHealth);
      damageEnemy(g,b,9999999);
      check(h.pending&&!h.open(g),"victory grace");
      g.survivalTime+=3;
      check(h.open(g),"open "+n);
      return h;
    }
    for(const id of [...Object.keys(paths),"offering"]){
      g.startRun(false);g.player.xpToNextLevel=1e7;
      const h=fork(1);
      const key=id==="offering"?"haven":id;
      h.selected=0;h.options[0]={...h.options[0],id:key,path:paths[key]};
      g.coins=14;h.offer=id==="offering";g.player.health=1;
      const dash=g.player.dashCooldownScale;
      h.travel(g);
      check(g.chests.some(c=>c.tier==="boss"&&c.position.x===g.player.position.x&&c.position.y===g.player.position.y),"boss loot");
      if(key==="haven"){
        if(h.offer){
          check(g.coins===2&&g.player.health===1&&g.player.dashCooldownScale<dash,"dash blessing");
          h.release(g);check(Math.abs(g.player.dashCooldownScale-dash)<.0001,"blessing reset");
        }else check(g.player.health===1+Math.ceil(.25*g.player.maxHealth)&&g.coins===14,"rest");
      }else if(key==="wild"){
        const e={position:g.player.position,speed:100};h.modify(e);
        for(let i=0;i<25;i++)h.kill(g,e);
        check(g.coins===18&&e.speed===118,"curse");
      }else{
        g.survivalTime+=5;h.update(g);
        const hunters=()=>g.enemies.filter(e=>e.road===h.active&&!e.isDead);
        check(hunters().length===(key==="crypt"?1:2),"hunter timing "+key);
        g.survivalTime+=10;h.update(g);
        const gear=g.saveData.armory,count=()=>gear.levels.slice(5,10).filter(l=>l>=0).length;
        const prev=count(),ore=gear.ore;
        for(const e of hunters())damageEnemy(g,e,999999);
        check(h.captains===2,"both captains "+key);
        if(key==="crypt")check(g.chests.some(c=>c.tier==="rare"),"rare reward");
        else check(count()===prev+1||gear.ore>=ore+8,"elite reward");
      }
    }
    g.startRun(false);g.player.xpToNextLevel=1e7;
    const visited=[];
    for(let n=1;n<=14;n++){
      const world=g.worldMap.activeWorldId;
      visited.push(world);
      const h=fork(n);
      check(h.options[0].id!==h.options[1].id,"duplicate paths "+n);
      h.selected=n%2;
      const time=g.survivalTime;
      h.travel(g);
      check(g.state==="playing"&&g.survivalTime===time,"travel timing");
      check(g.worldMap.activeWorldId===h.active.chapter.world,"route "+n);
      check(g.spawner.waveDirector.waveAt(g.biomeTime).id===n+1,"floor "+n);
      g.removeDeadEntities();
    }
    check(new Set(visited.slice(0,10)).size===10&&visited[9]==="boneCrypt","guardian order");
    g.startRun(true);check(g.combat.roads&&!g.combat.legend.form&&!g.spawner.waveDirector.route,"nightmare reset");
    g.startRun(false,null,false,0);check(!g.combat.roads&&g.combat.legend,"campaign");
    return {results,visited};
  }));
  assert.equal(await p.evaluate(()=>game.running),true);
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
