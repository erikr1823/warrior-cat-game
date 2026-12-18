import { ready } from "../assets/patrol/PatrolImages.js";
import { Enemy } from "../entities/Enemy.js";
import { FloatingLabel } from "../entities/FloatingLabel.js";
import { GameConfig } from "../config/GameConfig.js";
import { damageEnemy } from "./EnemyDamage.js";
import { courtyardPositionBlocked } from "./CourtyardNavigation.js";
import { poolAt } from "../assets/environment/Bastions.js";
import { frame,rect,text } from "./DenHall.js";

const profiles={
  fox:{name:"Rimefang",color:"#78efff",art:0,hp:74,size:131,r:34,speed:183},
  shell:{name:"Shardback",color:"#ff95fe",art:1,hp:153,size:156,r:49,speed:100},
  stag:{name:"Thornking",color:"#7affe0",art:2,hp:365,size:208,r:59,speed:119},
};
let atlas;
const sprites=[];
export function huntArt() {
  if (!atlas) {
    atlas=new Image();
    atlas.src=new URL("../assets/patrol/wild-hunt.webp",import.meta.url).href;
  }
  return atlas;
}

function crop(i) {
  if (!atlas || !ready(atlas)) return null;
  if (!sprites[i]) {
    const sprite=document.createElement("canvas");
    sprite.width=sprite.height=304;
    const w=atlas.naturalWidth/2;
    const y=i<2 ? 0 : w*.98;
    sprite.getContext("2d").drawImage(atlas,(i%2)*w,y,w,w*.98,0,0,304,304);
    sprites[i]={sprite,index:3};
  }
  return sprites[i];
}

// Promote members of existing packs. The gate and total count stay accurate.
// Endless invasion waves are reproducible across leaderboard runs.
export function huntPortrait(id) {
  return crop(profiles[id].art)?.sprite;
}

export function promote(d,nightmare) {
  const {wave,packs}=d;
  const invasion=d.endless ? wave%6===3 : wave===1 && Math.random()<.16;
  const mark=(n,kind)=>{
    const pack=packs[n];
    const slot=pack.find(a=>!a.hunt && a.kind===kind) ?? pack.find(a=>!a.hunt && a.kind!=="lion");
    if (slot) {
      slot.hunt=kind;
      if (kind!=="stag")slot.kind=kind;
    }
  };
  if (invasion) mark(2,"stag");
  if (wave>=1 || nightmare) mark(1,wave%2?"fox":"shell");
  if (wave>=2) mark(packs.length-2,wave%2?"shell":"fox");
  if (d.endless && wave>=4) mark(4,"fox");
  if (d.endless && wave>=6) mark(6,"shell");
  d.invasion=invasion;
}

export function promoteEnemy(e,id,game,scale) {
  const spec=profiles[id],stag=id==="stag";
  Object.assign(e,{
    hunt:id,name:spec.name,modifierColor:spec.color,isEliteModified:true,
    defenseArt:crop(spec.art) ?? e.defenseArt,health:Math.round(spec.hp*scale),
    renderSize:spec.size,collisionRadius:spec.r,radius:spec.r,
    cast:stag ? 1.4 : id==="shell" ? 1.05 : .7,rush:0,wind:0,volley:0,
  });
  e.maxHealth=e.health;
  if (stag) {
    e.speed=profiles.stag.speed*(game.nightmare?1.14:1);e.strike=14;e.damage=game.nightmare?18:13;e.interval=1.66;
    game.wilds.stag=e;
    game.wilds.announce(game,"Thornking invades",spec.color);
  }
}

// Foxes lock their direction during the tell. A pulse, a bell or a barricade
// cancels the dash. Shardback's second crystal lands across the player's path.
export function huntAttack(e,dt,game) {
  const id=e.hunt;
  if (!id) return;
  const p=game.player.position;
  const dx=p.x-e.position.x, dy=p.y-e.position.y;
  const d=Math.hypot(dx,dy);
  if (id==="fox") {
    if (e.wind>0) {
      e.velocity.x=e.velocity.y=0;
      e.wind-=dt;
      if (e.wind<=0) e.rush=.33;
    } else if(e.rush>0) {
      e.rush-=dt;
      const speed=e.snared || e.chill ? 322 : 876;
      e.velocity.x=e.dx*speed;e.velocity.y=e.dy*speed;
    } else if ((e.cast-=dt)<=0 && d<1050) {
      const x=game.defense?-e.position.x:dx, y=game.defense?-e.position.y:dy;
      const len=Math.hypot(x,y);
      if(len<244) return;
      e.dx=x/len;e.dy=y/len;e.wind=.73;e.cast=3.7;
    }
    return;
  }
  if ((e.cast-=dt)>0 || d>960 || game.hazardSystem.hazards.length>=9) return;
  const stag=id==="stag";
  e.cast=stag?3.55:4.4;
  e.volley++;
  const a=Math.atan2(dy,dx)+Math.PI/2;
  const offsets=stag?[-268,0,268]:[0,e.volley%2?218:-218];
  for(const n of offsets) {
    const x=p.x+Math.cos(a)*n,y=p.y+Math.sin(a)*n;
    if(game.defense && (Math.abs(x)>992 || Math.abs(y)>437))continue;
    game.hazardSystem.spawnExplosion(x,y,{warnTime:n?1.69:1.19,radius:stag?104:85,
      damage:(stag?14:9)+(game.nightmare?5:0),color:profiles[id].color});
  }
  if(stag) {
    e.wind=.62;
    for (const ally of game.enemies) {
      if(ally===e || ally.isDead || ally.isBoss || Math.hypot(ally.position.x-e.position.x,ally.position.y-e.position.y)>320)continue;
      ally.health=Math.min(ally.maxHealth,ally.health+12);
    }
  }
}

