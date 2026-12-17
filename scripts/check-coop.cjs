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
    p.on("console",m=>{if(m.type()==="error"&&!m.text().includes("Failed to load resource"))errors.push(m.text().slice(0,250))});
    await p.route("**/*",async route=>{
      const u=new URL(route.request().url());
      if(!["127.0.0.1","localhost"].includes(u.hostname))return route.abort();
      if(u.pathname!=="/src/main.js")return route.continue();
      const r=await route.fetch();
      await route.fulfill({response:r,body:(await r.text()).replace("game.start();","window.game=game;game.start();")});
    });
    const tap=async(x,y)=>{
      const b=await p.locator("#game-canvas").boundingBox();
      await p.touchscreen.tap(b.x+b.width*x/1920,b.y+b.height*y/1080);
      await p.waitForTimeout(145);
    };
    await p.goto(origin);await p.waitForFunction(()=>window.game?.running);
    await p.keyboard.press("Enter");await p.waitForFunction(()=>game.state==="warriorsDen");
    await tap(1370,958);await p.waitForFunction(()=>game.warriorsDen.activeTab==="expedition");
    return {p,tap};
  }
  const {p:h,tap}=await start();
  await h.waitForTimeout(300);
  // PREVIEW
  assert.deepEqual(await h.evaluate(async()=> (await import("/src/systems/ExpeditionRoster.js")).squadRoster(game.saveData).map(p=>p.name)),["Odin","Bruce","Whiskers","Minnie"]);
  const {p:g,tap:guestTap}=await start();
  await tap(1002,915);await h.locator("#create-room").tap();
  await h.waitForFunction(()=>document.querySelector("#room-code")?.textContent.length===8);
  const code=await h.locator("#room-code").textContent();
  await guestTap(1002,915);await g.fill("#invite",code);await g.locator("#join-room").tap();
  await h.waitForFunction(()=>game.expedition?.partner?.remote);
  await g.waitForFunction(()=>game.coop?.frame && game.coop.seq>2);
  const full=await g.evaluate(async code=>(await fetch("http://127.0.0.1:8787/room",{method:"POST",body:JSON.stringify({op:"join",code})})).status,code);
  assert.equal(full,409);
  const initial=await h.evaluate(()=>game.expedition.partner.position.x);
  const b=await g.locator("canvas").last().boundingBox();
  const cdp=await g.context().newCDPSession(g);
  const pt=(x,y,id)=>({x:b.x+x*b.width/960,y:b.y+y*b.height/540,id});
  const touch=(type,touchPoints)=>cdp.send("Input.dispatchTouchEvent",{type,touchPoints});
  await touch("touchStart",[pt(100,413,1)]);
  await touch("touchMove",[pt(176,413,1)]);
  await touch("touchStart",[pt(176,413,1),pt(873,399,2)]);
  await h.waitForFunction(()=>game.expedition.partner.dashCD>0);
  await g.waitForTimeout(340);
  await touch("touchEnd",[]);
  assert.ok(await h.evaluate(x=>game.expedition.partner.position.x>x+55,initial));
  await g.touchscreen.tap(b.x+b.width*.77,b.y+b.height*.81);
  await h.waitForFunction(()=>game.expedition.partner.spellCD>0);
  await h.evaluate(()=>{game.expedition.nextTrial=0;game.player.invincibilityTime=5;});
  await h.waitForFunction(()=>game.expedition.trial?.split);
  await g.waitForTimeout(280);
  await h.evaluate(()=>{game.player.xp=game.player.xpToNextLevel;game.processLevelUps();});
  await g.waitForFunction(()=>game.coop.frame?.draft);
  await g.touchscreen.tap(b.x+b.width*.25,b.y+b.height*.5);
  await h.waitForFunction(()=>game.expedition.draft?.pick===0);
  await h.keyboard.press("1");
  await h.waitForFunction(()=>game.state==="playing"&&game.expedition.partner.talents[0]===1);
  await g.waitForFunction(()=>game.coop.state==="playing");
  assert.ok(await g.evaluate(()=>game.running&&game.coop.touch));
  await h.evaluate(()=>{game.expedition.trial.left=.01;});
  await h.waitForFunction(()=>game.expedition.result);
  await g.setViewportSize({width:390,height:844});await g.waitForTimeout(300);
  await g.waitForFunction(()=>game.coop.seq>6);
  await h.evaluate(()=>{
    game.expedition.partner.invincibilityTime=90;game.survivalTime=29.2;game.player.invincibilityTime=90;
    game.player.xpToNextLevel=9999;
    game.collisionSystem.handleChestCollisions=()=>{};
  });
  await h.waitForFunction(()=>game.expedition?.gate?.count===3);
  await h.waitForTimeout(540);
  // GATE
  const locked=await h.evaluate(async()=>{
    const gate=game.expedition.gate;
    const {damageEnemy}=await import("/src/systems/EnemyDamage.js");
    for(const e of gate.guards)damageEnemy(game,e,100000);
    game.survivalTime=61;
    Object.assign(game.player.position,gate.p);
    Object.assign(game.expedition.partner.position,{x:gate.p.x+260,y:gate.p.y});
    return gate.guards.every(e=>e.isDead);
  });
  assert.ok(locked);
  await h.waitForFunction(()=>game.expedition.gate?.inside===1);
  await h.waitForTimeout(230);
  assert.ok(await h.evaluate(()=>game.biomeTime<60 && game.expedition.gate.hold===0));
  assert.equal(await h.evaluate(()=>game.expedition.pets.length),1);
  await h.evaluate(async()=>{
    const {hurtPartner}=await import("/src/systems/DuoLife.js");
    const m=game.expedition.partner;
    m.invincibilityTime=0;
    Object.assign(m.position,game.expedition.gate.p);
    hurtPartner(game,999);
  });
  await g.waitForFunction(()=>game.coop.meta?.down);
  await h.waitForFunction(()=>game.expedition.rescue?.progress>.48);
  assert.ok(await g.evaluate(()=>game.running&&game.coop.frame.rescue));
  assert.ok(await h.evaluate(()=>game.player.health>0 && game.expedition.gate.hold===0 && game.expedition.gate.inside===1));
  await h.waitForFunction(()=>game.expedition.revives===1);
  assert.ok(await h.evaluate(()=>{
    const m=game.expedition.partner;
    game.player.invincibilityTime=0;
    game.player.takeDamage(999,m.position,game);
    return game.player.downed&&m.invincibilityTime>0&&m.health===Math.ceil(m.maxHealth/2);
  }));
  await h.waitForFunction(()=>game.expedition.revives===2);
  await h.evaluate(()=>{game.player.invincibilityTime=game.expedition.partner.invincibilityTime=90;});
  await h.waitForFunction(()=>game.expedition.extractions===1 && game.biomeTime>60);
  await h.evaluate(()=>{game.survivalTime=90+game.spawner.overtime});
  await h.waitForFunction(()=>game.expedition.gate?.end===120);
  await h.evaluate(()=>game.expedition.gate.left=.01);
  await h.waitForFunction(()=>game.state==="gameOver" && game.runSummary.missedGate);
  await tap(925,895);await h.waitForFunction(()=>game.state==="playing"&&game.expedition.partner.remote);
  await g.keyboard.press("Escape");
  await h.waitForFunction(()=>!game.coop&&!game.expedition.partner.remote);
  await h.evaluate(()=>game.abandonRun());
  for(const i of [3,4]){
    await tap(619,82);
    await h.locator("#pet-slot"+i).tap();
    await h.fill("#pet-name","Pet "+i);
    await h.setInputFiles("#pet-file",require("node:path").resolve(__dirname,"..","src","assets","patrol","bruce.webp"));
    await h.waitForFunction(()=>document.querySelector("#pet-align").textContent==="Manual crop");
    await h.locator("#pet-align").tap();
    await h.locator("#pet-save").tap();
    await h.waitForSelector("#pet-workshop",{state:"detached"});
  }
  await h.reload();await h.waitForFunction(()=>window.game?.running);
  const names=await h.evaluate(async()=>{
    const {petsReady}=await import("/src/assets/patrol/PetSkins.js");await petsReady;
    return (await import("/src/systems/ExpeditionRoster.js")).squadRoster(game.saveData).map(p=>p.name);
  });
  assert.deepEqual(names,["Pet 4","Pet 3","Whiskers","Minnie"]);
  await h.keyboard.press("Enter");await h.waitForFunction(()=>game.state==="warriorsDen");
  for(const i of [3,4]){
    await tap(619,82);await h.locator("#pet-slot"+i).tap();
    await h.locator("#pet-remove").tap();await h.locator("#pet-remove").tap();
    await h.waitForSelector("#pet-workshop",{state:"detached"});
  }
  assert.deepEqual(await h.evaluate(async()=> (await import("/src/systems/ExpeditionRoster.js")).squadRoster(game.saveData).map(p=>p.name)),["Odin","Bruce","Whiskers","Minnie"]);
  assert.deepEqual(errors,[]);
  console.log("PASS two phone clients, four presets, swapping and restoring originals, invite, full room, native rendering, guest upgrade, joystick + dash, burst, timed trial, independent HP, mutual rescue inside gate, rotation, locked gate, floor advance, timeout, retry, guest leave, AI takeover");
 }finally{await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
