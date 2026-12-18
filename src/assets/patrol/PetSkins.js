// Work on a square crop only. Atlas coordinates are in the original 1254px sheets.
// The left-facing walk cycle is mirrored by HeroAtlas after the skin is painted.
import { heroFrame, invalidateHeroFrames } from "./HeroAtlas.js";
import { GameConfig } from "../../config/GameConfig.js";

export const petTypes = {
  odin: {
    original:"Odin", eye:26, eyeY:75,
    face:"M-46 -5 Q-42 -33 0 -30 Q41 -33 46 -5 L45 26 Q41 61 0 64 Q-41 63 -45 26 Z",
    front:[[247,61],[629,61],[1017,62]],
    side:[[324,472],[685,474],[1116,475]],
    back:[[244,891],[626,893],[1014,894]],
    profile:"M-55 -19 Q-14 -45 12 -8 L22 6 L46 13 Q58 17 48 41 Q34 58 0 58 L-48 34 Z",
    // The profile samples the cheek, eye and nose from one half of the portrait.
    // Each point is [profile x,y, front x,y] in coordinates relative to the eyes.
    edges:[[-59,-20,-48,-24],[-14,-38,-22,-36],[9,-19,-7,-22],
      [22,6,0,6],[52,13,10,14],[54,37,10,27],[35,55,2,49],
      [-1,63,-20,53],[-51,37,-46,29],[-57,1,-48,0]],
  },
  bramblepaw: {
    original:"Bruce", eye:22, eyeY:82,
    face:"M-52 4 Q-41 -21 0 -34 Q41 -23 52 4 L48 24 Q35 42 0 49 Q-33 42 -49 25 Z",
    front:[[229,92],[622,87],[1019,94]],
    side:[[316,493],[679,490],[1129,496]],
    back:[[227,857],[626,857],[1035,857]],
    profile:"M-45 26 Q-22 -16 9 -24 L18 4 L31 15 Q29 44 -21 48 Z",
    edges:[[-50,25,-48,14],[-29,-9,-39,-12],[8,-31,-10,-27],
      [19,0,-3,1],[32,17,4,17],[32,35,3,29],[10,46,-3,39],
      [-23,51,-29,33],[-46,35,-45,22]],
  },
};

const sheets = new Map();
const profiles = new Map();
const storageKey = id => "warriorPets.portrait.v1." + id;
export function baseSheet(id) {
  if (!sheets.has(id)) {
    const img = new Image();
    img.src = GameConfig.player.spriteSets[id].sheet;
    sheets.set(id,img);
  }
  return sheets.get(id);
}
// Retain the v1 storage keys so existing portraits become squad members.
// A slot's key is independent of its combat role. Either slot can be a dog or cat.
export const petSlots=["bramblepaw","odin","bruce","guardian"];
export const defaults={
  bramblepaw:{name:"Whiskers",base:"bramblepaw",cloak:"#2e76b8"},
  odin:{name:"Minnie",base:"odin",cloak:"#a643b6"},
  bruce:{name:"Bruce",base:"bramblepaw"},
  guardian:{name:"Odin",base:"odin"}
};
export function activeSlot(id){
  return wornPet(id)?.slot??(id==="odin"?"guardian":id==="bramblepaw"?"bruce":null);
}
// Minnie uses the painted Bloodfang portrait. Normalize her eye line to
// the same anchors used by the photo workshop, without storing a user photo.
export const minnieArt=new Image();
minnieArt.src=new URL("./bloodfang.webp",import.meta.url).href;
function minnieSkin(){
  const crop=square(360),ctx=crop.getContext("2d");
  const scale=360/778;
  ctx.drawImage(minnieArt,180-655*scale,150-253*scale,1254*scale,1254*scale);
  return paintPet("odin",crop,defaults.odin.cloak);
}
function preset(slot,enabled=false){
  const spec=defaults[slot];
  if(!spec.cloak)return null;
  const sheet=baseSheet(spec.base);
  if(slot==="odin"&&sheet.complete&&sheet.naturalWidth&&minnieArt.complete&&minnieArt.naturalWidth)
    return {...spec,preset:true,skin:minnieSkin(),slot,enabled};
  const skin=square(1254),ctx=skin.getContext("2d");
  function bake(){
    ctx.drawImage(sheet,0,0);
    shadeCloth(ctx,spec.base,spec.cloak,slot==="odin"?[93,94,108]:[210,205,195]);
    invalidateHeroFrames(skin);
  }
  if(sheet.complete&&sheet.naturalWidth)bake();
  else sheet.addEventListener("load",bake,{once:true});
  return {...spec,preset:true,skin,slot,enabled};
}
export function petProfile(slot) { return profiles.get(slot); }
export function wornPet(id) {
  for(const profile of profiles.values()) if(profile.enabled && profile.base===id)return profile;
  return null;
}
function writePet(slot,profile) {
  if (!profile) {
    localStorage.removeItem(storageKey(slot));
    profiles.delete(slot);
    return;
  }
  const {name,photo,cloak,enabled,base}=profile;
  const raw=JSON.stringify(profile.preset?{preset:true,enabled}:{name,photo,cloak,enabled,base});
  if(raw.length>250000)throw Error("Photo too large");
  localStorage.setItem(storageKey(slot),raw);
  profiles.set(slot,{...profile,slot});
}

