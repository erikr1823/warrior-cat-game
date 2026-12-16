import { ground, meadow, stamp } from "./PatrolArt.js";
import { hashTile, mulberry32 } from "../WorldTiles.js";
import { STREET_X, STREET_Y } from "../environment/courtyard/CourtyardLayout.js";

// Samples are in world space, including a one-sample border for bilinear filtering.
// Keep open, gently winding routes between the plazas. A negative value is a road.
export function verge(x,y,city) {
  const sx = city ? STREET_X : 1860, sy = city ? STREET_Y : 1380;
  const u = x-Math.round(x/sx)*sx, v = y-Math.round(y/sy)*sy;
  const bend = city ? 0.42 : 1;
  const north = Math.abs(u+bend*(132*Math.sin(y*0.0047)+73*Math.sin(y*0.0092)));
  const east = Math.abs(v+bend*(161*Math.sin(x*0.0034)-65*Math.sin(x*0.0097))-65);
  const lane = Math.min(north-119,east-(city?132:95));
  const plaza = city ? Math.hypot(u*0.86,(v-24)*0.97)-327 : 1000;
  const edge = 24*Math.sin(x*0.029+y*0.013) + 18*Math.sin(y*0.033-x*0.01)
    + 8*Math.sin(x*0.135+y*0.101) + 10*Math.cos(x*0.078-y*0.045);
  // Paved aprons around the gate, fountain, workshop and stall thresholds.
  const apron = city ? Math.min(
    Math.hypot(u*0.52,(v+204)*1.25)-142,
    Math.hypot(u,(v-350)*1.1)-189,
    Math.hypot(Math.abs(u)-835,(v-94)*1.1)-226,
    Math.hypot(Math.abs(u)-562,(v-417)*1.2)-146
  ) : 1000;
  return Math.min(plaza,lane,apron)+edge;
}

const STEP=8;
const SOIL = {
  summerForest: ["#ba8652",0.56,[0,1,3,3,4,2]],
  moonlitForest: ["#746ca3",0.36,[1,5,5,8,3]],
  graveyard: ["#886858",0.29,[6,7,7,8]],
  frostBarrow: ["#dce8ff",0.38,[6,6,5]],
  castleCourtyard: ["#798a39",0.19,[0,2,3,4,6,7]],
  ancientCrypt: ["#615685",0.28,[6,8]],
  cursedRuins: ["#b04120",0.27,[6,7]],
  plagueVault: ["#486e36",0.30,[6,8]],
  royalArchive: ["#b4834c",0.2,[7]],
  boneCrypt: ["#6e5941",0.28,[6]],
};

function scatter(ctx,ox,oy,size,choices,city,wild) {
  // Each neighboring cell contributes its own plants when the stamp straddles an edge.
  const cell = wild ? 216 : 327;
  for(let j=Math.floor((oy-140)/cell);j<=(oy+size+140)/cell;j++) {
    for(let i=Math.floor((ox-140)/cell);i<=(ox+size+140)/cell;i++) {
      const rand = mulberry32(hashTile(i,j)^0x66df21);
      const x=(i+rand())*cell,y=(j+rand())*cell;
      const dist=verge(x,y,city);
      if (dist < -38 || (!wild && rand()<0.52)) continue;
      if (wild && rand() < 0.22) continue;
      const type = choices[Math.floor(rand()*choices.length)];
      const count = wild && dist<130 && rand()<0.57 ? 2 : 1;
      for(let k=0;k<count;k++) {
        const side = (dist<0 ? 41 : 65) + rand()*(wild ? 63 : 28);
        const dx=x-ox-side/2+(k?rand()*118-59:0);
        const dy=y-oy-side/2+(k?rand()*78-39:0);
        const index=k ? (city ? 7 : 3) : type;
        if(dx>=size || dy>=size || dx+side<=0 || dy+side<=0) continue;
        const spr=stamp("meadow",index,144);
        if (spr) ctx.drawImage(spr,dx,dy,side,side);
      }
    }
  }
}

export function paintTrail(ctx,ox,oy,size,id) {
  if (!SOIL[id]) return;
  const city=id==="castleCourtyard";
  const [color,amount,choices]=SOIL[id];
  const wild=city || id==="summerForest" || id==="moonlitForest";
  const pixels=size/STEP+2;
  const mask=document.createElement("canvas");
  mask.width=mask.height=pixels;
  const a=mask.getContext("2d"), data=a.createImageData(pixels,pixels);
  for(let j=0;j<pixels;j++) {
    const y=oy+(j-0.5)*STEP;
    for(let i=0;i<pixels;i++) {
      const x=ox+(i-0.5)*STEP;
      const d=verge(x,y,city);
      const opacity=Math.min(1,Math.max(0,0.5+(city?d:-d)/(city?43:73)));
      data.data[(j*pixels+i)*4+3]=Math.round(255*opacity);
    }
  }
  a.putImageData(data,0,0);
  a.globalCompositeOperation="source-in";
  a.fillStyle=color;
  a.fillRect(0,0,pixels,pixels);
  ctx.save();
  ctx.imageSmoothingEnabled=true;
  if(city && ground.naturalWidth) {
    // Keep the brushwork full resolution. Only the blending mask is sampled coarsely.
    const tile = document.createElement("canvas");
    tile.width=tile.height=size;
    const turf=tile.getContext("2d");
    turf.save();
    turf.translate(size/2,size/2);
    turf.scale((ox/size)&1?-1:1,(oy/size)&1?-1:1);
    turf.drawImage(ground,4,4,619,619,-size/2,-size/2,size,size);
    turf.restore();
    turf.fillStyle=color;
    turf.globalAlpha=amount;
    turf.fillRect(0,0,size,size);
    turf.globalAlpha=1;
    turf.globalCompositeOperation="destination-in";
    turf.drawImage(mask,-STEP,-STEP,size+2*STEP,size+2*STEP);
    ctx.drawImage(tile,0,0);
  } else {
    ctx.globalAlpha=amount;
    ctx.drawImage(mask,-STEP,-STEP,size+2*STEP,size+2*STEP);
  }
  ctx.globalAlpha=wild?0.88:0.6;
  scatter(ctx,ox,oy,size,choices,city,wild);
  ctx.restore();
}

export function paintVergeWhenReady(ctx,ox,oy,size,id) {
  if (!ground.complete || !meadow.complete) {
    const pending = !ground.complete ? ground : meadow;
    const retry=()=>paintVergeWhenReady(ctx,ox,oy,size,id);
    pending.addEventListener("load",retry,{once:true});
    pending.addEventListener("error",retry,{once:true});
  } else paintTrail(ctx,ox,oy,size,id);
}
