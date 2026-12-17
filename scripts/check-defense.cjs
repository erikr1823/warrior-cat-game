// Local phone regression for the three-wave siege, using a disposable browser profile.
// No external requests, genuine save changes or real score submissions.
const assert=require("node:assert/strict");
const {chromium}=require("playwright");
const origin="http://127.0.0.1:8765";
async function run(){
  const browser=await chromium.launch({executablePath:process.env.PATROL_CHROMIUM||undefined});
  try{
    const p=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true});
    const errors=[];
    p.setDefaultTimeout(7500);
    p.on("pageerror",e=>errors.push(e.message));
    p.on("console",m=>{if(m.type()==="error"&&!m.text().startsWith("Failed to load resource"))errors.push(m.text());});
    const art=[];
    let failOnce=true;
    await p.route("**/*",async route=>{
      const url=new URL(route.request().url());
      if(url.origin!==origin)return route.abort();
      if(url.pathname.includes("/siege") || url.pathname.endsWith("fortifications.webp"))art.push(url.pathname);
      if(failOnce && url.pathname.endsWith("/siege.phone.webp")){
        failOnce=false;
        return route.fulfill({status:404,body:""});
      }
      if(url.pathname!=="/src/main.js")return route.continue();
      const response=await route.fetch();
      const body=(await response.text()).replace("game.start();","window.game=game; game.start();");
      await route.fulfill({response,body});
    });
    const wait=(s,m)=>p.waitForFunction(([s,m])=>window.game?.running && game.state===s &&
      (!m || game.menu.page===m),[s,m]);
    const tap=async(x,y)=>{
      const r=await p.locator("#game-canvas").boundingBox();
      const [a,b]=r.width>r.height?[x/1920,y/1080]:[1-y/1080,x/1920];
      await p.touchscreen.tap(r.x+a*r.width,r.y+b*r.height);
      await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
    };

    await p.goto(origin);await wait("menu","main");
    const zoom=await p.evaluate(()=>game.camera.zoom);
    assert.equal(art.length,0);
    await tap(960,663);await wait("menu","town");
    await tap(1150,1005);await wait("menu","defense");
    assert.ok(art.some(f=>f.endsWith("siege.phone.webp")));
    await tap(1260,909);
    await p.waitForFunction(()=>game.pendingPatrol?.failed);
    assert.equal(await p.evaluate(()=>game.survivalTime),0);
    const launch=async()=>{await wait("defenseBuild");await tap(1660,972);await wait("playing");};
    const plan=()=>p.evaluate(()=>{const f=game.defense.fort;return {left:f.left,layout:f.layout,selected:f.selected};});
    await tap(1130,907);await wait("defenseBuild");
    assert.ok(art.some(f=>f.endsWith("fortifications.webp")));
    const empty=await plan();
    assert.equal(empty.left,6);
    await tap(647,296);  // Default tool builds a corner tower.
    await tap(1160,973);await tap(474,512);
    await tap(706,975);await tap(962,708);
    const placed=await plan();
    assert.deepEqual(placed.layout,[null,null,"wall","trap","tower",null,null,null]);
    assert.equal(placed.left,0);
    await tap(210,988);await tap(1274,300);
    assert.deepEqual(await plan(),placed); // No overdraft
    await tap(646,296);await tap(1273,295);
    assert.equal((await plan()).layout[5],"tower");
    await tap(1217,67);assert.deepEqual(await plan(),placed);
    await tap(466,511);await tap(960,707);
    assert.equal((await plan()).layout[2],"trap"); // Swap two lane pieces in one tap
    await tap(1217,66);await tap(470,507);await tap(1560,70);
    assert.equal((await plan()).left,2);
    await tap(1217,64);assert.deepEqual(await plan(),placed);
    await tap(1850,60);await wait("paused");
    await tap(1170,720);await wait("defenseBuild");
    assert.equal(await p.evaluate(()=>game.survivalTime),0);
    assert.deepEqual(await plan(),placed);
    await launch();
    assert.ok(art.some(f=>f.endsWith("siege.webp")));
    // Exercise actual structure logic on a controlled pack before the first rush.
    const effects=await p.evaluate(()=>{
      const d=game.defense,f=d.fort;
      const [,,wall,trap,tower]=f.active;
      const raider=(gate,point)=>{
        d.spawn(game,{gate,kind:"shell",offset:0});
        const foe=game.enemies.at(-1);
        Object.assign(foe.position,point);
        return foe;
      };
      const far=raider(1,{x:800,y:0});
      const near=raider(3,trap.position);
      const blocked=raider(2,wall.position);
      f.update(game,.01);
      const results=[near.snared>0,near.health<near.maxHealth,far.health===far.maxHealth,
        tower.flash>0,trap.cooldown>0];
      const hp=near.health;
      f.update(game,.05);
      results.push(near.health===hp);
      for(let tick=0;tick<35;tick++)blocked.update(1/30,game.player,game);
      results.push(wall.hp===1 && blocked.position.y===wall.position.y && d.hp===d.max);
      for(let tick=0;tick<40;tick++)blocked.update(1/30,game.player,game);
      results.push(!wall.hp && blocked.position.y<wall.position.y);
      game.enemies.length=0;
      return results;
    });
    assert.deepEqual(effects,Array(8).fill(true));
    const cdp=await p.context().newCDPSession(p);
    const thumbs=async()=>{
      const r=await p.locator("#game-canvas").boundingBox();
      const point=(x,y,id)=>{
        const [a,b]=r.width>r.height?[x/1920,y/1080]:[1-y/1080,x/1920];
        return {x:r.x+a*r.width,y:r.y+b*r.height,id};
      };
      const touch=(type,...touchPoints)=>cdp.send("Input.dispatchTouchEvent",{type:"touch"+type,touchPoints});
      const stick=point(380,842,1);
      const x=await p.evaluate(()=>game.player.position.x);
      await touch("Start",point(220,842,1));await touch("Move",stick);
      await p.waitForFunction(x=>game.player.position.x>x+7,x);
      for(const [tx,ty] of [[1306,925],[1545,925],[1765,814]]){
        await touch("Start",stick,point(tx,ty,2));await touch("End",point(tx,ty,2));
      }
      await p.waitForFunction(()=>game.player.dashCooldown>0 && game.defense.pulseCooldown>0 &&
        game.weaponSystem.hero.remaining>0 && game.input.touch.stick?.vector.x>0);
      await touch("End");
      await p.waitForFunction(()=>!game.input.touch.stick);
    };
    await thumbs();
    await tap(1850,60);await wait("paused");
    const pauseTime=await p.evaluate(()=>game.survivalTime);
    await p.setViewportSize({width:375,height:812});
    await p.waitForFunction(()=>document.querySelector("#game-canvas").getBoundingClientRect().height>500);
    assert.equal(await p.evaluate(()=>game.survivalTime),pauseTime);
    await tap(1180,719);await wait("playing");
    await tap(1850,60);await wait("paused");
    await tap(715,719);await wait("menu","town");
    assert.deepEqual(await p.evaluate(()=>[game.defense,game.camera.zoom,game.input.touch.buttons.length]),[null,zoom,2]);

    // A restored town grants extra starting integrity. Let Nightmare attackers
    // through normally and check that losing does not undo a restoration.
    await p.evaluate(()=>{
      game.saveData.selectedCharacter="odin";
      game.saveData.kingdom.restored=["ironmane","briarhart"];
      game.saveData.kingdom.favor="ironmane";
      game.saveSystem.save(game.saveData);
    });
    const before=await p.evaluate(()=>game.saveSystem.load());
    await tap(1150,1003);await wait("menu","defense");
    await tap(1460,574);await tap(1280,901);await wait("defenseBuild");
    assert.deepEqual(await plan(),empty);
    await tap(221,968);await tap(1280,708);
    await tap(1554,62);
    assert.equal((await plan()).layout[6],"tower");
    assert.equal((await plan()).left,0);
    await tap(1218,69);await tap(1218,69);
    assert.deepEqual(await plan(),empty);
    await launch();
    assert.deepEqual(await p.evaluate(()=>[game.nightmare,game.player.characterId,game.defense.max]),[true,"odin",104]);
    await thumbs();
    await p.evaluate(()=>{
      for(let i=0;i<2000 && game.state==="playing";i++)game.defense.update(game,1/30);
    });
    await wait("defenseResult");
    assert.equal(await p.evaluate(()=>game.defense.result),"broken");
    assert.deepEqual(await p.evaluate(()=>game.saveSystem.load()),before);
    const unlocked=()=>p.waitForFunction(()=>game.defense.lock<=0);
    await unlocked();await tap(1180,725);await launch();
    assert.equal(await p.evaluate(()=>game.defense.wave),0);
    await p.evaluate(()=>{
      game.player.health=1;
      game.hazardSystem.spawnExplosion(0,176,{warnTime:.08,damage:55});
    });
    await wait("defenseResult");
    assert.equal(await p.evaluate(()=>game.defense.result),"fallen");
    await unlocked();await tap(730,715);await wait("menu","town");

    // Accelerate actual combat. Keep the test deterministic across crit rolls
    // by increasing outgoing damage in this isolated browser only.
    const prepare=async wave=>{
      await wait("defenseBuild");
      assert.equal(await p.evaluate(()=>game.defense.fort.budget),6+2*wave);
      if (wave>0) {
        assert.ok((await plan()).layout.includes("wall"));
        assert.equal((await plan()).left,2);
      }
      await tap(1550,65);
      assert.equal((await plan()).left,0);
      await launch();
      assert.ok(await p.evaluate(()=>game.defense.fort.active.some(p=>p?.type==="wall" && p.hp===3)));
    };
    const clear=async(wave,choice)=>{
      const result=await p.evaluate(w=>{
        const d=game.defense;
        if(d.wave!==w)throw Error("Unexpected wave "+d.wave);
        game.runModifiers.damageMultiplier=5;
        let boss=false;
        for(let i=0;i<2100 && game.state==="playing";i++){
          if(game.enemies.some(e=>e.windup>.1))d.pulse(game);
          d.update(game,1/30);
          if(d.boss?.name==="Ashmane")boss=true;
        }
        return {boss,count:game.killCount,state:game.state};
      },wave);
      assert.equal(result.boss,wave===2);
      if(choice){
        assert.equal(result.state,"defenseChoice");await unlocked();
        await tap(choice,612);await prepare(wave+1);
      }else assert.equal(result.state,"defenseResult");
      return result.count;
    };
    await tap(1150,1003);await wait("menu","defense");await tap(1100,574);
    await tap(1280,910);await prepare(0);
    assert.equal(await clear(0,478),13);
    assert.equal(await p.evaluate(()=>game.defense.max),119);
    assert.equal(await clear(1,1440),35);
    assert.equal(await p.evaluate(()=>game.defense.resonance),1);
    assert.equal(await clear(2),62);
    assert.equal(await p.evaluate(()=>game.defense.result),"held");
    await p.evaluate(()=>game.defense.finish(game,"held"));
    const after=await p.evaluate(()=>game.saveSystem.load());
    assert.equal(after.defense.normal.wins,1);
    assert.ok(after.defense.normal.best>0);
    assert.deepEqual({...after,defense:before.defense},before);
    await p.goto(origin+"/?mode=defense");await wait("menu","defense");
    assert.deepEqual(await p.evaluate(()=>game.saveData.defense),after.defense);
    await tap(1450,569);await tap(1250,915);await prepare(0);
    assert.equal(await clear(0,960),18);
    assert.equal(await p.evaluate(()=>game.defense.towers),1);
    assert.equal(await clear(1,960),47);
    assert.equal(await clear(2),83);
    const records=await p.evaluate(()=>game.saveSystem.load().defense);
    assert.equal(records.nightmare.wins,1);
    assert.deepEqual(records.normal,after.defense.normal);
    await unlocked();await tap(1180,718);await wait("defenseBuild");assert.deepEqual(await plan(),empty);await launch();
    await p.evaluate(()=>{game.debugRun=true;game.defense.finish(game,"held");});
    assert.deepEqual(await p.evaluate(()=>game.saveSystem.load().defense),records);
    await unlocked();await tap(710,721);await wait("menu","town");
    await tap(960,212);await wait("playing");
    assert.deepEqual(await p.evaluate(()=>[game.defense,game.beacon,game.nightmare,game.camera.zoom,game.input.touch.buttons.length]),[null,null,false,zoom,2]);
    assert.deepEqual(errors,[]);
    console.log("Kingdom Defense passed on touch in both orientations. Placement, movement, swaps, undo, refunds, Auto build, combat effects, new wave budgets, art recovery, two thumbs, pause, both losses, retries, all upgrades, 62/83 kills, records, debug isolation and patrol return.");
  }finally{await browser.close();}
}
run().catch(error=>{console.error(error);process.exitCode=1;});