function pursue(e,dt,player,game) {
  const dx=player.position.x-e.position.x,dy=player.position.y-e.position.y;
  const k=e.speed/(Math.hypot(dx,dy)||1);
  e.velocity.x=dx*k;e.velocity.y=dy*k;
  huntAttack(e,dt,game);
  return true;
}

export function interrupt(e) {
  if(!e.hunt)return;
  e.wind=e.rush=0;e.cast=Math.max(e.cast,1.35);
}

export class WildHunt {
  next=21;
  check=63;
  misses=0;
  sequence=0;
  bells=[];
  spent=new Map();
  rings=0;

  announce(game,label,color) {
    game.floatingLabels.push(new FloatingLabel(game.player.position.x,game.player.position.y-127,label,
      {color,life:1.95,velocityY:-19}));
    game.feedback.audio.play("oath");
  }

  victory(game) {
    this.stag=null;
    game.player.health=Math.min(game.player.maxHealth,game.player.health+14);
    game.player.dashCooldown=game.weaponSystem.hero.remaining=0;
    if (game.defense) game.defense.pulseCooldown=0;
    this.announce(game,"Thornking fell  ·  Skills ready","#94ffe5");
  }

  summon(game,id,pos){
    const e=new Enemy(pos.x,pos.y,"slime");
    e.controller=pursue;
    e.speed=profiles[id].speed;
    e.damage=game.nightmare?16:11;
    const scale=(game.nightmare?1.38:1)*(1+Math.min(game.player.level,45)*.11+game.survivalTime/250);
    promoteEnemy(e,id,game,scale);
    game.enemies.push(e);
    return e;
  }

  patrol(game,dt) {
    if (game.subBiomeSystem.stash)return;
    const t=game.survivalTime;
    this.updateBells(game,dt);
    if (t<this.next && t<this.check)return;
    if (game.bossActive || game.biomeTransition.time>0 || game.enemies.length>=GameConfig.spawn.maxEnemies ||
        this.stag && !this.stag.isDead && game.enemies.includes(this.stag)) {
      if(t>=this.next)this.next=t+3;
      if(t>=this.check)this.check=t+5;
      return;
    }
    let invasion=false;
    if (t>=this.check) {
      invasion=this.misses>=3 || Math.random()<(game.nightmare ? .35 : .25);
      this.check=t+(invasion?115:32);
      this.misses=invasion?0:this.misses+1;
    }
    if (!invasion && t<this.next)return;
    this.next=t+Math.max(12,(game.nightmare?16:22)-t/90);
    const id=invasion?"stag":this.sequence++%2?"shell":"fox";
    const spec=profiles[id];
    const pos=game.spawner.getSpawnPosition(game.player.position,game.camera,game);
    const e=new Enemy(pos.x,pos.y,"slime");
    e.speed=spec.speed*(game.nightmare?1.18:1)*(1+Math.min(.32,t/1400));
    e.damage=game.nightmare?16:10;e.controller=pursue;
    promoteEnemy(e,id,game,(game.nightmare?1.38:1)*(1+t/235));
    game.enemies.push(e);
  }

