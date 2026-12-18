import { patrolImage, ready } from "./PatrolImages.js";
import { stamp } from "./PatrolArt.js";
import { hashTile } from "../WorldTiles.js";
import { FloatingLabel } from "../../entities/FloatingLabel.js";

const atlas = patrolImage("landmarks");
const sanctums = patrolImage("sanctums");
const sx=1860, sy=1380;
const bridge=0, inn=1, spring=2, abbey=3;
const cuts=[[0,0,625,615],[626,0,628,615],[0,616,625,638],[626,616,628,638]];
const arch=4,moon=5,mausoleum=6,bell=7,library=8,vat=9;
const colors=["#7ce6ee","#ffac45","#80e5ff","#ce8fff","#ffcc77","#bf9aff","#4dfef1","#ff7530","#ffd166","#adff49"];
const places={
  summerForest:[inn,arch,spring,arch], moonlitForest:[moon,arch,moon],
  graveyard:[mausoleum,abbey,mausoleum], frostBarrow:[moon,spring,arch],
  royalArchive:[library,library,moon], cursedRuins:[bell,abbey,bell],
  ancientCrypt:[abbey,mausoleum], plagueVault:[vat,vat,bell],
  boneCrypt:[mausoleum,bell,abbey], fallenParade:[abbey],
};
const cache=new Map();

// Use the same grid and bend as Trail.verge. A site's art, footprint and
// reward all derive from the same world coordinates, including negative cells.
function plot(id,i,j) {
  const key=id+"/"+i+"/"+j;
  if (cache.has(key)) return cache.get(key);
  const seed=hashTile(i,j)>>>0;
  const variants=places[id], forest=id==="summerForest"||id==="moonlitForest";
  const x=i*sx, y=j*sy;
  const sites=[];
  if (forest && (!i&&!j || seed%3!==1)) {
    const by=y-408+seed%70;
    const bx=x-132*Math.sin(by*.0047)-73*Math.sin(by*.0092);
    sites.push({kind:bridge,x:bx,y:by,size:490,foot:by});
  }
  if (forest || !i&&!j || seed%5!==0) {
    const kind=variants[i||j ? (seed>>>4)%variants.length : 0];
    const px=x+((j%2!==0) ? -1:1)*(552+seed%130);
    const road=y-161*Math.sin(px*.0034)+65*Math.sin(px*.0097)+65;
    const size=(kind===abbey?510:kind>=arch?442:470)+seed%46;
    const py=road-size*.59;
    const site={kind,x:px,y:py,size,foot:py+size*.39};
    // Leave the steps, doorway and the water's edge accessible.
    if (kind!==abbey && kind!==arch) {
      site.block={x:px-size*.28,y:py-size*.20,w:size*.56,h:size*(kind===spring ? .20 : .36)};
    } else {
      site.block={x:px-size*.34,y:py-size*.13,w:size*.23,h:size*.35};
      site.pier={...site.block,x:px+size*.11};
    }
    sites.push(site);
  }
  if (cache.size>=90) cache.delete(cache.keys().next().value);
  cache.set(key,sites);
  return sites;
}

// Test the shared sheets once after loading. Collision checks run for each
// pursuer. Never create a solid wall until its painting is available.
let atlasLoaded=false,sanctumsLoaded=false;
export function hasSites(id) {
  return Boolean(places[id] && (atlasLoaded ||= ready(atlas)));
}
function visible(site){
  return site.kind<arch || (sanctumsLoaded ||= ready(sanctums));
}

// Only the player and nearby active actors query collision each tick.
// Keep the shapes away from parcel edges so a single lookup suffices.
export function siteBlocks(id,x,y) {
  const i=Math.round(x/sx), j=Math.round(y/sy);
  if (Math.abs(x-i*sx)<270 || y-j*sy>292) return null;
  const sites=plot(id,i,j);
  const site=sites[sites.length-1];
  return site&&visible(site)?site:null;
}

export function visibleSites(id,x,y,right,bottom) {
  const list=[];
  if (!hasSites(id)) return list;
  for(let j=Math.floor(y/sy);j<=Math.ceil((bottom+200)/sy);j++) {
    for(let i=Math.floor(x/sx);i<=Math.ceil(right/sx);i++) {
      for(const site of plot(id,i,j)) {
        const r=site.size*.5;
        if (visible(site) && site.x+r>=x && site.x-r<=right && site.y+r>=y && site.y-r<=bottom) list.push(site);
      }
    }
  }
  return list;
}

