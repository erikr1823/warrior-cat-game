// Local Squad Expedition regression. Test hooks live in a disposable browser profile.
// No external requests, genuine save changes or real score submissions.
const assert=require("node:assert/strict");
const {chromium}=require("playwright");
const origin="http://127.0.0.1:8765";
async function run(){
  const browser=await chromium.launch({executablePath:process.env.PATROL_CHROMIUM||undefined});
  try{
    const p=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true});
    const errors=[];
    p.setDefaultTimeout(9500);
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


    const cat="bramblepaw",dog="odin";
    const selected=()=>p.evaluate(async()=>{
      const {wornPet}=await import("/src/assets/patrol/PetSkins.js");
      const id=game.saveData.selectedCharacter;
      return [id,wornPet(id)?.name??null];
    });

    const panel=()=>p.waitForFunction(()=>game.state==="warriorsDen"&&game.warriorsDen.activeTab==="expedition");
    await p.goto(origin);
    await wait("menu","main");await tap(950,659);await wait("menu","town");
    await tap(1200,84);await panel();await tap(191,95);await wait("menu","town");
    await tap(1200,84);await panel();
    await tap(582,928);await tap(1455,938);await wait("playing");
    assert.deepEqual(await p.evaluate(()=>[game.nightmare,...game.expedition.pets.map(p=>p.name)]),[true,"Odin"]);
    await p.keyboard.down("a");await p.waitForTimeout(120);await p.keyboard.press("Space");await p.keyboard.up("a");
    await p.waitForFunction(()=>game.expedition.rallies===1);
    await p.keyboard.press("Escape");await wait("paused");
    const clock=await p.evaluate(()=>game.expedition.time);
    await p.waitForTimeout(175);
    assert.equal(await p.evaluate(()=>game.expedition.time),clock);
    await p.keyboard.press("Escape");await wait("playing");
    const mechanics=await p.evaluate(async()=>{
      const {Enemy}=await import("/src/entities/Enemy.js");
      const {normalizeBonds}=await import("/src/config/ExpeditionRoles.js");
      const squad=game.expedition;
      const odin=squad.partner;
      const role=key=>{game.partnerKey=key;return new squad.constructor(game);};
      const vines=role("bloom"),arcs=role("storm");
      const bloom=vines.partner,storm=arcs.partner;
      game.partnerKey="odin";
      const populate=(hp=200)=>{
        game.enemies=[];
        for(let i=0;i<6;i++){
          const e=new Enemy(game.player.position.x+125+i*18,game.player.position.y+52,"slime");
          e.health=e.maxHealth=hp;
          game.enemies.push(e);
        }
      };
      game.player.health=42;
      populate();
      for (const m of squad.pets)m.cooldown=0;
      squad.update(game,.06);
      const initial=squad.pets.map(m=>m.hits);
      const push=game.enemies[0].knockbackVelocity.x;
      for(let j=0;j<3;j++){bloom.cooldown=0;vines.update(game,.08);}
      const healed=bloom.healed;
      const before=JSON.stringify(game.saveData.bonds);
      game.debugRun=true;
      populate(1);odin.cooldown=0;
      squad.update(game,.1);
      const excluded=JSON.stringify(game.saveData.bonds)===before;
      game.debugRun=false;
      for(const m of squad.pets){m.xp=179;game.saveData.bonds[m.key]=179;}
      populate(1);game.enemies[0].isElite=true;odin.cooldown=0;squad.update(game,.1);
      const after=game.saveData.bonds;
      populate();storm.cooldown=0;storm.rank=3;
      const n=storm.hits;
      arcs.update(game,.15);
      const fork=storm.hits-n;
      odin.position.x+=3000;squad.update(game,.016);
      const recall=Math.abs(odin.position.x-game.player.position.x)<100;
      game.endRun();
      return {initial,push,healed,excluded,after,recall,fork,night:game.saveData.nightmareBest,
        verify:normalizeBonds({bruce:1.25,odin:1e6,bloom:-3,storm:"9"})};
    });
    assert.ok(mechanics.initial.every(n=>n>0) && mechanics.push>0 && mechanics.healed>0,JSON.stringify(mechanics));
    assert.ok(mechanics.recall && mechanics.excluded);
    assert.ok(mechanics.after.odin>mechanics.after.storm && mechanics.after.storm>0);
    assert.equal(mechanics.after.bruce,0);
    assert.equal(mechanics.fork,4);
    assert.equal(mechanics.night,null);
    assert.deepEqual(mechanics.verify,{odin:1700,bruce:0,bloom:0,storm:0});
    await wait("gameOver");
    assert.deepEqual(await p.evaluate(()=>[game.runSummary.expedition.length,!!game.ui.challengeButton,!!game.ui.globalButton]),[1,false,false]);
    assert.deepEqual(await p.evaluate(()=>game.saveSystem.load().bonds),mechanics.after);
    await tap(965,896);await wait("playing");
    assert.deepEqual(await p.evaluate(()=>game.expedition.pets.map(m=>m.rank)),[3]);
    const mastery=await p.evaluate(async()=>{
      const {Enemy}=await import("/src/entities/Enemy.js");
      const guard=game.expedition.partner;
      const role=key=>{game.partnerKey=key;return new game.expedition.constructor(game).partner;};
      const healer=role("bloom"),storm=role("storm");
      game.partnerKey="odin";
      const enemy=new Enemy(170,0,"slime");
      Object.assign(enemy,{hunt:"fox",cast:0,wind:.18,rush:.19,health:900,maxHealth:900});
      game.enemies=[enemy];
      guard.rank=5;
      game.expedition.cast(game,guard,enemy);
      healer.rank=5;healer.healIn=1;
      game.weaponSystem.hero.remaining=7;
      game.expedition.cast(game,healer,enemy);
      const jump=new Enemy(515,0,"slime");
      game.enemies.push(jump);
      storm.rank=5;
      const was=storm.hits;
      game.expedition.cast(game,storm,enemy);
      return [enemy.rush,enemy.wind,game.weaponSystem.hero.remaining,storm.hits-was];
    });
    assert.deepEqual(mastery,[0,0,5.5,2]);
    await p.evaluate(()=>{
      const m=game.expedition.partner;
      game.enemies=[];game.player.invincibilityTime=0;
      game.player.takeDamage(999,m.position,game);
    });
    await p.waitForFunction(()=>game.expedition.revives===1);
    await p.evaluate(async()=>{
      const {hurtPartner}=await import("/src/systems/DuoLife.js");
      game.player.invincibilityTime=game.expedition.partner.invincibilityTime=0;
      hurtPartner(game,999);
      game.player.takeDamage(999,game.expedition.partner.position,game);
    });
    await wait("gameOver");
    assert.equal(await p.evaluate(()=>game.runSummary.duoLoss),"Both pets fell");
    // A companion can earn additional bond points during the retry and revival.
    const earned=await p.evaluate(()=>game.runSummary.expedition[0].earned);
    console.log("Odin bond gained on retry",earned);
    await p.reload();await wait("menu","main");
    await p.keyboard.press("Enter");await wait("warriorsDen");
    await tap(1390,965);await panel();
    assert.deepEqual(await p.evaluate(()=>game.saveData.bonds),{...mechanics.after,odin:mechanics.after.odin+earned});
    await p.setViewportSize({width:390,height:844});
    await p.waitForTimeout(280);
    await tap(275,508);
    assert.deepEqual(await selected(),[dog,null]);
    await p.setViewportSize({width:844,height:390});
    await p.waitForTimeout(280);
    const add=async(x,id,name)=>{
      await tap(1645,92);
      await p.locator(x<1400?"#pet-slot1":"#pet-slot2").tap();
      await p.locator('#pet-workshop[open]').waitFor();
      await p.locator('#pet-'+id).tap();
      await p.fill('#pet-name',name);
      const file=id===cat?"patrol/bruce.webp":"credits/bruce-odin-minnie.png";
      await p.setInputFiles("#pet-file",require("node:path").join(__dirname,"..","src","assets",file));
      await p.waitForFunction(()=>document.querySelector("#pet-align").textContent==="Manual crop");
      const photo=p.locator("#pet-photo");
      await photo.scrollIntoViewIfNeeded();
      const box=await photo.boundingBox();
      const points=id===cat?[[.476,.069],[.514,.069]]:[[.155,.337],[.211,.324]];
      for (const [a,b] of points)await p.touchscreen.tap(box.x+a*box.width,box.y+b*box.height);
      if(name==="Ember")await p.locator('[title="Sapphire"]').tap();
      await p.locator("#pet-save").tap();
      await p.waitForSelector("#pet-workshop",{state:"detached"});
      assert.deepEqual(await selected(),[id,name]);
    };

    await add(1160,cat,"Ember");await add(1620,dog,"Scout");
    await tap(301,537);
    // Real squad preview
    await tap(234,928);
    await p.evaluate(()=>{
      game.leaderboard.recordLocal=()=>{throw Error("Solo record during expedition");};
      game.beginLeaderboardFlow=()=>{throw Error("Online board during expedition");};
    });
    await tap(1455,938);await wait("playing");
    assert.deepEqual(await p.evaluate(()=>[game.nightmare,game.player.spriteSet.name,...game.expedition.pets.map(m=>m.name)]),[false,"Odin","Bruce"]);
    await p.waitForTimeout(1100);
    // Party preview
    const bruce=await p.evaluate(async()=>{
      const {Enemy}=await import("/src/entities/Enemy.js");
      game.enemies=Array.from({length:4},(_,i)=>new Enemy(135+i*55,42,"slime"));
      const m=game.expedition.pets[0];
      m.rank=3;m.cooldown=0;
      const elite=game.enemies[3];elite.isEliteModified=true;
      const hp=elite.health,n=m.hits;
      game.expedition.update(game,.05);
      const data=[m.hits-n,elite.health<hp];
      game.endRun();return data;
    });
    assert.deepEqual(bruce,[3,true]);
    await wait("gameOver");
    await tap(519,886);await wait("warriorsDen");
    await tap(1376,958);await panel();
    await tap(1175,498);await tap(1610,773);
    await tap(1455,938);await wait("playing");
    assert.deepEqual(await p.evaluate(()=>[game.player.spriteSet.name,...game.expedition.pets.map(m=>m.name)]),["Ember","Scout"]);
    await p.evaluate(async()=>{
      const {hurtPartner}=await import("/src/systems/DuoLife.js");
      hurtPartner(game,999);game.expedition.rescue.left=.01;
    });
    await wait("gameOver");
    assert.equal(await p.evaluate(()=>game.runSummary.duoLoss),"Rescue timed out");
    await tap(519,886);
    await wait("warriorsDen");await tap(429,757);await wait("playing");
    assert.equal(await p.evaluate(()=>game.expedition),null);
    assert.deepEqual(errors,[]);
    console.log("PASS Expedition entry and return, phone rotation, two preset and two photo pets, four abilities, healing, elite focus, dash, recall, pause, bond saves and rank bonuses, unranked Normal and Nightmare, retry and solo.");
  }finally{await browser.close();}
}
run().catch(error=>{console.error(error);process.exitCode=1;});
