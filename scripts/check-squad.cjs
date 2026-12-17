// Local party creation and touch selection regression. Test hooks live in a disposable browser profile.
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
    const loadout=async()=>{
      await p.goto(origin);await wait('menu','main');await p.keyboard.press("Enter");await wait('warriorsDen');
      await tap(332,367);await p.waitForFunction(()=>game.warriorsDen.activeTab==="loadout");
    };
    const add=async(x,id,name)=>{
      await tap(1733,85);await tap(609,83);
      await p.locator(x<400?"#pet-slot1":"#pet-slot2").tap();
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
      await tap(332,367);
    };
    await loadout();
    await add(121,cat,"Ember");
    await add(676,dog,"Scout");
    for (const [x,id,name] of [[310,cat,null],[495,dog,null],[120,cat,"Ember"],[676,dog,"Scout"],[495,dog,null]]) {
      await tap(x,907);
      assert.deepEqual(await selected(),[id,name]);
    }
    // Simulate the original version of both stored portraits, which had no base field.
    await p.evaluate(()=>{
      for(const key of ["bramblepaw","odin"]){
        const storage="warriorPets.portrait.v1."+key;
        const profile=JSON.parse(localStorage.getItem(storage));
        delete profile.base;
        localStorage.setItem(storage,JSON.stringify(profile));
      }
    });
    // Loadout preview
    const visit=async()=>{
      await p.goto(origin);await wait("menu","main");
      await p.evaluate(async()=>await(await import("/src/assets/patrol/PetSkins.js")).petsReady);
      await tap(950,659);await wait("menu","town");
      await p.waitForFunction(()=>game.menu.town.art?.naturalWidth>0);
      await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
    };
    const lead=async(name,id,custom)=>{
      const group=await p.evaluate(()=>game.menu.town.locals.filter(l=>l.squad).map(({x,y,name})=>({x,y,name})));
      assert.equal(group.length,3);
      const pet=group.find(l=>l.name===name);
      assert.ok(pet,JSON.stringify(group));
      await tap(pet.x,pet.y+(custom?39:-60));
      assert.deepEqual(await selected(),[id,custom?name:null]);
    };
    await visit();
    // Town preview
    await lead("Ember",cat,true);
    await lead("Bruce",cat,false);
    await lead("Odin",dog,false);
    await lead("Scout",dog,true);
    await visit();
    assert.deepEqual(await selected(),[dog,"Scout"]);
    await p.evaluate(()=>game.startRun(false));
    await p.waitForFunction(()=>game.player?.spriteSet?.name==="Scout");
    // A fresh profile can put either species in both slots without replacing either original.
    await p.evaluate(()=>{localStorage.clear()});
    await loadout();
    await add(121,dog,"Duke");
    await add(676,dog,"Honey");
    await visit();
    await lead("Duke",dog,true);
    const before=await p.evaluate(()=>{
      const town=game.menu.town;
      const next=town.locals.find(l=>l.name==="Honey");
      Object.assign(town.hero,{x:next.x,y:next.y});
      return [town.hero.x,town.hero.y];
    });
    await p.keyboard.press("e");
    await p.waitForFunction(()=>game.menu.town.hero.name==="Honey");
    assert.deepEqual(await selected(),[dog,"Honey"]);
    assert.deepEqual(await p.evaluate(()=>[game.menu.town.hero.x,game.menu.town.hero.y]),before);
    await lead("Odin",dog,false);
    await lead("Bruce",cat,false);
    assert.deepEqual(errors,[]);
    console.log("PASS Photo creation in both slots, all four touch targets in Loadout and Town, nameplates, old saves, reload and active patrol skin.");
  }finally{await browser.close();}
}
run().catch(error=>{console.error(error);process.exitCode=1;});
