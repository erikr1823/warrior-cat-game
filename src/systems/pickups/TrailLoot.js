import { XPGem } from "../../entities/XPGem.js";
import { CoinPickup } from "../../entities/CoinPickup.js";

// Park drops by map cell. They return at their original coordinates when
// the player doubles back. Only a global magnet fetches the whole trail.
const lists = ["xpGems","coinPickups","chests"];
const cell = value => Math.floor(value / 1024);
const key = (x,y) => x + "," + y;

export class TrailLoot {
  constructor() {
    this.cells = new Map();
  }

  update(game) {
    if (game.subBiomeSystem.stash || game.magnetSystem.isBurstActive()) return;
    const cx = cell(game.player.position.x), cy = cell(game.player.position.y);
    for (const name of lists) {
      const drops = game[name];
      let count = 0;
      for (const item of drops) {
        if (item.isDead) continue;
        const x = cell(item.position.x), y = cell(item.position.y);
        if (Math.abs(cx-x) <= 3 && Math.abs(cy-y) <= 3) {
          drops[count++] = item;
          continue;
        }
        const id = key(x,y);
        if (!this.cells.has(id)) this.cells.set(id, {xpGems:[], coinPickups:[], chests:[]});
        this.cells.get(id)[name].push(item);
      }
      drops.length = count;
    }
    if (!this.cells.size) return;
    for (let x=cx-3; x<=cx+3; x++) {
      for (let y=cy-3; y<=cy+3; y++) this.restore(game,key(x,y));
    }
  }

  restore(game,id) {
    const batch = this.cells.get(id);
    if (!batch) return;
    for (const name of lists) for (const item of batch[name]) game[name].push(item);
    this.cells.delete(id);
  }

  recall(game) {
    if (game.subBiomeSystem.stash) return;
    for (const [id,batch] of this.cells) {
      for (const gem of batch.xpGems) game.xpGems.push(gem);
      for (const coin of batch.coinPickups) game.coinPickups.push(coin);
      batch.xpGems.length=batch.coinPickups.length=0;
      if (!batch.chests.length) this.cells.delete(id);
    }
    // Re-enter outside the camera from the original bearing. Pulling
    // across an entire endless map would take longer than the magnet.
    for (const name of ["xpGems","coinPickups"]) for (const item of game[name]) {
      const pos = game.player.position;
      const dx = item.position.x-pos.x, dy = item.position.y-pos.y;
      const distance = Math.hypot(dx,dy);
      if (distance <= 1300) continue;
      item.position.x = pos.x + dx*1300/distance;
      item.position.y = pos.y + dy*1300/distance;
      if (item.baseY !== undefined) item.baseY = item.position.y;
    }
    // Stack returning loot before the sweep, keeping each XP roll.
    XPGem.compact(game.xpGems);
    CoinPickup.compact(game.coinPickups);
  }
}
