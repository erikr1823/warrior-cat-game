// Local phone regression for the optional Beacon Run and challenge links.
// No external requests, genuine save changes or clipboard writes.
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
    const ready=()=>p.waitForFunction(()=>[game.menu.town.art,game.menu.town.projectArt].every(i=>i?.complete && i.naturalWidth));
    await p.addInitScript(()=>{
      Object.defineProperty(navigator,"clipboard",{value:{async writeText(text){window.testLink=text;}}});
    });
    await p.goto(origin);await wait("menu","main");
    await tap(955,664);await wait("menu","town");await ready();
    assert(await p.evaluate(()=>game.menu.town.art.src.includes("town.phone.webp") &&
      game.menu.town.projectArt.src.includes("kingdom.phone.webp") &&
      !performance.getEntriesByType("resource").some(r=>r.name.endsWith("beacon-run.webp"))));
    await tap(720,1008);await wait("menu","beacon");
    await p.waitForFunction(()=>game.menu.beacon.poster.complete && game.menu.beacon.poster.naturalWidth>0);
    await tap(1306,918);await wait("playing");
    assert(await p.evaluate(()=>game.beacon.index===0 && !game.nightmare));
    await tap(1854,58);await wait("paused");
    const now=await p.evaluate(()=>game.survivalTime);
    await p.waitForTimeout(170);assert.equal(await p.evaluate(()=>game.survivalTime),now);
    await p.keyboard.press("Escape");await wait("playing");
    // Speed up the course without changing any production debug controls.
    const result=await p.evaluate(async()=>{
      const {route,BeaconRun,medal,normalizeBeacons,readBeaconInvite}=await import("/src/systems/BeaconRun.js");
      const {courtyardPositionBlocked}=await import("/src/systems/CourtyardNavigation.js");
      const g=game;
      if(route.some(p=>courtyardPositionBlocked(p.x,p.y,166,"castleCourtyard")))throw Error("Blocked signal");
      if(readBeaconInvite("?mode=beacon&beat=-1").target!==null)throw Error("Invalid target");
      if(normalizeBeacons({normal:1,nightmare:99999,trail:true}).trail)throw Error("Invalid record");
      if(medal(2100)!=="Gold"||medal(2101)!=="Silver"||medal(2701)!=="Bronze")throw Error("Medal thresholds");
      const tick=n=>{for(let i=0;i<n;i++){g.survivalTime+=.05;g.beacon.update(g,.05);}};
      const move=i=>{const {x,y}=route[i];Object.assign(g.player.position,{x,y});};
      move(0);tick(15);g.player.position.x+=280;
      const saved=g.beacon.charge;tick(4);
      if(saved!==g.beacon.charge)throw Error("Did not retain charge");
      move(0);tick(18);move(1);tick(41);move(2);tick(49);
      if(g.hazardSystem.hazards.length!==2)throw Error("Missing warnings");
      const first=g.saveSystem.load().beacons;
      if(!first.normal||!first.trail||first.nightmare)throw Error("Missing first clear");
      const finish=at=>{g.beacon=new BeaconRun();g.survivalTime=at;for(const i of [0,1,2]){move(i);tick([32,40,48][i])}};
      finish(21);if(first.normal!==g.saveData.beacons.normal)throw Error("Slower record replaced best");
      g.startRun(true,{target:2010});
      g.debugRun=true;finish(11);g.debugRun=false;
      if(g.saveSystem.load().beacons.nightmare)throw Error("Practice saved a time");
      finish(16);
      if(g.saveSystem.load().beacons.nightmare!==2200)throw Error("Wrong Nightmare time");
      finish(29);if(!g.beacon.result?.finish)throw Error("Deadline lost");
      g.beacon=new BeaconRun(2010);g.survivalTime=34.98;tick(2);
      if(g.beacon.result?.finish!==null || g.state!=="playing")throw Error("Race timeout ended patrol");
      g.endRun();return first.normal;
    });
    await wait("gameOver");await p.waitForFunction(()=>game.ui.gameOverRestartButton);
    await tap(960,888);await wait("playing");
    assert(await p.evaluate(()=>game.beacon.index===0 && game.beacon.target===2010 && game.nightmare));
    await p.evaluate(()=>game.returnToMainMenu());await wait("menu","main");
    await p.keyboard.press("KeyB");await wait("menu","beacon");
    await p.setViewportSize({width:390,height:844});await p.waitForTimeout(200);
    await tap(1080,574);await tap(1478,790);await tap(1080,790);
    const link=new URL(await p.evaluate(()=>window.testLink));
    assert.equal(link.origin,origin);
    assert.equal(link.searchParams.get("beat"),String(result));
    assert.deepEqual([...link.searchParams.keys()],["mode","beat"]);
    await p.goto(link.href);await wait("menu","beacon");
    assert.equal(await p.evaluate(()=>game.menu.beacon.target()),result);
    assert(await p.evaluate(()=>!game.saveData.beacons.trail && game.saveData.beacons.nightmare===2200));
    await tap(1300,919);await wait("playing");
    assert.equal(await p.evaluate(()=>game.beacon.target),result);
    await p.evaluate(()=>game.returnToMainMenu());await wait("menu","main");
    await tap(960,775);await wait("warriorsDen");await tap(430,756);await wait("playing");
    assert.equal(await p.evaluate(()=>game.beacon),null);
    assert.deepEqual(errors,[]);
    console.log("PASS phone artwork, route collision, charge, pause, traps, medals, records, deadline, timeout, retry, cosmetic, invite, portrait and regular patrol.");
  }finally{await browser.close();}
}
run().catch(error=>{console.error(error);process.exitCode=1;});
