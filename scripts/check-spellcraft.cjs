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

  const shot=async name=>{if(process.env.SPELL_PREVIEW)await p.screenshot({path:"spell-"+name+".jpg"});};
  const state=async name=>p.waitForFunction(n=>game.running&&game.state===n,name);
  await p.evaluate(()=>{game.feedback.audio.setMuted(true);game.enterDen()});
  await p.waitForTimeout(510);
  await shot('den');
  await tap(975,85);
  await state("spellcraft");
  await p.waitForTimeout(518);await shot("book");
  await tap(1330,351);await p.waitForTimeout(432);await shot("cast");
  const original=await p.evaluate(()=>JSON.stringify(game.saveData));
  await tap(1640,82);
  await tap(874,90);
  await tap(160,87);
  await state("warriorsDen");
  assert.equal(await p.evaluate(()=>JSON.stringify(game.saveData)),original,"cancelled edits");
  await tap(975,85);
  await state("spellcraft");
  await tap(123,356);await tap(441,614);await tap(693,879);
  await p.setViewportSize({width:390,height:844});
  await p.waitForTimeout(330);await shot("rotated");
  await tap(1415,951);
  await state("warriorsDen");
  await p.setViewportSize({width:844,height:390});
  await p.reload();await p.waitForFunction(()=>game?.running);
  const book=await p.evaluate(()=>game.saveData.spellBook);
  assert.deepEqual(book.pages[0],["ember","dash","pull"]);
  await p.evaluate(()=>{
    const g=game;
    g.feedback.audio.setMuted(true);g.startRun(false);g.player.level=3;
    g.player.xp=g.player.xpToNextLevel;g.processLevelUps();
    g.chooseUpgrade(0);
    g.player.xp=g.player.xpToNextLevel;g.processLevelUps();
  });
  await p.waitForTimeout(400);await shot("offer");
  const draft=()=>p.evaluate(()=>[game.survivalTime,game.player.level,game.levelUpChoices.map(c=>c.name)]);
  const originalDraft=await draft();
  await tap(1642,174);await state("spellcraft");await tap(920,89);
  await tap(175,88);await state("levelUp");
  assert.deepEqual(await draft(),originalDraft,"back preserves draft and clock");
  await tap(1642,174);
  await tap(433,349);
  await state("spellcraft");
  await p.waitForTimeout(585);await shot("in-run");
  await tap(1487,950);
  await state("playing");
  assert.deepEqual(await p.evaluate(()=>game.saveData.spellBook),book,"learning must not overwrite favorites");
  assert.deepEqual(await p.evaluate(()=>[game.combat.craft.spell?.name,game.player.level,game.levelUpChoices.length]),["Glacier Well",5,0]);
  await tap(1763,817);await p.waitForFunction(()=>game.combat.craft.casts===1);
  await p.evaluate(()=>{game.player.invincibilityTime=50;});
  await p.waitForTimeout(420);await shot("hud");
  await p.keyboard.press("Escape");await state("paused");await shot("pause");await p.keyboard.press("Escape");
  await state("playing");
  const summary=await p.evaluate(async()=>{
    const {Spellcraft}=await import("/src/systems/Spellcraft.js");
    const {damageEnemy}=await import("/src/systems/EnemyDamage.js");
    const {spellBook,runeRows}=await import("/src/config/SpellRunes.js");
    const {canLearn}=await import("/src/systems/SpellTable.js");
    const g=game;
    const check=(b,msg)=>{if(!b)throw Error(msg)};
    check(spellBook({pages:[[false,42,"bad"]],slot:99}).pages[0].join()==="ember,hit,fork","migration");
    g.saveSystem.save=()=>{};
    g.player.xp=g.player.xpToNextLevel;g.processLevelUps();
    check(!canLearn(g),"two spells in a run");
    g.startRun(false);g.debugRun=true;
    check(!g.combat.craft.spell,"reset");
    g.player.level=5;
    g.player.invincibilityTime=999;
    g.player.xpToNextLevel=1e6;
    const counter={cases:0,wolves:0,skills:0};
    const spawn=(x,y,hp)=>{
      const e=g.spawner.spawnEnemy(g,{x,y});
      e.health=e.maxHealth=hp;e.shield=null;e.role="chaser";e.isElite=false;
      return e;
    };
    for(const a of runeRows[0])for(const b of runeRows[1])for(const m of runeRows[2]){
      const ids=[a.id,b.id,m.id],label=ids.join("/");
      g.enemies.length=0;
      const c=g.combat.craft=new Spellcraft();
      c.bind(ids);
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
      for(let i=0;i<52;i++){
        c.update(g,.04);
        for(const f of c.fx)kinds.add(f.kind);
        if(i===7||i===13)g.render();
      }
      check(near.health<4998&&center.isDead,label+" damage");
      check(c.wolves===1&&c.casts===1&&c.fx.length===0&&!c.events.length,label+" bounded wolf and timeline "+c.wolves);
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
    g.startRun(true);g.player.invincibilityTime=99;
    g.combat.craft.bind(["storm","skill","fork"]);
    g.input.justPressedKeys.add("KeyE");g.update(.02);g.input.endFrame();
    check(g.combat.craft.casts===1,"hero skill");
    counter.skills++;
    g.startRun(false,null,false,0);
    check(g.campaign&&g.combat&&!g.combat.craft.spell,"campaign reset");
    g.startRun(false,null,true);check(g.expedition&&g.combat,"offline expedition");
    g.startRun(false);g.player.xp=g.player.xpToNextLevel;g.processLevelUps();
    check(!canLearn(g),"too early");
    return counter;
  });
  console.log("PASS spellcraft, save and reload, rotation, cancel, learning, cooldown, dash, reset",summary);
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
