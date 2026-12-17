import { patrolImage, ready } from "../patrol/PatrolImages.js";
import { STREET_X,STREET_Y } from "./courtyard/CourtyardLayout.js";
import { hashTile } from "../WorldTiles.js";

// Same world-space footprint drives the picture, footing and spawn tests.
// Never enable a wall or pool before its artwork is present.
const sheet=patrolImage("../environment/bastion");
const source={
  keep:[17,58,480,505], statue:[553,58,403,506], wall:[30,671,462,269],
  pier:[30,671,87,269], water:[518,660,488,290],
  mud:[21,1117,475,282], lava:[518,1114,493,280],
};
const cache=new Map();
const hot=new Set(["ancientCrypt","boneCrypt","cursedRuins","fallenParade"]);
let last;
export function parcel(id,x,y) {
  if (id==="subBiome_herbGrove" || !ready(sheet)) return null;
  const court=id==="castleCourtyard";
  const sx=court?STREET_X:1860, sy=court?STREET_Y:1380;
  const i=Math.round(x/sx),j=Math.round(y/sy);
  if (last?.i===i && last.j===j && last.id===id) return last;
  const key=id+"/"+i+"/"+j;
  if (cache.has(key)) return last=cache.get(key);
  const ox=i*sx,oy=j*sy,seed=hashTile(i+87,j+32)>>>0;
  const pools=[],props=[],blocks=[];
  const pool=(kind,x,y,w)=>pools.push({kind,x:ox+x,y:oy+y,w,h:w*.57,rx:w*.425,ry:w*.213});
  const prop=(kind,x,y,w,h,bw,bh)=>{
    props.push({kind,x:ox+x,y:oy+y,w,h});
    if(bw)blocks.push({type:"rect",x:ox+x-bw/2,y:oy+y-bh+5,w:bw,h:bh});
  };
  if (court) {
    // One open-ended return wall. Keep the road through x=0, the outer
    // cross-street at y=-1100 and the Beacon route along x=1590 open.
    const sign=!i&&!j?1:seed&1?1:-1;
    prop("keep",-sign*1060,-365,536,546,453,161);
    prop("wall",-sign*810,-384,333,183,321,76);
    prop("statue",-sign*428,-482,183,225,128,70);
    prop("statue",sign*391,229,169,213,120,58);
    const east=sign*1210;
    for(let n=0;n<3;n++)prop("pier",east,491+n*159,111,245,0,0);
    blocks.push({type:"rect",x:ox+east-50,y:oy+367,w:100,h:455});
    prop("wall",sign*992,835,473,250,459,90);
    prop("wall",sign*549,835,473,250,459,90);
    pool("water",-sign*316,194,309);
    pool("mud",sign*877,-498,436);
    pool("lava",-sign*795,865,453);
    pool(seed%2?"water":"mud",sign*1282,18,318);
  } else {
    // Stay on the opposite side of the road from the existing landmarks.
    const sign=j%2!==0?1:-1;
    const fire=hot.has(id);
    pool(fire?"lava":id==="graveyard"||id==="plagueVault"?"mud":"water",sign*496,134,377+seed%66);
    if (seed%3!==1) pool(fire?"mud":id==="frostBarrow"?"water":"mud",-sign*272,461,352);
    if (fire || id==="royalArchive" || seed%4===0) {
      prop("statue",sign*567,-237,159,208,114,65);
      if (fire && seed%2) prop("wall",sign*408,-248,365,172,338,76);
    }
  }
  props.sort((a,b)=>a.y-b.y);
  if (cache.size>=64) cache.delete(cache.keys().next().value);
  last={id,i,j,props,pools,blocks};
  cache.set(key,last);
  return last;
}

export function poolAt(id,position) {
  const {x,y}=position;
  const data=parcel(id,x,y);
  if (!data) return null;
  for (const p of data.pools) {
    if (Math.abs(x-p.x)<p.rx && ((x-p.x)/p.rx)**2+((y-p.y)/p.ry)**2<1) return p;
  }
  return null;
}

function stamp(ctx,p,top) {
  const [x,y,w,h]=source[p.kind],k=sheet.naturalWidth/1024;
  ctx.drawImage(sheet,x*k,y*k,w*k,h*k,p.x-p.w/2,top,p.w,p.h);
}

function drawPool(ctx,p,t) {
  stamp(ctx,p,p.y-p.h/2);
  const hot=p.kind==="lava";
  for (let i=0;i<(hot?8:3);i++) {
    const a=i*2.4,phase=(t*(hot ? .8 : .45)+i*.39)%1;
    ctx.globalAlpha=.63*Math.sin(phase*Math.PI);
    ctx.beginPath();
    const x=p.x+Math.cos(a)*p.rx*.63,y=p.y+Math.sin(a)*p.ry*.54;
    if (hot) {
      ctx.fillStyle="#ffdc66";ctx.arc(x+5*Math.sin(t*3+i),y-phase*69,3,0,Math.PI*2);ctx.fill();
    } else {
      ctx.strokeStyle=p.kind==="water"?"#ccffff":"#e0aa71";ctx.lineWidth=2;
      ctx.ellipse(x,y,6+phase*26,3+phase*11,0,0,Math.PI*2);ctx.stroke();
    }
  }
  ctx.globalAlpha=1;
}

export function drawBastions(ctx,camera,id,player) {
  if(id==="subBiome_herbGrove"||!ready(sheet))return;
  const {x,y}=camera.position, right=x+camera.viewWidth,bottom=y+camera.viewHeight;
  const sx=id==="castleCourtyard"?STREET_X:1860,sy=id==="castleCourtyard"?STREET_Y:1380;
  const t=performance.now()*.001;
  ctx.save();ctx.imageSmoothingEnabled=true;
  ctx.scale(camera.zoom,camera.zoom);ctx.translate(-x,-y);
  for(let j=Math.round((y-100)/sy);j<=Math.round((bottom+560)/sy);j++) {
    for(let i=Math.round((x-150)/sx);i<=Math.round((right+150)/sx);i++) {
      const area=parcel(id,i*sx,j*sy);
      for(const p of area.pools) {
        if (p.x+p.w/2>=x && p.x-p.w/2<=right && p.y+p.h/2>=y && p.y-p.h/2<=bottom) drawPool(ctx,p,t);
      }
      for(const p of area.props) {
        if(p.x+p.w/2<x || p.x-p.w/2>right || p.y<y || p.y-p.h>bottom) continue;
        const behind=player && Math.abs(player.x-p.x)<p.w*.5+44 && player.y<p.y && player.y>p.y-p.h-42;
        ctx.globalAlpha=behind ? .47 : 1;
        ctx.fillStyle="#0e0c1d70";ctx.beginPath();
        ctx.ellipse(p.x,p.y-14,p.w*.51,35,0,0,Math.PI*2);ctx.fill();
        stamp(ctx,p,p.y-p.h);
        ctx.globalAlpha=1;
      }
    }
  }
  ctx.restore();
}