  // Try fixed alternatives if the first position conflicts with a building.
  // Rebuild this small neighborhood only on crossing a cell boundary.
  findBells(game) {
    const {x,y}=game.player.position,id=game.worldMap.activeWorldId;
    const i=Math.round(x/2150),j=Math.round(y/1690);
    if (i===this.i && j===this.j && this.world===id) return;
    this.world=id;this.i=i;this.j=j;this.bells=[];
    for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++){
      for(const [dx,dy] of [[317,-54],[-460,-105],[514,323],[-780,606]]) {
        const p={x:a*2150+dx,y:b*1690+dy};
        if (courtyardPositionBlocked(p.x,p.y,98,id) || poolAt(id,p))continue;
        this.bells.push(p);break;
      }
    }
  }

  deploy(game,d) {
    this.stag=null;
    this.spent.clear();
    this.bells=[game.camera.screenToWorld({x:d.wave%2?1332:588,y:502})];
  }

  updateBells(game,dt) {
    if(!game.defense) this.findBells(game);
    if(this.stag?.wind>0)this.stag.wind-=dt;
    if(this.stag && (this.stag.isDead || !game.enemies.includes(this.stag)))this.stag=null;
    const t=game.survivalTime;
    for (const [key,until] of this.spent) if(t>=until)this.spent.delete(key);
    const p=game.player;
    if (p.dashDuration<=0)return;
    for(const b of this.bells){
      if (Math.hypot(b.x-p.position.x,b.y-p.position.y)>119)continue;
      const key=b.x+","+b.y;
      if (this.spent.has(key))continue;
      this.spent.set(key,t+16);
      this.rings++;
      game.feedback.audio.play("sanctuaryBell");
      game.feedback.spawnBurst(b.x,b.y,"#ffd981",15);
      for(const e of game.enemies){
        if(e.isDead)continue;
        const dx=e.position.x-b.x,dy=e.position.y-b.y,d=Math.hypot(dx,dy);
        if(d>538)continue;
        const dir={x:dx/(d||1),y:dy/(d||1)};
        interrupt(e);
        damageEnemy(game,e,game.defense?36:44,dir,"storm");
        e.applyKnockback(dir,e.isBoss?275:1080);
        if(game.defense)e.windup=0;
      }
    }
  }

  drawBells(ctx,game) {
    if (!game.defense && game.subBiomeSystem.stash)return;
    const t=game.survivalTime,zoom=game.camera.zoom;
    const sprite=crop(3)?.sprite;
    for (const b of this.bells){
      const {x,y}=game.camera.worldToScreen(b);
      if (x< -520 || y< -520 || x>2440 || y>1600)continue;
      const cd=(this.spent.get(b.x+","+b.y)??0)-t;
      const age=16-cd;
      const near=Math.hypot(b.x-game.player.position.x,b.y-game.player.position.y);
      ctx.save();ctx.translate(x,y);ctx.scale(zoom,zoom);ctx.imageSmoothingEnabled=true;
      if (cd>0 && age<.6) {
        ctx.strokeStyle="#ffeeaa";ctx.lineWidth=9;ctx.globalAlpha=1-age/.6;
        ctx.beginPath();ctx.arc(0,0,538*(1-(1-age/.6)**3),0,Math.PI*2);ctx.stroke();
      }
      ctx.globalAlpha=1;
      ctx.lineWidth=4;ctx.strokeStyle=cd>0?"#b6996b":"#ffdc8f";
      ctx.beginPath();ctx.ellipse(0,0,89,39,0,0,Math.PI*2*(cd>0?age/16:1));ctx.stroke();
      ctx.globalAlpha=cd>0 ? .37 : near<118 ? .57 : 1;
      if (sprite)ctx.drawImage(sprite,-79,-131,158,158);
      else text(ctx,"✦",0,-42,84,"#ffee9a");
      // Keep the first-use tip out of the way once the pack closes in.
      if (cd<=0 && near>145 && near<450 && !this.rings && !game.combat?.roads?.pending && !game.bossActive &&
          game.enemies.length<12 && !game.enemies.some(e=>!e.isDead&&Math.abs(e.position.x-b.x)<195&&Math.abs(e.position.y-b.y-78)<117)) {
        ctx.globalAlpha=1;frame(ctx,rect(-132,36,264,55),"#0b0a1be6","#bd9356",14);
        text(ctx,"Dash to ring",0,64,33,"#ffe39d");
      }
      ctx.restore();
    }
  }

  drawThreats(ctx,game) {
    for(const e of game.enemies) {
      if ((!e.hunt && !e.frozen) || e.isDead)continue;
      const p=game.camera.worldToScreen(e.position);
      ctx.save();ctx.translate(p.x,p.y);
      if(e.hunt==="fox" && e.wind>0) {
        ctx.rotate(Math.atan2(e.dy,e.dx));
        const l=289*game.camera.zoom;
        ctx.fillStyle="#70e7ff40";ctx.fillRect(0,-22,l,44);
        ctx.lineWidth=6;ctx.strokeStyle="#9cf7ff";
        ctx.beginPath();ctx.moveTo(l-34,-27);ctx.lineTo(l,0);ctx.lineTo(l-34,27);ctx.stroke();
      }
      if (e.hunt==="stag") {
        if(e.wind>0) {
          ctx.strokeStyle="#7affe0";ctx.lineWidth=7;ctx.globalAlpha=e.wind/.62;
          ctx.beginPath();ctx.arc(0,0,320*game.camera.zoom*(1-e.wind/.62),0,Math.PI*2);ctx.stroke();
          ctx.globalAlpha=1;
        }
        frame(ctx,rect(-133,-176,266,57),"#0b2123ee","#77edbf",12);
        text(ctx,"Thornking",0,-149,35,"#adffcc","center",true);
      }
      if (e.frozen>0) {
        ctx.fillStyle="#7bdfff5b";ctx.strokeStyle="#c6ffff";ctx.lineWidth=5;
        ctx.beginPath();ctx.arc(0,0,e.renderSize*.47,0,Math.PI*2);ctx.fill();ctx.stroke();
      }
      ctx.restore();
    }
  }
}
