// Links contain a whole-second target, never a score submission or save data.
export function readChallenge(search) {
  const params = new URLSearchParams(search);
  if (params.get("mode") !== "nightmare") return null;
  const raw = params.get("beat");
  return { target: /^\d{1,6}$/.test(raw ?? "") ? Number(raw) : null };
}

export async function copyChallenge(summary) {
  if (!summary.nightmare || summary.copying) return;
  const url = new URL(location.pathname, location.origin);
  url.searchParams.set("mode", "nightmare");
  url.searchParams.set("beat", String(Math.floor(summary.survivalTime)));
  summary.copying = true;
  try {
    await navigator.clipboard.writeText(url.href);
    summary.copiedUntil = performance.now() + 2700;
  } catch {
    // Private windows and embedded browsers can deny clipboard access.
    window.prompt("Copy this Nightmare challenge link", url.href);
  } finally {
    summary.copying = false;
  }
}
