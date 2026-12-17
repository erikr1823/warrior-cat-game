import { linked, trigger } from "./DefenseCombos.js";
import { branches, baseRange, frostRange, wallRange } from "./DefenseRunes.js";
import { damageEnemy } from "./EnemyDamage.js";

export const defenses = {
  tower: {name:"Tower",cost:3,color:"#7fdfff",detail:"Fires at raiders"},
  wall:  {name:"Barricade",cost:1,color:"#ffbf68",detail:"Blocks a lane"},
  trap:  {name:"Rune trap",cost:2,color:"#e7a2ff",detail:"Blasts and slows"},
};
export const types = Object.keys(defenses);

// The first four slots are on the gate paths in N, E, S, W order.
// Each of the remaining four overwatches the two neighboring lanes.
export const sites = [
  {x:960,y:293}, {x:1450,y:508}, {x:960,y:682}, {x:470,y:508},
  {x:644,y:293,lanes:[3,0]}, {x:1276,y:293,lanes:[0,1]},
  {x:1276,y:708,lanes:[1,2]}, {x:644,y:708,lanes:[2,3]},
];
export const fits = (type,i) => (type==="tower")===Boolean(sites[i].lanes);
const dist2 = (a,b) => (a.x-b.x)**2+(a.y-b.y)**2;
const price = layout => layout.reduce((sum,id)=>sum+(id ? defenses[id].cost : 0),0);

export class Fortifications {
  layout = sites.map(()=>null);
  upgrades = sites.map(()=>null);
  active = [];
  total = {kills:0,blocks:0,caught:0,combos:0};

  prepare(wave,packs,endless=false) {
    this.showLinks=this.legendary=false;
    this.flashes=[];
    this.links=linked(this.upgrades);
    this.guardRefund = this.guardLaunch = 0;
    this.spark = null;
    this.runeBudget = Math.min(16,wave+(endless?2:1));
    this.stats = {kills:0,blocks:0,caught:0,combos:0};
    this.budget = Math.min(20,(endless?7:6)+2*wave);
    this.incoming = Array.from({length:4},()=>({weight:0,fox:0,shell:0,lion:0,rime:0,shard:0,stag:0}));
    for (const pack of packs) {
      for (const {gate,kind,hunt} of pack) {
        const lane = this.incoming[gate];
        const icon=hunt==="fox"?"rime":hunt==="shell"?"shard":hunt??kind;
        lane[icon]++;
        lane.weight += hunt==="stag"?6:hunt?3:kind==="lion" ? 7 : kind==="shell" ? 2 : 1;
      }
    }
    this.history = [];
    this.active = [];
    this.selected = null;
    this.preview = null;
    this.note = "";
    this.tool = null;
    this.pickAffordable();
  }

  get left() { return this.budget-price(this.layout); }

  get runesLeft() {
    return this.runeBudget-this.upgrades.reduce((total,u)=>total+(u?.level ?? 0),0);
  }

  // Suggest a busy gate if a player wants a shortcut to the upgrade cards.
  // Always let the player choose where the rune goes.
  suggest() {
    let best = -1, highest = -1;
    for (const [i,type] of this.layout.entries()) {
      if (!type || this.upgrades[i]?.level===2) continue;
      const lanes = sites[i].lanes ?? [i];
      const score = lanes.reduce((sum,g)=>sum+this.incoming[g].weight,0) / lanes.length;
      if (score>highest) {best=i;highest=score;}
    }
    if (best<0) {
      this.note = this.layout.some(Boolean) ? "All defenses are at tier II." : "Place a defense to unlock its upgrades.";
      return;
    }
    this.select(best);
  }

  select(i) {
    this.guardLaunch = this.guardRefund = 0;
    this.tool = this.layout[i];
    this.selected = this.preview = i;
    this.note = "";
  }

  upgrade(path) {
    const i = this.selected;
    if (i===null || !branches[this.layout[i]].includes(path)) return false;
    const current = this.upgrades[i];
    const swap = current && current.path!==path;
    if (!swap && (current?.level===2 || !this.runesLeft)) {
      this.note = current?.level===2 ? "Already at tier II." : "No runes left. Reclaim one from another defense.";
      return false;
    }
    const level = swap ? current.level : (current?.level ?? 0)+1;
    const next = [...this.upgrades];
    next[i] = {path,level};
    return this.change(this.layout,i,next);
  }

