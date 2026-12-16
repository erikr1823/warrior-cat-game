import { paintVergeWhenReady, verge } from "./Trail.js";
import { ground, stamp } from "./PatrolArt.js";
import { hashTile, mulberry32 } from "../WorldTiles.js";

// [ground quadrant, tint, landmarks, understory]. Indices 0-8 woodland, 9-17 ruins.
const regions = {
  summerForest: [0, "#0c393523", [0,0,6], [3,3,3,4]],
  moonlitForest: [0, "#121446a6", [1,1,7], [4,4,5]],
  ancientCrypt: [1, "#100e25a0", [11,10,14], [13,9]],
  graveyard: [0, "#180f22a8", [10,9,9], [9,3,4]],
  cursedRuins: [2, "#30091755", [12,13,12], [12,13]],
  royalArchive: [1, "#25102883", [15,15,17], [17,13]],
  plagueVault: [1, "#061d14a6", [16,11,14], [16,4]],
  frostBarrow: [3, "#1329535a", [2,2,8], [5,5,7]],
  boneCrypt: [1, "#271e1e82", [14,10,13], [9,14]],
  fallenParade: [2, "#270e2185", [13,9,10], [12,14]],
};

// The ground repeats continuously while landmark placement uses the full cell coordinates.
// One cached pattern per active region, released on biome change.
const TILE = 960;
const CELL = 640;

// Small groups read as a single landmark. Keep the central path free of tall props.
const sites = {
  summerForest:  [[0,3,3],[0,0,3],[6,3,3]],
  moonlitForest: [[1,4,4],[1,7,4],[7,5,4]],
  ancientCrypt:  [[11,13,13],[14,9,9],[10,13,13]],
  graveyard:     [[10,9,9],[9,9,3],[7,9,9]],
  cursedRuins:   [[12,12,13],[10,13,13]],
  royalArchive:  [[17,15,15],[15,13,17]],
  plagueVault:   [[16,4,4],[11,16,16],[14,4,16]],
  frostBarrow:   [[2,2,5],[8,5,5],[2,5,2]],
  boneCrypt:     [[14,13,13],[10,9,9],[11,9,9]],
};
const radiance = { 4:"#6ce9ff", 5:"#96ceff", 7:"#44fcef", 11:"#23eec2",
  12:"#fe6425", 13:"#ff922c", 16:"#91fa38", 17:"#b252ff" };
function glow(ctx,prop) {
  const color = radiance[prop.id];
  if (!color) return;
  const r=prop.size*0.86;
  const pool=ctx.createRadialGradient(0,-16,0,0,-16,r);
  pool.addColorStop(0,color+"61");
  pool.addColorStop(1,color+"00");
  ctx.save();
  ctx.globalCompositeOperation="screen";
  ctx.fillStyle=pool;
  ctx.fillRect(-r,-16-r,r*2,r*2);
  ctx.restore();
}
function floorPattern(ctx, quadrant, tint) {
  const tile = document.createElement("canvas");
  tile.width = tile.height = TILE * 2;
  const brush = tile.getContext("2d");
  brush.translate(TILE, TILE);
  for (const x of [-1, 1]) {
    for (const y of [-1, 1]) {
      brush.save();
      brush.scale(x,y);
      brush.drawImage(ground, 4 + quadrant % 2 * 627, 4 + Math.floor(quadrant / 2) * 627,
        619,619,0,0,TILE,TILE);
      brush.restore();
    }
  }
  brush.fillStyle = tint;
  brush.fillRect(-TILE, -TILE, TILE * 2, TILE * 2);
  return ctx.createPattern(tile, "repeat");
}

export class PatrolLandscape {
  constructor() {
    this.chunks = new Map();
    this.visible = [];
    this.verges = new Map();
  }

