import { ground, stamp } from "./PatrolArt.js";
import { GameConfig } from "../../config/GameConfig.js";
import { mulberry32 } from "../WorldTiles.js";

const tau=Math.PI*2;
const radius=GameConfig.subBiomes.arenaRadius;

// Cache only the clearing. Leaves and fireflies stay in world coordinates.
function clearing(){
  const trees=[0,1,3,4,6,7].map(n=>stamp("wood",n,336));
  if(!ground.complete||!ground.naturalWidth||!trees.every(Boolean))return null;
  const tile=document.createElement("canvas");
  tile.width=1640;tile.height=1160;
  const ctx=tile.getContext("2d"),random=mulberry32(714);
  ctx.translate(820,580);ctx.scale(.5,.5);
  for(const i of [-1,1])for(const j of [-1,1]){
    ctx.save();ctx.scale(i,j);ctx.drawImage(ground,4,4,619,619,0,0,1640,1160);ctx.restore();
  }
  const light=ctx.createRadialGradient(0,0,30,0,0,1300);
  light.addColorStop(0,"#74e6ae40");light.addColorStop(.35,"#18394b4d");light.addColorStop(1,"#101332e6");
  ctx.fillStyle=light;ctx.fillRect(-1640,-1160,3280,2320);
  ctx.strokeStyle="#b2ffb880";ctx.lineWidth=3;
  ctx.beginPath();ctx.arc(0,0,radius,0,tau);ctx.stroke();
  const props=[];
  for(let i=0;i<76;i++){
    const a=i*2.4,d=radius+50+random()*560;
    const size=i%3?132+random()*136:345+random()*210;
    const y=Math.sin(a)*d;
    props.push({x:Math.cos(a)*d*1.32,y:y+(y>0?size*.8:0),size,index:i%3?2+i%4:i%2});
  }
  for(let i=0;i<42;i++){
    const a=i*tau/42,d=radius+random()*60;
    props.push({x:Math.cos(a)*d,y:Math.sin(a)*d+65,size:70+random()*88,index:i%3?2:3});
  }
  for(const {x,y,size,index} of props.sort((a,b)=>a.y-b.y)){
    ctx.fillStyle="#04131d80";
    ctx.beginPath();ctx.ellipse(x,y-10,size*.36,size*.078,0,0,tau);ctx.fill();
    ctx.drawImage(trees[index],x-size/2,y-size*.96,size,size);
  }
  return tile;
}

export function drawGrove(ctx,camera,landscape){
  const {x,y}=GameConfig.subBiomes.arenaOrigin;
  landscape.clearing??=clearing();
  ctx.save();ctx.fillStyle="#122839";ctx.fillRect(0,0,camera.width,camera.height);
  ctx.scale(camera.zoom,camera.zoom);ctx.translate(x-camera.position.x,y-camera.position.y);
  ctx.imageSmoothingEnabled=true;
  if(landscape.clearing)ctx.drawImage(landscape.clearing,-1640,-1160,3280,2320);
  const now=performance.now()*.001;
  for(let i=0;i<42;i++){
    const a=i*2.4+now*.035,d=285+(i*257)%630;
    ctx.globalAlpha=.6+.4*Math.sin(now*2+i);
    ctx.fillStyle=i%2?"#ffea91":"#baffdc";ctx.beginPath();
    ctx.arc(Math.cos(a)*d,Math.sin(a)*d+Math.sin(now+i)*29,2+i%4,0,tau);ctx.fill();
  }
  ctx.restore();
  return true;
}

export function drawHerb(ctx,point,phase){
  ctx.save();ctx.translate(point.x,point.y);
  ctx.fillStyle="#76ffbf35";
  ctx.beginPath();ctx.arc(0,0,45+Math.sin(phase)*5,0,tau);ctx.fill();
  ctx.fillStyle="#092728bc";ctx.strokeStyle="#9affe6";ctx.lineWidth=2.5;
  ctx.beginPath();ctx.ellipse(0,7,33,19,0,0,tau);ctx.fill();ctx.stroke();
  ctx.translate(0,Math.sin(phase)*4);
  for(let i=-1;i<=1;i++){
    ctx.save();ctx.rotate(i*.89);
    ctx.fillStyle=i?"#58e692":"#d3ff86";ctx.strokeStyle="#143826";ctx.lineWidth=4;
    ctx.beginPath();ctx.moveTo(0,9);ctx.quadraticCurveTo(-24,-10,0,-36);
    ctx.quadraticCurveTo(24,-10,0,9);ctx.fill();ctx.stroke();
    ctx.strokeStyle="#eeffd9";ctx.lineWidth=3;
    ctx.beginPath();ctx.moveTo(0,4);ctx.lineTo(0,-23);ctx.stroke();
    ctx.restore();
  }
  ctx.fillStyle="#fff9ab";ctx.fillRect(-3,-58,6,22);ctx.fillRect(-11,-50,22,6);
  ctx.restore();
}
