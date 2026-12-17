// The same atlas dimensions on every device keep frame coordinates identical.
export const phoneArt = globalThis.matchMedia?.("(pointer: coarse)")?.matches ?? false;
export function openingArt(url) {
  return phoneArt ? url.replace(/\.webp$/, ".phone.webp") : url;
}

const sheets = new Map();
const opening = ["fort", "village", "beasts", "../environment/court", "../environment/supplies", "../environment/bastion"];
let requested = false;
let streaming = false;

export function patrolImage(name) {
  if (sheets.has(name)) return sheets.get(name);
  const img = new Image();
  img.decoding = "async";
  sheets.set(name, img);
  if (streaming) load(name, img);
  return img;
}

function load(name, img) {
  if (img.src) return;
  const first = opening.includes(name);
  const url = new URL(name + ".webp", import.meta.url).href;
  img.fetchPriority = first ? "high" : ["ground","meadow","arsenal","relics"].includes(name) ? "auto" : "low";
  img.src = first ? openingArt(url) : url;
}

export function ready(img) {
  return img.complete && img.naturalWidth > 0;
}

// Don't let late biomes compete with the collision geometry on a cold connection.
function streamRest() {
  if (!requested || streaming || !opening.every(name => ready(patrolImage(name)))) return;
  streaming = true;
  for (const [name, img] of sheets) load(name, img);
}

export function prepareCourtyard() {
  return opening.map(name => {
    const img = patrolImage(name);
    if (!img.src) {
      img.addEventListener("load", streamRest, { once:true });
      load(name, img);
    }
    return img;
  });
}

export function warmPatrolImages() {
  requested = true;
  const primary = prepareCourtyard();
  streamRest();
  return primary;
}
