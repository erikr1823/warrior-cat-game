import { chapters } from "../config/ShatteredKingdom.js";
import { courtyardPositionBlocked } from "./CourtyardNavigation.js";
import { poolAt } from "../assets/environment/Bastions.js";
import { paintSiteSprite } from "../assets/patrol/KingdomArt.js";
import { residentArt,drawResident } from "../assets/patrol/Residents.js";
import { frame,text,rect } from "./DenHall.js";
import { applyPlayerHeal } from "./BuildFamilyEffects.js";

const tau=2*Math.PI;
const distance=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y);
const citizens={1:"mistleaf",4:"nightshade",7:"reedwhisker"};
const cleared=(id,x,y,r)=>!courtyardPositionBlocked(x,y,r,id)&&!poolAt(id,{x,y});

// Find a reachable clearing by testing the entire approach, not just the goal.
function road(id,o,heading,lengths=[705,565,420,290,190],previous=[]){
  for(const length of lengths){
    for(let n=0;n<48;n++){
      const angle=heading+Math.ceil(n/2)*(n%2?1:-1)*tau/48;
      const dx=Math.cos(angle),dy=Math.sin(angle);
      const x=o.x+length*dx,y=o.y+length*dy;
      if(previous.some(p=>p!==o&&distance(p,{x,y})<length*.8))continue;
      if(!cleared(id,x,y,81))continue;
      if(length>420&&!cleared(id,x,y-154,133))continue;
      let ok=true;
      for(let d=24;d<length;d+=24)if(!cleared(id,o.x+dx*d,o.y+dy*d,39)){ok=false;break;}
      if(ok)return {x,y};
    }
  }
  return {...o};
}

export class KingdomJourney {
  step=0;
  progress=0;
  wave=0;
  phase="road";
  won=false;
  constructor(game,index){
    this.chapter=chapters[index];
    const {mode,world}=this.chapter;
    const origin={...game.player.position};
    this.origin=origin;
    this.points=[];
    // Use long unobstructed lanes. Try alternate bearings before shortening
    // a leg. Reject turns that would bring us back to an earlier objective.
    const gap=1200+index*140;
    let heading=index*.81-.26,from=origin;
    for(let i=0;i<this.chapter.sites;i++){
      const next=road(world,from,heading,[gap,gap*.9,gap*.8,gap*.7,880,705,565], [origin,...this.points]);
      this.points.push(next);
      heading=Math.atan2(next.y-from.y,next.x-from.x)+(i%2?-.82:1.15);
      from=next;
    }
    this.goal=this.points[0];
    if(mode==="rescue"){
      this.follower={...this.goal};
      residentArt(citizens[index]);
    }
    this.required=this.chapter.hold;
    this.timer=0;
    this.hunted=0;
    this.quota=6+index;
    this.bosses=0;
    this.transient=0;
  }

  get index(){return this.chapter.index;}
  time(t){return this.index*60+Math.min(59.9,t);}
  get fraction(){return Math.min(1,this.progress/this.required);}

  update(game,dt){
    if(this.won||game.state!=="playing")return;
    const mode=this.chapter.mode,p=game.player.position;
    const near=distance(this.goal,p)<150;
    this.transient=Math.max(0,this.transient-dt);
    if(this.phase==="boss"){
      const boss=game.enemies.find(e=>e.guardian&&!e.isDead);
      if(!boss){
        if(!this.guardian)this.summon(game);
        return;
      }
      this.goal=boss.position;
      // The broken crown mirrors the patterns of the earlier bells.
      if(mode==="final"&&!boss.isEcho&&(this.timer-=dt)<=0){
        this.timer=boss.health>boss.maxHealth*.5?6:4;
        const a=this.wave++*1.1;
        for(let i=0;i<6;i++){
          const angle=a+i*tau/6;
          game.hazardSystem.spawnExplosion(p.x+195*Math.cos(angle),p.y+195*Math.sin(angle),
            {radius:81,warnTime:1.35,damage:16,color:"#ff618a",trail:true});
        }
      }
      return;
    }
    let holding=near;
    if(this.step&&this.follower){
      const d=distance(this.follower,p);
      if(d>76){
        const k=Math.min(1,dt*(d>260?780:475)/d);
        this.follower.x+=(p.x-this.follower.x)*k;
        this.follower.y+=(p.y-this.follower.y)*k;
      }
      holding=near&&distance(this.follower,this.goal)<200;
    }
    if(mode==="hunt"){
      if(near&&this.phase==="road")this.phase="hunt";
      if(near&&this.lastKills!==undefined)this.hunted+=Math.max(0,game.killCount-this.lastKills);
      this.lastKills=game.killCount;
    }
    if(holding)this.progress+=dt;
    if(near&&(this.timer-=dt)<=0){
      this.timer=4.4-this.index*.17;
      const pack=5+Math.floor((this.index+this.step)/3);
      for(let i=0;i<pack&&game.enemies.length<185;i++){
        const a=tau*i/pack+this.wave*.91;
        const x=p.x+535*Math.cos(a),y=p.y+535*Math.sin(a);
        if(cleared(this.chapter.world,x,y,38))game.spawner.spawnEnemy(game,{x,y});
      }
      this.wave++;
    }
    if(this.fraction<1||(mode==="hunt"&&this.hunted<this.quota))return;
    game.feedback.audio.play("sanctuaryBell");
    game.feedback.spawnBurst(this.goal.x,this.goal.y,this.chapter.color,18);
    applyPlayerHeal(game,Math.ceil(game.player.maxHealth*.18));
    game.player.xp=Math.max(game.player.xp,game.player.xpToNextLevel);
    this.transient=1.35;
    this.progress=0;this.step++;
    this.hunted=0;this.lastKills=undefined;
    if(this.step<this.points.length&&!this.chapter.echoes.includes(this.step)){
      this.advance();
      return;
    }
    this.phase="boss";this.timer=4;
    this.summon(game);
  }

