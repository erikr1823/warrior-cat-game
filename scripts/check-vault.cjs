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
  const shot=async name=>{if(process.env.VAULT_PREVIEW)await p.screenshot({path:name+".jpg"});};
  await p.waitForTimeout(480);
  await shot("shattered-start");
  await tap(960,544);
  await p.waitForFunction(()=>game.menu.page==="campaign");
  await p.waitForTimeout(650);
  await shot("campaign-map");
  await tap(622,857);
  assert.equal(await p.evaluate(()=>game.menu.campaign.selected),1);
  await tap(1570,916);
  assert.equal(await p.evaluate(()=>game.menu.campaign.selected),0);
  const playing=i=>p.waitForFunction(n=>game.campaign?.index===n&&game.state==="playing",i);
  await tap(1570,916);
  await playing(0);
  await p.waitForTimeout(650);
  await shot("shattered-field");
  await p.evaluate(async()=>{
    const {damageEnemy}=await import('/src/systems/EnemyDamage.js');
    const p=game.player,pieces=game.breakables;
    p.invincibilityTime=120;
    const o=pieces.visible[0];
    game.vault.discover(game,true);
    game.vault.discover(game,true);
    if(game.vault.door||game.vault.props)throw Error("Early vault");
    game.vault.next=0;
    game.chestDropSystem.nextEliteChest=60;
    pieces.shatter(game,o);
    game.vault.discover(game,false);
    const e=game.spawner.spawnEnemy(game,{x:p.position.x-290,y:p.position.y+55});
    e.isEliteModified=true;e.modifierColor="#80eaff";
    damageEnemy(game,e,999999);
    if(!game.vault.guard||game.vault.near(game))throw Error("Missing lock");
    damageEnemy(game,game.vault.guard,999999);
    if(!game.vault.door||!game.feedback.finishes.souls.some(s=>s.life>0))throw Error("Missing vault or soul");
  });
  await p.waitForTimeout(290);
  await shot("elite-fall");
  await p.evaluate(()=>Object.assign(game.player.position,game.vault.door));
  await p.waitForTimeout(250);
  await shot("vault-entrance");
  const enter=async()=>{
    await tap(992,680);
    await p.waitForFunction(()=>game.state==="vault");
  };
  await enter();
  const snapshot=()=>p.evaluate(()=>[game.survivalTime,game.campaign.progress,game.coins,game.player.health]);
  const before=await snapshot();
  await tap(960,588);await p.waitForTimeout(400);
  await shot("vault-room");
  assert.deepEqual(await snapshot(),before);
  await tap(202,103);
  await p.waitForFunction(()=>game.state==="playing");
  await enter();
  await p.setViewportSize({width:390,height:844});await p.waitForTimeout(375);
  await tap(465,618);
  assert.equal(await p.evaluate(()=>game.vault.selected),0);
  const coins=await p.evaluate(()=>game.coins);
  await tap(955,970);
  await p.waitForFunction(()=>game.state==="playing");
  assert.equal(await p.evaluate(()=>game.coins),coins+18);
  assert.ok(await p.evaluate(()=>{
    const v=game.vault;
    for(let i=0;i<4;i++)v.discover(game,false);
    return !v.door&&v.claimed.size===1;
  }));
  await p.setViewportSize({width:844,height:390});await p.waitForTimeout(260);
  for(const i of [1,2]){
    await p.evaluate(async i=>{
      game.startRun(false,null,false,i);
      const v=game.vault;
      v.next=0;
      for(let j=0;j<4;j++)v.discover(game,false);
      const {damageEnemy}=await import("/src/systems/EnemyDamage.js");
      damageEnemy(game,v.guard,999999);
      Object.assign(game.player.position,v.door);
      game.player.health=35;game.player.invincibilityTime=50;
    },i);
    await p.waitForTimeout(300);
    await p.keyboard.press("f");
    await p.waitForFunction(()=>game.state==="vault");
    const hp=await p.evaluate(()=>game.player.maxHealth);
    await p.keyboard.press(String(i+1));
    await p.waitForFunction(n=>game.vault.selected===n,i);
    await p.keyboard.press("Enter");
    await p.waitForFunction(()=>game.state!=="vault");
    if(i===1)assert.ok(await p.evaluate(old=>game.player.maxHealth===old+5&&game.player.health>35,hp));
    else await p.waitForFunction(()=>game.state==="levelUp");
  }
  const weather=await p.evaluate(()=>{
    const names=[];
    for(let i=0;i<10;i++){
      game.startRun(false,null,false,i);
      const f=game.front,p=game.player;
      p.health=20;p.dashCooldown=4;game.weaponSystem.hero.remaining=4;
      const e=game.spawner.spawnEnemy(game,{x:p.position.x+80,y:p.position.y});
      e.maxHealth=e.health=999;
      f.update(game,10);
      f.update(game,.4);
      game.render();
      f.update(game,.55);
      if(!f.marks[0]?.used)throw Error("No pulse "+i);
      if(f.effect==="bolt"&&e.health>=999||f.effect==="slow"&&!e.slowTime||
         f.effect==="heal"&&p.health<=20||f.effect==="dash"&&p.dashCooldown||
         f.effect==="skill"&&game.weaponSystem.hero.remaining>=4)throw Error(f.name);
      names.push(f.name);
      f.update(game,10);
      if(f.active||f.marks.length)throw Error("Still active");
    }
    return names;
  });
  assert.equal(new Set(weather).size,10);
  await p.evaluate(()=>{game.startRun(false,null,false,8);game.front.update(game,10);});
  await p.waitForTimeout(480);
  await shot("ice-weather");
  console.log("PASS elite death, vault clues, touch rotation, freeze, leave, three rewards, duplicate exclusion, ten fronts",weather);
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
