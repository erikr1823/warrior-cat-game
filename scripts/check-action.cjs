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
  const shot=async name=>{if(process.env.CAMPAIGN_PREVIEW)await p.screenshot({path:name+".jpg"});};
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
  const approach=await p.evaluate(()=>{
    const b=game.breakables, o=b.visible.find(o=>o.id===-1);
    if(!o)throw Error("Missing supplies");
    game.player.invincibilityTime=60;
    Object.assign(game.player.position,{x:o.x-116,y:o.y});
    game.camera.snapTo(game.player.position);
    return o.key;
  });
  await tap(1545,925);
  assert.ok(await p.evaluate(key=>game.breakables.broken.has(key),approach));
  await shot("smashed");
  assert.ok(await p.evaluate(key=>!game.breakables.visible.some(o=>o.key===key),approach));
  const test=await p.evaluate(async()=>{
    const {Projectile}=await import("/src/entities/Projectile.js");
    const {creature}=await import("/src/assets/patrol/KingdomArt.js");
    const {drawCreature}=await import("/src/assets/patrol/CreatureMotion.js");
    game.startRun(false,null,false,2);
    game.render();
    const b=game.breakables,o=b.visible.find(o=>o.id===5);
    if(!o)throw Error("Missing crystal");
    const e=game.spawner.spawnEnemy(game,{x:o.x+100,y:o.y});
    const hp=e.health;
    const s=new Projectile(o.x+85,o.y,{x:1,y:0},{speed:1700});
    game.projectiles.push(s);
    b.update(game,.1,null,false);
    const xp=game.xpGems.length;
    b.update(game,.1,null,false);
    if(!xp||xp!==game.xpGems.length||!s.alive||e.health>=hp)throw Error("Crystal burst");
    const other=b.visible.find(a=>!b.broken.has(a.key));
    if(!other)throw Error("Second prop missing");
    Object.assign(game.player.position,{x:other.x+100,y:other.y});
    b.update(game,.1,{x:other.x-100,y:other.y},false);
    if(!b.broken.has(other.key))throw Error("Dash");
    const canvas=document.createElement("canvas");
    canvas.width=8*120;canvas.height=16*118;
    const ctx=canvas.getContext("2d");
    for(let id=0;id<16;id++){
      const art=creature(id);
      for(let i=0;i<8;i++){
        drawCreature(ctx,art,{animTime:(i+.1)/8/(id===5?3.2:1.35),stride:(i+.1)/8,isMoving:true,velocity:{x:-1}},60+i*120,67+id*118,105);
      }
      if(art.frames.filter(Boolean).length!==8)throw Error("Pose missing "+id);
    }
    game.startRun(false,null,false,3);
    if(game.breakables.broken.size)throw Error("Reset");
    const r=game.campaign;
    r.step=r.points.length;r.phase="boss";r.summon(game);
    return [r.guardian.type,game.survivalTime,game.player.health];
  });
  await p.waitForFunction(()=>game.entrance?.age>.75);
  await shot("guardian-mobile");
  assert.deepEqual(await p.evaluate(()=>[game.entrance.boss.type,game.survivalTime,game.player.health]),test);
  await tap(1530,1025);
  await p.waitForFunction(()=>!game.entrance&&game.survivalTime>0);
  await p.evaluate(()=>{
    game.startRun(false,null,false,9);
    const r=game.campaign;
    r.step=r.points.length;r.phase="boss";r.summon(game);
  });
  await p.waitForFunction(()=>game.entrance?.age>.65);
  await shot("guardian-final");
  await p.setViewportSize({width:390,height:844});
  await p.waitForTimeout(310);
  await tap(1530,1025);
  await p.waitForFunction(()=>!game.entrance&&game.survivalTime>0);
  await p.evaluate(()=>{game.startRun(false,null,false,0);game.spawner.getBossDirector().spawnBoss(game);});
  await p.waitForFunction(()=>game.entrance?.age>.5);
  await p.waitForFunction(()=>!game.entrance&&game.survivalTime>0);
  assert.ok(await p.evaluate(()=>game.running));
  console.log("PASS 128 poses, skill, projectile sweep, dash, loot, reset, intro freeze, touch skip, portrait rotation and auto-resume");
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
