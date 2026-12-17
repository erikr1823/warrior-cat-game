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

  const shot=async name=>{if(process.env.COMBAT_PREVIEW)await p.screenshot({path:name+".jpg"});};
  await p.evaluate(()=>{
    game.saveData.startingWeapon="orbitingBlade";
    game.startRun(true);
    game.player.invincibilityTime=120;
    game.player.xpToNextLevel=1e7;
  });
  await p.waitForTimeout(450);
  await tap(1765,814);
  await p.waitForFunction(()=>game.combat.dashes===1&&!game.combat.travel);
  assert.equal(await p.evaluate(()=>game.combat.style.name),"Mooncut");
  async function earn(level){
    await p.evaluate(n=>{
      const g=game;
      g.player.level=n-1;g.player.xp=g.player.xpToNextLevel;g.processLevelUps();
    },level);
    await p.waitForFunction(()=>game.state==="levelUp");
    await p.waitForTimeout(380);
    return p.evaluate(()=>game.levelUpChoices.map(c=>c.id));
  }
  const one=await earn(4);
  assert.equal(await p.evaluate(()=>game.upgradeSystem.canRedraw()),false);
  await shot("battle-four");
  await tap(960,545);
  assert.ok(await p.evaluate(id=>game.combat.relics.has(id)&&game.state==="playing",one[1]));
  await p.setViewportSize({width:390,height:844});
  await p.waitForTimeout(330);
  const two=await earn(15);
  assert.equal(new Set([...one,...two]).size,6);
  await shot("battle-fifteen");
  await tap(1436,540);
  assert.ok(await p.evaluate(id=>game.combat.relics.has(id)&&game.combat.relics.size===2,two[2]));
  await p.setViewportSize({width:844,height:390});await p.waitForTimeout(350);
  await p.keyboard.press("Escape");await p.waitForTimeout(290);
  await shot("battle-notes");await p.keyboard.press("Escape");
  await p.waitForTimeout(290);
  await p.evaluate(()=>{
    const g=game,p=g.player.position;
    g.combat.stones.active.length=0;
    for(let i=0;i<3;i++)g.combat.stones.spawn(g,p.x+(i-1)*260,p.y+160,i);
    g.combat.stones.active.forEach(s=>s.until=.94);
  });
  await p.waitForTimeout(200); await shot("battle-crystals");
  const result=await p.evaluate(async()=>{
    let seed=136;
    Math.random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
    const g=game,check=(ok,msg)=>{if(!ok)throw Error(msg);};
    const {damageEnemy}=await import("/src/systems/EnemyDamage.js");
    const {hurtPlayer}=await import("/src/systems/HazardSystem.js");
    const {relics,reactions,elements}=await import("/src/config/CombatPaths.js");
    const {paths}=await import("/src/config/Arsenal.js");
    const {guardians}=await import("/src/config/BiomeBosses.js");
    const setup=(id="arcaneBolt")=>{
      g.saveData.startingWeapon=id;
      g.startRun(false);
      g.feedback.audio.setMuted(true);
      g.player.xpToNextLevel=1e7;
      return g.combat;
    };
    const foe=(x=100,y=0)=>{
      const e=g.spawner.spawnEnemy(g,{x:g.player.position.x+x,y:g.player.position.y+y});
      e.health=e.maxHealth=1e5;
      e.spawnTime=0;
      g.collisionSystem.prepareFrame(g.enemies);
      return e;
    };
    const shoot=(x,y)=>g.hazardSystem.spawnProjectile(x,y,{x:-1,y:0},{damage:5});
    const pick=(c,id)=>c.relics.set(id,relics.find(r=>r.id===id));
    let branches=0;
    for(const [id,path] of Object.entries(paths)){
      for(const [branch] of path.branches){
        const c=setup(id),w=c.weapon(g);
        check(c.relics.size===0&&c.dashes===0,"run reset");
        const draft=g.upgradeSystem.getChoices(3,g);
        const spec=draft.find(v=>v.branch===branch);
        check(spec?.combatHint,"missing hint "+branch);
        g.upgradeSystem.applyUpgrade(g,spec);
        check(w.branch===branch,"branch "+branch);
        const targets=[foe(200),foe(232),foe(261),foe(298)];
        targets[0].isElite=true;
        shoot(215,60);
        const p=g.player;
        p.aimDirection={x:1,y:0};
        check(p.tryDash({getMovementVector:()=>({x:1,y:0})}),"start dash");
        c.dash(g);
        check(!p.tryDash({getMovementVector:()=>({x:1,y:0})}),"cooldown");
        p.position.x+=165;p.dashDuration=0;
        c.update(g,.18,null,false);
        if(id==="arcaneBolt"){
          check(g.projectiles.length===(branch==="fan"?3:1),"bolt count");
          if(branch==="lance")check(g.projectiles[0].pierce===8,"lance pierce");
        }else{
          const hit=targets.filter(e=>e.health<e.maxHealth).length;
          check(hit===(branch==="hunt"?2:4),"hits "+branch+" "+hit);
        }
        if(branch==="guard")check(!g.hazardSystem.projectiles.length,"guard");
        if(branch==="echo")check(c.pending.some(f=>f.kind==="bell"),"double pulse");
        if(branch==="ward")check(p.invincibilityTime>=.45,"ward");
        if(branch==="hunt")check(targets[0].health<targets[1].health,"hunt");
        g.weaponSystem.update(.02,g);g.render();
        branches++;
      }
    }
    for(const pair of Object.keys(reactions).map(Number)){
      const c=setup(),e=foe();
      const [a,b]=Object.keys(elements).filter(k=>pair&elements[k]);
      damageEnemy(g,e,1,null,a);damageEnemy(g,e,1,null,a);
      check(!c.pending.length,"same element");
      damageEnemy(g,e,1,null,b);
      const hp=e.health;
      c.update(g,.01,null,false);
      check(c.combos===1&&e.health<hp,"missing reaction "+pair);
      g.render();
      for(let i=0;i<16;i++)c.update(g,.1,null,false);
      check(c.combos===1&&!c.pending.length,"recursion "+pair);
    }
    const c=setup(),p=g.player;
    pick(c,"mirror");pick(c,"rift");
    p.invincibilityTime=4;
    hurtPlayer(g,8,p.position);
    check(c.perfects===0,"ordinary i-frames");
    shoot(p.position.x+230,p.position.y);
    p.dashDuration=.14;p.dashCooldown=1.44;
    hurtPlayer(g,8,p.position);hurtPlayer(g,8,p.position);
    c.update(g,.01,null,false);
    check(c.perfects===1&&p.dashCooldown===0&&g.projectiles.length===1&&!g.hazardSystem.projectiles.length,"perfect dash volley");
    g.projectiles.length=0;
    p.health=p.maxHealth-14;
    g.weaponSystem.hero.remaining=6;
    const e=foe(143,30);
    check(c.stones.spawn(g,p.position.x+72,p.position.y,0),"crystal");
    c.update(g,.4,{x:p.position.x+144,y:p.position.y},false);
    check(!c.stones.active.length&&p.health===p.maxHealth-9&&g.weaponSystem.hero.remaining===0&&e.health<e.maxHealth,"rift shatter");
    for(const towards of [true,false]){
      const r=setup(),pet=g.player;
      const x=pet.position.x+pet.radius+9+19;
      g.hazardSystem.spawnProjectile(x,pet.position.y,{x:towards?-1:1,y:0},{speed:235});
      pet.tryDash({getMovementVector:()=>({x:0,y:1})});r.dash(g);
      pet.position.y+=65;
      r.update(g,.07,null,false);
      check(r.perfects===(towards?1:0),"sidestep direction");
    }
    const s=setup();
    const pos=g.player.position;
    check(s.stones.spawn(g,pos.x+54,pos.y,0),"timed hazard");
    s.update(g,.4,null,false);
    const life=g.player.health;
    g.player.invincibilityTime=0;
    s.update(g,.5,null,false);
    check(g.player.health===life,"early damage");
    s.update(g,.52,null,false);
    check(g.player.health<life,"late damage");
    const h=setup();
    pick(h,"moon");pick(h,"reaper");
    damageEnemy(g,foe(),1,null,"blade");
    h.update(g,.03,null,false);
    check(h.combos===1,"moon script");
    h.kills=11;const target=foe();target.health=1;damageEnemy(g,target,5);
    check(h.pending.some(t=>t.kind==="harvest"),"toll");
    const m=setup("holyPulse");
    pick(m,"echo");pick(m,"comet");m.dashes=2;
    m.dash(g);m.update(g,.2,null,false);
    check(["double","comet"].every(k=>m.pending.some(t=>t.kind===k)),"boot + comet");
    m.update(g,.3,null,false);
    check(m.pending.length===0,"delayed attacks");
    for(const def of guardians){
      const a=setup(),boss=g.spawner.bossDirector.spawnBoss(g,def);
      boss.position={x:g.player.position.x+240,y:g.player.position.y};
      boss.controller(boss,1.21,g.player,g);
      check(a.stones.active.length>=1,"arena "+def.id);
      a.stones.active.length=0;boss.bossPhase=3;
      a.stones.arena(g,boss,0,2,.8);
      check(a.stones.active.length>=2,"phase "+def.id);
      boss.isDead=true;a.update(g,.04,null,false);
      check(!a.stones.active.length,"boss cleanup");
    }
    for(const fail of [true,false]){
      const battle=setup(),zone=g.subBiomeSystem;
      const poi={poiId:"herbGrove",instanceId:"testGrove",x:0,y:0,radius:58};
      const hp=g.player;
      hp.health=20;
      const rep=g.saveData.clanReputation.riverClan;
      const cleared=()=>g.saveData.discoveryJournal.entries.herbGrove?.timesCompleted||0;
      const before=cleared();
      g.poiSystem.activePOIs.push(poi);
      g.update(.016);
      check(g.state==="subBiome","enter Herb Grove");
      zone.update(.6,g);zone.update(.6,g);g.render();
      check(zone.phase==="active"&&zone.herbsCollected===0,"arrival");
      for(let i=0;i<(fail?1:5);i++){
        const herb=zone.herbs.find(h=>!h.collected);
        hp.position.x=herb.x;hp.position.y=herb.y;zone.update(.02,g);
      }
      if(fail){zone.elapsed=60;zone.update(.02,g);}
      check(zone.portalActive&&zone.expired===fail,"return portal");
      const expected=20+Math.round(.06*hp.maxHealth)*(fail?1:5)+(fail?0:Math.round(.25*hp.maxHealth));
      check(hp.health===expected,"healing "+hp.health+" expected "+expected);
      check(g.saveData.clanReputation.riverClan===rep+(fail?0:8),"reputation");
      g.render();
      Object.assign(hp.position,zone.arenaCenter);
      zone.update(1.2,g);zone.update(.6,g);zone.update(.6,g);
      check(g.state==="playing"&&g.combat===battle&&poi.completed,"return from grove");
      check(cleared()===before+(fail?0:1),"journal");
    }
    g.startRun(false,null,false,0);check(g.campaign&&g.combat,"campaign");
    g.startRun(true);check(g.nightmare&&g.combat,"nightmare");
    g.startRun(false,null,true);check(g.expedition&&g.combat,"AI expedition");
    g.startRun(false,{target:2});check(!g.combat,"beacon");
    g.resetRun();
    check(!g.combat&&!g.ui.dashStyle,"reset");
    return {branches,reactions:Object.keys(reactions).length,guardians:guardians.length};
  });
  console.log("Combat passed",result,"touch, relics, timing, Herb Grove and reset");
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
