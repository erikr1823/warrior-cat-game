// Real-time Patrol soak. Never talk to external services or use a player's save.
// --assist refills only near death to exercise late waves. No clock jumps,
// invulnerability, spawned loot, damage boosts or forced boss defeats.
const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const origin="http://127.0.0.1:8765";
const assist=process.argv.includes("--assist");
const nightmare=process.argv.includes("--nightmare");
async function run(){
 const browser=await chromium.launch({executablePath:process.env.PATROL_CHROMIUM||undefined});
 try{
  const p=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true,deviceScaleFactor:2});
  const errors=[];
  p.on("pageerror",e=>errors.push(e.stack));
  p.on("console",m=>{if(m.type()==="error"&&!m.text().includes("Failed to load resource"))errors.push(m.text())});
  p.on("response",r=>{if(r.status()>=400&&r.url().startsWith(origin))errors.push(r.url())});
  await p.route("**/*",async r=>{
   const url=new URL(r.request().url());
   if(url.origin!==origin)return r.abort();
   if(url.pathname!=="/src/main.js")return r.continue();
   const response=await r.fetch();
   await r.fulfill({response,body:(await response.text()).replace("game.start();","window.game=game;game.start();")});
  });
  await p.goto(origin);await p.waitForFunction(()=>window.game?.running);
  await p.evaluate(hard=>{game.feedback.audio.setMuted(true);game.requestPatrol(hard)},nightmare);
  await p.waitForFunction(()=>game.state==="playing"&&!game.pendingPatrol);
  await p.evaluate(async assist=>{
   const {canLearn}=await import("/src/systems/SpellTable.js");
   const g=game,hero=g.player;
   const stats=window.stats={nightmare:g.nightmare,spawns:0,peak:0,gems:0,chests:0,xpPickups:0,heals:0,damage:0,
    bosses:[],worlds:[],states:{},sites:[],upgrades:[],peakFields:0,curses:[],hazards:0,issues:[]};
   const seen=new WeakSet(),times=[],born=performance.now();
   let last=born,prior,zone,oldHP=hero.health,wait=0,step=0,dir={x:1,y:0},nextScan=0;
   let lastSpawn=0,warned=false,prevBoss,prevSite;
   g.input.getMovementVector=()=>({...dir});
   const add=hero.addXP.bind(hero);hero.addXP=(...args)=>{stats.xpPickups++;return add(...args)};
   function press(key){g.input.justPressedKeys.add(key)}
   function steer(t,boss){
    const p=hero.position;
    let x=Math.cos(.75*t),y=Math.sin(.75*t);
    if(boss){
      const dx=boss.position.x-p.x,dy=boss.position.y-p.y,d=Math.hypot(dx,dy)||1;
      const pull=Math.max(-2,Math.min(3,(d-217)/75));
      x=(dx*pull-dy)/d;y=(dy*pull+dx)/d;
    }
    let near=boss?180:410,target;
    for(const bag of [g.chests,g.xpGems]){
      for(const o of bag){
        if(o.isDead)continue;
        const d=Math.hypot(o.position.x-p.x,o.position.y-p.y);
        if(d<near){near=d;target=o.position}
      }
      if(target)break;
    }
    if(target){x+=(target.x-p.x)*2.1/(near||1);y+=(target.y-p.y)*2.1/(near||1)}
    let danger=false;
    for(const e of g.enemies){
      if(e.isDead)continue;
      const dx=p.x-e.position.x,dy=p.y-e.position.y,d=Math.hypot(dx,dy)||1;
      if(d<118){x+=2*dx/d;y+=2*dy/d;if(d<75)danger=true;}
    }
    for(const h of g.hazardSystem.hazards){
      if(h.exploded)continue;
      const dx=p.x-h.x,dy=p.y-h.y,d=Math.hypot(dx,dy)||1;
      if(d<h.radius+55){x+=4*dx/d;y+=4*dy/d;danger=true;}
    }
    const l=Math.hypot(x,y)||1;dir={x:x/l,y:y/l};
    if((danger||!boss&&near>280)&&hero.dashCooldown<=0)press("ShiftLeft");
    if(g.weaponSystem.hero.remaining<=0&&g.enemies.length)press("KeyE");
    if(g.awakening?.charge>=100&&g.enemies.length>8)press("KeyV");
   }
   const frame=now=>{
    const t=g.survivalTime,state=g.state,r=g.combat.roads;
    if(!g.running)throw Error("Game loop stopped");
    if(!assist&&state==="gameOver")return;
    if(g.timeScale!==1||g.godMode)throw Error("Unexpected time scale or god mode");
    if(state!==prior){
      prior=state;step=0;wait=now+230;
      stats.states[state]=(stats.states[state]||0)+1;
    }
    if(state==="playing"&&!g.entrance){
      const boss=g.enemies.find(e=>e.isBoss&&!e.isDead);
      if(t>3&&now>last&&last>0)times.push(now-last);
      if(oldHP>hero.health)stats.damage+=oldHP-hero.health;
      if(assist&&hero.health<hero.maxHealth*.24&&!hero.isDead){stats.heals++;hero.health=hero.maxHealth;}
      oldHP=hero.health;
      if(boss&&boss!==prevBoss){
        stats.bosses.push([boss.guardian?.id||boss.type,Math.round(t)]);prevBoss=boss;
      }
      const site=g.combat.adventure.site;
      if(site&&site!==prevSite){stats.sites.push(site.kind);prevSite=site;}
      if(g.worldMap.activeWorldId!==zone){
        zone=g.worldMap.activeWorldId;stats.worlds.push(zone);lastSpawn=t;
        if(r.curse)stats.curses.push(r.curse.info.id);
      }
      stats.peak=Math.max(stats.peak,g.enemies.length);
      stats.peakFields=Math.max(stats.peakFields,g.combat.ground.areas.length);
      if(now>=nextScan){
        nextScan=now+90;
        for(const [key,bag] of [["spawns",g.enemies],["gems",g.xpGems],["chests",g.chests],["hazards",g.hazardSystem.hazards]]){
          // These snapshots are lower bounds. An instant pickup can occur between polls.
          for(const o of bag){
            if(!seen.has(o)){
              seen.add(o);stats[key]++;
              if(key==="spawns")lastSpawn=t;
            }
            const q=o.position??o;
            if(!Number.isFinite(q.x+q.y))throw Error(key+" invalid position");
          }
        }
        if(!Number.isFinite(hero.position.x+hero.position.y+hero.health))throw Error("hero state invalid");
        const stalled=!boss&&!r.pending&&t-lastSpawn>9&&g.enemies.length<4;
        if(stalled&&!warned)stats.issues.push(["spawn gap",zone,t]);
        warned=stalled;
        steer(t,boss);
      }
      last=now;
    }else{
      last=0;
      if(now>=wait&&!g.entrance){
        wait=now+180;
        if(state==="crossroads"){
          if(r.selected<0)press("Digit1");
          else if(!r.choosing&&!r.bound)press("KeyX");
          else if(r.choosing&&step++===0)press("Digit"+(stats.curses.length%3+1));
          else press("Enter");
        }else if(state==="levelUp"){
          if(canLearn(g))press("KeyC");
          else{
            const list=g.levelUpChoices;
            let n=list.findIndex(x=>x.evolutionId||x.weaponId);
            if(n<0)n=0;
            stats.upgrades.push(list[n]?.name??list[n]?.id??list[n]?.type);
            press("Digit"+(n+1));
          }
        }else if(["rescueChoice","shrineChoice","clanEncounter"].includes(state))press("Digit1");
        else if(state==="vault"||state==="paused")press("Escape");
        else if(state!=="gameOver")press("Enter");
      }
    }
    requestAnimationFrame(frame);
   };
   window.progress=()=>{
    const boss=g.enemies.find(e=>e.isBoss&&!e.isDead);
    return {time:+g.survivalTime.toFixed(1),wall:Math.round((performance.now()-born)/1000),state:g.state,zone,
     alive:g.enemies.filter(e=>!e.isDead).length,spawns:stats.spawns,kills:g.killCount,level:hero.level,hp:Math.ceil(hero.health),
     heals:stats.heals,gems:stats.gems,taken:stats.xpPickups,chests:stats.chests,opened:g.runTracker.chestsOpened,
     coins:g.coins,foe:boss&&[boss.guardian?.id,Math.ceil(boss.health)],won:g.bossDefeatedCount,
     casts:g.combat.craft.casts,banners:g.saveData.trials?.banners,issues:stats.issues};
   };
   window.timing=()=>{
    times.sort((a,b)=>a-b);
    return {frames:times.length,fps:+(times.length*1000/times.reduce((a,b)=>a+b,0)).toFixed(2),
      p95ms:+(times[Math.floor(times.length*.95)]??0).toFixed(2),over33:times.filter(x=>x>33.5).length};
   };
   requestAnimationFrame(frame);
  },assist);
  let peak=-1,still=0,minute=0;
  for(;;){
   await p.waitForTimeout(5000);
   const x=await p.evaluate(()=>progress());
   console.log(JSON.stringify(x));
   if(process.env.TRIAL_PREVIEW&&(x.time>=minute*60||x.state==='gameOver')){
    await p.screenshot({path:"run-"+minute+++".jpg",quality:92});
   }
   if(errors.length||x.state==="gameOver"||x.time>=600)break;
   if(x.time<=peak){if(++still>3)throw Error("Patrol clock stalled at "+x.time)}
   else still=0;
   peak=x.time;
  }
  const report=await p.evaluate(()=>({end:progress(),stats,timing:timing()}));
  console.log(JSON.stringify(report));
  assert.deepEqual(errors,[]);
  const {end,stats}=report;
  assert.deepEqual(stats.issues,[]);
  assert.equal(stats.nightmare,nightmare);
  assert.ok(end.spawns>20&&end.taken&&end.kills&&end.level>1);
  if(assist){
   assert.ok(end.time>=600&&end.wall>=600);
   assert.ok(stats.bosses.length&&stats.sites.length&&end.casts&&end.chests&&end.won);
  }
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
