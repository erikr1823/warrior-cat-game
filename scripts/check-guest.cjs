// Two disposable profiles and intercepted signaling. No public rooms or account writes.
// With --direct the game must upgrade to a local WebRTC channel.
const direct=process.argv.includes("--direct");
const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const origin=process.env.COOP_TEST_ORIGIN||"http://127.0.0.1:8787";
async function run(){
 const browser=await chromium.launch({executablePath:process.env.PATROL_CHROMIUM});
 try{
  const errors=[],sockets=new Set();
  async function start(pc=false){
    const p=await browser.newPage(pc?{viewport:{width:1536,height:864}}:{viewport:{width:844,height:390},hasTouch:true,isMobile:true});
    p.setDefaultTimeout(8000);
    p.on("pageerror",e=>errors.push(e.stack));
    p.on("console",m=>{if(m.type()==="error"&&!m.text().includes("Failed to load resource"))errors.push(m.text().slice(0,250))});
    await p.routeWebSocket("**/*",ws=>{
      sockets.add(ws);
      ws.onClose(()=>sockets.delete(ws));
      ws.onMessage(raw=>{
        const msg=JSON.parse(raw);
        if(msg.event==="phx_join")ws.send(JSON.stringify({...msg,event:"phx_reply",payload:{status:"ok"}}));
        else if(msg.event==="broadcast")for(const other of sockets)if(ws!==other)setTimeout(()=>{try{other.send(raw);}catch{}},85);
      });
    });
    await p.addInitScript(enabled=>{
      const Peer=window.RTCPeerConnection;
      window.RTCPeerConnection=enabled?class extends Peer{constructor(){super({iceServers:[]});}}:undefined;
    },direct);
    await p.route("**/*",async route=>{
      const u=new URL(route.request().url());
      if(!["127.0.0.1","localhost"].includes(u.hostname))return route.abort();
      if(u.pathname==="/src/systems/Coop.js"){const r=await route.fetch();return route.fulfill({response:r,body:(await r.text()).replace('location.protocol==="https:"','true')});}
      if(u.pathname!=="/src/main.js")return route.continue();
      const r=await route.fetch();
      await route.fulfill({response:r,body:(await r.text()).replace("game.start();","window.game=game;game.start();")});
    });
    const tap=async(x,y)=>{
      const b=await p.locator("#game-canvas").boundingBox();
      await (pc?p.mouse:p.touchscreen)[pc?'click':'tap'](b.x+b.width*x/1920,b.y+b.height*y/1080);
      await p.waitForTimeout(145);
    };
    await p.goto(origin);await p.waitForFunction(()=>window.game?.running);
    await p.keyboard.press("Enter");await p.waitForFunction(()=>game.state==="warriorsDen");
    await tap(1370,958);await p.waitForFunction(()=>game.warriorsDen.activeTab==="expedition");
    return {p,tap};
  }
  const {p:h,tap}=await start();
  await h.waitForTimeout(300);
  // PREVIEW
  assert.deepEqual(await h.evaluate(async()=> (await import("/src/systems/ExpeditionRoster.js")).squadRoster(game.saveData).map(p=>p.name)),["Odin","Bruce","Whiskers","Minnie"]);
  const {p:g,tap:guestTap}=await start(true);
  await tap(1002,915);await h.locator("#create-room").tap();
  await h.waitForFunction(()=>document.querySelector("#room-code")?.textContent.length===12);
  const code=await h.locator("#room-code").textContent();
  await guestTap(1002,915);await g.fill("#invite",code);await g.locator("#join-room").click();
  await h.waitForFunction(()=>game.expedition?.partner?.remote);
  await g.waitForFunction(()=>game.coop?.frame && game.coop.seq>2);
  if(direct)await g.waitForFunction(()=>game.coop.path==="Direct");
  else await g.waitForTimeout(750);
  assert.equal(await g.evaluate(()=>game.coop.touch),false);
  await g.mouse.click(301,590);
  assert.equal(await g.evaluate(()=>game.coop.pad==null),true);
  const startX=await g.evaluate(()=>game.coop.view.you.x);
  await g.keyboard.down("d");
  await g.waitForFunction(x=>game.coop.view.you.x>x+2,startX);
  const local=await g.evaluate(()=>game.coop.view.you.x);
  const remote=await h.evaluate(()=>game.expedition.partner.position.x);
  if(!direct)assert.ok(local>startX&&remote===startX);
  console.log("guest motion",startX,local,"host",remote);
  await g.waitForTimeout(280);
  await g.keyboard.up("d");
  await h.waitForFunction(x=>game.expedition.partner.position.x>x+28,startX);
  await g.keyboard.press("Space");await g.keyboard.press("e");
  await h.waitForFunction(()=>game.expedition.partner.spellCD>0&&game.expedition.partner.dashCD>0);
  await g.waitForTimeout(450);
  console.log("path",await g.evaluate(()=>[game.coop.path,game.coop.ping,game.running,game.coop.frame.enemies.length]));

  await g.waitForTimeout(650);
  if(process.env.GUEST_PREVIEW)await g.screenshot({path:"network.jpg",quality:94});
  console.log(await g.evaluate(()=>[game.coop.touch,game.coop.view.you,game.coop.frame.world,game.coop.ping]));
  await h.evaluate(()=>{game.player.xp=game.player.xpToNextLevel;game.processLevelUps()});
  await g.waitForFunction(()=>game.coop.frame?.draft);
  await g.waitForTimeout(220);
  if(process.env.GUEST_PREVIEW)await g.screenshot({path:"draft.jpg",quality:94});
  await h.keyboard.press("1");
  await g.waitForFunction(()=>game.coop.frame.draft?.hostReady);
  await g.keyboard.press("2");
  await h.waitForFunction(()=>game.state==="playing");
  assert.equal(await h.evaluate(()=>game.expedition.partner.talents[1]),1);
  await h.evaluate(()=>{game.player.xp=game.player.xpToNextLevel;game.processLevelUps()});
  await g.waitForFunction(()=>game.coop.frame.draft?.id===2);
  await g.mouse.click(1150,420);
  await h.waitForFunction(()=>game.expedition.draft?.pick===2);
  await h.keyboard.press("2");
  await h.waitForFunction(()=>game.state==="playing");
  await g.waitForTimeout(370);
  assert.equal(await h.evaluate(()=>game.expedition.partner.talents[1]),1);
  assert.equal(await h.evaluate(()=>game.expedition.partner.talents[5]),1);
  await h.evaluate(async()=>{
    const {Enemy}=await import("/src/entities/Enemy.js");
    game.player.invincibilityTime=90;game.expedition.partner.invincibilityTime=90;game.player.xpToNextLevel=999999;
    game.collisionSystem.handleChestCollisions=()=>{};
    for(let i=0;i<240;i++)game.enemies.push(new Enemy(Math.sin(i)*805,Math.cos(3*i)*420,"slime"));
    game.survivalTime=29.2;
  });
  await g.waitForFunction(()=>game.coop.frame.gate?.count===3);
  await g.waitForTimeout(500);
  if(process.env.GUEST_PREVIEW)await g.screenshot({path:"crowd.jpg",quality:93});
  console.log(await g.evaluate(()=>[game.coop.path,game.coop.ping,game.coop.frame.enemies.length,game.running,JSON.stringify(game.coop.frame).length]));
  assert.ok(await g.evaluate(()=>game.running));
  assert.equal(await g.evaluate(()=>game.coop.path),direct?"Direct":"Relay");
  assert.deepEqual(errors,[]);
  console.log("PASS desktop input, guest prediction, two independent level choices, crowded extraction");
 }finally{await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
