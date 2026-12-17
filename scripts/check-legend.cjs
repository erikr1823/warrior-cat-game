// Local Legendary links, invasions and world interaction regression. Test hooks live in a disposable browser profile.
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
    await tap(1250,915);await wait("defenseBuild");
    await p.evaluate(()=>{game.debugRun=true;});
    const menu=async()=>{await tap(210,241);await tap(1120,184);};
    await menu();await tap(457,845);
    assert.equal(await p.evaluate(()=>game.defense.fort.showLinks),true); // 2 runes
    await tap(1521,157);
    await p.evaluate(()=>{game.defense.wave=3;game.defense.planWave(game);});
    await p.setViewportSize({width:360,height:780});
    await p.waitForFunction(()=>document.querySelector("#game-canvas").getBoundingClientRect().height>500);
    for(const [index,id] of ["eclipse","sunfall","bloom"].entries()){
      await menu();await tap(464+index*500,848);
      assert.deepEqual(await p.evaluate(()=>{
        const f=game.defense.fort;
        return [f.left,f.runesLeft,f.links[0]?.id,...f.layout.filter(Boolean).sort()];
      }),[7,2,id,"tower","trap","wall"]);
      await tap(1222,67);
      assert.equal(await p.evaluate(()=>game.defense.fort.links.length),0);
    }
    await p.evaluate(async()=>{
      const {legendary}=await import("/src/systems/DefenseCombos.js");
      const {Fortifications}=await import("/src/systems/Fortifications.js");
      const {promote,huntPortrait}=await import("/src/systems/WildHunt.js");
      const check=(ok,msg)=>{if(!ok)throw Error(msg);};
      const d=game.defense;
      check(huntPortrait("stag")?.width>0,"missing art");
      for(const recipe of legendary){
        game.enemies.length=0;
        const f=d.fort=new Fortifications();f.prepare(2,d.packs);
        const plan=f.pairPlan(recipe);
        check(f.change(plan.next,null,plan.upgrades),"apply recipe");
        f.deploy(game.camera);
        const i=f.layout.indexOf(recipe.id==="sunfall"?"trap":"wall");
        const unit=f.active[i];
        d.spawn(game,{gate:i,kind:"shell",offset:0});
        const foe=game.enemies[0];foe.health=foe.maxHealth=1500;
        Object.assign(foe.position,unit.position);
        if(recipe.id==="eclipse"){
          foe.position.x=100;foe.position.y=40;d.pulseCooldown=0;d.pulse(game);
          check(foe.frozen===1.6,"pulse freeze");
        }else if(recipe.id==="sunfall"){
          f.blast(game,unit,false);
          check(f.flashes[0].bolts.length===1 && foe.health<1460,"solar damage");
        }else{
          game.player.health=40;
          f.block(foe,1.1,game);f.block(foe,1.1,game);
          check(game.player.health===52 && !unit.shield,"shield bloom");
        }
        check(f.stats.combos===1,"count once");
        f.select(i);f.refund();check(!f.links.length,"unlink");f.undo();check(f.links.length===1,"restore");
      }
      game.enemies.length=0;
      for(let i=0;i<18;i++){
        d.wave=i;d.planWave(game);
        check(d.invasion===(i%6===3),"schedule");
        check(!d.invasion || !d.packs.flat().some(p=>p.kind==="lion"),"boss overlap");
        check(d.packs.flat().filter(p=>p.hunt==="stag").length===Number(d.invasion),"miniboss count");
      }
      d.wave=3;d.planWave(game);d.launch(game);
      const invader=d.packs.flat().find(p=>p.hunt==="stag");
      d.spawn(game,invader);
      const enemy=game.enemies[0];enemy.cast=0;enemy.position.x=540;enemy.position.y=55;
      enemy.update(1/30,game.player,game);
      check(!enemy.isBoss && game.hazardSystem.hazards.length>=2,"stag warning");
      d.pulseCooldown=5;game.player.health=30;game.weaponSystem.hero.remaining=5;
      d.fort.hit(game,enemy,3500);
      check(!game.bossDefeatedCount && !game.chests.length && d.pulseCooldown===0 && game.player.health===44 && !game.weaponSystem.hero.remaining,"stag reward");
      game.enemies.length=0;
      d.spawn(game,{kind:"fox",gate:3,offset:0,hunt:"fox"});
      const fox=game.enemies[0];fox.cast=0;fox.position.x=-500;
      fox.update(1/30,game.player,game);check(fox.wind>0,"rush tell");
      for(let i=0;i<24;i++)fox.update(1/30,game.player,game);
      check(fox.rush>0 && fox.velocity.x>500,"rush");
      d.spawn(game,{kind:"shell",gate:1,offset:0,hunt:"shell"});
      const shell=game.enemies[1];shell.position.x=360;shell.cast=0;game.hazardSystem.reset();
      shell.update(1/30,game.player,game);
      check(game.hazardSystem.hazards.length===2,"crystal pair");
      game.startRun(false);game.debugRun=true;
    });
    await p.evaluate(async()=>{window.land=await import("/src/assets/environment/Bastions.js");});
    await p.waitForFunction(()=>!!window.land.parcel("castleCourtyard",0,0));
    await p.evaluate(async()=>{
      const {parcel,poolAt}=await import("/src/assets/environment/Bastions.js");
      const {courtyardPositionBlocked,resolveCourtyardCircle}=await import("/src/systems/CourtyardNavigation.js");
      const check=(ok,msg)=>{if(!ok)throw Error(msg);};
      const p=game.player,world="castleCourtyard";
      const place=(x,y)=>Object.assign(p.position,{x,y});
      const tick=()=>game.footing.update(game,1/60);
      const walk=(x,y)=>{
        place(x,y);tick();
        p.update(1/60,{getMovementVector:()=>({x:1,y:0})},game);return p.velocity.x;
      };
      const speed=walk(0,0);
      check(Math.abs(walk(-316,194)/speed-.74)<.001,"water speed");
      check(Math.abs(walk(877,-498)/speed-.55)<.001,"mud speed");
      p.invincibilityTime=0;place(-795,865);const hp=p.health;
      for(let i=0;i<42;i++)tick();check(p.health===hp,"warning");
      for(let i=0;i<8;i++)tick();check(p.health===hp-10,"lava tick");
      p.dashDuration=.16;tick();check(!game.footing.heat,"dash immunity");
      for(let x=0;x<=1590;x+=10)check(!courtyardPositionBlocked(x,-1100,38,world),"east road");
      for(let y=-1100;y<=1000;y+=10)check(!courtyardPositionBlocked(1590,y,38,world),"south road");
      for(let y=-1100;y<=0;y+=10)check(!courtyardPositionBlocked(0,y,38,world),"north gate");
      for(const block of parcel(world,0,0).blocks){
        check(courtyardPositionBlocked(block.x+block.w/2,block.y+block.h/2,38,world),"solid");
      }
      for(const side of [-1,1]){
        const q={x:667,y:794+side*190};
        for(let i=0;i<24;i++){q.y-=side*31;resolveCourtyardCircle(q,38,world);}
        check(side*(q.y-794)>73,"dash stopped");
      }
      const q={x:1040,y:631};
      for(let i=0;i<30;i++){q.x+=15;q.y+=15;resolveCourtyardCircle(q,38,world);}
      check(q.x<=1122 && q.y<=712,"inside corner");
      for(let i=0;i<60;i++){q.x-=18;resolveCourtyardCircle(q,38,world);}
      check(q.x<220,"corner exit");
      game.enemies.length=0;p.dashDuration=0;place(0,0);
      game.biomeTransition.time=0;game.bossActive=false;
      const w=game.wilds;
      w.next=0;w.patrol(game,.01);check(game.enemies[0]?.hunt==="fox","first elite");
      w.check=0;w.misses=3;w.patrol(game,.01);
      check(w.stag && w.check>game.survivalTime+110,"cooldown");
      const bell=w.bells.find(b=>b.x===317 && b.y===-54);check(!!bell,"bell present");
      place(bell.x,bell.y);Object.assign(w.stag.position,{x:bell.x-163,y:bell.y});
      const life=w.stag.health;
      w.updateBells(game,.01);check(w.stag.health===life,"no passive bell");
      p.dashDuration=.12;w.updateBells(game,.01);w.updateBells(game,.01);
      check(w.stag.health<life && w.rings===1,"dash and cooldown");
      game.survivalTime+=16.1;w.updateBells(game,.01);check(w.rings===2,"reuse");
    });
    assert.deepEqual(await p.evaluate(()=>game.saveSystem.load()),before);
    assert.deepEqual(errors,[]);
    console.log("PASS Legendary touch and combat, 18 wave schedules, elite tells, miniboss rewards, bells, terrain speed, lava, wall collisions, corner exit and Beacon lanes.");
  }finally{await browser.close();}
}
run().catch(error=>{console.error(error);process.exitCode=1;});
