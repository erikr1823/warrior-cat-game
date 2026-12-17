// Run against the localhost game with Playwright. This uses packaged images
// and disposable browser storage, never a player's personal photos or saves.
const assert = require("node:assert/strict");
const path = require("node:path");
const { chromium } = require("playwright");

async function verify() {
  const origin = "http://127.0.0.1:8765";
  const browser = await chromium.launch({executablePath:process.env.PATROL_CHROMIUM || undefined});
  try {
    const page = await browser.newPage({viewport:{width:960,height:540}});
    const errors=[];
    page.setDefaultTimeout(7000);
    page.on("pageerror",e=>errors.push(e.message));
    page.on("response",r=>{if(r.status()>=400 && r.url().startsWith(origin))errors.push(r.url())});
    await page.route("**/*",async route=>{
      const url=new URL(route.request().url());
      if (url.origin!==origin) return route.abort();
      if (url.pathname!=="/src/main.js") return route.continue();
      const response=await route.fetch();
      const body=(await response.text()).replace("game.start();","window.game=game; game.start();");
      await route.fulfill({response,body});
    });
    const state=name=>page.waitForFunction(s=>window.game?.running&&game.state===s,name);
    const den=async()=>{
      await state("menu");
      await page.keyboard.press("Enter");
      await state("warriorsDen");
    };
    const click=async (x,y)=>{
      await page.mouse.click(x,y);
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
    };
    const workshop=async()=>{
      await click(304,44);
      await page.waitForSelector("#pet-title");
    };
    const closeWith=async action=>{
      await page.click("#pet-"+action);
      await page.waitForSelector("#pet-workshop",{state:"detached"});
    };
    const add=async(id,name,file,points)=>{
      await workshop();
      await page.click(id==="odin"?"#pet-slot2":"#pet-slot1");
      await page.click("#pet-"+id);
      await page.fill("#pet-name",name);
      await page.setInputFiles("#pet-file",path.join(__dirname,"..","src","assets",file));
      await page.waitForFunction(()=>document.querySelector("#pet-align").textContent==="Manual crop");
      const box=await page.locator("#pet-photo").boundingBox();
      for (const [x,y] of points) await click(box.x+x*box.width,box.y+y*box.height);
      await page.click('[title="Sapphire"]');
      await closeWith("save");
      assert.equal(await page.evaluate(()=>game.saveData.selectedCharacter),id);
    };
    const frames=async id=>page.evaluate(async key=>{
      const {baseSheet,wornPet}=await import("/src/assets/patrol/PetSkins.js");
      const {heroFrame}=await import("/src/assets/patrol/HeroAtlas.js");
      const {GameConfig}=await import("/src/config/GameConfig.js");
      const {loadPlayerSpriteSet}=await import("/src/assets/PlayerSprites.js");
      const config=GameConfig.player.spriteSets[key];
      const sprites=loadPlayerSpriteSet(key);
      let changed=0;
      for(const [dir,row] of Object.entries(config.directionRows))for(let i=0;i<4;i++){
        const original=heroFrame(baseSheet(key),config,dir,row,i);
        if(original.image.toDataURL()!==sprites.getSprite(dir,i).image.toDataURL())changed++;
      }
      return [wornPet(key)?.name??null,changed];
    },id);
    await page.goto(origin);
    await den();
    await add("bramblepaw","Ember","patrol/bruce.webp",[[.476,.069],[.514,.069]]);
    await add("odin","Silver Paw","credits/bruce-odin-minnie.png",[[.155,.337],[.211,.324]]);
    await page.reload();
    await den();
    await page.evaluate(async()=>{await (await import("/src/assets/patrol/PetSkins.js")).petsReady});
    assert.deepEqual(await frames("odin"),["Silver Paw",16]);
    assert.deepEqual(await frames("bramblepaw"),["Ember",16]);
    await workshop();
    await closeWith("original");
    assert.deepEqual(await frames("odin"),[null,0]);
    await workshop();
    await page.click("#pet-slot2");
    await closeWith("save");
    assert.deepEqual(await frames("odin"),["Silver Paw",16]);
    await workshop();
    await page.click("#pet-remove");
    await closeWith("remove");
    assert.deepEqual(await frames("odin"),["Minnie",16]);
    await workshop();
    await page.click("#pet-slot1");
    await page.click("#pet-bramblepaw");
    await closeWith("save");

    // Test the camp with an isolated funded profile and existing quest progress.
    await page.evaluate(()=>{
      game.metaCurrencySystem.add("spiritShards",80);
      game.saveData.campStats.totalRuns=1;
      game.saveData.trophyStats.bossesDefeated=7;
      game.saveData.clanReputation.thunderClan=500;
    });
    const wallet=()=>page.evaluate(()=>game.metaCurrencySystem.getAll());
    const action=async (group,index=0)=>{
      const b=await page.evaluate(([name,i])=>game.warriorsDen[name][i],[group,index]);
      assert.ok(b,group+" control missing");
      await click((b.x+b.width/2)/2,(b.y+b.height/2)/2);
    };
    await click(310,440);
    await click(62,179);
    await action("merchantButtons");
    assert.equal((await wallet()).ancientBones,2);
    await action("merchantButtons",1);await action("merchantButtons",1);
    assert.equal((await wallet()).spiritShards,80);
    await action("merchantButtons",2);
    assert.equal((await wallet()).coins,35);
    await click(67,268);
    await action("catMemberButtons");
    assert.equal(await page.evaluate(()=>game.saveData.rescuedCats.assigned.length),1);
    await action("helperSlotButtons");
    assert.equal(await page.evaluate(()=>game.saveData.rescuedCats.assigned.length),0);
    await click(62,298);
    for(let i=0;i<3;i++)await action("questButtons");
    assert.deepEqual(await wallet(),{coins:35,spiritShards:190,ancientBones:3});
    assert.equal(await page.evaluate(()=>game.warriorsDen.questButtons.length),0);
    await click(63,359);
    for(const index of [1,2,0]){
      await action("shelfButtons",index);
      assert.equal(await page.evaluate(()=>game.warriorsDen.shelf),index);
    }
    await page.keyboard.press("Escape");
    await page.waitForFunction(()=>game.warriorsDen.activeTab==="overview");
    await click(325,276);
    await page.keyboard.press("Enter");
    await state("playing");
    assert.deepEqual(await page.evaluate(()=>[game.nightmare,game.player.spriteSet.name]),[true,"Ember"]);
    assert.deepEqual(errors,[]);
    console.log("Custom frames, save, restore, deletion, four camp panels and Nightmare passed.");
  } finally {await browser.close()}
}
verify().catch(error=>{console.error(error);process.exitCode=1});
