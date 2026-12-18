import { ready } from "./PatrolImages.js";
import { chapters } from "../../config/ShatteredKingdom.js";
const images=new Map(),cache=new Map();
export function kingdomArt(id){
  if(!images.has(id)){
    const img=new Image();
    img.decoding="async";
    img.src=new URL("./kingdom-"+id+".webp",import.meta.url).href;
    images.set(id,img);
  }
  return images.get(id);
}

const byWorld=new Map(chapters.map(c=>[c.world,c.foes]));
export function creature(id){
  if(cache.has(id))return cache.get(id);
  const img=kingdomArt("foes");
  // WebP exposes dimensions before pixels. Never turn that partial load
  // into a blank atlas entry and eight permanently invisible walk frames.
  if(!ready(img))return null;
  const sprite=document.createElement("canvas");
  sprite.width=sprite.height=192;
  const ctx=sprite.getContext("2d");
  ctx.imageSmoothingQuality="high";
  const xs=[0,310,626,946,img.naturalWidth],ys=[0,309,622,937,img.naturalHeight];
  const i=id%4,j=Math.floor(id/4);
  ctx.drawImage(img,xs[i],ys[j],xs[i+1]-xs[i],ys[j+1]-ys[j],0,0,192,192);
  const art={sprite,kind:id,frames:[],index:id===5||id===9?5:3,animal:true};
  cache.set(id,art);
  return art;
}
export function regionalEnemy(e){
  if(e.isBoss||e.guardian||e.isTreasureGoblin||e.hunt||e.warden)return null;
  const set=byWorld.get(e.worldId);
  if(!set)return null;
  const role=e.role;
  const ranged=role==="archer"||role==="healer"||role==="summoner";
  const heavy=role==="charger"||role==="tank"||e.isEliteModified||e.isElite;
  const variant=heavy?2:ranged?1:Math.floor(e.position.x*13+e.position.y*7);
  if(e.regionId!==e.worldId){
    e.regionId=e.worldId;
    e.regionLook=Math.abs(variant)%5===0?2:Math.abs(variant)%3===0?1:0;
  }
  return creature(set[heavy?2:ranged?1:e.regionLook]);
}
export function paintSiteSprite(ctx,index,x,y,w){
  const img=kingdomArt("sites");
  if(!ready(img))return;
  const xs=[0,420,839,img.naturalWidth],ys=[0,415,825,img.naturalHeight];
  const col=index%3,row=Math.floor(index/3);
  ctx.drawImage(img,xs[col],ys[row],xs[col+1]-xs[col],ys[row+1]-ys[row],x-w/2,y-w,w,w);
}
