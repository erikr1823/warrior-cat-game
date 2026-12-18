import { curses } from "./TrialBook.js";
import { frame,rect,text } from "./DenHall.js";

const gold="#ffd782",ink="#190d24",cream="#fff4cd";
const art=new Map();
const crests={
  ash:"M0 50Q-61 30 -39 -22Q-39 1 -21 2Q-28 -22 1 -58Q-6 -35 21 -15Q34 -3 33 12Q44 4 41 -18Q65 33 0 50M-1 39Q26 28 0 -5Q4 11 -8 14Q-18 31 -1 39Z",
  moon:"M26 -41A48 48 0 1 0 49 10A37 37 0 1 1 26 -41M22 -32L27 -18L41 -13L27 -8L22 7L17 -8L3 -13L17 -18Z",
  thorn:"M0 -52Q34 -50 20 -20Q50 -34 52 0Q50 34 20 20Q34 50 0 52Q-34 50 -20 20Q-50 34 -52 0Q-50 -34 -20 -20Q-34 -50 0 -52M0 -25L-21 0L0 25L21 0Z"
};

// Paint cloth and embroidery once. Flutters only transform a small canvas.
function standard(o){
  if(art.has(o.id))return art.get(o.id);
  const img=document.createElement("canvas");img.width=248;img.height=327;
  const c=img.getContext("2d");c.translate(124,0);
  const silk=c.createLinearGradient(-94,0,94,0);
  for(const [k,color] of [[0,ink],[.21,o.cloth],[.35,ink],[.58,o.cloth],[.85,o.cloth],[1,ink]])silk.addColorStop(k,color);
  const cloth=new Path2D("M-92 16H92V247L68 230L0 309L-68 230L-92 247Z");
  c.fillStyle=silk;c.fill(cloth);
  c.strokeStyle="#3a1514";c.lineWidth=11;c.stroke(cloth);
  c.strokeStyle=gold;c.lineWidth=4;c.stroke(cloth);
  c.strokeStyle=o.color;c.lineWidth=2;
  c.stroke(new Path2D("M-80 26V221L-66 213L0 289L66 213L80 221V26M-67 215V36M67 215V36"));
  const metal=c.createLinearGradient(0,4,0,28);
  metal.addColorStop(0,"#713820");metal.addColorStop(.35,cream);metal.addColorStop(1,"#823c19");
  c.fillStyle=metal;c.fillRect(-116,5,232,22);
  for(const x of [-109,109]){
    c.beginPath();c.arc(x,16,13,0,7);c.fill();
    c.fillStyle=cream;c.fillRect(x-4,12,8,8);c.fillStyle=metal;
  }
  c.translate(0,143);
  for(const y of [-80,83,116]){
    c.save();c.translate(0,y);c.rotate(.7854);c.fillStyle=gold;c.fillRect(-8,-8,16,16);c.restore();
  }
  c.beginPath();c.arc(0,0,60,0,7);c.fillStyle="#0e071cc2";c.fill();c.lineWidth=3;c.strokeStyle=gold;c.stroke();
  const glyph=new Path2D(crests[o.id]);
  const gleam=c.createLinearGradient(0,-40,0,49);
  gleam.addColorStop(0,cream);gleam.addColorStop(.55,o.color);gleam.addColorStop(1,"#df9051");
  c.fillStyle=gleam;c.fill(glyph,"evenodd");
  c.strokeStyle=cream;c.lineWidth=1.55;c.stroke(glyph);
  art.set(o.id,img);return img;
}
export function banner(c,o,x,y,w,t=0){
  if(!o)return;
  c.save();c.translate(x,y);c.rotate(.028*Math.sin(t*1.8+x));
  c.drawImage(standard(o),-w/2,0,w,w*1.32);c.restore();
}
export function flyColors(c,book,t){
  const o=curses.find(v=>v.id===book?.wear);
  if(o)for(const side of [-1,1])banner(c,o,960+side*109,255,112,t);
}
const hooks=curses.map((o,i)=>rect(142+i*254,325,231,249));
export function chooseBanner(g){
  const b=g.saveData.trials;
  if(!b?.banners.length)return;
  for(const [i,r] of hooks.entries()){
    if(!g.input.consumeUiClick(r))continue;
    const id=curses[i].id;
    if(!b.banners.includes(id))return;
    b.wear=b.wear===id?null:id;g.saveSystem.save(g.saveData);
    g.feedback.audio.play("sanctuaryBell");return;
  }
}
export function colorsAtHome(c,book,t){
  if(!book?.banners.length)return;
  for(const [i,r] of hooks.entries()){
    const o=curses[i],x=r.x+115;
    const lit=book.wear===o.id,got=book.banners.includes(o.id);
    frame(c,r,"#10091abf",lit?gold:"#674441",15);
    c.save();if(!got)c.globalAlpha=.37;
    banner(c,o,x,331,134,t);c.restore();
    text(c,!got?"Locked":lit?"✓  Flying":o.prize,x,537,30,lit?gold:"#fff1cc","center",true,220);
  }
}
