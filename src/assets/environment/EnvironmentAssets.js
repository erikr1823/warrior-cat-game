import { stamp } from "../patrol/PatrolArt.js";
import { visibleCourtyard } from "./courtyard/CourtyardLayout.js";
import { registerCourtyardProps } from "./courtyard/CourtyardPropPainters.js";

/**
 * Environment sprites can be authored PNGs or procedural canvases.
 * A PNG at `src` replaces the procedural paint the moment it loads.
 * See ASSET_GUIDE.md in this folder.
 */

// The local server lists installed PNGs. Static hosts use the bundled list.
// A null list keeps the original behavior of trying every optional image.
const courtyardRoot = new URL("./courtyard/", import.meta.url);
const overrides = fetch(new URL("overrides.json", courtyardRoot))
  .then(response => response.json())
  .then(files => Array.isArray(files) ? new Set(files.map(file => new URL(file, courtyardRoot).href)) : null)
  .catch(() => null);
const assets = new Map();
const fort = new Image(), village = new Image();
fort.src = new URL("../patrol/fort.webp",import.meta.url).href;
village.src = new URL("../patrol/village.webp",import.meta.url).href;
const supplies = new Image();
supplies.src = new URL("./supplies.png", import.meta.url).href;
const atlas = new Image();
atlas.src = new URL("./court.png", import.meta.url).href;
// Source rectangles and projected world sizes. Anchors remain at ground level.
export const paintedProps = {
  "fallen-pillar": [1025, 620, 510, 312, 186, 85, supplies],
  "broken-pillar": [136, 6, 245, 500, 122, 247, supplies],
  "supply-wagon": [534, 95, 428, 370, 233, 198, supplies],
  "wooden-barricade": [1025, 145, 510, 300, 195, 116, supplies],
  "hedge-bush": [15, 594, 467, 365, 120, 94, supplies],
  "supply-crate": [528, 615, 450, 340, 126, 96, supplies],
  "supply-barrel": [528, 615, 450, 340, 126, 96, supplies],
  "overgrown-stairs": [640, 695, 599, 475, 310, 220, fort],
  "ruined-gate": [12, 22, 607, 532, 500, 420, fort],
  "courtyard-tree": [526, 0, 570, 476, 447, 447],
  "warrior-statue": [1130, 0, 315, 483, 180, 290],
  "broken-wall": [639, 194, 601, 292, 400, 190, fort],
  "stone-fountain": [639, 636, 599, 589, 224, 202, village],
  "wall-tower": [166, 621, 302, 621, 218, 444, fort],
  guardhouse: [18, 0, 594, 618, 435, 440, village],
  smithy: [638, 18, 604, 601, 405, 400, village],
  market: [15, 686, 593, 539, 260, 238, village],
  "clan-banner": [1100, 486, 350, 538, 160, 278],
};

export function defineEnvironmentAsset(definition) {
  const asset = {
    ...definition,
    frames: [],
    image: null,
    ready: false,
  };
  assets.set(definition.id, asset);
  ensureAsset(asset);
  return asset;
}

function blankCanvas(width, height) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  return { canvas, ctx };
}

function ensureAsset(asset) {
  if (asset.ready || typeof document === "undefined") {
    return;
  }

  const frameCount = asset.frameCount ?? 1;

  for (let frame = 0; frame < frameCount; frame += 1) {
    const { canvas, ctx } = blankCanvas(asset.width, asset.height);
    asset.paint(ctx, frame, asset);
    asset.frames.push(canvas);
  }

  asset.ready = true;

  if (!asset.src || typeof Image === "undefined") {
    return;
  }

  const image = new Image();
  image.onload = () => {
    asset.image = image;
  };
  image.onerror = () => {
    asset.image = null;
  };
  overrides.then(files => {
    const url = new URL(asset.src, document.baseURI);
    if (!files || !url.href.startsWith(courtyardRoot.href) || files.has(url.href)) image.src = url.href;
  });
}

export function getEnvironmentAsset(id) {
  const asset = assets.get(id);

  if (!asset) {
    return null;
  }

  ensureAsset(asset);
  return asset;
}

function frameCanvas(asset) {
  if (asset.image?.complete && asset.image.naturalWidth > 0) {
    return null;
  }

  const count = asset.frames.length || 1;
  const index = asset.frameCount > 1
    ? Math.floor(performance.now() / (1000 / (asset.fps ?? 8))) % count
    : 0;
  return asset.frames[index] ?? asset.frames[0];
}

