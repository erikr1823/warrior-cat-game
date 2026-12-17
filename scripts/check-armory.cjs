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
  const shot=async name=>{if(process.env.FORGE_PREVIEW)await p.screenshot({path:name+".jpg"});};
  await p.waitForTimeout(480);
  await p.keyboard.press("Enter");
  await p.waitForFunction(()=>game.state==="warriorsDen");
  await p.waitForTimeout(550);await shot("smith-den");
  const open=async()=>{
    await tap(353,84);
    await p.waitForFunction(()=>game.warriorsDen.activeTab==="armory");
    await p.waitForTimeout(400);
  };
  await open();
  await shot("smith-new");
  const data=()=>p.evaluate(()=>game.saveData.armory);
  assert.equal((await data()).ore,12);
  await tap(1610,740);
  assert.equal((await data()).pets.bruce.equipped[4],4);
  await tap(690,442);await tap(1600,740);await tap(1600,740);
  await tap(835,442);await tap(1600,740);await tap(1600,740);
  await tap(1600,850);
  let a=await data();
  assert.deepEqual(a.pets.bruce.equipped,[0,1,-1,-1,4]);
  assert.equal(a.levels[1],1);
  assert.equal(a.ore,3);
  await tap(264,223);
  await tap(1590,965);await tap(1590,965);
  assert.equal((await data()).levels[1],1);
  await tap(976,443);await tap(1610,740);
  await tap(1610,967);assert.equal((await data()).levels[2],0);
  await tap(1610,967);assert.equal((await data()).levels[2],-1);
  await tap(1110,81);await tap(1445,718);
  assert.equal((await data()).pets.guardian.path,1);
  await p.setViewportSize({width:390,height:844});await p.waitForTimeout(390);
  await tap(1186,213);await tap(1390,808);
  assert.equal((await data()).pets.odin.path,1);
  await p.setViewportSize({width:844,height:390});await p.waitForTimeout(350);
  await p.reload();await p.waitForFunction(()=>window.game?.running);
  assert.equal((await data()).pets.odin.path,1);
  assert.deepEqual((await data()).pets.bruce.equipped,[0,1,-1,-1,4]);
  await p.keyboard.press("Enter");await p.waitForFunction(()=>game.state==="warriorsDen");
  await open();await tap(726,223);await tap(1155,76);await shot("smith-tree");
  await tap(136,85);await tap(433,757);await p.waitForFunction(()=>game.state==="playing");
  await p.waitForTimeout(380);
  assert.ok(await p.evaluate(()=>game.running&&game.awakening.set===0));
  await shot("smith-field");
  const drops=await p.evaluate(async()=>{
    const {damageEnemy}=await import("/src/systems/EnemyDamage.js");
    const {normalizeArmory,transaction,tier,items}=await import("/src/systems/Armory.js");
    if(normalizeArmory({pets:{guardian:{equipped:[19,2,-5,{},0]}}}).pets.guardian.equipped.some(id=>id>=0))throw Error("Bad gear");
    for(let i=0;i<10;i++){
      game.startRun(false,null,false,i);
      const boss=game.spawner.getBossDirector().spawnBoss(game);
      damageEnemy(game,boss,999999);
      if(game.saveSystem.load().armory.levels[i+10]!==0)throw Error("Drop "+i);
    }
    game.startRun(false,null,false,9);
    const a=game.saveData.armory,ore=a.ore;
    damageEnemy(game,game.spawner.getBossDirector().spawnBoss(game),999999);
    if(a.ore!==ore+12)throw Error("Duplicate");
    game.startRun(false,null,false,9);
    damageEnemy(game,game.spawner.getBossDirector().spawnBoss(game),999999);
    for(let i=0;i<3;i++)if(!transaction(a,a.pets.bruce,19,"temper"))throw Error("Temper");
    if(transaction(a,a.pets.bruce,19,"temper")||tier(items[19],3)!=="Mythic")throw Error("Cap");
    game.returnToMainMenu();game.enterDen();return a.levels.slice(10);
  });
  assert.equal(drops.length,10);
  await open();
  await p.evaluate(()=>{
    const a=game.saveData.armory;a.pets.guardian.equipped=[15,16,17,18,19];
    for(const pet of Object.values(a.pets))pet.xp=920;
  });
  await tap(266,214);await tap(1274,893);await shot("smith-dragon");
  for(let i=0;i<4;i++){
    await tap(260+i*456,219);await tap(130,81);await tap(441,754);
    await p.waitForFunction(()=>game.state==="playing");
    assert.equal(await p.evaluate(()=>game.awakening.role),i);
    await p.evaluate(()=>{
      const a=game.awakening;
      a.charge=100;game.player.invincibilityTime=90;game.player.health=50;game.player.xpToNextLevel=999999;
      game.enemies=[];
      for(let k=0;k<6;k++){
        const e=game.spawner.spawnEnemy(game,{x:game.player.position.x+100+k*15,y:game.player.position.y});
        e.health=e.maxHealth=99999;
      }
    });
    if(i===1)await p.keyboard.press("v");else await tap(1742,556);
    await p.waitForFunction(()=>game.awakening.active>0);
    await p.waitForTimeout(340);await shot("ultimate"+i);
    const checks=await p.evaluate(()=>[game.running,game.awakening.charge===0,game.enemies.some(e=>e.maxHealth===99999&&e.health<99999),
      game.awakening.wolves.length,game.player.health]);
    assert.deepEqual(checks.slice(0,3),[true,true,true]);
    if(i===3)assert.equal(checks[3],5);
    if(i===2)assert.ok(checks[4]>50);
    await p.evaluate(()=>{game.returnToMainMenu();game.enterDen();});await open();
  }
  console.log("PASS equipment, forge, ore, protection, path choice, rotation, reload, 10 drops, Mythic, four ultimates");
  await tap(152,83);
  await tap(593,81);
  await p.locator("#pet-slot1").tap();
  await p.locator("#pet-bramblepaw").tap();
  await p.fill("#pet-name","Maple");
  await p.setInputFiles("#pet-file",require("node:path").join(__dirname,"..","src","assets","patrol","bruce.webp"));
  await p.waitForFunction(()=>document.querySelector("#pet-align").textContent==="Manual crop");
  const photo=p.locator("#pet-photo");await photo.scrollIntoViewIfNeeded();
  const box=await photo.boundingBox();
  for(const x of [.476,.514])await p.touchscreen.tap(box.x+x*box.width,box.y+.069*box.height);
  await p.locator("#pet-save").tap();
  await p.waitForSelector("#pet-workshop",{state:"detached"});
  await open();await tap(1630,751);await tap(1160,88);await tap(742,357);
  assert.equal((await data()).pets.bramblepaw.role,0);
  await p.reload();await p.waitForFunction(()=>window.game?.running);
  await p.keyboard.press("t");await p.waitForFunction(()=>game.menu.page==="town");
  await tap(393,78);
  await p.waitForFunction(()=>game.warriorsDen.activeTab==="armory"&&game.state==="warriorsDen");
  await tap(144,75);
  await p.waitForFunction(()=>game.menu.page==="town"&&game.state==="menu");
  await p.evaluate(()=>game.startRun(false,null,false,0));
  assert.deepEqual(await p.evaluate(()=>[game.awakening.role,game.awakening.name,game.awakening.gear[4]]),[0,"Maple",4]);
  assert.ok(await p.evaluate(()=>game.running));
  console.log("PASS custom pet class and gear after reload, town shortcut and return");
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
