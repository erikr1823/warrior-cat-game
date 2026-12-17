// Local phone regression for rune branches and the perfect defense award, using a disposable browser profile.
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
    const art=[];
    let failOnce=true;
    await p.route("**/*",async route=>{
      const url=new URL(route.request().url());
      if(url.origin!==origin)return route.abort();
      if(url.pathname.endsWith("/defense-runes.webp"))art.push(url.pathname);
      if(failOnce && url.pathname.endsWith("/defense-runes.webp")){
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
    assert.equal(art.length,0);
    await tap(960,663);await wait("menu","town");
    await tap(1120,1000);await wait("menu","defense");
    await tap(1230,910);
    await p.waitForFunction(()=>game.pendingPatrol?.failed);
    await tap(1120,915);await wait("defenseBuild");
    assert.equal(art.length,2);
    const before=await p.evaluate(()=>game.saveSystem.load());
    const read=()=>p.evaluate(()=>{
      const f=game.defense.fort;
      return [f.runesLeft,...f.upgrades.map(u=>u?u.path+u.level:"-")];
    });
    const card=async(i,button)=>{await tap(...i);await tap(button?1060:315,978);};
    const tower=[644,293],wall=[960,295],trap=[470,510];
    await tap(1540,67); // Fill empty slots
    await tap(1550,66);await tap(1550,66); // Upgrade must not immediately sell the piece
    assert.equal(await p.evaluate(()=>game.defense.fort.left),0);
    await tap(1680,975);await tap(1680,975); // Done must not also launch
    assert.equal(await p.evaluate(()=>game.state),"defenseBuild");
    await card(tower,0);assert.equal((await read())[5],"chain1");
    await card(tower,1);assert.equal((await read())[5],"frost1");
    await tap(1215,64);assert.equal((await read())[5],"chain1");
    await card(wall,1);assert.equal((await read())[1],"-");
    await tap(1680,981); // Done
    await tap(...tower);await tap(1276,292);
    assert.equal((await read())[6],"chain1");
    await tap(1217,62);await tap(...tower);await tap(1550,65);
    assert.equal((await read())[0],1);
    await tap(1217,62);assert.equal((await read())[5],"chain1");
    await tap(...tower);await tap(1570,980); // Reclaim, keep the tower
    assert.equal((await read())[0],1);
    await card(wall,0);assert.equal((await read())[1],"thorn1");
    await tap(...wall);await tap(...trap);assert.equal((await read())[4],"thorn1");
    await tap(1210,65);await tap(...wall);await tap(1570,980);
    await card(trap,0);assert.equal((await read())[4],"fire1");
    await tap(...trap);
    await p.setViewportSize({width:360,height:780});
    await p.waitForFunction(()=>document.querySelector("#game-canvas").getBoundingClientRect().height>500);
    await tap(1040,975);assert.equal((await read())[4],"gravity1");
    await tap(1850,57);await wait("paused");await tap(1180,720);await wait("defenseBuild");
    assert.equal(await p.evaluate(()=>game.survivalTime),0);

    const launch=async()=>{await tap(1640,965);await wait("playing");};
    const clear=async(final=false)=>{
      // Speed through the live combat loop without changing the players' saves.
      await p.evaluate(()=>{
        game.runModifiers.damageMultiplier=8;
        for(let i=0;i<2400 && game.state==="playing";i++){
          if(game.enemies.some(e=>e.windup>.1))game.defense.pulse(game);
          game.defense.update(game,1/30);
        }
      });
      await wait(final?"defenseResult":"defenseChoice");
      await p.waitForFunction(()=>game.defense.lock<=0);
      if (!final) {await tap(940,610);await wait("defenseBuild");}
    };
    await launch();await clear();
    assert.equal((await read())[0],1);assert.equal((await read())[4],"gravity1");
    await card(trap,1);assert.equal((await read())[4],"gravity2");
    await card(trap,0);assert.equal((await read())[4],"fire2");
    await tap(...trap);await tap(1570,980);await tap(1570,980);
    assert.equal(await p.evaluate(()=>game.state),"defenseBuild");assert.equal((await read())[0],2);
    await card(tower,0);await card(tower,0);
    await launch();await clear();assert.equal((await read())[0],1);
    await card(tower,0);assert.equal((await read())[0],1); // Tier II is the cap
    await tap(1805,978);await card(wall,1);assert.equal((await read())[1],"ward1");
    await launch();await clear(true);
    const record=await p.evaluate(()=>game.saveSystem.load().defense.normal);
    assert.equal(record.perfect,true);assert.equal(record.wins,1);
    await tap(730,715);await wait("menu","town");
    await p.goto(origin+"/?mode=defense");await wait("menu","defense");
    assert.equal(await p.evaluate(()=>game.saveData.defense.normal.perfect),true);
    await tap(1460,575);await tap(1230,920);await wait("defenseBuild");
    assert.deepEqual(await read(),[1,...Array(8).fill("-")]);

    // Exercise both ranks of each branch against controlled positions and real enemies.
    const checked=await p.evaluate(async()=>{
      const {Fortifications}=await import("/src/systems/Fortifications.js");
      const {branches}=await import("/src/systems/DefenseRunes.js");
      const d=game.defense,results=[];
      const check=(ok,msg)=>{if(!ok)throw Error(msg);};
      for(const type of Object.keys(branches))for(const path of branches[type])for(const level of [1,2]){
        game.enemies.length=0;
        const f=new Fortifications();d.fort=f;f.prepare(2,d.packs);
        const i=type==="tower"?4:3;
        f.pick(type);f.tap(i);
        for(let j=0;j<level;j++){f.tap(i);check(f.upgrade(path),path);}
        f.deploy(game.camera);
        const unit=f.active[i];
        const foe=(dx,dy=0)=>{
          d.spawn(game,{gate:3,kind:"shell",offset:0});
          const e=game.enemies.at(-1);
          e.health=e.maxHealth=1000;
          e.position={x:unit.position.x+dx,y:unit.position.y+dy};
          return e;
        };
        const a=foe(0),b=foe(95),c=foe(160);
        const far=foe(-1150);
        if(type==="tower"){
          f.update(game,.01);
          if(path==="chain"){
            check([a,b,c].filter(e=>e.health<1000).length===level+1,"chain count");
          }else{
            check([a,b,c].filter(e=>e.chill>0).length===(level===1?1:3),"frost area");
          }
        }else if(type==="wall"){
          for(let j=0;j<2;j++)f.block(a,1.06,game);
          if(path==="thorn"){
            check(!unit.hp && a.health<1000 && (b.health<1000)===(level===2),"thorn burst");
          }else{
            check(unit.hp===3 && !unit.shield && (a.knockbackVelocity.x<0)===(level===2),"ward");
          }
        }else {
          const pulled=foe(249);
          f.update(game,.01);
          const hp=a.health;
          if(path==="gravity"){
            check(pulled.pullTime>0 && pulled.health<1000,"gravity radius");
            const x=pulled.position.x;
            pulled.update(.05,game.player,game);
            check(pulled.position.x<x,"gravity direction");
            for(let i=0;i<30;i++)f.update(game,1/30);
            check((a.health<hp)===(level===2),"gravity echo");
          }else{
            check(a.burnTicks===3 && pulled.health===1000,"fire area");
            pulled.position={...unit.position};
            for(let i=0;i<64;i++)f.update(game,1/30);
            check(a.health<hp && !a.burnTicks && (pulled.health<1000)===(level===2),"burn or pool");
          }
        }
        check(far.health===1000 && !far.chill && !far.pullTime,"out of range");
        results.push(path+level);
      }
      // Damaging and then repairing the stone may restore 100%, but never earns crowns.
      game.enemies.length=0;
      d.spawn(game,{gate:1,kind:"fox",offset:0});
      const e=game.enemies[0];e.position={x:90,y:0};e.windup=e.interval;
      e.update(.02,game.player,game);
      check(d.everBreached && d.hp<d.max,"damage");
      d.choose(game,"repair");check(d.hp===d.max,"repairs");
      d.finish(game,"held");
      return results;
    });
    assert.equal(checked.length,12);
    const after=await p.evaluate(()=>game.saveSystem.load());
    assert.equal(after.defense.nightmare.best,100);
    assert.equal(after.defense.nightmare.perfect,false);
    assert.equal(after.defense.normal.perfect,true);
    assert.deepEqual({...after,defense:before.defense},before);
    assert.deepEqual(errors,[]);
    console.log("PASS 12 rune tiers, phone upgrade controls, rotation, undo, sell, reclaim, switching, cooldowns, crown save and repaired-stone exclusion.");
  }finally{await browser.close();}
}
run().catch(error=>{console.error(error);process.exitCode=1;});
