import { Game } from "./core/Game.js";
import { getSpriteCache } from "./assets/ProceduralSprites.js";
import { GameIdentity } from "./config/GameIdentity.js";

const canvas = document.querySelector("#game-canvas");
const shell = document.querySelector("#game-shell");

function showLoadError(error) {
  console.error(error);

  if (!shell) {
    return;
  }

  shell.innerHTML = `
    <div style="max-width:720px;padding:32px;text-align:center;font-family:monospace;">
      <h1 style="color:#ffe09a;margin:0 0 16px;">${GameIdentity.title} failed to load</h1>
      <p style="color:#d9e8e2;line-height:1.6;">
        This game uses ES modules and must be opened through a local web server,
        not by double-clicking <code>index.html</code>.
      </p>
      <p style="color:#9eb0aa;line-height:1.6;">
        In the game folder, run:<br />
        <code style="color:#fff4dc;">npm start</code><br />
        then open <code style="color:#fff4dc;">http://localhost:8765</code>
      </p>
      <pre style="margin-top:20px;padding:16px;background:rgba(0,0,0,0.35);color:#ff9a9a;text-align:left;overflow:auto;">${error?.stack ?? error?.message ?? error}</pre>
    </div>
  `;
}

function boot() {
  try {
    getSpriteCache();
    const game = new Game(canvas);
    game.start();
    function readInvite(){
      const invite=location.hash.match(/^#duo=([A-Z2-9]{12})$/);
      if(!invite||location.protocol!=="https:"||game.coop||game.pendingPatrol||!["menu","warriorsDen"].includes(game.state))return;
      history.replaceState(null,"",location.pathname+location.search);
      import("./systems/Coop.js").then(({openRoom})=>openRoom(game,invite[1]));
    }
    window.addEventListener("hashchange",readInvite);
    readInvite();
    requestAnimationFrame(() => document.getElementById("boot-status")?.remove());
    game.initialize().catch((error) => {
      console.warn("Background asset load failed.", error);
    });
  } catch (error) {
    showLoadError(error);
  }
}

function playOpening() {
  if (location.hash.startsWith("#duo=") || matchMedia("(prefers-reduced-motion: reduce)").matches) {
    boot();
    return;
  }
  const intro = document.createElement("div");
  intro.id = "opening-film";
  intro.innerHTML = `
    <video muted playsinline aria-label="Warrior Pets opening cinematic"></video>
    <div><button type="button">Sound on</button><button type="button">Skip intro</button></div>`;
  shell.append(intro);
  const video = intro.querySelector("video");
  const [sound, skip] = intro.querySelectorAll("button");
  const timeout = setTimeout(finish, 22000);
  function finish() {
    if (!intro.isConnected) return;
    clearTimeout(timeout);
    window.removeEventListener("keydown", onKey);
    window.removeEventListener("hashchange", finish);
    intro.remove();
    video.pause();
    video.removeAttribute("src");
    video.load();
    boot();
  }
  function onKey(event) {
    if (event.key === "Escape" || (event.target !== sound && ["Enter", " "].includes(event.key))) {
      event.preventDefault();
      finish();
    }
  }
  sound.onclick = () => {
    video.muted = !video.muted;
    sound.textContent = video.muted ? "Sound on" : "Mute";
  };
  skip.onclick = finish;
  window.addEventListener("keydown", onKey);
  window.addEventListener("hashchange", finish);
  video.onended = video.onerror = finish;
  video.muted = true;
  video.src = "./src/assets/menu/warrior-pets-intro.mp4";
  video.play().catch(finish);
}

playOpening();