  advance(){
    this.phase="road";
    this.goal=this.points[this.step];
    this.timer=0;
    this.guardian=null;
  }

  clearEcho(game){
    this.advance();
    game.player.invincibilityTime=Math.max(game.player.invincibilityTime,1.25);
    this.transient=0;
  }

  summon(game){
    const echo=this.step<this.points.length ? chapters[this.index-1-this.bosses].boss : null;
    const boss=game.spawner.getBossDirector().spawnBoss(game,echo);
    if(!boss)return;
    this.bosses++;
    const p=game.player.position;
    Object.assign(boss.position,road(this.chapter.world,p,-.8));
    if(distance(boss.position,p)<180)Object.assign(boss.position,game.spawner.getSpawnPosition(p,game.camera,game));
    this.goal=boss.position;
    // Account for upgrades earned on the road without penalizing a strong build.
    const base=1240+this.index*375+this.step*120;
    const scale=echo ? .67 : this.index===9 ? 1.7 : 1;
    boss.maxHealth=boss.health=Math.round(base*scale*(boss.trial ? 1.65+this.index*.11 : 1));
    this.guardian=boss;
  }

  reward(game){
    this.practice=!!(game.debugRun||game.godMode||game.debugStartSurvivalTime>0);
    if(!this.won||this.practice)return;
    const j=game.saveData.journey;
    this.first=j.cleared===this.index;
    if(this.first){
      j.cleared++;
      if(this.chapter.mode==="rescue")j.rescues++;
      game.coins+=this.chapter.reward;
    }
    j.best[this.index]=Math.min(j.best[this.index]||Infinity,Math.max(.01,game.survivalTime));
  }

  label(position){
    const c=this.chapter;
    if(this.phase==="boss")return (this.guardian?.isEcho?"Echo of ":"Defeat ")+(this.guardian?.guardian.name??c.boss.name);
    const site=(this.step+1)+"/"+this.points.length+"   ·   ";
    if(position&&distance(position,this.goal)>150){
      const metres=Math.ceil(distance(position,this.goal)/50);
      return site+(this.follower&&this.step?"Escort":"Reach site")+"   "+metres+" m";
    }
    const time=Math.max(0,Math.ceil(this.required-this.progress))+"s";
    if(c.mode==="hunt")return site+"Hunt "+Math.min(this.quota,this.hunted)+"/"+this.quota+"   ·   "+time;
    const verb=c.mode==="rescue"?(this.step?"Escort":"Rescue"):c.mode==="final"?"Unbind":"Hold";
    return site+verb+"   "+time;
  }
}

function medallion(ctx,x,y,r,c,t,amount){
  ctx.save();ctx.translate(x,y);
  const glow=ctx.createRadialGradient(0,0,0,0,0,r*1.16);
  glow.addColorStop(0,c+"20");glow.addColorStop(.84,c+"55");glow.addColorStop(1,c+"00");
  ctx.fillStyle=glow;ctx.fillRect(-r*1.2,-r*1.2,r*2.4,r*2.4);
  ctx.strokeStyle=c;ctx.lineWidth=3;
  ctx.beginPath();ctx.arc(0,0,r,0,tau);ctx.stroke();
  ctx.beginPath();ctx.arc(0,0,r-13,0,tau);ctx.stroke();
  ctx.lineWidth=10;ctx.strokeStyle="#fff7c1";
  ctx.beginPath();ctx.arc(0,0,r-6,-Math.PI/2,tau*amount-Math.PI/2);ctx.stroke();
  ctx.rotate(t*.24);ctx.fillStyle="#fff0bf";
  for(let i=0;i<12;i++){
    ctx.rotate(tau/12);
    ctx.beginPath();ctx.moveTo(r-20,0);ctx.lineTo(r-33,5);ctx.lineTo(r-43,0);ctx.lineTo(r-33,-5);ctx.fill();
  }
  ctx.restore();
}

