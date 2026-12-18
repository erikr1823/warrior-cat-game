// Source anchors mark the supporting paw in each painted pose.
const poses = {
  bramblepaw: {
    cuts: [0,418,821,1254],
    x: [[228,625,1027],[257,625,1063],[224,625,1033]],
    foot: [[416,408,416],[811,810,808],[1252,1242,1251]],
  },
  odin: {
    cuts: [0,419,830,1254],
    x: [[249,626,1012],[246,627,1037],[240,622,1012]],
    foot: [[411,403,409],[813,819,806],[1246,1243,1246]],
  },
};
const frames = new WeakMap();

// A preset can be previewed before its painted canvas receives its pixels.
export function invalidateHeroFrames(sheet) {
  frames.delete(sheet);
}

export function heroFrame(sheet, config, facing, row, phase) {
  if (!frames.has(sheet)) frames.set(sheet, new Map());
  const cache = frames.get(sheet);
  const col = [0,1,2,1][phase];
  const key = facing + col + "/" + config.frameHeight;
  if (!cache.has(key)) {
    const pose = poses[config.heroId];
    const image = document.createElement("canvas");
    const sw = image.width = config.frameWidth * 2;
    const sh = image.height = config.frameHeight * 2;
    const ctx = image.getContext("2d");
    if (facing === "left") {
      ctx.translate(sw,0);
      ctx.scale(-1,1);
    }
    const edges = config.heroId === "odin" ? [0,418,783,1254] : [0,418,836,1254];
    const sx = edges[col], sy = pose.cuts[row], width = edges[col+1]-sx;
    const height = pose.cuts[row+1] - sy;
    ctx.imageSmoothingQuality = "high";
    const scale = (sh-4)/412;
    ctx.drawImage(sheet,sx,sy,width,height,
      sw/2 + (sx-pose.x[row][col])*scale, sh-3 + (sy-pose.foot[row][col])*scale,
      width*scale,height*scale);
    const frame={image,sx:0,sy:0,sw,sh};
    if (sheet instanceof HTMLImageElement && (!sheet.complete || !sheet.naturalWidth)) return frame;
    cache.set(key,frame);
  }
  return cache.get(key);
}
