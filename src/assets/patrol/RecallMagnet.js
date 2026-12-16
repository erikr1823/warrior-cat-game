// One high-resolution enamel emblem for the drop, market and reward cards.
// Only the little bits of light orbit. The upright silhouette stays readable.
let enamel;
function magnetArt() {
  if(enamel)return enamel;
  enamel=document.createElement("canvas");
  enamel.width=enamel.height=384;
  const c=enamel.getContext("2d");
  c.translate(192,192);
  c.scale(3,3);
  const halo=c.createRadialGradient(0,0,0,0,0,64);
  halo.addColorStop(0,"#dafbfffa");
  halo.addColorStop(.46,"#228dffb0");
  halo.addColorStop(.72,"#1564ff46");
  halo.addColorStop(1,"#0b4cff00");
  c.fillStyle=halo;c.fillRect(-64,-64,128,128);
  c.rotate(-.28);
  const metal=(x,y,x2,y2,colors)=>{
    const g=c.createLinearGradient(x,y,x2,y2);
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));
    return g;
  };
  const gold=metal(-35,0,36,5,["#83421e","#ffca58","#fff9bf","#b2611e","#ffe57e","#b35924"]);
  const arch=(r,width,color,offset=0)=>{
    c.beginPath();c.moveTo(-r,-25+offset);c.lineTo(-r,4+offset);
    c.arc(0,4+offset,r,Math.PI,0,true);
    c.lineTo(r,-25+offset);c.strokeStyle=color;c.lineWidth=width;c.stroke();
  };
  arch(24,26,"#150d24",3);
  arch(24,24,"#271321");
  arch(24,21,gold);
  arch(24,16,"#6c1423");
  arch(24,13,metal(0,-22,0,32,["#fd8356","#ee3225","#b91429","#700c2c"]));
  arch(29,2,"#ff9660");
  arch(19,1.4,"#fd6058");
  const tip=metal(-12,0,12,0,["#408cba","#fffdf7","#a0faff","#2c94e9"]);
  for(const side of [-1,1]){
    c.save();c.translate(side*24,-25);
    c.fillStyle="#140e21";c.fillRect(-13,-11,26,23);
    c.fillStyle=tip;c.fillRect(-11,-9,22,15);
    c.fillStyle="#efffff";c.fillRect(-11,-9,22,3);
    c.fillStyle=gold;c.fillRect(-12,6,24,4);
    c.restore();
  }
  c.fillStyle="#441a24";c.strokeStyle=gold;c.lineWidth=3;
  c.beginPath();c.moveTo(0,16);c.lineTo(12,28);c.lineTo(0,40);c.lineTo(-12,28);c.closePath();c.fill();c.stroke();
  c.fillStyle="#bcffff";c.fillRect(-3.2,24.8,6.4,6.4);
  c.beginPath();c.moveTo(-16,-32);c.lineTo(-3,-42);c.lineTo(-5,-32);
  c.lineTo(12,-40);c.lineTo(5,-29);c.lineTo(16,-31);c.lineTo(-3,-20);
  c.lineTo(0,-32);c.lineTo(-14,-24);c.closePath();
  c.fillStyle="#ddffff";c.shadowColor="#29eaff";c.shadowBlur=12;c.fill();
  return enamel;
}

export function drawMagnet(ctx,x,y,size,phase) {
  ctx.save();
  ctx.translate(x,y);ctx.scale(size/128,size/128);
  ctx.imageSmoothingEnabled=true;
  ctx.drawImage(magnetArt(),-64,-64,128,128);
  for(let i=0;i<6;i++) {
    const p=(phase*.23+i/6)%1;
    const a=phase*.47+i*2.4;
    const r=62-27*p;
    const px=r*Math.cos(a),py=r*Math.sin(a);
    ctx.globalAlpha=Math.sin(Math.PI*p);
    ctx.fillStyle=i%2?"#f2ffff":"#74e9ff";
    ctx.fillRect(px-1,py-5,2,10);ctx.fillRect(px-4,py-1,8,2);
  }
  ctx.restore();
}

export function drawMagnetCard(ctx,x,y,w,h) {
  const mid=x+w*.5, top=y+h*.45;
  const glow=ctx.createRadialGradient(mid,top,1,mid,top,w*.54);
  glow.addColorStop(0,"#18579a");glow.addColorStop(1,"#0c0b23");
  ctx.save();
  ctx.fillStyle=glow;ctx.fillRect(x,y,w,h);
  ctx.translate(mid,top);
  for(let j=0;j<24;j++){
    ctx.rotate(Math.PI/12);
    ctx.strokeStyle=j%2?"#70ceff66":"#62aefa44";
    ctx.lineWidth=2;
    ctx.beginPath();ctx.moveTo(h*.32,0);ctx.quadraticCurveTo(w*.31,0,w*.5,w*.18);ctx.stroke();
  }
  drawMagnet(ctx,0,0,h*1.2,1.8);
  ctx.restore();
}