  reclaim() {
    const i = this.selected;
    if (i===null || !this.upgrades[i]) return false;
    const next = [...this.upgrades];
    next[i] = null;
    return this.change(this.layout,i,next);
  }

  // Find empty or unenchanted sites first. Never move or overwrite a rune.
  pairPlan(link) {
    const next=[...this.layout], upgrades=[...this.upgrades];
    const missing=link.paths.filter(path=>!upgrades.some(u=>u?.path===path));
    if (!missing.length) return {reason:"Active"};
    // Reserve existing matching structures before assigning vacant lanes.
    const jobs=missing.map(path=>{
      const type=types.find(id=>branches[id].includes(path));
      return {path,type};
    });
    for (const {path,type} of jobs) {
      let i=-1, best=-1;
      for (let k=0;k<sites.length;k++) {
        if (!fits(type,k) || upgrades[k] || (next[k] && next[k]!==type)) continue;
        const priority=(next[k]?10000:0)+(sites[k].lanes ?? [k]).reduce((sum,g)=>sum+this.incoming[g].weight,0);
        if (priority>best) {best=priority;i=k;}
      }
      if (i<0) return {reason:"Free a "+(type==="tower"?"corner":"lane")};
      next[i]=type;
      upgrades[i]={path,level:1};
    }
    const cost=price(next)-price(this.layout);
    if (cost>this.left) return {reason:"Need "+(cost-this.left)+(cost-this.left===1?" more supply":" more supplies")};
    if (missing.length>this.runesLeft) return {reason:"Need "+(missing.length-this.runesLeft)+(missing.length-this.runesLeft===1?" more rune":" more runes")};
    return {next,upgrades,cost,runes:missing.length};
  }

  canBuild() {
    const left=this.left;
    return left>0 && this.layout.some((id,i)=>!id && left>=(sites[i].lanes ? defenses.tower.cost : defenses.wall.cost));
  }

  pickAffordable() {
    const left = this.left;
    const valid = type=>defenses[type].cost<=left && this.layout.some((id,i)=>!id && fits(type,i));
    if (!this.tool || !valid(this.tool)) this.tool = types.find(valid) ?? null;
  }

  pick(type) {
    this.selected = this.preview = null;
    this.tool = type;
    this.note = defenses[type].cost>this.left ? "Need more supplies. Tap a defense for a refund." : "";
    if (!this.note && !this.layout.some((id,i)=>!id && fits(type,i))) {
      this.note = "No matching spot left. Tap a defense to move or refund it.";
    }
  }

  change(next,preview=null,upgrades=this.upgrades) {
    if (price(next)>this.budget || next.every((v,i)=>v===this.layout[i] && upgrades[i]===this.upgrades[i])) return false;
    this.history.push({layout:this.layout,upgrades:this.upgrades});
    this.upgrades = upgrades;
    this.links = linked(upgrades);
    this.layout = next;
    this.selected = null;
    this.preview = preview;
    this.note = "";
    this.pickAffordable();
    return true;
  }

  // Never charge for selecting a piece. A move or swap is one reversible edit.
  tap(i) {
    const from = this.selected;
    const current = this.layout[i];
    const next = [...this.layout];
    this.note = "";
    if (from===i) {
      this.selected = this.preview = null;
      this.pickAffordable();
      return false;
    }
    if (from!==null && fits(this.tool,i) && (current!==this.tool || this.upgrades[i]!==this.upgrades[from])) {
      next[from] = current;
      next[i] = this.tool;
      const upgrades = [...this.upgrades];
      [upgrades[i],upgrades[from]] = [upgrades[from],upgrades[i]];
      return this.change(next,i,upgrades);
    }
    if (current) {
      this.select(i);
      return false;
    }
    if (!this.tool || (defenses[this.tool].cost>this.left && from===null)) {
      this.note = "Tap a defense to move or refund it.";
    } else if (!fits(this.tool,i)) {
      this.note = sites[i].lanes ? "Pick Tower to build on a corner." : "Pick Barricade or Rune trap for this lane.";
    } else {
      next[i] = this.tool;
      return this.change(next,i);
    }
    return false;
  }

  refund() {
    if (this.selected===null) return false;
    const next = [...this.layout];
    next[this.selected] = null;
    const upgrades = [...this.upgrades];
    upgrades[this.selected] = null;
    return this.change(next,null,upgrades);
  }