// Select a base hero, equip an existing slot, or replace just the edited crop.
// Restore the previous choices if a full browser cache rejects a write.
export function selectMember(game,id,slot=null,replacement=undefined) {
  if(replacement===null){
    id=defaults[slot].base;
    replacement=preset(slot,true);
  }
  const save=game.saveData,oldHero=save.selectedCharacter;
  if(!game.playableCatSystem.isUnlocked(save,id))return false;
  const previous=new Map(profiles),changed=[];
  try {
    for(const key of petSlots){
      const current=profiles.get(key);
      if (key===slot && replacement!==undefined) {
        writePet(key,replacement ? {...replacement,base:id}:null);
      } else if(current?.base===id && current.enabled!==(key===slot)){
        writePet(key,{...current,enabled:key===slot});
      } else continue;
      changed.push(key);
    }
    game.playableCatSystem.select(save,id,game.saveSystem);
    return true;
  } catch {
    save.selectedCharacter=oldHero;
    for(const key of changed.reverse()){
      try {writePet(key,previous.get(key));}catch{}
    }
    return false;
  }
}

export function square(size) {
  const c=document.createElement("canvas");
  c.width=c.height=size;
  return c;
}

function average(ctx,x,y,size=14) {
  const data=ctx.getImageData(x-size/2,y-size/2,size,size).data;
  const mean=[0,0,0];
  for (let i=0;i<data.length;i+=4) for (let k=0;k<3;k++) mean[k]+=data[i+k];
  return mean.map(v=>v/(size*size));
}