export function drawJourney(ctx,game){
  const run=game.campaign;
  if(!run)return;
  const cam=game.camera,z=cam.zoom,t=game.survivalTime,c=run.chapter.color;
  ctx.save();ctx.imageSmoothingEnabled=true;
  for(let i=0;i<run.points.length;i++){
    const active=i===run.step&&run.phase!=="boss";
    if(i>run.step||(run.phase==="boss"&&i===run.step))continue;
    const {x,y}=cam.worldToScreen(run.points[i]);
    if(x< -350||x>2270||y< -160||y>1650)continue;
    const side=(run.index===9?310:332)*z;
    ctx.save();ctx.translate(x,y-95*z);
    const fade=Math.abs(x-game.width/2)<side*.5 && y>game.height/2-60 && y<game.height/2+side+150;
    ctx.globalAlpha=fade ? .44 : 1;
    ctx.fillStyle="#0a061983";
    ctx.beginPath();ctx.ellipse(0,-12,side*.52,side*.14,0,0,tau);ctx.fill();
    const sprite=run.index===9?[3,8,0][i%3]:i&&run.follower?0:run.index;
    paintSiteSprite(ctx,sprite,0,20,side);
    ctx.restore();
    if(active){
      const glow=ctx.createLinearGradient(x,y-330,x,y);
      glow.addColorStop(0,c+"00");glow.addColorStop(1,c+"66");
      ctx.fillStyle=glow;ctx.fillRect(x-25,y-330,50,330);
      medallion(ctx,x,y,150*z,c,t,run.fraction);
      ctx.fillStyle="#fff4b4";
      for(let k=0;k<23;k++){
        const age=(t*.44+k*.297)%1;
        ctx.globalAlpha=Math.sin(age*Math.PI);
        const dx=Math.sin(k*21+t)*128*z;
        ctx.fillRect(x+dx,y+32-age*238,4+k%5,4+k%5);
      }
      ctx.globalAlpha=1;
    }
  }
  if(run.follower&&residentArt(citizens[run.index])){
    const {x,y}=cam.worldToScreen(run.follower);
    drawResident(ctx,citizens[run.index],x,y+14,129);
  }
  ctx.restore();
}

export function drawObjective(ctx,game){
  const r=game.campaign;
  if(!r||game.state!=="playing")return;
  const boss=r.phase==="boss",color=boss?"#ffb590":r.chapter.color;
  const dst=game.camera.worldToScreen(r.goal),p=game.camera.worldToScreen(game.player.position);
  const angle=Math.atan2(dst.y-p.y,dst.x-p.x);
  ctx.save();
  if(distance(p,dst)>174){
    const end=Math.min(distance(p,dst)-104,435);
    ctx.save();ctx.translate(p.x,p.y);ctx.rotate(angle);
    const shift=game.survivalTime*54%45;
    for(let i=95+shift;i<end;i+=45){
      ctx.globalAlpha=Math.min(1,(end-i)/70,(i-90)/30);
      ctx.lineWidth=6;ctx.strokeStyle="#240d18";
      ctx.beginPath();ctx.moveTo(i-8,-10);ctx.lineTo(i+4,0);ctx.lineTo(i-8,10);ctx.stroke();
      ctx.lineWidth=3;ctx.strokeStyle=color;ctx.stroke();
    }
    ctx.restore();
  }
  frame(ctx,rect(612,770,696,76),"#100d1bf1",color,14);
  const msg=r.transient>0?"Seal broken   ·   +18% HP":r.label(game.player.position);
  text(ctx,msg,938,805,35,color,"center",true,560);
  ctx.fillStyle=color;ctx.fillRect(640,833,635*r.fraction,5);
  ctx.translate(1253,805);ctx.rotate(angle);
  ctx.beginPath();ctx.moveTo(24,0);ctx.lineTo(-17,-15);ctx.lineTo(-10,0);ctx.lineTo(-17,15);ctx.fill();
  ctx.restore();
}
