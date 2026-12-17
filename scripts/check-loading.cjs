// Test a missing collision atlas on a phone without touching real saves or scores.
const assert=require("node:assert/strict");
const {chromium}=require("playwright");
const origin="http://127.0.0.1:8765";

async function run(){
  const browser=await chromium.launch({executablePath:process.env.PATROL_CHROMIUM||undefined});
  try {
    const p=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true,deviceScaleFactor:2});
    p.setDefaultTimeout(8000);
    const seen=[],errors=[];
    const held=new Map();
    p.on("pageerror",e=>errors.push(e.message));
    await p.route("**/*",async route=>{
      const url=new URL(route.request().url());
      if(url.origin!==origin)return route.abort();
      seen.push(url.pathname.split("/").at(-1));
      if(/\/(court|bastion)\.phone\.webp$/.test(url.pathname)){held.set(url.pathname,route);return;}
      if(url.pathname!=="/src/main.js")return route.continue();
      const response=await route.fetch();
      const body=(await response.text()).replace("game.start();","window.game=game; game.start();");
      await route.fulfill({response,body});
    });
    await p.goto(origin+"/?mode=nightmare",{waitUntil:"domcontentloaded"});
    const tap=async(x,y)=>{
      const r=await p.locator("#game-canvas").boundingBox();
      await p.touchscreen.tap(r.x+x*r.width/1920,r.y+y*r.height/1080);
    };
    await p.waitForFunction(()=>window.game?.state==="warriorsDen");
    await tap(426,753);
    await p.waitForFunction(()=>game.pendingPatrol?.count===game.pendingPatrol?.required.length-2);
    const before=await p.evaluate(()=>game.survivalTime);
    await p.waitForTimeout(350);
    assert.equal(await p.evaluate(()=>game.survivalTime),before);
    assert.equal(await p.evaluate(()=>game.state),"warriorsDen");
    assert(!seen.includes("lords.webp"));
    assert(seen.includes("beasts.phone.webp") && !seen.includes("beasts.webp"));
    await tap(960,910);
    await p.waitForFunction(()=>!game.pendingPatrol && game.state==="warriorsDen");
    await tap(426,753);
    await p.waitForFunction(()=>game.pendingPatrol?.count===game.pendingPatrol?.required.length-2);
    assert.equal(held.size,2);
    assert(seen.includes("bastion.phone.webp") && !seen.includes("bastion.webp"));
    await Promise.all(Array.from(held.values(),route=>route.abort()));
    await p.waitForFunction(()=>game.pendingPatrol?.failed);
    await tap(1135,915);
    await p.waitForFunction(()=>game.state==="playing" && game.survivalTime>0);
    assert(await p.evaluate(()=>game.nightmare && game.running && !game.pendingPatrol));
    assert(seen.includes("court.webp") && seen.includes("bastion.webp") && seen.includes("lords.webp"));
    assert.deepEqual(errors,[]);
    console.log("PASS mobile artwork, delayed walls and pools, frozen clock, cancel, failed asset, full-size retry, Nightmare.");
  } finally {await browser.close();}
}
run().catch(error=>{console.error(error);process.exitCode=1;});
