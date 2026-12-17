// Resident art is loaded only when the square or Den has a rescued cat to show.
const cells = {
  reedwhisker: [0,0,188], nightshade: [320,0,182],
  swiftcloud: [0,320,200], mistleaf: [320,320,176],
};
let illustration;
export function residentArt(id) {
  if (!Object.hasOwn(cells,id)) return false;
  return residentsSheet().complete && illustration.naturalWidth>0;
}

export function residentsSheet() {
  if (!illustration) {
    illustration = new Image();
    illustration.src = new URL("./residents.webp",import.meta.url).href;
  }
  return illustration;
}

export function drawResident(ctx,id,x,y,height,faceLeft=false) {
  const [sx,sy,anchor]=cells[id];
  const size=height/320;
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(faceLeft ? -size : size,size);
  ctx.drawImage(illustration,sx,sy,320,320,-anchor,-320,320,320);
  ctx.restore();
}

export function drawResidentPortrait(ctx,id,box,small) {
  const {x,y,width:w,height:h}=box;
  ctx.save();
  ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();
  if (small)ctx.fillStyle="#25182a";
  if (small)ctx.fillRect(x,y,w,h);
  const size=small?h*2.01:Math.min(h*.89,w*1.09);
  drawResident(ctx,id,x+w/2,small?y+size+h*.03:y+h*.53+size*.5,size);
  ctx.restore();
}
