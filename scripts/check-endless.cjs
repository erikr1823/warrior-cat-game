// Local Endless Siege and balance checks. Acceleration and extra damage only exist in this test page.
// No external requests, genuine save changes or real score submissions.
const assert=require("node:assert/strict");
const {chromium}=require("playwright");
const origin="http://127.0.0.1:8765";
async function run(){
  const browser=await chromium.launch({executablePath:process.env.PATROL_CHROMIUM||undefined});
  try{
    const p=await browser.newPage({viewport:{width:667,height:375},hasTouch:true,isMobile:true});
    const errors=[];
    p.setDefaultTimeout(7500);
    p.on("pageerror",e=>errors.push(e.message));
    p.on("console",m=>{if(m.type()==="error"&&!m.text().startsWith("Failed to load resource"))errors.push(m.text());});
    await p.route("**/*",async route=>{
      const url=new URL(route.request().url());
      if(url.origin!==origin)return route.abort();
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


    await p.goto(origin+"/?mode=endless");await wait("menu","defense");
    const before=await p.evaluate(()=>game.saveSystem.load());
    const board=()=>p.evaluate(()=>game.saveSystem.load().siege);
    assert.equal(await p.evaluate(()=>game.menu.defense.endless),true);
    await tap(1220,751);assert.equal(await p.evaluate(()=>game.menu.siegeBoard.visible),true);
    await tap(1149,302);assert.equal(await p.evaluate(()=>game.menu.siegeBoard.nightmare),true);
    await tap(300,155);await tap(1210,905);await wait("defenseBuild");
    const loadout=()=>p.evaluate(()=>{
      const f=game.defense.fort;
      return [f.left,f.runesLeft,...f.links.map(l=>l.id)];
    });
    const combo=async i=>{await tap(195,232);await tap(453+500*i,832);};
    for(const [i,name] of ["shatter","briar","vortex"].entries()){
      await combo(i);assert.deepEqual(await loadout(),[[1,5,3][i],0,name]);
      await tap(1210,68);assert.deepEqual(await loadout(),[7,2]);
    }
    await p.setViewportSize({width:360,height:780});
    await p.waitForFunction(()=>document.querySelector("#game-canvas").getBoundingClientRect().height>500);
    await combo(0);await tap(1553,55);assert.deepEqual(await loadout(),[0,0,"shatter"]);
    await tap(1850,54);await wait("paused");await tap(1180,716);await wait("defenseBuild");
    const launch=async()=>{
      await p.waitForFunction(()=>performance.now()>=game.defense.fort.guardLaunch);
      await tap(1665,967);await wait("playing");
    };
    const clear=async wave=>{
      await launch();
      const info=await p.evaluate(()=>{
        const d=game.defense;
        game.runModifiers.damageMultiplier=12;
        let boss=false;
        for(let i=0;i<2000 && game.state==="playing";i++){
          if(game.enemies.some(e=>e.windup>.14))d.pulse(game);
          d.update(game,1/30);
          boss ||= !!d.boss;
        }
        return [boss,d.cleared,game.killCount,d.fort.total.combos];
      });
      assert.equal(info[0],wave%3===0);assert.equal(info[1],wave);
      await wait("defenseChoice");await p.waitForFunction(()=>game.defense.lock<=0);
      const entries=(await board()).normal;
      assert.equal(entries.length,1);assert.equal(entries[0].cleared,wave);
      assert.equal(entries[0].kills,info[2]);assert.equal(entries[0].combos,info[3]);
    };
    for(let wave=1;wave<=6;wave++){
      if (wave===3) {
        await p.setViewportSize({width:740,height:360});
        await p.waitForFunction(()=>document.querySelector("#game-canvas").getBoundingClientRect().width>600);
      }
      if(wave===3)await combo(1);
      if(wave===5)await combo(2);
      await clear(wave);
      if(wave<6) {await tap(wave%2?493:1421,606);await wait("defenseBuild");}
    }
    assert.ok((await board()).normal[0].combos>0);
    await tap(1420,920);await wait("defenseResult");await p.waitForFunction(()=>game.defense.lock<=0);
    await tap(960,857);assert.equal(await p.evaluate(()=>game.menu.siegeBoard.visible),true);
    await tap(300,175);await tap(1146,716);await wait("defenseBuild");
    assert.deepEqual(await loadout(),[7,2]);await launch();
    await p.evaluate(()=>{game.killCount=4;game.defense.finish(game,"broken");game.defense.finish(game,"fallen");});
    assert.equal((await board()).normal.length,2);
    await p.reload();await wait("menu","defense");
    assert.equal((await board()).normal[0].cleared,6);
    await tap(1470,566);await tap(1188,931);await wait("defenseBuild");
    await launch();
    await p.evaluate(()=>{game.killCount=10;game.defense.finish(game,"fallen");});
    assert.equal((await board()).nightmare.length,1);
    const saved=await board();
    await p.evaluate(()=>{game.startDefense(true,true);game.debugRun=true;game.killCount=50;game.defense.finish(game,"broken");});
    assert.deepEqual(await board(),saved);
    const checks=await p.evaluate(async()=>{
      const check=(ok,msg)=>{if(!ok)throw Error(msg);};
      const {normalizeSiege,assault}=await import("/src/systems/EndlessSiege.js");
      const {links}=await import("/src/systems/DefenseCombos.js");
      const {Fortifications}=await import("/src/systems/Fortifications.js");
      const d=game.defense;
      const seed=[null,{},...[0,2,4,3,6,4,1].map(n=>({hero:"Odin",cleared:n,kills:4,combos:n}))];
      seed.push({hero:"Bruce",cleared:4,kills:8,combos:1},{hero:"Bruce",cleared:4,kills:8,combos:3});
      const sorted=normalizeSiege({normal:seed}).normal;
      check(sorted.length===5 && sorted[0].cleared===6 && sorted[1].combos===3 && sorted[2].combos===1,"top 5 order");
      for(let i=0;i<300;i++){
        const a=assault(i,i%2===0);
        check(a.packs.length<=12 && a.gap>=1.45,"bounds");
        check(a.packs.flat().filter(e=>e.kind==="lion").length===Number(i%3===2),"boss cycle");
        for(const pack of a.packs)for(let g=0;g<4;g++)check(pack.filter(e=>e.gate===g).length<=2,"overlapping foes");
      }
      for(const link of links){
        game.enemies.length=0;
        const f=d.fort=new Fortifications();f.prepare(0,d.packs,true);
        const plan=f.pairPlan(link);check(f.change(plan.next,null,plan.upgrades),"pair");
        f.deploy(game.camera);
        const i=f.upgrades.findIndex(u=>u?.path===link.paths[0]);
        const piece=f.active[i];
        d.spawn(game,{gate:link.type==="tower"?0:i,kind:"shell",offset:0});
        const e=game.enemies[0];Object.assign(e.position,piece.position);
        const hp=e.health;
        if(link.type==="wall")f.block(e,1.1,game);else f.update(game,1/30);
        if(link.type==="trap")for(let i=0;i<12;i++)f.update(game,1/30);
        check(f.stats.combos===1 && hp-e.health>=link.damage,"link "+link.id);
        if(link.type==="wall")check(e.snared>0,"briar slow");
        if(link.type==="trap")check(e.burnTicks===3,"burn");
        if(link.type==="tower")check(e.chill>0,"frost");
      }
      const {ChestDropSystem}=await import("/src/systems/ChestDropSystem.js");
      const drops=new ChestDropSystem(),random=Math.random;
      try{
        const g={nightmare:false,survivalTime:5,coinPickups:[],chests:[],feedback:{},player:game.player};
        Math.random=()=>.095;
        check(!drops.tryDrop(g,0,0,"elite"),"normal chance");
        Math.random=()=>.08;g.nightmare=true;
        check(!drops.tryDrop(g,0,0,"elite"),"nightmare chance");
        g.nightmare=false;check(drops.tryDrop(g,0,0,"elite"),"normal chest");
        g.survivalTime=12;check(!drops.tryDrop(g,0,0,"elite"),"cooldown");
        g.survivalTime=13;check(drops.tryDrop(g,0,0,"elite"),"timer expiry");
        g.survivalTime=23;check(!drops.tryDrop(g,0,0,"elite"),"nearby cap");
        check(drops.dropBoss(g,0,0)&&drops.dropEventComplete(g,"eliteInvasion"),"guarantees");
        Math.random=()=>.56;check(!drops.tryDrop(g,0,0,"treasureGoblin"),"goblin");
        g.xpGems=[];Math.random=()=>.15;
        check(!drops.dropEventComplete(g,"bloodMoon") && g.xpGems.length===4,"blood moon resources");
        Math.random=()=>.13;
        check(drops.dropEventComplete(g,"bloodMoon"),"blood moon chest");
      }finally{Math.random=random;}
      return true;
    });
    assert.equal(checks,true);
    const after=await p.evaluate(()=>game.saveSystem.load());
    assert.deepEqual({...after,siege:before.siege},before);
    assert.deepEqual(errors,[]);
    console.log("PASS Endless Siege touch, rotation, 6 waves, boss cycles, all combos, undo, checkpoints, local top 5, retry, practice exclusion, drop limits and guarantees.");
  }finally{await browser.close();}
}
run().catch(error=>{console.error(error);process.exitCode=1;});
