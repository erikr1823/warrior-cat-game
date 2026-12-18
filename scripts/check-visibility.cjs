// Reproduce a cold start with valid WebP headers but only part of the image data.
// The short-lived loopback server releases the remaining bytes on demand.
const {chromium}=require("playwright");
const http=require("node:http"),fs=require("node:fs"),path=require("node:path");
const assert=require("node:assert/strict");
const root=fs.realpathSync(path.resolve(__dirname,"../src"));
async function run(){
 const pending=[];
 const server=http.createServer((req,res)=>{
   if(req.url==="/"){res.setHeader("Content-Type","text/html");return res.end("<!doctype html><title>Sprite check</title>");}
   const url=req.url.split("?")[0];
   if(!/^\/src\/[a-z0-9_\/-]+\.(js|webp)$/i.test(url)){res.writeHead(404);return res.end();}
   const file=path.resolve(root,url.slice(5));
   if(!fs.existsSync(file)||!fs.realpathSync(file).startsWith(root+path.sep)){res.writeHead(404);return res.end();}
   const data=fs.readFileSync(file);
   res.writeHead(200,{"Content-Type":url.endsWith(".js")?"text/javascript":"image/webp","Content-Length":data.length});
   if(/\/(kingdom-foes|wild-hunt|forge|bruce|sanctums)\.webp$/.test(url)){
     res.write(data.subarray(0,16384));pending.push(()=>res.end(data.subarray(16384)));
   }else res.end(data);
 });
 await new Promise(r=>server.listen(0,"127.0.0.1",r));
 let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.PATROL_CHROMIUM||undefined});
  const p=await browser.newPage();
  const origin="http://127.0.0.1:"+server.address().port;
  await p.route("**/*",r=>r.request().url().startsWith(origin+"/")?r.continue():r.abort());
  await p.goto(origin);
  await p.evaluate(async()=>{
    const {creature,kingdomArt}=await import("/src/assets/patrol/KingdomArt.js");
    const {drawCreature}=await import("/src/assets/patrol/CreatureMotion.js");
    const {huntArt,WildHunt,huntPortrait}=await import("/src/systems/WildHunt.js");
    const {icon,forgeArt,items}=await import("/src/systems/Armory.js");
    const {guardians}=await import("/src/config/BiomeBosses.js");
    const {enemyArt}=await import("/src/assets/patrol/PatrolArt.js");
    const {warmPatrolImages,patrolImage}=await import("/src/assets/patrol/PatrolImages.js");
    const {baseSheet,petPose,petProfile}=await import("/src/assets/patrol/PetSkins.js");
    const {visibleSites,siteBlocks}=await import("/src/assets/patrol/Landmarks.js");
    const cat=baseSheet("bramblepaw");
    window.images=[kingdomArt("foes"),huntArt(),forgeArt(),cat,patrolImage("sanctums")];
    warmPatrolImages();
    window.prepare=async()=>{
      await Promise.all([...warmPatrolImages(),...images].map(i=>i.decode()));
      await Promise.all(["wardens","lords","landmarks"].map(id=>patrolImage(id).decode()));
    };
    const temp=document.createElement("canvas");temp.width=temp.height=240;
    const c=temp.getContext("2d",{willReadFrequently:true});
    const h=new WildHunt();h.bells.push({x:120,y:170});
    const g={survivalTime:3,camera:{zoom:1,worldToScreen:q=>q},subBiomeSystem:{},player:{position:{x:120,y:116}}};
    const pixels=s=>{
      if(!s)return 0;
      const data=s.getContext("2d").getImageData(0,0,s.width,s.height).data;
      let n=0;for(let j=3;j<data.length;j+=4)if(data[j]>100)n++;
      return n;
    };
    window.sample=()=>{
      c.clearRect(0,0,240,240);h.drawBells(c,g);
      const sites=visibleSites("royalArchive",-850,-1300,850,400);
      const solid=!!siteBlocks("royalArchive",580,-340)?.block;
      return {sites:sites.length,solid,bruce:pixels(petPose(cat,"bramblepaw","down",0)),whiskers:pixels(petPose(petProfile("bramblepaw").skin,"bramblepaw","down",0)),badger:pixels(creature(0)?.sprite),bell:pixels(temp),fox:pixels(huntPortrait("fox")),helmet:pixels(icon(items[0].id))};
    };
    window.allPoses=()=>{
      for(let id=0;id<16;id++)for(let pose=0;pose<8;pose++)for(const x of [-20,20]){
        c.clearRect(0,0,240,240);
        drawCreature(c,creature(id),{velocity:{x,y:0},animTime:pose*.63,stride:pose/8},120,120,126);
        if(pixels(temp)<400)throw Error("Invisible enemy "+id+" frame "+pose+" facing "+x);
      }
      for(const b of guardians)if(pixels(enemyArt(b.id)?.sprite)<2000)throw Error("Missing guardian "+b.name);
      for(const item of items)if(pixels(icon(item.id))<400)throw Error("Missing "+item.name);
    };
  });
  await p.waitForFunction(()=>images.every(i=>i.naturalWidth>0&&!i.complete),null,{timeout:5500});
  const partial=await p.evaluate(()=>sample());
  assert.equal(pending.length,5);
  for(const send of pending)send();
  await p.evaluate(()=>prepare());
  const full=await p.evaluate(()=>sample());
  console.log({partial,full});
  assert.ok(!partial.sites&&!partial.solid&&full.sites&&full.solid,"Invisible wall during streaming");
  assert.ok(full.bruce>2000&&full.whiskers>2000&&full.badger>2000&&full.bell>4000&&full.fox>2000&&full.helmet>2000,"Blank sprite cached");
  await p.evaluate(()=>allPoses());
  console.log("PASS partial WebP recovery, Bruce and Whiskers, landmark collisions, 256 poses, 10 guardians, 20 items, bell and wild hunt");
 }finally{
  if(browser)await browser.close();
  server.closeAllConnections();server.close();
 }
}
run().catch(e=>{console.error(e);process.exitCode=1});
