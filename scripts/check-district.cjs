const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const origin=process.env.COOP_TEST_ORIGIN||"http://127.0.0.1:8787";
async function run(){
 const browser=await chromium.launch({executablePath:process.env.PATROL_CHROMIUM});
 try{
  const errors=[];
  async function start(){
    const p=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true});
    p.setDefaultTimeout(15000);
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
  const shot=async name=>{if(process.env.DISTRICT_PREVIEW)await p.screenshot({path:name+".jpg"});};
  await p.waitForTimeout(480);
  await p.keyboard.press("t");
  await p.waitForFunction(()=>game.menu.page==="town"&&game.menu.town.art.naturalWidth);
  const district=()=>p.evaluate(()=>game.menu.town.district?.tab);
  await shot("lk-town");
  await tap(480,1009);await p.waitForTimeout(500);
  assert.equal(await district(),0);
  await shot("lk-tavern");await tap(842,923);await tap(1480,422);
  const hearth=()=>p.evaluate(()=>game.saveData.hearth);
  assert.equal((await hearth()).order,0);
  await tap(896,85);
  assert.equal(await district(),1);
  const before=await p.evaluate(()=>JSON.stringify(game.saveData));
  for(let i=0;i<4;i++){
    await tap(360+i*395,209);await tap(1305,897);await p.waitForTimeout(425);
    await shot("lk-yard"+i);
    const result=await p.evaluate(()=>{
      const y=game.menu.town.district.yard,a=y.awakening;
      const hits=y.hits;
      for(let k=0;k<730;k++)y.update(1/60);
      return [a.role,hits,y.runTracker.damageDealt,a.active,y.player.legend==null];
    });
    console.log(i,result);assert.ok(result[1]>0&&result[2]>0&&result[0]===i&&result[3]===0&&result[4]);
    await tap(556,905);await p.keyboard.press("v");await p.waitForTimeout(450);
    assert.ok(await p.evaluate(()=>game.menu.town.district.yard.hits>0&&!game.menu.town.district.yard.awakening.legendary));
    await tap(556,905);
  }
  await tap(355,219);
  await tap(1742,692);
  for(const trial of [true,false]){
    if(!trial)await tap(553,900);
    await tap(1301,921);
    await p.evaluate(()=>{const y=game.menu.town.district.yard;for(let i=0;i<300;i++)y.update(1/60);});
    await p.waitForFunction(m=>game.menu.town.district.scores.has("guardian1"+m),trial);
  }
  assert.ok(await p.evaluate(()=>{
    const d=game.menu.town.district;
    return d.yard.enemies.length===1&&d.scores.get("guardian1true")>d.scores.get("guardian1false");
  }));
  await shot("lk-compare");
  assert.equal(await p.evaluate(()=>JSON.stringify(game.saveData)),before);
  await tap(1318,75);await tap(1141,201);await shot("lk-home");
  await tap(1656,75);await p.waitForTimeout(350);await shot("lk-hall");
  assert.equal(await district(),3);
  await tap(116,80);
  await tap(393,78);
  await p.waitForFunction(()=>game.warriorsDen.activeTab==="armory");
  await tap(1145,208);await tap(1360,85);await shot("lk-legend");
  console.log("PASS tavern, talk, order, 8 practice casts, save isolation, home and memorial.");
  await p.setViewportSize({width:390,height:844});
  await tap(117,85);
  await p.waitForFunction(()=>game.state==="menu"&&game.menu.page==="town");
  await tap(494,1005);await tap(1296,85);assert.equal(await district(),2);
  await tap(122,63);await p.setViewportSize({width:844,height:390});
  const test=await p.evaluate(async()=>{
    const {selectMember}=await import("/src/assets/patrol/PetSkins.js");
    const {slots,petInfo}=await import("/src/systems/Armory.js");
    const {sign,normalizeHearth}=await import("/src/systems/Hearth.js");
    const {empowered}=await import("/src/systems/Legend.js");
    const {damageEnemy}=await import("/src/systems/EnemyDamage.js");
    const g=game,s=g.saveData,h=s.hearth,a=s.armory;
    if(normalizeHearth({order:0,progress:9000}).progress!==60)throw Error("order clamp");
    if(normalizeHearth({order:99}).order!==-1)throw Error("order normalization");
    const before=a.ore;
    g.startRun(true);
    const kill=()=>damageEnemy(g,g.spawner.spawnEnemy(g,{x:184,y:130}),1e6);
    g.debugRun=true;kill();g.debugRun=false;
    if(h.progress)throw Error("debug rewards");
    for(let n=0;n<23;n++)kill();
    g.player.isDead=true;g.endRun();
    if(g.saveSystem.load().hearth.progress!==23||h.last?.result!=="loss")throw Error("lost progress");
    g.startRun(true);for(let n=0;n<37;n++)kill();
    if(g.saveSystem.load().hearth.progress!==60)throw Error("completion");
    sign(g,0);sign(g,0);
    if(h.order!==-1||a.ore!==before+4||h.seals!==1)throw Error("payout");
    sign(g,4);
    a.levels.fill(3);a.learned.fill(true);
    let res=[];
    for(const [i,slot] of slots.entries()){
      const info=petInfo(s,slot);
      selectMember(g,info.base,slot);
      const pet=info.p;
      pet.xp=299;pet.equipped=[0,1,2,-1,-1];
      if(empowered(pet))throw Error("xp gate");
      pet.xp=300;pet.equipped[2]=7;
      if(empowered(pet))throw Error("set gate");
      pet.equipped[2]=2;
      g.startRun(true);
      const e=g.spawner.spawnEnemy(g,{x:140,y:0});
      e.health=e.maxHealth=999999;
      const form=g.awakening;
      form.charge=100;form.cast(g);
      if(!g.player.legend||form.role!==i)throw Error("activation");
      for(let k=0;k<700;k++)form.update(g,1/60);
      if(g.player.legend||form.active||!g.runTracker.damageDealt||form.wolves.length)throw Error("form expiry");
      res.push(g.runTracker.damageDealt);
    }
    if(h.progress!==3)throw Error("cast contract");
    g.startRun(false,null,false,0);
    const boss=g.spawner.getBossDirector().spawnBoss(g);
    damageEnemy(g,boss,999999);
    g.campaign.won=true;g.endRun();
    if(h.last?.result!=="win"||h.last?.boss!==0)throw Error("story");
    g.returnToMainMenu();g.menu.navigate("town",g);
    return res;
  });
  console.log("PASS legend activation, hits, expiry, debugging exclusions, real kills, orders, defeat & victory",test);
  await p.reload();await p.waitForFunction(()=>game?.running);
  await p.keyboard.press("t");await p.waitForFunction(()=>game.menu.page==="town");
  await tap(485,1009);await p.waitForTimeout(360);
  assert.equal((await hearth()).progress,3);
  await shot("lk-reward");
  await tap(1419,901);assert.equal((await hearth()).seals,2);
  await tap(1714,78);await p.waitForTimeout(530);await shot("lk-monument");
  await tap(142,90);await shot("lk-restored");
  await p.evaluate(()=>{game.startRun(true);game.player.invincibilityTime=50;game.awakening.charge=100;});
  await p.keyboard.press("v");await p.waitForTimeout(410);await shot("lk-run");
  assert.ok(await p.evaluate(()=>game.running&&game.player.legend));
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