  undo() {
    if (!this.history.length) return false;
    const previous = this.history.pop();
    this.layout = previous.layout;
    this.upgrades = previous.upgrades;
    this.links = linked(this.upgrades);
    this.selected = this.preview = null;
    this.note = "";
    this.pickAffordable();
    return true;
  }

  fill() {
    // Keep the player's own placements. Spend new supplies where this wave is heaviest.
    const next = [...this.layout];
    const weight = i => this.incoming[i].weight;
    const lanes = [0,1,2,3].sort((a,b)=>weight(b)-weight(a));
    const coverage = i => sites[i].lanes.reduce((sum,g)=>sum+weight(g),0);
    const towers = [4,5,6,7].sort((a,b)=>coverage(b)-coverage(a));
    const build = (type,order) => {
      const i = order.find(n=>!next[n]);
      if (i!==undefined && price(next)+defenses[type].cost<=this.budget) next[i] = type;
    };
    if (!next.includes("tower")) build("tower",towers);
    if (!next.includes("trap")) build("trap",lanes);
    if (!next.includes("wall")) build("wall",lanes);
    for (const i of towers) build("tower",[i]);
    for (const i of lanes) build("trap",[i]);
    for (const i of lanes) build("wall",[i]);
    if (this.change(next)) return true;
    this.note = this.left ? "No affordable spot. Tap a defense to move or refund it." : "";
    return false;
  }

  deploy(camera) {
    // Timer and hit point changes never touch the layout or its undo history.
    this.links=linked(this.upgrades);
    this.active = this.layout.map((type,i)=>{
      if (!type) return null;
      const {path,level} = this.upgrades[i] ?? {path:null,level:0};
      return {
        type,path,level,site:sites[i],position:camera.screenToWorld(sites[i]),
        hp:3,shield:path==="ward" ? 2 : 0,cooldown:0,flash:0,burst:0,firestorm:0,
        range:baseRange(type,path),targets:[],echo:0,fireTicks:0,fireTimer:0,
      };
    });
  }

  count(field) {
    this.stats[field]++;
    this.total[field]++;
  }

  hit(game,e,amount,impact="storm") {
    if (damageEnemy(game,e,amount,{x:0,y:0},impact)) this.count("kills");
  }

  block(enemy,dt,game) {
    const wall = this.active[enemy.gate];
    if (!wall || wall.type!=="wall" || !wall.hp) return false;
    const dx = Math.abs(wall.position.x-enemy.position.x);
    const dy = Math.abs(wall.position.y-enemy.position.y);
    const side = enemy.gate%2;
    if ((side ? dx : dy)>enemy.radius+30 || (side ? dy : dx)>enemy.radius+116) return false;
    enemy.velocity.x = enemy.velocity.y = 0;
    enemy.windup = 0;
    enemy.wallTime += dt;
    if (enemy.wallTime<1.05) return true;
    enemy.wallTime = 0;
    this.count("blocks");
    if (wall.shield) {
      wall.shield--;
      if (!wall.shield) {
        if (wall.level===2) this.wallBurst(game,wall);
        trigger(this,game,"bloom",wall.position);
      }
    } else {
      wall.hp = Math.max(0,wall.hp-(enemy.isBoss ? 3 : enemy.type==="shell" ? 2 : 1));
      if (wall.path==="thorn") {
        this.hit(game,enemy,16,"blade");
        if (!wall.hp && wall.level===2) this.wallBurst(game,wall);
      }
    }
    if (wall.path) trigger(this,game,"briar",wall.position);
    wall.flash = .25;
    game.feedback.spawnBurst(wall.position.x,wall.position.y,wall.path==="ward" ? "#93ffe5" : "#ffbe64",wall.hp ? 5 : 16);
    if (!wall.hp) game.feedback.audio.play("oath");
    return true;
  }

  wallBurst(game,wall) {
    wall.burst = .45;
    for (const e of game.enemies) {
      if (e.isDead || dist2(wall.position,e.position)>wallRange**2) continue;
      if (wall.path==="thorn") this.hit(game,e,30,"blade");
      else {
        const length = Math.hypot(e.position.x,e.position.y)||1;
        e.applyKnockback({x:e.position.x/length,y:e.position.y/length},e.isBoss ? 580 : 1500);
        e.windup = e.wallTime = 0;
      }
    }
  }

