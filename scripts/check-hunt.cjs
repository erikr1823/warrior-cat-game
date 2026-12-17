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

  const shot=async name=>{if(process.env.HUNT_PREVIEW)await p.screenshot({path:"hunt-"+name+".jpg"});};
  await p.waitForTimeout(420);
  for(const id of ["blood","heavy","glass","treasure"]){
    const portrait=id==="heavy";
    await p.setViewportSize(portrait?{width:390,height:844}:{width:844,height:390});
    await p.waitForTimeout(180);
    const card=await p.evaluate(id=>{
      const g=game;
      g.startRun(false);
      g.feedback.audio.setMuted(true);
      g.player.invincibilityTime=30;
      g.player.xpToNextLevel=1e6;
      const h=g.combat.hunt;
      h.deck.sort((a,b)=>Number(b.id===id)-Number(a.id===id));
      g.player.level=4;
      g.player.xp=g.player.xpToNextLevel;
      g.processLevelUps();
      g.chooseUpgrade(0);
      g.player.xp=g.player.xpToNextLevel;
      g.processLevelUps();
      const i=g.levelUpChoices.findIndex(c=>c.type==="pact");
      if(i<1)throw Error(JSON.stringify(g.levelUpChoices));
      const r=g.ui.upgradeChoiceCards[i];
      return [r.x+r.width/2,r.y+r.height/2,g.player.maxHealth,g.runModifiers.damageMultiplier];
    },id);
    await p.waitForTimeout(415);await shot(id);
    await tap(card[0],card[1]);
    const got=await p.evaluate(({id,hp,mult})=>{
      const g=game,h=g.combat.hunt,p=g.player;
      if(!h.pact||g.state!=="playing")throw Error("No selection "+g.state);
      if(id==="glass"&&(p.maxHealth!==Math.ceil(hp/2)||p.health>p.maxHealth||g.runModifiers.damageMultiplier!==mult*2))throw Error("Glass");
      if(id==="blood"){
        const before=p.health;
        h.spend(g);
        if(p.health!==before-1)throw Error("Blood price");
        h.harvest(g);
        if(p.health!==before)throw Error("Blood refund");
        p.health=1;h.spend(g);if(p.health!==1)throw Error("Lethal volley");
      }
      if(id==="heavy"){
        p.invincibilityTime=0;
        const before=p.health;p.takeDamage(20,{x:4,y:5},g);
        if(p.health!==before-13)throw Error("Armor");
      }
      if(id==="treasure"&&(!g.wilds.stag?.cursed||!g.legendaryRelicSystem.relics.size))throw Error("Unpaid curse");
      return h.pact.id;
    },{id,hp:card[2],mult:card[3]});
    assert.equal(got,id);
  }
  await p.evaluate(()=>{
    const g=game;
    g.startRun(false);g.player.invincibilityTime=0;
    g.survivalTime=6;
    g.combat.hunt.camp={...g.player.position,time:2.75,hits:0,next:4};
  });
  await p.waitForTimeout(350);await shot("ring");
  await tap(1765,814);
  await p.waitForTimeout(210);
  assert.ok(await p.evaluate(()=>game.combat.hunt.camp.time<1&&game.player.health===game.player.maxHealth));
  for(const id of ["ironmane","briarhart","caldera","vesper"]){
    await p.evaluate(async id=>{
      const {guardianById}=await import("/src/config/BiomeBosses.js");
      const g=game;
      g.startRun(false);
      g.player.invincibilityTime=30;
      const b=g.spawner.bossDirector.spawnBoss(g,guardianById[id]);
      const p=g.player.position;b.position={x:p.x-393,y:p.y-64};
      g.entrance=null;g.spawner.bossDirector.announcement=null;
      b.controller(b,.91,g.player,g);
      b.trial.update(g,.016,null,false);
    },id);
    await p.waitForTimeout(390);await shot(id);
  }
  const checks=await p.evaluate(async()=>{
    const {guardians}=await import("/src/config/BiomeBosses.js");
    const {damageEnemy}=await import("/src/systems/EnemyDamage.js");
    const g=game;
    const check=(ok,msg)=>{if(!ok)throw Error(msg);};
    const start=()=>{
      g.startRun(false);
      g.player.invincibilityTime=0;
      g.player.xpToNextLevel=1e7;
      return g.combat.hunt;
    };
    const h=start(),p=g.player.position;
    let small=0;
    for(let i=0;i<105;i++){
      const e=g.spawner.spawnEnemy(g,{x:p.x+275,y:p.y+65});
      e.isEliteModified=false;
      const n=g.xpGems.length;
      damageEnemy(g,e,999999);
      small+=g.xpGems.length-n;
    }
    check(small===55,"Drop cadence "+small);
    const v=g.vault;
    for(let i=0;i<5;i++)v.discover(g,true);
    check(!v.door&&!v.props,"Early vault");
    g.survivalTime=101;
    v.discover(g,true);v.discover(g,true);
    check(v.next>=311&&v.next<=371&&v.guard&&!v.guard.isDead,"Vault timer");
    Object.assign(p,v.door);
    check(!v.near(g),"Unsealed before sentinel");
    damageEnemy(g,v.guard,999999);
    check(v.near(g),"Sentinel lock");
    v.world="past";
    v.discover(g,true);v.discover(g,true);
    check(!v.door&&!v.props,"Biome bypass");
    g.survivalTime=v.next;
    v.discover(g,true);v.discover(g,true);
    check(v.door,"No second vault");
    const roles=start();
    for(let i=0;i<60;i++)g.spawner.spawnEnemy(g,{x:240,y:0});
    const find=fn=>[...roles.specialists].find(fn);
    const tank=find(e=>e.shield!=null),archer=find(e=>e.role==="archer");
    check(find(e=>e.role==="healer")&&find(e=>e.flank)&&tank&&archer,"Roles");
    tank.shield=0;
    check(roles.adjust(tank,80,{x:-1,y:0})===20&&roles.adjust(tank,80,{x:1,y:0})===80,"Shield direction");
    archer.roleState.fireTimer=0;
    g.player.velocity.y=220;
    archer.controller(archer,.04,g.player,g);
    check(archer.roleState.pendingShot.direction.y>.1,"No lead");
    for(const def of guardians){
      const h=start(),p=g.player.position;
      const b=g.spawner.bossDirector.spawnBoss(g,def),t=b.trial;
      g.entrance=null;
      b.position={x:p.x-380,y:p.y};
      check(b.health>=def.maxHealth*3&&t===h.trial,def.id+" health");
      const step=(dt,from=null,skill=false)=>t.update(g,dt,from,skill);
      step(.03);
      if(def.id==="ossaryn"){
        check(t.kind==="briarhart","first phase");
        b.bossPhase=2;step(.02);check(t.kind==="vesper"&&t.nodes.length===2,"echo phase");
        b.bossPhase=3;step(.02);check(t.kind==="caldera"&&!t.nodes.length,"last phase");
      }
      switch(t.kind){
        case "ironmane":
          b.controller(b,1.21,g.player,g);
          check(t.nodes.length===3,"Pillars");
          for(let i=0;i<90&&!t.stun;i++){
            b.update(1/45,g.player,g);step(1/45);
          }
          check(t.stun>0,"Unbroken armor");break;
        case "briarhart":
          b.health-=100;
          const hp=b.health;
          step(1.6);check(b.health>hp,"Roots");
          step(.05,null,true);break;
        case "vesper":
          step(1.6);check(g.hazardSystem.projectiles.length>=6,"Copies");
          step(.06,b.position);break;
        case "akhru":
          for(let i=0;i<3;i++){Object.assign(p,t.nodes[0]);step(.03);}
          break;
        case "mourningWing":
          Object.assign(p,t.nodes[0]);step(3.2);break;
        case "caldera":{
          const r=t.radius,hp=g.player.health;
          p.x+=560;step(2);
          check(t.radius<r&&g.player.health<hp,"Lava");break;
        }
        case "lexara":
          step(1.37,{...b.position});break;
        case "blighttail":
          step(4.1);
          check(g.hazardSystem.hazards.length>=2,"Bloom");break;
        case "rimehide":{
          const from={...p};p.x+=160;step(.08,from);break;
        }
      }
      if(!["caldera","blighttail"].includes(t.kind))check(t.exposed>0,def.id+" missed break");
      g.render();b.isDead=true;h.update(g,.02,null,false);
      check(!h.trial,"Stale encounter");
    }
    return guardians.length;
  });
  console.log("PASS",checks,"guardian mechanics, touch pacts, ring escape, roles, XP cadence and vault timer");
  if(process.env.HUNT_BALANCE){
    const {p:sim}=await start();
    const samples=await sim.evaluate(()=>{
      const g=game,results=[],save=structuredClone(g.saveData);
      g.feedback.audio.setMuted(true);
      g.saveSystem.save=()=>{};
      const ids=["arcaneBolt","orbitingBlade","holyPulse","lightningMark"];
      const aim=pos=>{
        let nearest=Infinity,dir={x:1,y:0};
        for(const e of g.enemies){
          const x=e.position.x-pos.x,y=e.position.y-pos.y,d=x*x+y*y;
          if(e.isDead||d>=nearest||!d)continue;
          nearest=d;
          dir={x:x/Math.sqrt(d),y:y/Math.sqrt(d)};
        }
        return {direction:dir,valid:true};
      };
      const original=g.input.getWorldAimDirection.bind(g.input);
      for(const nightmare of [false,true])for(const mode of ["click","idle","move"])for(const [j,id] of ids.entries()){
        let seed=17+j*52;
        Math.random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
        g.saveData=structuredClone(save);
        g.saveData.startingWeapon=id;
        g.startRun(nightmare);
        g.debugRun=true;
        const moving=mode==="move";
        g.input.wasActionJustPressed=()=>true;
        g.input.wasDashJustPressed=()=>moving&&g.player.dashCooldown<=0;
        g.input.getMovementVector=()=>moving?
          {x:Math.cos(g.survivalTime*1.29),y:Math.sin(g.survivalTime*1.29)}:{x:0,y:0};
        g.input.consumeManualShootClick=()=>mode==="click"&&g.weaponSystem.manualShotCooldown<=0;
        g.input.getWorldAimDirection=moving?original:aim;
        let spawn=0;
        for(let i=0;i<5000&&g.survivalTime<95&&!g.bossDefeatedCount;i++){
          if(g.state==="levelUp"){
            const cards=g.levelUpChoices;
            let choice=cards.findIndex(c=>c.type==="weaponEvolution");
            if(choice<0&&g.weaponSystem.weapons.size<2&&g.player.level>2)choice=cards.findIndex(c=>c.type==="newWeapon");
            g.chooseUpgrade(choice<0?(cards[1]?.type==="specialize"?j%2:0):choice);
          }else if(g.state==="playing"){
            g.entrance=null;
            if(moving&&g.awakening.charge>=100)g.awakening.cast(g);
            g.update(moving?1/45:1/35);
            if(g.combat.hunt.trial&&!spawn)spawn=g.survivalTime;
          }else if(g.state==="chestReward")g.updateChestReward(1.6);
          else if(g.state==="subBiome")g.subBiomeSystem.update(1,g);
          else break;
          if(i%(moving?120:320)===0)g.render();
          g.input.endFrame();
        }
        results.push({id,nightmare,mode,won:!!g.bossDefeatedCount,dead:g.player.isDead,
          elapsed:Math.round(g.survivalTime),fight:spawn?Math.round(g.survivalTime-spawn):0});
      }
      return results;
    });
    const still=samples.filter(r=>r.mode!=="move");
    const moving=samples.filter(r=>r.mode==="move");
    console.log("Stationary",still.map(r=>r.elapsed),"Moving wins in seconds",moving.map(r=>r.won?r.fight:"lost"));
    assert.ok(still.every(r=>r.dead&&!r.won),"Stationary survival regression");
    assert.ok(moving.some(r=>r.won&&!r.nightmare),"No normal moving win");
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
