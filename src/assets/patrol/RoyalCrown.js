// Shared by the town, project preview and hero sprite. A floating circlet
// leaves both the original ears and Workshop faces visible.
export function drawCrown(ctx,x,y,width) {
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(width/100,width/100);
  ctx.lineJoin="round";
  const metal=ctx.createLinearGradient(0,-33,0,31);
  metal.addColorStop(0,"#fffad4");metal.addColorStop(.37,"#ffe17c");
  metal.addColorStop(.74,"#ca711c");metal.addColorStop(.9,"#ffe488");metal.addColorStop(1,"#984613");
  ctx.strokeStyle="#44162a";ctx.lineWidth=6;ctx.fillStyle=metal;
  ctx.beginPath();ctx.moveTo(-38,25);ctx.lineTo(-49,-18);
  ctx.quadraticCurveTo(-18,16,0,-32);
  ctx.quadraticCurveTo(18,16,49,-18);ctx.lineTo(38,25);
  ctx.quadraticCurveTo(0,35,-38,25);ctx.closePath();ctx.stroke();ctx.fill();
  ctx.beginPath();ctx.moveTo(-38,14);ctx.quadraticCurveTo(0,24,38,14);
  ctx.strokeStyle="#8a391f";ctx.lineWidth=4;ctx.stroke();
  for(const [x,y,r] of [[-48,-18,6],[0,-31,7],[48,-18,6]]) {
    ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.stroke();ctx.fill();
  }
  ctx.translate(0,5);ctx.scale(.75,1.08);ctx.rotate(Math.PI/4);
  ctx.strokeStyle="#fff4b3";ctx.lineWidth=3;ctx.fillStyle="#cd1832";
  ctx.fillRect(-10,-10,20,20);ctx.strokeRect(-10,-10,20,20);
  ctx.fillStyle="#ffb684";ctx.fillRect(-7,-7,6,5);
  ctx.restore();
}