// Bake the costume and coat once, never during enemy updates or sprite draws.
function shadeCloth(ctx,id,cloak,fur) {
  const img=ctx.getImageData(0,0,1254,1254), data=img.data;
  const dog=id==="odin", type=petTypes[id];
  const dye=cloak.match(/[a-f\d]{2}/gi).map(x=>parseInt(x,16));
  for(let i=0;i<data.length;i+=4) {
    if(!data[i+3])continue;
    const x=i/4%1254,y=Math.floor(i/5016);
    const col=x<418?0:x<(dog?783:836)?1:2;
    const front=type.front[col],side=type.side[col],back=type.back[col];
    const r=data[i],g=data[i+1],b=data[i+2];
    const head = dog && (y<front[1]+10 || (y>423 && y<side[1]+12) || (y>837 && y<back[1]+15));
    const cloth=head ? 0 : dog?Math.min(r-g*1.54,r-b*1.22,b-g*.76+11):Math.min(g-r*.99,g-b*.91);
    if (cloth>1) {
      const alpha=Math.min(1,cloth/11),light=dog?r/183:g/91;
      for(let j=0;j<3;j++)data[i+j]=data[i+j]*(1-alpha)+dye[j]*light*alpha;
      continue;
    }
    const ear = dog
      ? (y<front[1]+21 && Math.abs(x-front[0])<79) ||
        (y>423 && y<side[1]+21 && x>side[0]-86 && x<side[0]+46) ||
        (y>837 && y<back[1]+26 && Math.abs(x-back[0])<78)
      : (y<63 && Math.abs(x-front[0])<70) ||
        (y>418 && y<465 && Math.abs(x-side[0]+46)<32) ||
        (y>830 && y<889 && Math.abs(x-back[0])<60);
    const tail = !dog && ((y>298 && y<365 && x<front[0]-46) ||
      (y>625 && y<727 && x<side[0]-135) ||
      (y>1080 && y<1213 && Math.abs(x-back[0])<55));
    if ((!ear && !tail) || r>g*1.8 || (r>180 && g>b*1.42)) continue;
    const light=(r+g+b)/(dog?170:322);
    for(let j=0;j<3;j++)data[i+j]=data[i+j]*.29+fur[j]*light*.71;
  }
  ctx.putImageData(img,0,0);
}

function portraitTexture(crop) {
  // Bring the small facial markings back after downsampling a phone photo.
  const canvas=square(360), ctx=canvas.getContext("2d");
  const input=crop.getContext("2d").getImageData(0,0,360,360).data;
  const img=ctx.createImageData(360,360);
  for(let i=0;i<input.length;i+=4){
    const mid=i>2896 && i<input.length-2896;
    for(let c=0;c<3;c++){
      const j=i+c, v=input[j];
      const local=mid?(input[j-12]+input[j+12]+input[j-2880]+input[j+2880])/4:v;
      img.data[j]=(v+(v-local)*.62-48)*1.13+48+(c===0?8:c===1?1:-3);
    }
    img.data[i+3]=255;
  }
  ctx.putImageData(img,0,0);
  return canvas;
}

function facePatch(crop, type, side) {
  const patch=square(180),ctx=patch.getContext("2d");
  ctx.translate(90,80);
  const path=new Path2D(side?type.profile:type.face);
  ctx.clip(path);
  if (!side) {
    // A little vertical compression below a dog's eyes keeps its chin
    // and smile above the collar while leaving the eyes at their anchors.
    const factor=type===petTypes.odin ? .82 :1;
    ctx.drawImage(crop,0,0,360,2*type.eyeY,-90,-type.eyeY,180,type.eyeY);
    ctx.drawImage(crop,0,2*type.eyeY,360,360-2*type.eyeY,-90,0,180,(180-type.eyeY)*factor);
  } else {
    // Inverse map a small triangle fan around the visible eye. This keeps
    // the muzzle on the snout and keeps the far eye out of a profile.
    const source=crop.getContext("2d").getImageData(0,0,360,360).data;
    const out=ctx.createImageData(180,180);
    type.edges.forEach(([x1,y1,u1,v1],i)=>{
      const [x2,y2,u2,v2]=type.edges[(i+1)%type.edges.length];
      const d=x1*y2-x2*y1;
      for(let y=Math.min(y1,y2,0);y<=Math.max(y1,y2,0);y++){
        for(let x=Math.min(x1,x2,0);x<=Math.max(x1,x2,0);x++){
          const a=(x*y2-y*x2)/d,b=(y*x1-x*y1)/d;
          if(a<0 || b<0 || a+b>1.001)continue;
          const u=Math.round(2*(90-type.eye+a*(u1+type.eye)+b*(u2+type.eye)));
          const v=Math.round(2*(type.eyeY+a*v1+b*v2));
          const start=(u+v*360)*4;
          out.data.set(source.subarray(start,start+4),((y+80)*180+x+90)*4);
        }
      }
    });
    // putImageData bypasses clipping, so apply the silhouette on a separate surface.
    const projected=square(180);
    projected.getContext("2d").putImageData(out,0,0);
    ctx.drawImage(projected,-90,-80);
  }
  ctx.globalCompositeOperation="source-atop";
  const shade=ctx.createRadialGradient(0,8,14,0,8,62);
  shade.addColorStop(0,"#f8a85209");shade.addColorStop(.65,"#6b392418");shade.addColorStop(1,"#1c0c19ac");
  ctx.fillStyle=shade;ctx.fillRect(-90,-80,180,180);
  // Echo the painted highlights on the armor. A soft edge leaves the original
  // fur outline and hood seam visible instead of a hard border around the face.
  ctx.fillStyle="#ffedbdc7";
  for (const x of side?[0]:[-type.eye,type.eye]) {
    ctx.beginPath();ctx.arc(x-1.5,-1.6,1.3,0,Math.PI*2);ctx.fill();
  }
  ctx.globalCompositeOperation="destination-out";
  for (const width of [16,10,6,3]) {
    ctx.strokeStyle=width===3?"#000":"#0005";
    ctx.lineWidth=width;ctx.stroke(path);
  }
  return patch;
}

