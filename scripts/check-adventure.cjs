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

  const shot=async name=>{if(process.env.ADVENTURE_PREVIEW)await p.screenshot({path:"adventure-"+name+".jpg"});};
  const state=async name=>p.waitForFunction(n=>game.running&&game.state===n,name);

  await p.evaluate(()=>{
    const g=game;g.feedback.audio.setMuted(true);
    window.scene=i=>{
      g.startRun(false,null,false,i);
      g.player.invincibilityTime=999;g.player.xpToNextLevel=1e6;
      const a=g.combat.adventure;
      g.wilds.findBells(g);
      a.age=4.7;a.update(g,.02);
      if(!a.site)throw Error("site missing "+i+" "+g.worldMap.activeWorldId);
      return a.site.kind;
    };
    scene(null);
  });
  await p.waitForTimeout(1120);await shot("village");
  const walk=async(n=0,dash=false)=>p.evaluate(([n,dash])=>{
    const g=game,a=g.combat.adventure,s=a.site;
    const m=s.nodes[n];
    Object.assign(g.player.position,m);g.camera.snapTo(m);
    a.update(g,.02,dash?{...m}:null);
    return [s.kind,s.stage,!!s.done];
  },[n,dash]);
  await walk(0);await p.waitForTimeout(540);await shot("guard");
  await walk(1);
  assert.equal(await p.evaluate(()=>game.combat.adventure.found),true);
  const saved=await p.evaluate(()=>{
    game.player.level=5;game.combat.craft.bind(["ember","hit","fork"]);
    return JSON.stringify(game.saveData.spellBook);
  });
  await p.waitForTimeout(210);await shot("reward");await tap(203,555);await state("spellcraft");
  await p.waitForTimeout(832);await shot("fire");
  await tap(703,355);await p.waitForTimeout(834);await shot("storm");
  await tap(437,619);
  assert.deepEqual(await p.evaluate(()=>game.spellTable.ids),["ember","dash","fork"]);
  await tap(130,92);await state("playing");
  assert.equal(await p.evaluate(()=>game.combat.craft.spell.evolved),false);
  await tap(191,543);await state("spellcraft");await tap(931,332);await p.waitForTimeout(806);await shot("twin");
  await tap(438,339);
  await p.setViewportSize({width:390,height:844});await p.waitForTimeout(769);
  await shot("ice");await tap(1475,942);await state("playing");
  assert.deepEqual(await p.evaluate(()=>[game.combat.craft.spell.name,game.combat.adventure.action(game)??"",JSON.stringify(game.saveData.spellBook)]),["Icebound","",saved]);
  await p.setViewportSize({width:844,height:390});
  for(const [i,name] of [[1,"bridge"],[5,"keep"],[4,"grave"]]){
    const kind=await p.evaluate(i=>scene(i),i);assert.equal(kind,name);
    await p.waitForTimeout(505);await shot(name);
    await walk(0,name==="grave");
    await p.waitForTimeout(450);await shot(name+"-near");
    if(name==="bridge"){
      await walk(1);assert.ok(await p.evaluate(()=>game.combat.adventure.site.done));
    }else if(name==="grave"){
      await walk(1,true);await walk(2);await shot("door");await tap(174,540);
      await state("subBiome");
      await p.waitForFunction(()=>game.subBiomeSystem.phase==="active");
      await p.waitForTimeout(450);await shot("undercroft");
      await p.evaluate(()=>{
        const g=game,sys=g.subBiomeSystem;
        for(let n=0;n<2;n++){
          for(const e of g.enemies)e.isDead=true;
          sys.updateCombat(.1,g);sys.updateCombat(1.5,g);
        }
        Object.assign(g.player.position,sys.arenaCenter);
      });
      await state("playing");assert.ok(await p.evaluate(()=>game.combat.adventure.found));
    }else{
      await p.evaluate(async()=>{
        const g=game,b=g.combat.adventure.band;
        const {damageEnemy}=await import("/src/systems/EnemyDamage.js");
        damageEnemy(g,b.leader,1e7);
      });
      assert.ok(await p.evaluate(()=>game.combat.adventure.site.done));
    }
  }
  const checks=await p.evaluate(async()=>{
    const g=game;
    const {Warband}=await import("/src/systems/Warband.js");
    const {damageEnemy}=await import("/src/systems/EnemyDamage.js");
    const check=(b,msg)=>{if(!b)throw Error(msg)};
    const layouts=[];
    for(let i=0;i<10;i++){
      scene(i);const ad=g.combat.adventure;
      layouts.push(ad.site.kind);
      check(!ad.found&&!g.combat.craft.spell,"reset for "+i);
    }
    scene(null);
    const ad=g.combat.adventure,hero=g.player.position;
    const b=ad.band=new Warband(g,{x:hero.x+421,y:hero.y},"keep");
    const find=job=>b.troops.find(e=>e.order.job===job);
    check(b.troops.length===8,"recruits "+b.troops.length);
    const guard=find("guard"),bow=find("bow"),knife=find("knife");
    Object.assign(bow.position,{x:hero.x+374,y:hero.y});
    Object.assign(guard.position,{x:hero.x+260,y:hero.y});
    Object.assign(knife.position,{x:hero.x,y:hero.y+244});
    b.volley=.01;knife.order.cool=0;
    b.update(g,.04);
    check(bow.order.cover===guard,"shield cover");
    check(g.combat.hunt.adjust(bow,100,{x:1,y:0})===35,"protected");
    check(g.combat.hunt.adjust(bow,100,{x:-1,y:0})===100,"flanked");
    check(bow.order.attack?.phase==="tell"&&knife.order.attack?.phase==="tell","telegraphs");
    b.update(g,.74);
    check(knife.order.attack.phase==="dash","assassin dash");
    b.update(g,.2);check(g.hazardSystem.projectiles.length>0,"archer volley");
    damageEnemy(g,guard,1e6);
    b.raise=0;b.update(g,.04);check(b.channel,"raising");
    b.update(g,1.73);const ghost=b.troops.find(e=>e.order.ghost);
    check(ghost,"summoned soldier");
    const kills=g.killCount;
    damageEnemy(g,ghost,1e6);
    check(g.killCount===kills&&b.graves.length===0,"no repeated kill or loot");
    damageEnemy(g,find("knife"),1e6);
    b.raise=0;b.update(g,.04);check(b.ritual,"second ritual");
    damageEnemy(g,find("magus"),1e6);b.update(g,1.99);
    check(!b.ritual&&!b.troops.some(e=>e.order.ghost),"interrupt resurrection");
    damageEnemy(g,b.leader,1e6);
    check(!bow.order.cover&&!bow.order.attack&&bow.order.stagger>0,"captain stun");
    scene(1);
    const bridge=g.combat.adventure;
    const move=(m,dt)=>{Object.assign(g.player.position,m);bridge.update(g,dt)};
    move(bridge.site.nodes[0],.03);
    move(bridge.site.o,.61);
    check(bridge.site.tiles[0].gone&&g.hazardSystem.hazards.length,"bridge hazard");
    move(bridge.site.nodes[1],.31);
    check(bridge.site.swift&&bridge.found,"swift crossing");
    const total=g.coins;bridge.finish(g);
    check(g.coins===total,"double claim");
    scene(4);
    const crypt=g.combat.adventure;
    Object.assign(g.player.position,crypt.target);crypt.update(g,.02);
    check(crypt.site.stage===0,"walking cannot cleanse");
    crypt.site.stage=2;Object.assign(g.player.position,crypt.site.o);
    g.subBiomeSystem.beginEnter(g,{instanceId:"whisper",adventure:true},{id:"undercroft"});
    const sys=g.subBiomeSystem;
    sys.update(.65,g);sys.update(.65,g);
    sys.elapsed=39;sys.update(.05,g);check(sys.expired&&!sys.rewardGranted,"timeout");
    sys.restoreOverworld(g);sys.finishExit(g);
    check(!crypt.found&&crypt.site.done,"no reward on timeout");
    return layouts;
  });
  console.log("PASS formations, resurrection, site placement, hazards and timeout",checks);
  const summary=await p.evaluate(async()=>{
    const {Spellcraft}=await import("/src/systems/Spellcraft.js");
    const {damageEnemy}=await import("/src/systems/EnemyDamage.js");
    const {runeRows}=await import("/src/config/SpellRunes.js");
    const g=game;
    const check=(b,msg)=>{if(!b)throw Error(msg)};
    g.startRun(false);g.debugRun=true;
    check(!g.combat.craft.spell,"reset");
    g.player.level=5;
    g.player.invincibilityTime=999;
    g.player.xpToNextLevel=1e6;
    const counter={cases:0,wolves:0};
    const spawn=(x,y,hp)=>{
      const e=g.spawner.spawnEnemy(g,{x,y});
      e.health=e.maxHealth=hp;e.shield=null;e.role="chaser";e.isElite=false;
      return e;
    };
    for(const a of runeRows[0])for(const b of runeRows[1])for(const m of runeRows[2]){
      const ids=[a.id,b.id,m.id],label=ids.join("/");
      g.enemies.length=0;
      const c=g.combat.craft=new Spellcraft();
      c.bind(ids,true);
      const center=spawn(186,0,1),near=spawn(203,4,5000),far=spawn(411,12,5000),extra=spawn(444,-40,5000);
      const source=spawn(155,0,1);
      g.collisionSystem.prepareFrame(g.enemies);
      c.request(b.id==="hit"?"dash":"hit",center);c.update(g,.01);
      check(!c.casts,label+" unrelated trigger");
      if(b.id==="kill")damageEnemy(g,source,1e5,null,"dawn");
      else if(b.id==="hit"){source.isDead=true;damageEnemy(g,near,1,null,"dawn");}
      else {
        source.isDead=true;
        if(b.id==="dash")g.combat.travel={x:0,y:0,a:Math.PI,damage:1,branch:"fan"};
        g.combat.update(g,.016,null,b.id==="skill");
      }
      c.update(g,.01);check(c.casts===1,label+" trigger");
      const kinds=new Set();
      for(let i=0;i<82;i++){
        c.update(g,.04);
        for(const f of c.fx)kinds.add(f.kind);
        if(i===7||i===13)g.render();
      }
      check(near.health<4998&&center.isDead,label+" damage");
      check(c.wolves===1&&c.casts===1&&c.fx.length===0&&!c.events.length,label+" bounded wolf and timeline "+c.wolves);
      check(kinds.has(["dragon","spire","cloud","twin"][a.index]),label+" missing evolution");
      check(kinds.has("blast")&&kinds.has("wolf"),label+" visuals");
      if(a.id==="ice")check(near.slowTime>=2,label+" slow");
      if(a.id==="storm"||m.id==="fork")check(kinds.has("arc"),label+" chain");
      if(a.id==="ember")check(kinds.has("coal"),label+" ground");
      if(m.id==="pull")check(kinds.has("pull"),label+" pull");
      if(m.id==="meteor")check(kinds.has("mark"),label+" delay");
      c.request(b.id,near);c.update(g,.03);check(c.casts===1,label+" cooldown");
      c.update(g,6.2);c.request(b.id,near);c.update(g,.03);check(c.casts===2,label+" repeat");
      c.clear();check(!c.fx.length&&!c.events.length&&!c.pending,"transition");
      counter.cases++;counter.wolves+=c.wolves;
    }

    return counter;
  });
  console.log("Evolved spell timelines",summary);
  console.log("PASS field missions, touch swap, rotation, preview, undercroft");
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
