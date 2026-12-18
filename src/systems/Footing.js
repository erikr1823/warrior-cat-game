import { poolAt } from "../assets/environment/Bastions.js";
import { damageEnemy } from "./EnemyDamage.js";
import { hurtPlayer } from "./HazardSystem.js";
import { FloatingLabel } from "../entities/FloatingLabel.js";

const types={
  water:{speed:.74,color:"#89f3ff",label:"Shallows  −26%"},
  mud:{speed:.55,color:"#ffce87",label:"Mud  −45%"},
  lava:{speed:1,color:"#ff9762",label:"Lava!  Dash clear"},
};

export class Footing {
  speed=1;
  heat=0;
  notice=0;
  update(game,dt) {
    const p=game.player,world=game.worldMap.activeWorldId;
    const water=poolAt(world,p.position);
    const pool=water&&game.combat?.ground?.frozen(game,water)?null:water;
    const type=types[pool?.kind];
    this.speed=type?.speed ?? 1;
    this.notice=Math.max(0,this.notice-dt);
    if (pool && pool!==this.pool && (!this.notice || pool.kind==="lava")) {
      game.floatingLabels.push(new FloatingLabel(p.position.x,p.position.y-96,type.label,{color:type.color,life:1.25,velocityY:-34}));
      game.feedback.spawnBurst(p.position.x,p.position.y,type.color,5);
      this.notice=1.8;
    }
    this.pool=pool;
    if (pool?.kind!=="lava" || p.dashDuration>0) {this.heat=0;return;}
    this.heat+=dt;
    if(this.heat>=.76) {
      this.heat=-.26;
      hurtPlayer(game,game.nightmare?15:10,pool);
      game.feedback.spawnBurst(p.position.x,p.position.y,"#ff8e42",10);
    }
  }

  draw(ctx,game) {
    if(!this.pool)return;
    const p=game.camera.worldToScreen(game.player.position);
    const hot=this.pool.kind==="lava";
    ctx.save();
    ctx.strokeStyle=types[this.pool.kind].color;
    ctx.lineWidth=hot?8:4;
    const phase=game.survivalTime*3%1;
    ctx.globalAlpha=hot?1:1-phase;
    ctx.beginPath();
    if(hot)ctx.arc(p.x,p.y,60,-Math.PI/2,-Math.PI/2+Math.PI*2*Math.max(0,this.heat)/.76);
    else ctx.ellipse(p.x,p.y+30,34+phase*25,12+phase*14,0,0,Math.PI*2);
    ctx.stroke();ctx.restore();
  }
}

// Resolve once per simulation step. Bosses keep their existing movement and
// cannot be farmed for rewards by leaving them in a pool.
export function enemyFooting(game,e,dt) {
  if (e.isBoss || e.isDead) return;
  const pool=poolAt(game.worldMap.activeWorldId,e.position);
  if (!pool || game.combat?.ground?.frozen(game,pool)) {e.heat=0;return;}
  if (pool.kind!=="lava") {
    const factor=types[pool.kind].speed;
    e.velocity.x*=factor;e.velocity.y*=factor;
    e.heat=0;return;
  }
  e.heat=(e.heat??0)+dt;
  if (e.heat>.7) {
    e.heat=0;
    damageEnemy(game,e,18,{x:0,y:0},"ember");
  }
}
