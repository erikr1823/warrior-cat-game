import { stamp } from "../assets/patrol/PatrolArt.js";
import { drawEnvironmentAsset } from "../assets/environment/EnvironmentAssets.js";
import { hashTile } from "../assets/WorldTiles.js";
import { courtyardPositionBlocked } from "./CourtyardNavigation.js";
import { poolAt } from "../assets/environment/Bastions.js";
import { CoinPickup } from "../entities/CoinPickup.js";
import { XPGem } from "../entities/XPGem.js";
import { damageEnemy } from "./EnemyDamage.js";

// Props are scenery, never projectile blockers. A single glint marks fragile pieces.
const material={castleCourtyard:-1,summerForest:4,moonlitForest:5,ancientCrypt:13,
  graveyard:9,cursedRuins:12,royalArchive:13,plagueVault:16,frostBarrow:5,boneCrypt:12};
const tint={"-1":"#ffd982",4:"#81efc9",5:"#8df4ff",9:"#d9adef",12:"#ff9265",13:"#ffbf62",16:"#bef77c"};
const cell=810;
const keyOf=(id,x,y)=>id+"|"+Math.round(x)+"|"+Math.round(y);
const sprite=id=>stamp(id<9?"wood":"dungeon",id%9,336);

function crosses(o,x,y,dx,dy,r){
  const a=o.x-x,b=o.y-y,dist=o.r+r;
  if(Math.abs(a)>dist+Math.abs(dx)||Math.abs(b)>dist+Math.abs(dy))return false;
  const t=Math.min(1,Math.max(0,(a*dx+b*dy)/(dx*dx+dy*dy||1)));
  return (a-t*dx)**2+(b-t*dy)**2<=dist*dist;
}

export class Breakables{
  broken=new Set();
  visible=[];
  debris=[];
  scars=[];
  cells=new Map();

  // Register only rendered props. Stable world keys survive chunk eviction.
  register(x,base,size,id){
    if(!this.enabled||!(id in tint))return false;
    const key=keyOf(this.world,x,base);
    if(this.broken.has(key))return true;
    this.visible.push({key,x,y:base-size*.33,base,r:size*.34,size,id});
    return false;
  }

  prepare(game){
    this.visible.length=0;
    this.world=game.worldMap.activeWorldId;
    this.enabled=!game.coop?.started&&!game.defense&&!game.subBiomeSystem.stash&&this.world in material;
  }