export function paintSite(ctx,site,claimed,clock,id) {
  const {x,y,kind,size,foot}=site;
  ctx.save();
  ctx.translate(x,y);
  const shade=ctx.createRadialGradient(0,0,size*.25,0,0,size*.57);
  shade.addColorStop(0,"#0606119c");shade.addColorStop(1,"#06061100");
  ctx.fillStyle=shade;ctx.fillRect(-size*.6,-size*.6,size*1.2,size*1.2);
  ctx.globalAlpha=id==="summerForest"?1:.86;
  if (kind<arch) {
    ctx.drawImage(atlas,...cuts[kind],-size/2,-size/2,size,size);
  } else {
    const asset=stamp("sanctums",kind-arch,480,id==="frostBarrow"?-34:0);
    if(asset)ctx.drawImage(asset,-size/2,-size/2,size,size);
  }
  ctx.save();
  ctx.globalCompositeOperation="lighter";
  const tint=id==="frostBarrow"?"#8edbff":colors[kind];
  const light=ctx.createRadialGradient(0,size*.17,5,0,size*.17,size*.48);
  light.addColorStop(0,tint+"5c");light.addColorStop(1,tint+"00");
  ctx.globalAlpha=.61+.09*Math.sin(clock*3.4+x);
  ctx.fillStyle=light;ctx.fillRect(-size/2,-size/2,size,size*1.2);
  ctx.fillStyle=tint;
  for(let j=0;j<14;j++){
    const phase=(clock*(.15+.018*(j%3))+j*.627)%1;
    const px=(.34*Math.sin(j*22.4+y)+.04*Math.cos(phase*9+j))*size;
    const py=size*(.29-phase*.66);
    ctx.globalAlpha=.9*Math.sin(Math.PI*phase);
    ctx.fillRect(px,py,3+j%3,kind===bell?9:4);
  }
  ctx.restore();
  ctx.globalAlpha=1;
  if (kind===spring||kind===bridge) {
    ctx.fillStyle="#cdfffe";
    for (let i=0;i<10;i++) {
      const u=Math.sin(clock*2.8+i*33);
      ctx.globalAlpha=Math.max(0,u)*.84;
      ctx.fillRect((i%2?1:-1)*(size*.15+i*7),size*(kind===spring?.2:.01)+Math.sin(i*77)*47,6+u*8,3);
    }
  }
  if (!claimed) {
    ctx.globalAlpha=1;
    ctx.translate(0,foot-y);
    const pulse=Math.sin(clock*3);
    ctx.fillStyle="#3b1507bc";ctx.strokeStyle="#ffcd64";ctx.lineWidth=2;
    ctx.beginPath();ctx.ellipse(0,6,29+pulse*3,11,0,0,Math.PI*2);ctx.fill();ctx.stroke();
    ctx.translate(0,-20+pulse*6);
    ctx.fillStyle="#fff6b4";ctx.shadowColor="#ff8f22";ctx.shadowBlur=14;
    ctx.beginPath();ctx.moveTo(0,-24);ctx.lineTo(6,-6);ctx.lineTo(19,0);ctx.lineTo(6,6);
    ctx.lineTo(0,24);ctx.lineTo(-6,6);ctx.lineTo(-19,0);ctx.lineTo(-6,-6);ctx.closePath();
    ctx.fill();ctx.stroke();
  }
  ctx.restore();
}

// One trail cache per region visit, regardless of how far the player travels.
export function visitSite(game,id) {
  const land=game.worldMap.landscape;
  if (land.visitId!==id) {
    land.visitId=id;
    land.claimed=false;
  }
  if (land.claimed || !hasSites(id) || game.state!=="playing") return;
  const {x,y}=game.player.position;
  for (const site of plot(id,Math.round(x/sx),Math.round(y/sy))) {
    if (!visible(site) || Math.hypot(x-site.x,y-site.foot)>66) continue;
    land.claimed=true;
    game.coins+=12;
    game.feedback.onCoinCollect(x,y,12);
    game.feedback.spawnBurst(x,y,"#ffd46b",14);
    game.floatingLabels.push(new FloatingLabel(x,y-80,"Trail cache  +12 coins",{color:"#ffdf86",life:1.5}));
    return;
  }
}