  chunk(x, y, region) {
    const key = x + "," + y;
    if (this.chunks.has(key)) return this.chunks.get(key);
    const rand = mulberry32(hashTile(x + 31, y + 17));
    const props = [];
    const add = (ids, px, py, size) => {
      const id = ids[Math.floor(rand() * ids.length)];
      props.push({ id, px, py, size, flip: rand() < 0.5 });
    };
    // Clusters leave space for combat. Props stay behind actors and don't block them.
    let px = 100 + rand() * 440, py = 110 + rand() * 420;
    for(let attempt=0;attempt<5;attempt++) {
      if(verge(x*CELL+px,y*CELL+py,false)>88) break;
      px=117+rand()*410;
      py=128+rand()*380;
    }
    const groups=sites[this.id];
    if (groups && (x+2*y)%3===0) {
      const [center,left,right]=groups[Math.floor(rand()*groups.length)];
      const scale=0.9+rand()*0.19;
      const small=this.id==="summerForest" || this.id==="moonlitForest";
      add([center],px,py,scale*345);
      const size=small?126:164;
      add([left],px-155,py+45,scale*(left===center ? 227 : size));
      add([right],px+155,py+45,scale*(right===center ? 227 : size));
    } else {
      if(rand()<0.65) add(region[2],px,py,226+rand()*141);
      if(rand()<0.75) add(region[3],px+(rand()-0.5)*270,py+44,82+rand()*65);
    }
    if (this.chunks.size >= 96) this.chunks.delete(this.chunks.keys().next().value);
    this.chunks.set(key, props);
    return props;
  }

  draw(ctx, camera, id) {
    const region = regions[id];
    if (!region || !ground.naturalWidth) return false;
    if (this.id !== id) {
      this.floor = floorPattern(ctx, region[0], region[1]);
      this.chunks.clear();
      this.verges.clear();
      this.id = id;
    }
    const {x, y} = camera.position;
    const right = x + camera.width / camera.zoom, bottom = y + camera.height / camera.zoom;
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.scale(camera.zoom, camera.zoom);
    ctx.translate(-x,-y);
    ctx.fillStyle = this.floor;
    ctx.fillRect(x-2, y-2, right-x+4, bottom-y+4);
    // Cache transparent ground detail independently of the sorted canopy.
    for (let j=Math.floor(y/CELL); j<=bottom/CELL; j++) {
      for (let i=Math.floor(x/CELL); i<=right/CELL; i++) {
        const key=i+","+j;
        let tile=this.verges.get(key);
        if (!tile) {
          tile=document.createElement("canvas");
          tile.width=tile.height=CELL;
          paintVergeWhenReady(tile.getContext("2d"),i*CELL,j*CELL,CELL,id);
          if(this.verges.size>=32) this.verges.delete(this.verges.keys().next().value);
          this.verges.set(key,tile);
        }
        ctx.drawImage(tile,i*CELL,j*CELL);
      }
    }
    const list = this.visible;
    list.length = 0;
    for (let j = Math.floor((y-110)/CELL); j <= (bottom+420)/CELL; j++) {
      for (let i = Math.floor((x-315)/CELL); i <= (right+315)/CELL; i++) {
        for (const prop of this.chunk(i,j,region)) {
          prop.x = i*CELL + prop.px;
          prop.y = j*CELL + prop.py;
          const r = prop.size/2;
          if (prop.x+r >= x && prop.x-r <= right && prop.y+30 >= y && prop.y-2*r <= bottom) list.push(prop);
        }
      }
    }
    list.sort((a,b) => a.y-b.y);
    for (const prop of list) {
      const {id: index, size} = prop;
      const sprite = stamp(index < 9 ? "wood" : "dungeon", index % 9, 336);
      if (!sprite) continue;
      ctx.save();
      ctx.translate(prop.x, prop.y);
      if (prop.flip) ctx.scale(-1, 1);
      glow(ctx,prop);
      ctx.fillStyle = "rgba(4,6,16,0.50)";
      ctx.beginPath();
      ctx.ellipse(0, -size*0.045, size*0.36, size*0.092, 0, 0, Math.PI*2);
      ctx.fill();
      ctx.globalAlpha = size>160?0.95:0.83;
      ctx.drawImage(sprite, -size/2, -size*0.95, size, size);
      ctx.restore();
    }
    ctx.restore();
    return true;
  }
}
