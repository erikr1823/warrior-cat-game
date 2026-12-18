import { poolAt } from "../assets/environment/Bastions.js";
import { damageEnemy } from "./EnemyDamage.js";
import { applySlow } from "./BuildEvolutionSystem.js";
import { drawGroundMagic } from "./GroundArt.js";

const pools={
  ice:["Frozen crossing","#91edff",5.5],
  ember:["Wildfire","#ff9a50",2.75],
  steam:["Steam veil","#f3e5d0",2.9],
  storm:["Charged water","#86c5ff",3.2],
  shade:["Shadow mire","#da98ff",3.6]
};

export const landscapeTips={
  ice:"Frost holds bridges and freezes pools.",
  ember:"Fire burns ground and turns water to steam.",
  storm:"Storm charges water and rings the first bell.",
  shade:"Shadow slows packs and silences grave magic."
};

// Areas belong to the run, never to the shared map cache. Only the primary
// spell impact and the original dash landing can create them.
export class LivingGround{
  areas=[];
  nearby=[];
  clear(){this.areas.length=0;this.nearby.length=0;}
  frozen(g,pool){
    return this.areas.some(a=>a.kind==="ice"&&a.x===pool.x&&a.y===pool.y&&a.world===g.worldMap.activeWorldId);
  }
  touch(g,p,element){
    if(g.rematch||g.subBiomeSystem.stash||!pools[element])return;
    const world=g.worldMap.activeWorldId;
    const site=g.combat.adventure;
    if(!g.bossActive)site.react(g,p,element);
    const pool=poolAt(world,p);
    if(!pool&&element!=="ember"&&element!=="shade")return;
    if(element==="storm"&&pool.kind!=="water")return;
    const kind=element==="ember"&&pool?.kind==="water"?"steam":element;
    const [name,color,life]=pools[kind];
    const q=pool??p;
    const old=this.areas.find(a=>pool?a.x===q.x&&a.y===q.y:a.kind===kind&&Math.hypot(a.x-q.x,a.y-q.y)<85);
    if(old?.kind===kind){old.left=life;return;}
    if(old)this.areas.splice(this.areas.indexOf(old),1);
    if(this.areas.length>=5)this.areas.shift();
    const r=kind==="shade"?154:128;
    // Let the direct cast (including a 560 ms meteor) land before its
    // lingering embers. Otherwise fire can steal its own first-kill wolf.
    const a={x:q.x,y:q.y,rx:pool?.rx??r,ry:pool?.ry??r*.72,left:life,life,color,kind,world,tick:kind==="ember"?.63:0};
    this.areas.push(a);
    if(pool){
      g.combat.notice(g,q,name,color);
      g.feedback.spawnBurst(q.x,q.y,color,9);
    }
  }
  update(g,dt){
    for(let i=this.areas.length-1;i>=0;i--){
      const a=this.areas[i];
      if((a.left-=dt)<=0||a.world!==g.worldMap.activeWorldId){this.areas.splice(i,1);continue;}
      if((a.tick-=dt)>0)continue;
      if(a.kind==="steam"){
        a.tick=.21;g.combat.clearShots(g,a,a.rx,false);continue;
      }
      a.tick=.52;
      // Snapshot the local query. Damage can itself trigger another query.
      let count=0;
      for(const e of g.collisionSystem.enemyGrid.query(a,a.rx+68,this.nearby)){
        if(e.isDead||((e.position.x-a.x)/(a.rx+e.radius))**2+((e.position.y-a.y)/(a.ry+e.radius))**2>1)continue;
        if(a.kind==="ice"||a.kind==="shade"){
          if(!e.isBoss)applySlow(e,a.kind==="ice"?.58:.78,.72);
        }else{
          const power=(a.kind==="storm"?11:5)+Math.min(g.player.level,24)*.35;
          damageEnemy(g,e,e.isBoss?power*.4:power,null,a.kind);
        }
        if(++count===12)break;
      }
    }
  }
  draw(c,g){if(this.areas.length)drawGroundMagic(c,g,this.areas);}
}
