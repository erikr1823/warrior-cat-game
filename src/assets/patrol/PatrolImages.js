// The Den and title load immediately. Share other textures by URL and start
// their requests together on entry to the Den, before a patrol can begin.
const sheets = new Map();
let warming = false;

export function patrolImage(name) {
  const url = new URL(name + ".webp", import.meta.url).href;
  if (sheets.has(url)) return sheets.get(url);

  const img = new Image();
  img.decoding = "async";
  if (["beasts", "fort", "../environment/court"].includes(name)) img.fetchPriority = "high";
  sheets.set(url, img);
  if (warming) img.src = url;
  return img;
}

export function warmPatrolImages() {
  if (warming) return;
  warming = true;
  for (const [url, img] of sheets) img.src = url;
}