export function paintPet(id,crop,cloak) {
  const type=petTypes[id],skin=square(1254),ctx=skin.getContext("2d");
  const sample=crop.getContext("2d",{willReadFrequently:true});
  const fur=average(sample,180,type.eyeY*2-39,40);
  ctx.drawImage(baseSheet(id),0,0);
  shadeCloth(ctx,id,cloak,fur);
  ctx.globalCompositeOperation="source-atop";
  const texture=portraitTexture(crop);
  for(const side of [false,true]){
    const patch=facePatch(texture,type,side);
    for(const [x,y] of side?type.side:type.front)ctx.drawImage(patch,x-90,y-80);
  }
  return skin;
}

export function petPose(skin,id,dir,step) {
  const config=GameConfig.player.spriteSets[id];
  return heroFrame(skin,{...config,frameWidth:260,frameHeight:200},dir,config.directionRows[dir],step).image;
}

async function restorePet(slot) {
  try {
    const raw=localStorage.getItem(storageKey(slot));
    if (!raw || raw.length>250000)return;
    const data=JSON.parse(raw);
    if(data.preset && defaults[slot].cloak){profiles.set(slot,preset(slot,data.enabled===true));return;}
    const {name,photo,cloak,enabled,base=slot}=data;
    if(!petSlots.includes(base))return;
    const id=base;
    if(typeof name!=="string" || !name.trim() || name.length>36 ||
      !/^#[0-9a-f]{6}$/i.test(cloak) || typeof photo!=="string" ||
      !/^data:image\/(webp|jpeg);base64,/.test(photo))return;
    const img=new Image();
    img.src=photo;
    await Promise.all([img.decode(),baseSheet(id).decode()]);
    if (img.width!==360 || img.height!==360 || raw!==localStorage.getItem(storageKey(slot)))return;
    const crop=square(360);
    crop.getContext("2d").drawImage(img,0,0);
    profiles.set(slot,{slot,base:id,name,photo,cloak,enabled:enabled===true,crop,skin:paintPet(id,crop,cloak)});
  } catch {
    // A damaged custom portrait must not block ordinary saves or the original hero.
  }
}
for(const slot of petSlots.slice(0,2))profiles.set(slot,preset(slot));
const paintMinnie=Promise.all([minnieArt.decode(),baseSheet("odin").decode()]).then(()=>{
  const profile=profiles.get("odin");
  if(profile?.preset)profile.skin=minnieSkin();
}).catch(()=>{}); // Retain the base painted coat if the optional portrait is unavailable.
export const petsReady=Promise.all([...petSlots.map(restorePet),paintMinnie]);
