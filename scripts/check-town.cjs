// node scripts/check-town.cjs with Playwright and the local dev server.
// All external traffic is intercepted, including both GET and POST to Supabase.
// No scores or changes are sent to a real project, and saves are isolated.
const assert=require("node:assert/strict");
const {chromium}=require("playwright");
const origin="http://127.0.0.1:8765";
async function run(){
  const browser=await chromium.launch({executablePath:process.env.PATROL_CHROMIUM||undefined});
  try {
    const context=await browser.newContext({viewport:{width:960,height:540}});
    const errors=[],posts=[],reads=[];
    let offline=true;
    const fake=[{player_name:"Elder",survival_time:230,kills:870,final_level:18,bosses_defeated:2}];
    await context.route("**/*",async route=>{
      const request=route.request(),url=new URL(request.url());
      if(url.origin!==origin){
        if(!url.pathname.endsWith("/leaderboard_scores"))return route.abort();
        if(request.method()==="POST")posts.push(request.postDataJSON());
        else reads.push(url.searchParams.getAll("order"));
        if(offline)return route.abort();
        if(request.method()==="POST")return route.fulfill({status:201,body:""});
        return route.fulfill({json:[...fake,...posts]});
      }
      if(url.pathname!=="/src/main.js")return route.continue();
      const response=await route.fetch();
      const body=(await response.text()).replace("game.start();","window.game=game; game.start();");
      await route.fulfill({response,body});
    });
    context.on("page",page=>{
      page.on("pageerror",error=>errors.push(error.message));
      page.on("response",r=>{if(r.status()>=400&&r.url().startsWith(origin))errors.push(r.url());});
    });
    const p=await context.newPage();
    p.setDefaultTimeout(8000);
    const key=k=>p.keyboard.press(k);
    const click=(x,y)=>p.mouse.click(x,y);
    const state=(name,page,tab)=>p.waitForFunction(([s,m,t])=>window.game?.running &&
      game.state===s && (!m||game.menu.page===m) && (!t||game.warriorsDen.activeTab===t),[name,page,tab]);
    const menu=page=>state("menu",page);
    const back=async name=>{await key("Escape");await menu(name);};
    await p.goto(origin);
    await menu("main");
    await click(587,459);
    await menu("credits");
    await p.waitForFunction(()=>game.menu.credits.portraits.every(p=>p.image.naturalWidth>0));
    await key("ArrowRight");
    await p.waitForFunction(()=>game.menu.credits.tab===1);
    await back("main");

    await click(488,331);
    await menu("town");
    await p.waitForFunction(()=>game.menu.town.art.complete && game.menu.town.art.naturalWidth && game.menu.town.keepers.complete && game.menu.town.keepers.naturalWidth);
    const guest=await context.newPage();
    await guest.goto(origin);
    await guest.waitForFunction(()=>window.game?.running);
    await guest.keyboard.press("t");
    await p.waitForFunction(()=>game.menu.town.visitors.peers.size===1);
    await guest.waitForFunction(()=>game.menu.town.visitors.peers.size===1);
    await guest.keyboard.down("d");
    await p.waitForFunction(()=>[...game.menu.town.visitors.peers.values()][0].x>1070);
    await guest.keyboard.up("d");
    await guest.keyboard.press("Escape");
    await p.waitForFunction(()=>game.menu.town.visitors.peers.size===0);
    await guest.close();
    // Switch leaders with the mouse. A secondary click above Bruce used to
    // become a walk command even when the browser menu took the key release.
    for(const slot of ["guardian","bruce"]){
      const point=await p.evaluate(slot=>{
        const actor=game.menu.town.locals.find(a=>a.slot===slot);
        return [actor.x/2,actor.y/2-30];
      },slot);
      await click(...point);
      await p.waitForFunction(slot=>game.menu.town.hero.slot===slot,slot);
    }
    const location=()=>p.evaluate(()=>{
      const {hero,destination}=game.menu.town;
      return [hero.x,hero.y,destination,hero.moving];
    });
    const initial=await location();
    await p.mouse.click(480,235,{button:"right"});
    await p.waitForTimeout(120);
    assert.deepEqual(await location(),initial);
    await p.keyboard.down("w");
    await p.waitForFunction(y=>game.menu.town.hero.y<y,initial[1]);
    await p.mouse.click(480,235,{button:"right"});
    await p.keyboard.up("w");
    await p.waitForFunction(()=>!game.menu.town.hero.moving);
    const stopped=await location();
    await p.waitForTimeout(100);
    assert.deepEqual(await location(),stopped);
    await click(initial[0]/2,initial[1]/2);
    await p.waitForFunction(y=>game.menu.town.hero.y===y,initial[1]);
    console.log("PASS Odin to Bruce, right click, key release and left-click walk");

    await click(480,218);
    await p.waitForFunction(()=>game.menu.town.hero.y<455);
    await click(89,430);
    await state("warriorsDen","town","merchantStall");
    await back("town");
    assert.ok(await p.evaluate(()=>game.menu.town.hero.y<455));
    await click(179,158);
    await state("warriorsDen","town","overview");
    await back("town");
    await click(873,420);
    await menu("leaderboard");
    await back("town");
    await click(806,163);
    await menu("clans");
    await click(164,205);
    await p.waitForFunction(()=>game.menu.clans.id==="riverClan");
    await p.evaluate(()=>{
      game.clanReputationSystem.addReputation("riverClan",88);
      game.metaCurrencySystem.add("spiritShards",400);
    });
    await key("Enter");
    await state("warriorsDen","clans","leadersDen");
    assert.equal(await p.evaluate(()=>game.warriorsDen.selectedLeaderClanId),"riverClan");
    await p.waitForFunction(()=>game.warriorsDen.clanRewardButtons.some(b=>b.canBuy));
    const b=await p.evaluate(()=>game.warriorsDen.clanRewardButtons.find(b=>b.canBuy));
    await click((b.x+b.width/2)/2,(b.y+b.height/2)/2);
    await p.waitForFunction(id=>game.clanRewardSystem.isPurchased(game.saveData,id),b.rewardId);
    await back("clans");
    await back("town");
    await key("e");
    await state("playing");
    assert.equal(await p.evaluate(()=>game.menu.town.visitors.channel),null);
    await p.evaluate(()=>{game.survivalTime=11.99;game.killCount=53;game.endRun();});
    await state("gameOver");
    await p.waitForFunction(()=>game.ui.globalButton);
    assert.equal(reads.length,0);
    await click(672,384);
    await p.waitForFunction(()=>game.leaderboardView.loadError);
    assert.ok(await p.evaluate(()=>game.leaderboardView.personal[0].survival_time===11));
    offline=false;
    await click(673,385);
    await p.waitForFunction(()=>game.ui.gameOverSubmitButton && !game.leaderboardView.loading);
    await p.keyboard.type("Tester!");
    await key("Enter");
    await p.waitForFunction(()=>game.leaderboardView.submitted && game.leaderboardView.entries.length===2);
    assert.equal(posts.length,1);
    assert.equal(posts[0].player_name,"Tester");
    assert.equal(posts[0].survival_time,11);
    assert.equal(posts[0].kills,53);
    assert.ok(reads.every(order=>order.length===1 && order[0].startsWith("survival_time.desc,kills.desc,final_level.desc")));
    await click(681,447);
    await menu("main");
    await key("Enter");
    await state("warriorsDen",null,"overview");
    await click(293,274);
    await p.waitForFunction(()=>game.warriorsDen.nightmare);
    await key("Enter");
    await state("playing");
    await p.evaluate(()=>{game.survivalTime=67.75;game.killCount=112;game.endRun();});
    await state("gameOver");
    await p.evaluate(()=>game.submitLeaderboardScore());
    assert.equal(posts.length,1);
    await p.reload();
    await menu("main");
    await click(365,464);
    await menu("leaderboard");
    assert.deepEqual(await p.evaluate(()=>game.menu.leaderboard.entries.map(r=>r.survival_time)),[11]);
    await key("ArrowRight");
    await p.waitForFunction(()=>game.menu.leaderboard.mode===1 && game.menu.leaderboard.entries[0]?.survival_time===67);
    await click(635,118);
    await p.waitForFunction(()=>game.leaderboard.cachedScores?.length===2);
    offline=true;
    await click(814,67);
    await p.waitForFunction(()=>game.menu.leaderboard.offline);
    assert.equal(await p.evaluate(()=>game.leaderboard.cachedScores.length),2);
    assert.deepEqual(await p.evaluate(()=>{
      for(let i=0;i<12;i++)game.leaderboard.recordLocal({survivalTime:22,killCount:i,finalLevel:3},"Odin");
      const normal=game.leaderboard.localScores(false);
      return [normal.length,normal[0].kills,normal.at(-1).kills,game.leaderboard.localScores(true).length];
    }),[10,11,2,1]);
    await p.goto(origin+"/?startTime=600");
    await menu("main");
    await key("t");
    await menu("town");
    await p.waitForFunction(()=>game.menu.town.art.complete && game.menu.town.art.naturalWidth>0);
    await click(480,106);
    // Starting at ten minutes can immediately open a reward screen.
    await p.waitForFunction(()=>game.running && game.state!=="menu" && game.survivalTime>=600);
    await p.evaluate(()=>game.endRun());
    await state("gameOver");
    assert.equal(await p.evaluate(()=>game.leaderboard.localScores(false)[0].survival_time),22);
    assert.deepEqual(errors,[]);
    console.log("PASS town, two visitors, return paths, clan purchase, credits, saved boards, simulated offline / retry / submission, debug exclusion.");
  } finally {await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
