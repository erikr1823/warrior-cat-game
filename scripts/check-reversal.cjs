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

  const shot=async name=>{if(process.env.REVERSAL_PREVIEW)await p.screenshot({path:"new-"+name+".jpg",quality:94});};
  await p.waitForTimeout(480);
  await p.evaluate(()=>game.feedback.audio.setMuted(true));
  await tap(951,659);await p.waitForTimeout(510);
  const leader=await p.evaluate(()=>game.menu.town.hero.slot);
  await tap(960,660);
  const first=await p.evaluate(()=>game.menu.town.speech?.line);
  assert.ok(first);
  await shot("town");
  await tap(960,660);
  const second=await p.evaluate(()=>{const t=game.menu.town;return [t.hero.slot,t.hero.x,t.hero.y,t.destination,t.speech?.line]});
  assert.deepEqual(second.slice(0,4),[leader,960,754,null]);assert.notEqual(second[4],first);
  await tap(349,160);
  await p.waitForTimeout(450);await shot("den");
  await tap(260,880);
  await p.waitForFunction(()=>game.warriorsDen.activeTab==="mastery");
  const seals=await p.evaluate(()=>game.warriorsDen.layout.seals);
  assert.equal(seals.length,10);
  for(const b of seals){
    await tap(b.x+50,b.y+54);
    assert.equal(await p.evaluate(()=>game.warriorsDen.selectedSeal),b.id);
  }
  await shot("tactics");
  await tap(1735,80);
  await p.waitForFunction(()=>game.warriorsDen.activeTab==="overview");
  await tap(400,746);await p.waitForFunction(()=>game.state==="playing");
  await p.waitForTimeout(620);await shot("start");
  await p.evaluate(async()=>{
    const g=game;
    const {guardians}=await import("/src/config/BiomeBosses.js");
    const {damageEnemy}=await import("/src/systems/EnemyDamage.js");
    const {hurtPlayer}=await import("/src/systems/HazardSystem.js");
    window.heroes=guardians;
    window.hit=damageEnemy;
    window.hurt=hurtPlayer;
    g.running=false;
    window.simulate=(index,night=false)=>{
      g.startRun(night);g.debugRun=true;
      const b=g.spawner.bossDirector.spawnBoss(g,heroes[index]);
      const p=g.player.position;
      b.position={x:p.x-359,y:p.y};
      g.entrance=null;g.spawner.bossDirector.announcement=null;
      g.survivalTime=48;g.bossActive=true;g.player.invincibilityTime=0;
      g.collisionSystem.prepareFrame(g.enemies);
      b.bossPhase=2;b.health=b.maxHealth*.54;
      const t=b.trial;
      for(let i=0;i<54;i++)t.wave.update(g,t,1/60,null);
      if(!t.wave.current)throw Error("No wave "+index);
      return {t,p,g,b};
    };
    const verify=(ok,msg)=>{if(!ok)throw Error(msg)};
    for(let index=0;index<10;index++){
      for(const choice of ["hit","gap","dash"]){
        const {t,p,b}=simulate(index,index%2===1);
        const start=g.player.health;
        const w=t.wave.current;
        if(choice==="gap"){
          p.x=w.x+360*Math.cos(w.a);p.y=w.y+360*Math.sin(w.a);
        }
        const dt=index%2===0?1/60:1/24;
        let age=0;
        while(t.wave.current&&age<4){
          const dash=choice==="dash"&&w.r>276;
          const from=dash?{...p}:null;
          if(dash){g.player.dashDuration=index%2?.13:0;p.x-=dt*920;}
          t.wave.update(g,t,dt,from);age+=dt;
        }
        verify(!t.wave.current&&age>1,"pulse not resolved");
        verify((g.player.health<start)===(choice==="hit"),"wrong wave hit "+choice);
        verify(g.combat.reversals===Number(choice==="dash"),"wrong reversal");
        verify(g.combat.perfects===Number(choice==="dash"),"wrong dodge credit");
        verify((t.exposed>0&&t.stun>0)===(choice==="dash"),"wrong exposure");
      }
    }
    const {t,p,b}=simulate(0);t.wave.current.left=.42;
    g.render();
  });
  await p.waitForTimeout(180);await p.evaluate(()=>game.render());await shot("tell");
  await p.evaluate(()=>{const g=game,t=g.combat.hunt.trial;t.wave.current.left=-.5;t.wave.current.r=246;g.render()});
  await shot("rim");
  await p.evaluate(()=>{
    const g=game;
    for(const element of ["ember","ice","shade","storm"]){
      g.startRun(false);g.debugRun=true;g.player.level=6;
      const p=g.player.position,craft=g.combat.craft;
      const enemy=g.spawner.bossDirector.spawnBoss(g,heroes[0]);
      enemy.isBoss=false;enemy.trial=null;g.entrance=null;
      const q={x:p.x+80,y:p.y};enemy.position={...q,x:q.x+25};
      g.collisionSystem.prepareFrame(g.enemies);
      craft.bind([element,"hit","echo"]);
      craft.request("hit",enemy);craft.update(g,.01);craft.update(g,.3);
      if(!craft.rune)throw Error("No mark");
      const before=enemy.health;
      if(element==="ice")g.hazardSystem.spawnProjectile(q.x,q.y,{x:1,y:0});
      craft.update(g,.1,null);
      if(craft.crossings)throw Error("Ordinary walk consumed mark");
      g.player.dashDirection={x:1,y:0};
      const from={...p};p.x+=208;
      craft.update(g,.02,from);
      if(craft.crossings!==1||craft.rune)throw Error("Missed dash");
      if(element==="storm"&&enemy.health===before)throw Error("No chain");
      if(element==="ice"&&(g.hazardSystem.projectiles.length||!enemy.slowTime))throw Error("Ice failed");
      if(element==="shade"&&!craft.fx.some(f=>f.kind==="twin"))throw Error("Missing decoy");
      if(element==="ember"&&!craft.events.some(e=>e.kind==="flame"))throw Error("Missing fire");
      craft.update(g,1,from);if(craft.rune||craft.crossings!==1)throw Error("Repeat paid twice");
    }
    g.startRun(false);g.debugRun=true;
    g.player.level=7;
    const p=g.player.position,craft=g.combat.craft;
    const q={x:p.x+243,y:p.y-115};
    craft.bind(["ice","dash","pull"]);
    craft.blast(g,{kind:"strike",point:q,power:42});
    g.render();
  });
  await p.waitForTimeout(260);await p.evaluate(()=>game.render());await shot("rune");
  await p.evaluate(()=>{
    const g=game,c=g.combat.craft;c.update(g,3);
    if(c.rune)throw Error("Rune persisted");
    const {b,p}=simulate(0);b.trial.wave.current=null;
    for(const id of ["dawn","blade","ember","storm","rune"])hit(g,b,44,null,id);
    const floor={x:p.x,y:p.y,kind:"lava"};
    for(const at of [floor,{...floor,kind:"circle"},{...floor,vx:2},{...floor,kind:"crownWave"}]){
      g.player.invincibilityTime=0;hurt(g,at.kind==="crownWave"?999:12,at);
    }
    if(g.state!=="gameOver"||g.battleReport.hits.length!==3||g.battleReport.hits.at(-1).name!=="Crown wave")throw Error("Death report failed");
    if(g.runSummary.damageTaken!==g.player.maxHealth)throw Error("Excess damage credited "+g.runSummary.damageTaken);
    const dealt=Object.values(g.battleReport.damage).reduce((a,b)=>a+b,0);
    if(Math.round(dealt)!==g.runSummary.damageDealt)throw Error("Attack total mismatch");
    g.running=true;requestAnimationFrame(t=>g.loop(t));
  });
  await p.waitForTimeout(310);await shot("results");
  await tap(1430,140);await p.waitForFunction(()=>game.battleReport.open);await shot("report");
  await p.setViewportSize({width:390,height:844});await p.waitForTimeout(290);await tap(1520,152);
  assert.equal(await p.evaluate(()=>game.battleReport.open),false);
  await tap(957,890);await p.waitForFunction(()=>game.state==="playing");
  assert.ok(await p.evaluate(()=>!game.battleReport.hits.length&&!game.combat.craft.rune));
  await p.evaluate(()=>{game.startRun(false,null,false,0);game.endRun()});
  await p.waitForTimeout(180);await tap(1313,265);await p.waitForFunction(()=>game.battleReport.open);
  await p.keyboard.press("Escape");await p.waitForFunction(()=>!game.battleReport.open);
  assert.deepEqual(errors,[]);
  console.log("PASS 30 guardian trials, four rune dashes, result/rotation, reset and campaign.");
 }finally{await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
