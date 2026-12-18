const tau=2*Math.PI,still=matchMedia("(prefers-reduced-motion: reduce)").matches;
const layers=new Map();
function shard(c,x,y,s){
  c.beginPath();c.moveTo(x,y-s);c.lineTo(x+s*.42,y);c.lineTo(x,y+s);
  c.lineTo(x-s*.42,y);c.closePath();c.fill();
}
function frost(c,x,y,r){
  c.save();c.translate(x,y);c.scale(r/60,r/60);
  c.strokeStyle="#deffffdb";c.lineWidth=3;
  for(let j=0;j<6;j++){
    c.rotate(Math.PI/3);
    c.beginPath();c.moveTo(0,0);c.lineTo(0,-55);
    c.moveTo(-13,-46);c.lineTo(0,-32);c.lineTo(13,-46);c.stroke();
    c.fillStyle="#fbffff";shard(c,0,-58,7);
  }
  c.restore();
}
function layer(a){
  if(layers.has(a.kind))return layers.get(a.kind);
  const image=document.createElement("canvas");image.width=image.height=384;
  const c=image.getContext("2d");c.translate(192,192);
  const glow=c.createRadialGradient(0,0,10,0,0,190);
  glow.addColorStop(0,a.kind==="ember"?"#4a170999":"#17103186");
  glow.addColorStop(.56,a.color+"62");glow.addColorStop(.78,a.color+"98");glow.addColorStop(1,a.color+"00");
  c.fillStyle=glow;c.fillRect(-192,-192,384,384);
  if(a.kind==="ice"){
    c.save();c.beginPath();c.arc(0,0,146,0,tau);c.clip();
    for(let j=0;j<17;j++){
      const x=77*Math.cos(j*8),y=84*Math.sin(j*5);
      c.fillStyle=["#2254a687","#4abbe58d","#beffff73"][j%3];
      c.strokeStyle="#c4ffffa6";c.lineWidth=2;
      c.beginPath();c.moveTo(x,y);c.lineTo(x+128,y-110);c.lineTo(x-71,y+111);c.closePath();c.fill();c.stroke();
    }
    c.restore();frost(c,0,0,83);
  }
  if(a.kind!=="steam"){
    c.strokeStyle=a.color;c.lineWidth=4;c.beginPath();c.arc(0,0,141,0,tau);c.stroke();
    c.setLineDash([7,10]);c.strokeStyle="#fff7cabb";c.beginPath();c.arc(0,0,150,0,tau);c.stroke();
  }
  layers.set(a.kind,image);
  return image;
}
export function drawGroundMagic(c,g,areas){
  const t=still?0:g.survivalTime,cam=g.camera;
  c.save();c.scale(cam.zoom,cam.zoom);c.translate(-cam.position.x,-cam.position.y);
  for(const a of areas){
    if(a.x<cam.position.x-320||a.x>cam.position.x+cam.viewWidth+320||
       a.y<cam.position.y-210||a.y>cam.position.y+cam.viewHeight+210)continue;
    c.save();c.translate(a.x,a.y);c.globalAlpha=Math.min(1,a.left*2);
    c.drawImage(layer(a),-a.rx*1.31,-a.ry*1.31,a.rx*2.62,a.ry*2.62);
    c.strokeStyle="#fff4cf";c.lineWidth=4;c.beginPath();
    c.ellipse(0,0,a.rx,a.ry,0,-Math.PI/2,tau*a.left/a.life-Math.PI/2);c.stroke();
    for(let j=0;j<14;j++){
      const angle=j*2.4+t*.42,f=still?.53:(t*1.23+.618*j)%1;
      const x=Math.cos(angle)*a.rx*(j%2?.91:.63),y=Math.sin(angle)*a.ry*(j%2?.91:.63);
      if(a.kind==="ember"){
        const h=15+42*Math.sin(f*Math.PI);
        c.fillStyle="#fd4d1ad9";c.beginPath();c.moveTo(x-11,y);
        c.quadraticCurveTo(x-17,y-14,x+7,y-h);c.quadraticCurveTo(x+24,y-6,x,y+5);c.fill();
        c.fillStyle="#ffdb6d";shard(c,x+2,y-h*.22,h*.27);shard(c,x-6,y-h-8,3);
      }else if(a.kind==="storm"){
        c.lineWidth=3;c.strokeStyle=j%3?"#c0fdff":"#567fff";c.beginPath();c.moveTo(x,y);
        c.lineTo(x*.49+15*Math.sin(j+t*18),y*.73);c.lineTo(x*.65,y*.36);c.lineTo(0,0);c.stroke();
      }else if(a.kind==="steam"){
        c.fillStyle="#fff5df75";c.beginPath();c.arc(x,y-f*79,10+22*Math.sin(f*3.14),0,tau);c.fill();
      }else{
        c.fillStyle=a.kind==="ice"?"#efffff":"#eec7ff";shard(c,x,y-13*f,4+9*Math.sin(f*3.14));
        if(a.kind==="shade"){
          c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(-y*.4,x*.5,0,0);c.strokeStyle="#bd73ffb0";c.lineWidth=3;c.stroke();
        }
      }
    }
    c.restore();
  }
  c.restore();
}
export function frozenSpan(c,x,t){
  c.save();c.translate(x,0);
  const glaze=c.createLinearGradient(0,-86,0,96);
  glaze.addColorStop(0,"#c2fcffc9");glaze.addColorStop(.36,"#57cef155");
  glaze.addColorStop(.82,"#467edaaa");glaze.addColorStop(1,"#88ecffe6");
  c.fillStyle=glaze;c.strokeStyle="#bcffff";c.lineWidth=3;
  c.beginPath();c.moveTo(-67,-78);c.lineTo(-35,-92);c.lineTo(21,-75);
  c.lineTo(67,-78);c.lineTo(67,82);c.lineTo(30,98);c.lineTo(5,85);
  c.lineTo(-34,93);c.lineTo(-67,82);c.closePath();c.fill();c.stroke();
  for(let j=0;j<6;j++){
    const p=-63+j*21;
    c.fillStyle=j%2?"#48c6eb60":"#afffff54";
    c.beginPath();c.moveTo(p,-78);c.lineTo(64-j*16,81);c.lineTo(p+21,85);c.fill();
    const h=28+19*Math.sin(j*9.7+x*.017);
    c.fillStyle="#68b7f2";c.beginPath();c.moveTo(p,81);c.lineTo(p+11,103+h);
    c.lineTo(p+24,84);c.fill();c.fillStyle="#cefcff";c.lineTo(p+14,81);c.fill();
  }
  frost(c,0,0,46);
  c.fillStyle="#ffffff";
  for(let j=0;j<4;j++)shard(c,j*34-53,j%2?77:-80,11+6*Math.sin(j*3+(still?0:t*4)));
  c.restore();
}
