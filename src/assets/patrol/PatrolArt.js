// Art is loaded once per browser session. Keep existing visuals until each sheet is ready.
function image(name, extension = ".png") {
  const img = new Image();
  img.src = new URL(name + extension, import.meta.url).href;
  return img;
}

export const ground = image("ground");
export const meadow = image("meadow", ".webp");
const sheets = {
  meadow,
  wood: image("wood"), dungeon: image("dungeon"),
  beasts: image("beasts"), fiends: image("fiends"), relics: image("relics"),
};
const cuts = {
  beasts: [[0,416,828,1254],[0,401,765,1254]],
  dungeon: [[0,418,833,1254],[0,412,808,1254]],
  relics: [[0,418,835,1254],[0,413,813,1254]],
};
const cache = new Map();

// Downsample once. Large crowds should never resample the entire atlas per frame.
export function stamp(name, cell, side = 160, hue = 0) {
  const source = sheets[name];
  if (!source.naturalWidth) return null;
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

export function paintMonster(ctx, art, enemy, x, y, size) {
  const { sprite, index } = art;
  const wave = Math.sin(enemy.animTime * (index < 3 ? 7 : 11));
  const hover = index === 5 || index === 8 || index === 14;
  const bob = hover ? 0.12 + wave * 0.065 : Math.abs(wave) * 0.037;
  const squash = index < 3 ? wave * 0.07 : 0;
  ctx.save();
  ctx.translate(x, y - size * (bob + 0.07));
  ctx.imageSmoothingEnabled = true;
  const flip = (index === 3 || index === 4 || index === 7) && enemy.velocity.x > 0;
  ctx.scale((flip ? -1 : 1) * (1 + squash), 1 - squash);
  ctx.drawImage(sprite, -size / 2, -size / 2, size, size);
  if (enemy.hitFlashTime > 0) {
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha *= 0.55;
    ctx.drawImage(sprite, -size / 2, -size / 2, size, size);
  }
  ctx.restore();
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
