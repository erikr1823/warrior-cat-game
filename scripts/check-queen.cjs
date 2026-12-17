const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const origin=process.env.COOP_TEST_ORIGIN||"http://127.0.0.1:8787";
async function run(){
 const browser=await chromium.launch({executablePath:process.env.PATROL_CHROMIUM});
 try{
  const errors=[];
  async function start(publicMode=false){
    const p=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true});
    p.setDefaultTimeout(8000);
    p.on("pageerror",e=>errors.push(e.stack));
    p.on("console",m=>{if(m.type()==="error"&&!m.text().includes("Failed to load resource"))console.log(m.text().slice(0,250))});
    const site=publicMode?"http://playtest.test":origin;
    await p.route("**/*",async route=>{
      const u=new URL(route.request().url());
      if(u.origin!==site)return route.abort();
      if(publicMode){
        if(u.pathname.endsWith("queen-reeses.jpg")){errors.push("Private portrait request");return route.abort();}
        const response=await p.request.get(origin+u.pathname+u.search);
        if(u.pathname!=="/src/main.js")return route.fulfill({response});
        return route.fulfill({response,body:(await response.text()).replace("game.start();","window.game=game;game.start();")});
      }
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
    await p.goto(site);await p.waitForFunction(()=>window.game?.running);
    return {p,tap};
  }
  const pub=await start(true);
  await pub.tap(960,660);
  await pub.p.waitForFunction(()=>game.menu.town.tribute.statue.naturalWidth && game.menu.town.art.naturalWidth);
  await pub.tap(520,895);
  await pub.p.waitForFunction(()=>game.menu.town.tribute.wall?.naturalWidth);
  assert.ok(await pub.p.evaluate(()=>!game.menu.town.tribute.photo));
  if(process.env.QUEEN_PREVIEW)await pub.p.screenshot({path:"queen-public.jpg"});
  await pub.tap(1248,867);
  await pub.p.waitForFunction(()=>game.menu.town.tribute.lit);
  await pub.p.setViewportSize({width:1536,height:864});await pub.p.waitForTimeout(430);
  if(process.env.QUEEN_PREVIEW)await pub.p.screenshot({path:"queen-candle.jpg"});
  await pub.tap(133,77);
  assert.ok(await pub.p.evaluate(()=>!game.menu.town.tribute.visible));
  await pub.p.close();
  console.log("Public gallery passed. Candle, back, no personal photo request.");
  if(!require("fs").existsSync(require("path").resolve(__dirname,"../src/assets/patrol/queen-reeses.jpg"))){
    assert.deepEqual(errors,[]);return;
  }
  const {p,tap}=await start();

  const shot=async name=>{if(process.env.QUEEN_PREVIEW)await p.screenshot({path:"queen-"+name+".jpg"});};


  const view=async (visible,zoom=false)=>p.waitForFunction(([up,large])=>{
    const t=game.menu.town.tribute;
    return game.menu.page==="town" && t.visible===up && (!up || t.zoom===large);
  },[visible,zoom]);
  await tap(960,660);
  await p.waitForFunction(()=>game.menu.page==="town" && game.menu.town.art.naturalWidth && game.menu.town.tribute.statue.naturalWidth);
  assert.ok(await p.evaluate(()=>!game.menu.town.tribute.photo));
  await p.waitForTimeout(520);
  await shot("town");
  await tap(517,604);await view(true);
  await p.waitForFunction(()=>game.menu.town.tribute.wall.naturalWidth && game.menu.town.tribute.photo.naturalHeight);
  assert.deepEqual(await p.evaluate(()=>{const img=game.menu.town.tribute.photo;return [img.naturalWidth,img.naturalHeight]}),[1440,1800]);
  await p.waitForTimeout(310);
  await shot("mobile");
  await tap(1248,486);await view(true,true);
  await p.setViewportSize({width:390,height:844});await p.waitForTimeout(290);await shot("zoom");
  await tap(162,88);await view(true);
  await tap(144,86);await view(false);
  await tap(520,890);await view(true);
  await tap(1521,824);await view(true,true);
  await tap(923,610);await view(true);
  await tap(152,98);await view(false);
  await tap(490,1002);await tap(1677,82);
  assert.equal(await p.evaluate(()=>game.menu.town.district.tab),3);
  await tap(500,214);await view(true);
  await p.keyboard.press("Escape");await view(false);
  assert.equal(await p.evaluate(()=>game.menu.town.district.tab),3);
  await tap(141,87);
  await p.setViewportSize({width:1536,height:864});await p.waitForTimeout(350);
  await shot("square");
  await p.evaluate(async()=>{
    const {projects}=await import("/src/systems/Kingdom.js");
    game.saveData.kingdom.restored=projects.map(p=>p.id);
    game.menu.town.enter(game);
  });
  await p.waitForFunction(()=>game.menu.town.projectArt.naturalWidth);
  await p.waitForTimeout(370);
  await shot("restored");
  await p.keyboard.press("r");await view(true);await p.waitForTimeout(400);
  await shot("gallery");
  await p.keyboard.press("Enter");await view(true,true);
  await p.keyboard.press("Escape");await view(true);
  await p.keyboard.press("Escape");await view(false);
  assert.equal(await p.evaluate(()=>game.menu.town.destination),null);
  for(const [x,y,id] of [[115,383,"caldera"],[500,388,"briarhart"]]){
    await tap(x,y);
    await p.waitForFunction(()=>game.menu.page==="kingdom");
    assert.equal(await p.evaluate(()=>game.menu.kingdom.selected.id),id);
    await tap(276,134);await view(false);
  }
  await tap(178,865);await p.waitForFunction(()=>game.menu.page!=="town"||game.state!=="menu");
  assert.deepEqual(errors,[]);
  console.log("Queen Reese's tribute passed. Both entrances, portrait, rotation, keys, return, merchant.");
 }finally{await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