  update(game,dt) {
    for (let i=this.flashes.length-1;i>=0;i--) {
      if ((this.flashes[i].life-=dt)<=0) this.flashes.splice(i,1);
    }
    for (const enemy of game.enemies) {
      if (enemy.isDead || !enemy.burnTicks) continue;
      enemy.burnTimer -= dt;
      if (enemy.burnTimer<=0) {
        enemy.burnTimer += .5;
        enemy.burnTicks--;
        this.hit(game,enemy,6,"ember");
      }
    }
    for (const piece of this.active) {
      if (!piece) continue;
      piece.flash = Math.max(0,piece.flash-dt);
      piece.burst = Math.max(0,piece.burst-dt);
      if (piece.type==="wall") continue;
      if (piece.firestorm>0 && (piece.firestorm-=dt)<=0) trigger(this,game,"vortex",piece.position);
      if (piece.echo>0 && (piece.echo-=dt)<=0) this.blast(game,piece,true);
      if (piece.fireTicks && (piece.fireTimer-=dt)<=0) {
        piece.fireTicks--;
        piece.fireTimer+=.5;
        for (const e of game.enemies) {
          if (!e.isDead && dist2(piece.position,e.position)<=piece.range**2) this.hit(game,e,5,"ember");
        }
      }
      piece.cooldown = Math.max(0,piece.cooldown-dt);
      if (piece.cooldown) continue;
      if (piece.type==="tower") this.shoot(game,piece);
      else if (game.enemies.some(e=>!e.isDead && dist2(piece.position,e.position)<=(102+e.radius)**2)) {
        this.blast(game,piece,false);
      }
    }
  }

  shoot(game,piece) {
    let target, best = Infinity;
    for (const e of game.enemies) {
      if (e.isDead || dist2(piece.position,e.position)>piece.range**2) continue;
      const distance = e.position.x**2+e.position.y**2;
      if (distance<best) { best = distance;target = e; }
    }
    if (!target) return;
    piece.cooldown = 1.35;
    piece.flash = .21;
    const hits = [target];
    if (piece.path==="chain") {
      // Each fork originates at its last victim and can hit each enemy only once.
      while (hits.length<=piece.level) {
        let closest, distance = 375**2;
        for (const e of game.enemies) {
          if (e.isDead || hits.includes(e)) continue;
          const d = dist2(e.position,hits.at(-1).position);
          if (d<distance) { closest=e;distance=d; }
        }
        if (!closest) break;
        hits.push(closest);
      }
    } else if (piece.path==="frost" && piece.level===2) {
      for (const e of game.enemies) {
        if (e!==target && !e.isDead && dist2(e.position,target.position)<=frostRange**2) hits.push(e);
      }
    }
    piece.targets = hits.map(e=>({...e.position}));
    for (const e of hits) {
      if (piece.path==="frost") e.chill = 1.8;
      this.hit(game,e,e===target ? 13 : piece.path==="chain" ? 11 : 7);
    }
    if (piece.path==="frost") trigger(this,game,"shatter",target.position);
  }

  blast(game,piece,echo) {
    if (!echo) {
      piece.cooldown = 4;
      if (piece.level===2 && piece.path==="gravity") piece.echo = .9;
      if (piece.level===2 && piece.path==="fire") {
        piece.fireTicks = 4;
        piece.fireTimer = .5;
      }
    }
    piece.flash = .5;
    const fire = piece.path==="fire";
    game.feedback.spawnBurst(piece.position.x,piece.position.y,fire ? "#ff9249" : "#e296ff",16);
    for (const e of game.enemies) {
      if (e.isDead || dist2(piece.position,e.position)>piece.range**2) continue;
      if (!echo) {
        this.count("caught");
        e.snared = 1.65;
        if (fire) {
          e.burnTicks = 3;
          e.burnTimer = .5;
        }
        if (piece.path==="gravity") {
          e.gravityWell = piece.position;
          e.pullTime = .55;
          e.windup = 0;
        }
      }
      this.hit(game,e,echo ? 16 : 22,fire ? "ember" : "storm");
    }
    // Give the pull time to collect enemies before igniting the group.
    if (fire && !echo) trigger(this,game,"sunfall",piece.position);
    if (piece.path==="gravity" && !echo && this.links.some(l=>l.id==="vortex")) piece.firestorm=.38;
  }
}