  draw(ctx,game){
    if(!this.enabled)return;
    const cam=game.camera,z=cam.zoom,{x,y}=cam.position;
    const id=material[this.world];
    ctx.save();ctx.scale(z,z);ctx.translate(-x,-y);
    // A sparse deterministic supply trail keeps long stretches interactive.
    for(let j=Math.floor((y-90)/cell);j<=Math.floor((y+cam.viewHeight+150)/cell);j++){
      for(let i=Math.floor((x-90)/cell);i<=Math.floor((x+cam.viewWidth+90)/cell);i++){
        const key=keyOf(this.world,i,j);
        let cache=this.cells.get(key);
        if(!cache){
          const seed=hashTile(i+211,j-37)>>>0;
          const a=i*cell+146+seed%510,b=j*cell+160+(seed>>>10)%470;
          const ok=!courtyardPositionBlocked(a,b,102,this.world)&&!poolAt(this.world,{x:a,y:b});
          if(this.cells.size>=100)this.cells.delete(this.cells.keys().next().value);
          this.cells.set(key,cache={a,b,ok});
        }
        const {a,b,ok}=cache;
        if(!ok||this.visible.some(o=>(o.x-a)**2+(o.base-b)**2<150*150))continue;
        const art=id<0?null:sprite(id);
        if(id>=0&&!art)continue;
        if(this.register(a,b,116,id))continue;
        if(id<0)drawEnvironmentAsset(ctx,"supply-crate",a,b,1);
        else{
          ctx.fillStyle="#0c081681";ctx.beginPath();ctx.ellipse(a,b-5,50,14,0,0,Math.PI*2);ctx.fill();
          ctx.drawImage(art,a-58,b-110,116,116);
        }
      }
    }
    for(const o of this.visible){
      const peak=Math.max(0,Math.sin(game.survivalTime*3+o.x))**5;
      const r=5+peak*9,top=o.y-o.r;
      ctx.globalAlpha=.64+peak*.36;ctx.fillStyle=tint[o.id];
      ctx.beginPath();ctx.moveTo(o.x,top-r);ctx.lineTo(o.x+3,top-3);
      ctx.lineTo(o.x+r,top);ctx.lineTo(o.x+3,top+3);ctx.lineTo(o.x,top+r);
      ctx.lineTo(o.x-3,top+3);ctx.lineTo(o.x-r,top);ctx.lineTo(o.x-3,top-3);ctx.fill();
    }
    for(const o of this.scars){
      if(o.world!==game.worldMap.activeWorldId)continue;
      const {x,y}=o;
      ctx.globalAlpha=.53*Math.min(1,o.life*.5);
      ctx.fillStyle="#1a0e17";
      ctx.beginPath();ctx.ellipse(x,y,51,17,0,0,Math.PI*2);ctx.fill();
      for(let i=0;i<8;i++){
        const a=i*2.4+o.x;
        ctx.fillStyle=i%2?"#362330":o.id<0?"#b17d4c":tint[o.id];
        ctx.save();ctx.translate(x+Math.cos(a)*(27+4*i),y+Math.sin(a)*21);
        ctx.rotate(a);ctx.fillRect(-9,-3,18,6);ctx.restore();
      }
    }
    for(const o of this.debris){
      const t=o.age/.51;
      ctx.globalAlpha=1-t;ctx.fillStyle=ctx.strokeStyle=tint[o.id];
      ctx.lineWidth=6*(1-t);
      ctx.beginPath();ctx.arc(o.x,o.y,(o.id<0?95:216)*(1-(1-t)**3),0,Math.PI*2);ctx.stroke();
      for(let i=0;i<11;i++){
        const a=i*2.4,d=(65+i*10)*t;
        ctx.save();ctx.translate(o.x+Math.cos(a)*d,o.y+Math.sin(a)*d*.67-288*t*(1-t));
        ctx.rotate(a+t*9);ctx.fillStyle=i%2?tint[o.id]:o.id<0?"#995532":"#e7f3ff";
        ctx.fillRect(-10,-4,21,8);ctx.restore();
      }
    }
    ctx.restore();
  }

  update(game,dt,from,burst){
    for(let i=this.scars.length-1;i>=0;i--)if((this.scars[i].life-=dt)<=0)this.scars.splice(i,1);
    for(let i=this.debris.length-1;i>=0;i--)if((this.debris[i].age+=dt)>.51)this.debris.splice(i,1);
    if(!this.enabled||game.worldMap.activeWorldId!==this.world||game.subBiomeSystem.stash)return;
    const p=game.player.position;
    for(const o of this.visible){
      if(this.broken.has(o.key))continue;
      if((from&&crosses(o,from.x,from.y,p.x-from.x,p.y-from.y,55))||
        (burst&&crosses(o,p.x,p.y,0,0,265))||
        game.projectiles.some(s=>s.alive&&crosses(o,s.position.x,s.position.y,-s.velocity.x*dt,-s.velocity.y*dt,s.radius??10))){
        this.shatter(game,o);
      }
    }
  }

  shatter(game,o){
    this.broken.add(o.key);
    if(this.scars.length>=14)this.scars.shift();
    this.scars.push({x:o.x,y:o.base??o.y,id:o.id,world:game.worldMap.activeWorldId,life:8});
    game.vault?.discover(game,false);
    if(this.debris.length>=12)this.debris.shift();
    this.debris.push({...o,age:0});
    game.feedback.audio.play("enemyHit");
    game.feedback.spawnBurst(o.x,o.y,tint[o.id],9);
    if(o.id<0){
      game.coinPickups.push(new CoinPickup(o.x,o.y,2));
      return;
    }
    game.xpGems.push(new XPGem(o.x,o.y));
    for(const e of game.enemies){
      if(!e.isDead&&!e.isBoss&&(e.position.x-o.x)**2+(e.position.y-o.y)**2<216**2)
        damageEnemy(game,e,18+game.player.level*2);
    }
  }
}
