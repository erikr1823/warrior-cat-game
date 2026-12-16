import { LeaderboardConfig, isLeaderboardConfigured } from "../config/LeaderboardConfig.js";

const NAME_MAX_LENGTH = 12;
const DEFAULT_NAME = "Player";
// Supabase requires survival_time > 10. The timer displays whole seconds.
export const MIN_SURVIVAL_TIME = 11;

/**
 * Talks to Supabase via its REST API using fetch (no external SDK / CDN needed),
 * which keeps the game a fully static deploy. Only the public anon key is used.
 */
const LOCAL_PREFIX = "warriorPets.records.v1.";
const compareScores = (a,b) => b.survival_time - a.survival_time || b.kills - a.kills || b.final_level - a.final_level;
const CACHE_TTL_MS = 30000;

export class LeaderboardSystem {
  constructor() {
    this.memory = {};
    this.cachedScores = null;
    this.cacheTime = 0;
  }

  // Keep personal runs separate from public submissions and from the progression save.
  // Only the base hero's name is stored here, even when a Workshop skin is active.
  localScores(nightmare, best) {
    const key = nightmare ? "nightmare" : "normal";
    let rows = this.memory[key] ?? [];
    if (!this.memoryOnly) {
      try {
        const data = JSON.parse(localStorage.getItem(LOCAL_PREFIX + key) || "[]");
        if (Array.isArray(data)) rows = data.filter(row => this.validRow(row)).slice(0,10);
        this.memory[key] = rows;
      } catch (error) { if (!(error instanceof SyntaxError)) this.memoryOnly = true; }
    }
    // Older saves only know seconds, kills and guardians. Don't fabricate a level.
    if (nightmare && best && Number.isSafeInteger(best.seconds) && best.seconds > 0 &&
        Number.isSafeInteger(best.kills) && !rows.some(row => row.survival_time > best.seconds ||
          (row.survival_time === best.seconds && row.kills >= best.kills))) {
      rows = [...rows, {player_name:"Best run", survival_time:best.seconds, kills:best.kills,
        bosses_defeated:best.guardians, final_level:null}];
    }
    return [...rows].sort(compareScores).slice(0,10);
  }

  recordLocal(summary, heroName) {
    const score = this.buildScoreRow(summary, heroName);
    if (!this.validRow(score)) return;
    const key = summary.nightmare ? "nightmare" : "normal";
    const rows = [score, ...this.localScores(summary.nightmare)].sort(compareScores).slice(0,10);
    this.memory[key] = rows;
    try { localStorage.setItem(LOCAL_PREFIX + key, JSON.stringify(rows)); }
    catch { this.memoryOnly = true; }
  }

  validRow(row) {
    return row && typeof row.player_name === "string" &&
      Number.isFinite(row.survival_time) && row.survival_time >= 0 &&
      [row.kills, row.bosses_defeated, row.final_level].every(n => Number.isSafeInteger(n) && n >= 0) &&
      row.final_level >= 1;
  }

  isConfigured() {
    return isLeaderboardConfigured();
  }

  // Returns cached scores immediately (or null) for instant display.
  getCachedScores() {
    return this.cachedScores;
  }

  isCacheFresh() {
    return this.cachedScores !== null && Date.now() - this.cacheTime < CACHE_TTL_MS;
  }

  // Warm the cache in the background; ignores failures.
  prefetch() {
    if (this.isConfigured() && !this.isCacheFresh()) {
      this.getTopScores(10).catch(() => {});
    }
  }

  /** Trim, strip odd characters, clamp length, fall back to "Player". */
  sanitizeName(rawName) {
    if (typeof rawName !== "string") {
      return DEFAULT_NAME;
    }

    const cleaned = rawName
      .replace(/[^\p{L}\p{N} _.\-]/gu, "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, NAME_MAX_LENGTH)
      .trim();

    return cleaned.length > 0 ? cleaned : DEFAULT_NAME;
  }

  /** Returns true only when the run is worth recording. */
  validateScore(score) {
    return Boolean(this.validRow(score) && score.survival_time >= MIN_SURVIVAL_TIME &&
      Number.isSafeInteger(score.coins_earned) && score.coins_earned >= 0);
  }

  buildScoreRow(runSummary, rawName) {
    return {
      player_name: this.sanitizeName(rawName),
      survival_time: Math.max(0, Math.floor(Number(runSummary?.survivalTime) || 0)),
      kills: Math.max(0, Math.floor(Number(runSummary?.killCount) || 0)),
      final_level: Math.max(1, Math.floor(Number(runSummary?.finalLevel) || 1)),
      coins_earned: Math.max(0, Math.floor(Number(runSummary?.coinsEarned) || 0)),
      bosses_defeated: Math.max(0, Math.floor(Number(runSummary?.bossDefeatedCount) || 0)),
    };
  }

  headers() {
    return {
      "Content-Type": "application/json",
      apikey: LeaderboardConfig.supabaseAnonKey,
      Authorization: `Bearer ${LeaderboardConfig.supabaseAnonKey}`,
    };
  }

  endpoint() {
    const base = LeaderboardConfig.supabaseUrl.replace(/\/$/, "");
    return `${base}/rest/v1/${LeaderboardConfig.tableName}`;
  }

  async submitScore(score) {
    if (!this.isConfigured()) {
      return { ok: false, reason: "not_configured" };
    }

    if (!this.validateScore(score)) {
      return { ok: false, reason: "invalid" };
    }

    try {
      const response = await fetch(this.endpoint(), {
        method: "POST",
        signal: AbortSignal.timeout(8000),
        headers: { ...this.headers(), Prefer: "return=minimal" },
        body: JSON.stringify(score),
      });

      if (!response.ok) {
        return { ok: false, reason: "request_failed" };
      }

      this.cacheTime = 0;
      return { ok: true };
    } catch (error) {
      return { ok: false, reason: "network_error" };
    }
  }

  async getTopScores(limit = 10) {
    if (!this.isConfigured()) {
      return { ok: false, reason: "not_configured", scores: [] };
    }

    const select =
      "player_name,survival_time,kills,final_level,coins_earned,bosses_defeated,created_at";
    const url =
      `${this.endpoint()}?select=${select}` +
      `&order=survival_time.desc,kills.desc,final_level.desc,created_at.asc&limit=${limit}`;

    try {
      const response = await fetch(url, { method: "GET", headers: this.headers(), signal: AbortSignal.timeout(5000), cache: "no-store" });

      if (!response.ok) {
        return { ok: false, reason: "request_failed", scores: [] };
      }

      const scores = await response.json();
      if (!Array.isArray(scores)) return {ok:false, reason:"bad_data", scores:[]};
      const list = scores.filter(row => this.validRow(row)).map(row => ({
        ...row, player_name:this.sanitizeName(row.player_name),
      })).sort(compareScores).slice(0,limit);
      if (scores.length && !list.length) return {ok:false, reason:"bad_data", scores:[]};
      this.cachedScores = list;
      this.cacheTime = Date.now();
      return { ok: true, scores: list };
    } catch (error) {
      return { ok: false, reason: "network_error", scores: [] };
    }
  }
}
