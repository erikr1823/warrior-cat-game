// Isolated Chromium touch regression suite. The origin is the local dev server.
// Only the temporary test page exposes the game instance. External traffic is blocked.
const assert = require("node:assert/strict");
const {chromium} = require("playwright");
const origin="http://127.0.0.1:8765";
async function run(){
  const browser=await chromium.launch({executablePath:process.env.PATROL_CHROMIUM||undefined});
  try {
    const p=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true,deviceScaleFactor:2});
    p.setDefaultTimeout(6800);
    const errors=[];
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
      (!m || (s==="menu"?game.menu.page:s==="paused"?game.pauseMenu.page:game.warriorsDen.activeTab)===m),[s,m]);
    const frame=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
    const canvas=p.locator("#game-canvas");
    const client=await p.context().newCDPSession(p);
    const touch=(type,...points)=>client.send("Input.dispatchTouchEvent",{type:"touch"+type,
      touchPoints:points.map(([x,y,id=1])=>({x,y,id}))});
    const xy=async(x,y)=>{
      const r=await canvas.boundingBox();
      return r.width>r.height?[r.x+r.width*x/1920,r.y+r.height*y/1080]:
        [r.x+r.width*(1-y/1080),r.y+r.height*x/1920];
    };
    const tap=async(x,y)=>{await p.touchscreen.tap(...await xy(x,y));await frame();};
    const box=async fn=>{
      const b=await p.evaluate(fn);
      assert.ok(b,"Missing tap target "+fn);
      await tap(b.x+b.width/2,b.y+b.height/2);
    };
    const tab=t=>wait("warriorsDen",t);
    const menu=m=>wait("menu",m);
    await p.goto(origin);
    await menu("main");
    if (await p.evaluate(()=>!!game.input.fullscreenButton)) {
      await tap(138,62);
      await p.waitForFunction(()=>!!document.fullscreenElement);
      await tap(138,62);
      await p.waitForFunction(()=>!document.fullscreenElement);
    }
    await tap(746,915);
    await menu("leaderboard");
    await tap(960,239);
    assert.equal(await p.evaluate(()=>game.menu.leaderboard.mode),1);
    await tap(255,139);await menu("main");
    await tap(1150,925);await menu("credits");
    await tap(1120,238);
    assert.equal(await p.evaluate(()=>game.menu.credits.tab),1);
    await tap(275,137);await menu("main");
    await tap(951,659);await menu("town");
    await p.waitForFunction(()=>game.menu.town.art.complete && game.menu.town.art.naturalWidth);
    await tap(185,870);await tab("merchantStall");
    await tap(137,943);await menu("town");
    await tap(1610,98);await menu("clans");
    await tap(280,851);assert.equal(await p.evaluate(()=>game.menu.clans.id),"starClan");
    await tap(1398,880);await tab("leadersDen");
    await tap(136,942);await menu("clans");
    await tap(278,139);await menu("town");
    await tap(162,77);await menu("main");
    await tap(912,783);await tab("overview");
    await tap(615,87);
    await p.locator("#pet-workshop[open]").waitFor();
    await p.locator("#pet-back").tap();
    await p.locator("#pet-workshop[open]").waitFor({state:"hidden"});
    await tap(604,552);assert.ok(await p.evaluate(()=>game.warriorsDen.nightmare));
    await tap(234,550);assert.ok(await p.evaluate(()=>!game.warriorsDen.nightmare));
    await tap(250,879);await tab("mastery");
    await tap(509,903);
    assert.equal(await p.evaluate(()=>game.saveData.selectedCharacter),"odin");
    await tap(1744,71);await tab("overview");
    await tap(332,367);await tab("loadout");
    await tap(1372,803);assert.ok(await p.evaluate(()=>game.warriorsDen.showPath));
    await tap(1730,88);await tab("overview");
    await tap(607,889);await tab("trainingHollow");
    for(const b of await p.evaluate(()=>game.warriorsDen.layout.tabs)){
      await tap(b.x+b.width/2,b.y+b.height/2);await tab(b.id);
    }
    await tap(140,481);await tab("leadersDen");
    await frame();
    const cap=await p.evaluate(()=>game.warriorsDen.maxScrollOffset);
    assert.ok(cap>0,"Scroll test needs a long panel");
    await touch("Start",[450,292]);
    await touch("Move",[450,196]);await frame();
    await touch("End");await frame();
    assert.ok(await p.evaluate(()=>game.warriorsDen.scrollOffset>0));
    await touch("Start",[340,188,1],[495,188,2]);
    await touch("Move",[230,188,1],[605,188,2]);await frame();
    await touch("End");await frame();
    assert.ok(await p.evaluate(()=>game.input.zoom.scale>1.9));
    await touch("Start",[230,188,1],[608,188,2]);
    await touch("Move",[348,188,1],[480,188,2]);await frame();
    await touch("End");await frame();
    assert.equal(await p.evaluate(()=>game.input.zoom.scale),1);
    await tap(113,945);await tab("overview");
    await tap(434,758);await wait("playing");await frame();
    const position=await p.evaluate(()=>game.player.position.x);
    await touch("Start",[166,304]);
    await touch("Move",[240,303]);
    await p.waitForFunction(x=>game.player.position.x>x+4,position);
    const dash=await xy(1765,814);
    await touch("Start",[240,303,1],[...dash,2]);
    await p.waitForFunction(()=>game.player.dashCooldown>0);
    await touch("End",[240,303,1]);
    const skill=await xy(1545,925);
    await touch("Start",[240,303,1],[...skill,3]);
    await p.waitForFunction(()=>game.weaponSystem.hero.remaining>0);
    await touch("End");await frame();
    assert.ok(await p.evaluate(()=>!game.input.touch.stick));
    await tap(1850,56);await wait("paused","main");
    await box(()=>game.pauseMenu.mainButtons.find(b=>b.id==="profile"));await wait("paused","charInfo");
    await box(()=>game.pauseMenu.charBackButton);await wait("paused","main");
    await box(()=>game.pauseMenu.mainButtons.find(b=>b.id==="bureau"));await wait("paused","bureau");
    await box(()=>game.shop.backButton);await wait("paused","main");
    await p.setViewportSize({width:375,height:812});await frame();
    await box(()=>game.pauseMenu.mainButtons[0]);await wait("playing");
    const sizes=await p.evaluate(()=>[game.canvas,game.surface.canvas].map(c=>c.getBoundingClientRect().toJSON()));
    assert.deepEqual(sizes[0],sizes[1]);
    await p.evaluate(()=>{game.levelUpChoices=game.upgradeSystem.getChoices(3,game);game.state="levelUp";});
    await wait("levelUp");await frame();
    await box(()=>game.ui.upgradeChoiceCards[0]);await wait("playing");
    await p.evaluate(()=>{game.openChest({position:game.player.position,tier:"common"});});
    await wait("chestReward");
    const collectChest=async()=>{
      for(let n=0;n<8;n++){
        await p.waitForFunction(()=>game.ui.chestContinueButton || game.state!=="chestReward");
        if(await p.evaluate(()=>game.state!=="chestReward"))break;
        await box(()=>game.ui.chestContinueButton);
      }
    };
    await collectChest();
    await p.evaluate(async()=>{
      const {rollMerchantOffers}=await import("/src/config/MerchantOfferDefinitions.js");
      game.coins=999;
      // A random sealed chest immediately enters another reward screen on exit.
      // Exercise that exact route and check the purchase actually goes through.
      game.merchantOffers=rollMerchantOffers(game,6)
        .sort((a,b)=>Number(b.id==="rareChest")-Number(a.id==="rareChest")).slice(0,3);
      game.state="merchantShop";
    });await frame();
    await box(()=>game.ui.merchantChoiceCards[0]);
    assert(await p.evaluate(()=>game.merchantOffers[0].purchased && game.coins<999));
    await box(()=>game.ui.merchantSkipButton);await wait("chestReward");
    await collectChest();
    await wait("playing");
    await p.evaluate(async()=>{
      const {rollShrineBlessings}=await import("/src/config/ShrineBlessingDefinitions.js");
      game.shrineBlessings=rollShrineBlessings(3,game.survivalTime);
      game.state="shrineChoice";
    });await frame();
    await box(()=>game.ui.shrineSkipButton);await wait("playing");
    await tap(1844,61);await wait("paused","main");
    await box(()=>game.pauseMenu.mainButtons.find(b=>b.id==="endRun"));await wait("gameOver");
    await box(()=>game.ui.gameOverMainMenuButton);await menu("main");
    await tap(1000,925);await menu("clans");
    assert.deepEqual(errors,[]);
    console.log("PASS phone touch, menus, workshop, all camp tabs, swipe, pinch, movement + dash + skill, pause, rotation, level, chest, skip buttons, game over.");
  } finally {await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
