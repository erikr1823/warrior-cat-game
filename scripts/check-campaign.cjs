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
  await p.evaluate(()=>game.endRun());
  await p.waitForFunction(()=>game.state==="gameOver");
  assert.equal(await p.evaluate(()=>game.saveData.journey.cleared),0);
  await tap(1213,920);
  async function finish(i,replay=false){
    await playing(i);
    await p.waitForTimeout(160);
    const report=await p.evaluate(async()=>{
      const {damageEnemy}=await import('/src/systems/EnemyDamage.js');
      const {regionalEnemy}=await import('/src/assets/patrol/KingdomArt.js');
      const r=game.campaign;
      game.player.invincibilityTime=999;
      const e=game.spawner.spawnEnemy(game);
      const animal=regionalEnemy(e)?.animal;
      const world=game.cachedRenderWorld.id;
      let from=r.origin;
      if(r.required!==9+2*r.index||r.points.length!==2+Math.floor(r.index/2))throw Error("Difficulty");
      for(const point of r.points){
        if(Math.hypot(from.x-point.x,from.y-point.y)<1100+r.index*120)throw Error("Route spacing");
        from=point;
      }
      for(let k=0;k<r.points.length;k++){
        Object.assign(game.player.position,r.goal);
        const step=r.step;
        for(let j=0;j<360&&step===r.step;j++){
          r.update(game,.1);
          if(r.phase==="hunt"&&r.hunted<r.quota){
            const mob=game.spawner.spawnEnemy(game,{x:r.goal.x+300,y:r.goal.y});
            damageEnemy(game,mob,999999);
          }
        }
        if(r.step===step)throw Error("Unfinished hold");
        if(r.guardian?.isEcho){
          const before=game.saveData.kingdom.restored.length;
          damageEnemy(game,r.guardian,999999);
          if(r.won||r.phase!=="road"||before!==game.saveData.kingdom.restored.length)throw Error("Early credit");
        }
      }
      if(r.bosses!==(r.index>=7?3:r.index>=2?2:1))throw Error("Missing boss");
      if(!r.guardian)throw Error([r.index,r.phase,r.step,r.progress,game.state].join("/"));
      r.update(game,5);
      const boss=r.guardian.type;
      game.player.xp=0;
      game.render();
      damageEnemy(game,r.guardian,999999);
      game.update(.016);
      return [world===r.chapter.world,animal,boss,r.chapter.boss.id,r.won,r.first,game.saveSystem.load().journey.cleared];
    });
    console.log(i+1,report);
    assert.deepEqual(report,[true,true,report[3],report[3],true,!replay,replay?10:i+1]);
    await p.waitForFunction(()=>game.state==="gameOver");
  }
  for(let i=0;i<10;i++){
    await finish(i);
    if(i===9)await shot("shattered-end");
    await tap(1213,920);
  }
  await p.waitForFunction(()=>game.menu.page==="town");
  await p.waitForTimeout(470);
  await shot("shattered-town");
  await tap(760,85);
  await p.waitForFunction(()=>game.menu.page==="campaign");
  await p.reload();
  await p.waitForFunction(()=>window.game?.running);
  assert.equal(await p.evaluate(()=>game.saveData.journey.rescues),3);
  await p.setViewportSize({width:390,height:844});
  await p.waitForTimeout(400);
  await tap(960,544);
  await p.waitForFunction(()=>game.menu.page==="campaign");
  await tap(201,890);
  await tap(1570,916);
  await finish(0,true);
  await tap(627,915);
  await p.waitForFunction(()=>game.state==="menu"&&game.menu.page==="campaign");
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