export function drawEnvironmentAsset(ctx, id, screenX, screenY, zoom = 1, options = {}) {
  const asset = getEnvironmentAsset(id);

  if (!asset?.ready) {
    return;
  }

  const scale = (options.scale ?? 1) * (asset.scale ?? 1) * zoom;
  const flip = options.flip ? -1 : 1;
  const frame = frameCanvas(asset);
  const sourceWidth = frame ? frame.width : asset.frameWidth ?? asset.width;
  const sourceHeight = frame ? frame.height : asset.frameHeight ?? asset.height;
  const anchorX = (asset.anchorX ?? sourceWidth / 2) * scale;
  const anchorY = (asset.anchorY ?? sourceHeight) * scale;

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.globalAlpha = options.alpha ?? 1;

  const painted = paintedProps[id];
  if (painted && !asset.image) {
    const w = painted[4]*scale, h = painted[5]*scale;
    ctx.save();
    ctx.translate(screenX-w*0.08,screenY-h*0.045);
    ctx.scale(w*0.74,Math.max(16,h*0.23));
    const shadow=ctx.createRadialGradient(0,0,0,0,0,1);
    shadow.addColorStop(0,"#0a0615c4");
    shadow.addColorStop(0.46,"#130a2798");
    shadow.addColorStop(1,"#100b2100");
    ctx.fillStyle=shadow;ctx.fillRect(-1,-1,2,2);
    ctx.restore();
  } else if (asset.shadow) {
    ctx.fillStyle = "rgba(8, 12, 20, 0.42)";
    ctx.beginPath();
    ctx.ellipse(
      screenX + asset.shadow.ox * scale,
      screenY + asset.shadow.oy * scale,
      asset.shadow.rx * scale,
      asset.shadow.ry * scale,
      0,
      0,
      Math.PI * 2,
    );
    ctx.fill();
    ctx.fillStyle = "rgba(6, 8, 14, 0.32)";
    ctx.beginPath();
    ctx.ellipse(
      screenX + asset.shadow.ox * 0.35 * scale,
      screenY + 3 * scale,
      asset.shadow.rx * 0.62 * scale,
      asset.shadow.ry * 0.75 * scale,
      0,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }

  ctx.translate(screenX, screenY);

  if (asset.sway) {
    ctx.rotate(Math.sin(performance.now() * 0.0015 + screenX * 0.02) * asset.sway);
  }

  ctx.scale(flip, 1);

  const rect = paintedProps[id];
  const sheet = rect?.[6] ?? atlas;
  if (!asset.image && rect && sheet.naturalWidth) {
    const [x, y, w, h, width, height] = rect;
    ctx.imageSmoothingEnabled = true;
    // The forest canopy has transparent gaps between leaves at every scale.
    const canopy = id === "courtyard-tree" && stamp("wood",0,400,-76);
    if (canopy) {
      ctx.drawImage(canopy,-width*scale/2,(12-height)*scale,width*scale,height*scale);
    } else {
      ctx.drawImage(sheet,x,y,w,h,-width*scale/2,(12-height)*scale,width*scale,height*scale);
    }
  } else if (frame) {
    ctx.drawImage(frame, -anchorX, -anchorY, sourceWidth * scale, sourceHeight * scale);
  } else if (asset.image) {
    const columns = asset.sheetColumns ?? asset.frameCount ?? 1;
    const frameIndex = asset.frameCount > 1
      ? Math.floor(performance.now() / (1000 / (asset.fps ?? 8))) % asset.frameCount
      : 0;
    const sx = (frameIndex % columns) * sourceWidth;
    const sy = Math.floor(frameIndex / columns) * sourceHeight;
    ctx.drawImage(
      asset.image,
      sx,
      sy,
      sourceWidth,
      sourceHeight,
      -anchorX,
      -anchorY,
      sourceWidth * scale,
      sourceHeight * scale,
    );
  }

  ctx.restore();
}

const lightScratch = [];

export function collectCourtyardLights(camera) {
  lightScratch.length = 0;

  for (const place of visibleCourtyard(camera)) {
    const asset = assets.get(place.asset);

    if (!asset?.lights) {
      continue;
    }

    const flip = place.flip ? -1 : 1;

    for (const light of asset.lights) {
      lightScratch.push({
        x: place.x + light.x * flip,
        y: place.y + light.y,
        radius: light.radius ?? 120,
        groundX: place.x + (light.groundX ?? 0) * flip,
        groundY: place.y + (light.groundY ?? 0),
        groundRadius: light.groundRadius ?? 240,
      });
    }
  }

  return lightScratch;
}

registerCourtyardProps(defineEnvironmentAsset);

for (const id of ["wall-tower","guardhouse","smithy","market"]) {
  const [,,,,width,height] = paintedProps[id];
  const lights = id === "smithy" ? [{x:-60,y:-116,radius:125,groundRadius:214}] :
    id === "guardhouse" ? [{x:20,y:-100,radius:70,groundRadius:154}] : [];
  assets.set(id, { id,width,height,ready:true,frames:[],lights,
    shadow:{ox:5,oy:-6,rx:width*0.48,ry:height*0.068} });
}
