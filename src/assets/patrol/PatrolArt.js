import { drawCreature } from "./CreatureMotion.js";
import { guardianById } from "../../config/BiomeBosses.js";
import { patrolImage } from "./PatrolImages.js";

export const ground = patrolImage("ground");
export const meadow = patrolImage("meadow");
const sheets = {
  meadow,
  wardens: patrolImage("wardens"), lords: patrolImage("lords"), sanctums: patrolImage("sanctums"),
  wood: patrolImage("wood"), dungeon: patrolImage("dungeon"),
  beasts: patrolImage("beasts"), fiends: patrolImage("fiends"), relics: patrolImage("relics"),
};
const atlas=[[0,512,1024,1536],[0,512,1024]];
const cuts = {
  wardens:atlas,lords:atlas,sanctums:atlas,
  beasts: [[0,416,828,1254],[0,401,765,1254]],
  dungeon: [[0,418,833,1254],[0,412,808,1254]],
  relics: [[0,418,835,1254],[0,413,813,1254]],
};
const cache = new Map();

// Downsample once. Large crowds should never resample the entire atlas per frame.
export function stamp(name, cell, side = 160, hue = 0) {
  const source = sheets[name];
  if (!source.complete || !source.naturalWidth) return null;
  const key = name + "/" + cell + "/" + side + "/" + hue;
  if (cache.has(key)) return cache.get(key);
  const c = cell % 3;
  const r = Math.floor(cell / 3);
  const [columns, rows] = cuts[name] ?? [[0,418,836,1254],[0,418,836,1254]];
  const x = columns[c], y = rows[r];
  const w = columns[c+1] - x, h = rows[r+1] - y;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = side;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  if (hue) ctx.filter = "hue-rotate(" + hue + "deg)";
  ctx.drawImage(source, x, y, w, h, 0, 0, side, side);
  cache.set(key, canvas);
  return canvas;
}

const portraits = new Map();
function species(type) {
  if (/slime/i.test(type)) return type === "redSlime" ? 2 : /blue|metal/i.test(type) ? 1 : 0;
  if (/rat$/i.test(type)) return /armored|bone/i.test(type) ? 4 : 3;
  if (/bat$/i.test(type)) return 5;
  if (/spider/i.test(type)) return 6;
  if (/worm/i.test(type)) return 7;
  if (/ghost|spirit|soul/i.test(type)) return 8;
  if (type === "skeletonCaptain") return 9;
  if (/zombie/i.test(type)) return 10;
  if (/skeleton|bonePile|undead/i.test(type)) return 11;
  if (/goblin/i.test(type)) return 12;
  if (/imp$|demon/i.test(type)) return 13;
  if (/eye$/i.test(type)) return 14;
  if (/golem/i.test(type)) return 15;
  if (/mushroom|fungus|spore/i.test(type)) return 16;
  if (/lich/i.test(type)) return 17;
  return -1;
}

export function enemyArt(type) {
  if (portraits.has(type)) return portraits.get(type);
  const boss=guardianById[type];
  if (boss) {
    const sprite=stamp(boss.index<6?"wardens":"lords",boss.index%6,336);
    if (!sprite) return null;
    const art={sprite,index:18+boss.index};
    portraits.set(type,art);
    return art;
  }
  const index = species(type);
  if (index < 0) {
    portraits.set(type, null);
    return null;
  }
  const hue = /ice|frost/i.test(type) ? 195 : /poison|plague/i.test(type) ? 85 :
    /fire/i.test(type) ? 58 : /metal/i.test(type) ? 45 : 0;
  const sprite = stamp(index < 9 ? "beasts" : "fiends", index % 9, index === 9 ? 320 : 144, hue);
  if (!sprite) return null;
  const art = { sprite, index };
  portraits.set(type, art);
  return art;
}

// Pre-light one hit version per portrait, avoiding an extra additive screen
// blend per hit. A crowd can share both frames even during a chain attack.
function flashFrame(art) {
  if (art.flash) return art.flash;
  const frame=document.createElement("canvas");
  frame.width=art.sprite.width;
  frame.height=art.sprite.height;
  const ctx=frame.getContext("2d");
  ctx.drawImage(art.sprite,0,0);
  ctx.globalAlpha=.55;
  ctx.globalCompositeOperation="lighter";
  ctx.drawImage(art.sprite,0,0);
  art.flash=frame;
  return frame;
}

export function paintMonster(ctx,art,enemy,x,y,size) {
  if(art.animal)return drawCreature(ctx,art,enemy,x,y,size);
  const index=art.index;
  const sprite=enemy.hitFlashTime>0?flashFrame(art):art.sprite;
  const wave=Math.sin(enemy.animTime*(index<3?7:11));
  const hover=index===5||index===8||index===14||index===20||index===22||index===24;
  const bob=hover ? .12+wave*.065 : Math.abs(wave)*.037;
  const squash=index<3 ? wave*.07 : 0;
  const w=size*(1+squash), h=size*(1-squash);
  const flip=(index===3||index===4||index===7) && enemy.velocity.x>0;
  if (flip) { ctx.save(); ctx.scale(-1,1); x=-x; }
  ctx.drawImage(sprite,x-w/2,y-size*(bob+.07)-h/2,w,h);
  if (flip) ctx.restore();
}

export function iconFor(item) {
  const name = [item.id, item.weaponId, item.name].join(" ").toLowerCase();
  if (/blade|ring|claw|crit|dagger/.test(name)) return 1;
  if (/pulse|lantern|sun|holy|aura|light\b/.test(name)) return 2;
  if (/lightning|rune|thunder|chain|storm/.test(name)) return 3;
  if (/heart|life|heal|blood|regen|vital/.test(name)) return 4;
  if (/dash|speed|swift|boot|haste|dodge/.test(name)) return 5;
  if (/shield|armor|guard|defen|ward/.test(name)) return 6;
  if (/arrow|bow|range|pierce/.test(name)) return 7;
  if (/coin|gold|lucky|treasure|chest|magnet|xp/.test(name)) return 8;
  return 0;
}
