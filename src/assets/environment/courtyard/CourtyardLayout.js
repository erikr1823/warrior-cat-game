import { hashTile } from "../../WorldTiles.js";

// Streets meet at district centers. All solid structures fit inside their own
// district with a wide verge so even a fast dash never hits an unseen neighbor.
export const STREET_X = 3200, STREET_Y = 2560;
const sectorCache = new Map();

export function districtAt(x,y) {
  const i = Math.round(x / STREET_X), j = Math.round(y / STREET_Y);
  const key = i + "," + j;
  if (sectorCache.has(key)) return sectorCache.get(key);
  const ox = i * STREET_X, oy = j * STREET_Y;
  const places = [], blocks = [];
  function place(asset,dx,dy,w=0,h=0,flip=false) {
    const x = ox+dx, y = oy+dy;
    places.push({asset,x,y,flip});
    if (w) blocks.push({type:"rect",x:x-w/2,y:y-h+8,w,h});
  }
  function fountain(x,y) {
    place("stone-fountain",x,y);
    blocks.push({type:"circle",x:ox+x,y:oy+y-42,r:91});
  }
  function gate(y) {
    place("ruined-gate",0,y);
    for(const side of [-1,1]) {
      blocks.push({type:"rect",x:ox+(side<0?-246:91),y:oy+y-60,w:155,h:68});
      place("broken-wall",side*426,y-14,388,60,side<0);
      place("wall-tower",side*645,y+8,159,86,side>0);
    }
  }
  function outpost(side) {
    place("guardhouse",side*865,143,350,126,side>0);
    place("supply-crate",side*686,166);
    place("clan-banner",side*578,147,0,0,side>0);
  }
  function forge(side) {
    place("smithy",side*873,140,336,115,side<0);
    place("supply-wagon",side*613,183,168,65,side<0);
    place("supply-crate",side*996,177);
  }
  function grove(side) {
    place("courtyard-tree",side*855,585);
    place("hedge-bush",side*691,591);
    place("hedge-bush",side*1002,582);
  }
  function bazaar(side) {
    place("market",side*556,490,211,74,side>0);
    place("supply-crate",side*721,506);
    place("supply-barrel",side*813,475);
  }

  const seed = hashTile(i+121,j-53) >>> 0;
  const side = seed & 8 ? -1 : 1;
  const district = i===0 && j===0 ? "keep" : ["market","gardens","barracks","pass","ruins"][seed%5];
  if (district === "keep") {
    gate(-211);
    outpost(-1);
    forge(1);
    fountain(0,398);
    bazaar(-1);
    grove(1);
  } else if (district === "market") {
    outpost(-side);
    forge(side);
    bazaar(-side);
    bazaar(side);
    fountain(0,-222);
  } else if (district === "gardens") {
    fountain(0,40);
    for (const s of [-1,1]) {
      grove(s);
      place("warrior-statue",s*328,-220,126,62,s<0);
      place("hedge-bush",s*449,-205);
    }
  } else if (district === "barracks") {
    outpost(side);
    place("wall-tower",side*551,-253,159,86);
    place("broken-wall",side*797,-271,385,58);
    place("supply-wagon",side*434,208,164,68);
    grove(-side);
  } else if (district === "pass") {
    gate(-230);
    grove(side);
    place("warrior-statue",-side*477,354,128,64);
  } else {
    place("overgrown-stairs",0,-202);
    for (const s of [-1,1]) {
      place("broken-pillar",s*227,-201,84,60);
      place("broken-pillar",s*227,238,84,60);
      place("fallen-pillar",s*390,262,151,44,s<0);
      place("hedge-bush",s*605,245);
    }
    grove(side);
  }
  if (sectorCache.size>=32) sectorCache.delete(sectorCache.keys().next().value);
  const districtData={places,blocks};
  sectorCache.set(key,districtData);
  return districtData;
}

export function visibleCourtyard(camera) {
  const {x,y} = camera.position;
  const places = [];
  const right = Math.round((x+camera.viewWidth+320)/STREET_X);
  const bottom = Math.round((y+camera.viewHeight+560)/STREET_Y);
  for(let j=Math.round((y-130)/STREET_Y);j<=bottom;j++) {
    for(let i=Math.round((x-320)/STREET_X);i<=right;i++) {
      places.push(...districtAt(i*STREET_X,j*STREET_Y).places);
    }
  }
  return places;
}
