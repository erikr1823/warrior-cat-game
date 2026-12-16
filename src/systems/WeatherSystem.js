import { GameConfig } from "../config/GameConfig.js";
import {
  WEATHER_DEFINITIONS,
  WEATHER_PARTICLE_STYLES,
  WORLD_SIMULATION_CONFIG,
  getSeasonDefinition,
  getWeatherDefinition,
  rollWeightedId,
} from "../config/WorldSimulationDefinitions.js";

export class WeatherSystem {
  constructor(width = 1920, height = 1080) {
    this.width = width;
    this.height = height;
    this.currentWeatherId = "sunny";
    this.particles = [];
    this.changeTimer = 0;
    this.lastSeasonId = "summer";
    this.lastPhaseId = "morning";
  }

  getConfig() {
    return GameConfig.worldSimulation ?? WORLD_SIMULATION_CONFIG;
  }

  reset() {
    this.currentWeatherId = "sunny";
    this.particles = [];
    this.changeTimer = 0;
  }

  getWeatherWeights(seasonId, phaseId) {
    const season = getSeasonDefinition(seasonId);
    const weights = { ...(season.weatherWeights ?? {}) };

    if (phaseId === "night" && weights.fog != null) {
      weights.fog = (weights.fog ?? 1) * 1.15;
    }

    if (phaseId === "morning" && weights.sunny != null) {
      weights.sunny = (weights.sunny ?? 1) * 1.1;
    }

    if (seasonId === "winter") {
      weights.snow = (weights.snow ?? 1) * 1.2;
    }

    return weights;
  }

  rollWeather(seasonId, phaseId) {
    const weights = this.getWeatherWeights(seasonId, phaseId);
    this.currentWeatherId = rollWeightedId(weights);
    this.particles = [];
    this.changeTimer = this.getConfig().weatherChangeMinInterval ?? 200;
  }

  beginRun(seasonId, phaseId) {
    this.lastSeasonId = seasonId;
    this.lastPhaseId = phaseId;
    this.rollWeather(seasonId, phaseId);
  }

  maybeTransition(seasonId, phaseId) {
    if (seasonId !== this.lastSeasonId) {
      this.lastSeasonId = seasonId;
      this.rollWeather(seasonId, phaseId);
      return;
    }

    if (phaseId !== this.lastPhaseId) {
      this.lastPhaseId = phaseId;

      if (Math.random() < 0.18) {
        this.rollWeather(seasonId, phaseId);
      }
    }
  }

  update(deltaTime, seasonId, phaseId, camera) {
    this.maybeTransition(seasonId, phaseId);
    this.changeTimer -= deltaTime;

    const config = this.getConfig();

    if (this.changeTimer <= 0) {
      this.changeTimer = config.weatherChangeMinInterval ?? 200;

      if (Math.random() < (config.weatherChangeChance ?? 0.28)) {
        this.rollWeather(seasonId, phaseId);
      }
    }

    const definition = getWeatherDefinition(this.currentWeatherId);
    const style = WEATHER_PARTICLE_STYLES[definition.particleStyle];

    if (!style) {
      this.particles = [];
      return;
    }

    for (let index = this.particles.length - 1; index >= 0; index -= 1) {
      const particle = this.particles[index];
      particle.life -= deltaTime;
      particle.x += particle.vx * deltaTime;
      particle.y += particle.vy * deltaTime;

      if (particle.life <= 0) {
        const last = this.particles.length - 1;

        if (index !== last) {
          this.particles[index] = this.particles[last];
        }

        this.particles.pop();
      }
    }

    while (this.particles.length < style.max) {
      if (Math.random() > deltaTime * 10) {
        break;
      }

      this.particles.push(this.createParticle(style, camera));
    }
  }

  createParticle(style, camera) {
    const size = style.size[0] + Math.random() * (style.size[1] - style.size[0]);

    return {
      x: camera.position.x + Math.random() * camera.viewWidth,
      y: camera.position.y + Math.random() * camera.viewHeight,
      vx: (Math.random() - 0.5) * style.drift,
      vy: (Math.random() - 0.5) * style.drift + (style.vyBias ?? 0),
      size,
      alpha: 0.2 + Math.random() * 0.45,
      life: 1.2 + Math.random() * 2.4,
      tone: style.dualTone && Math.random() < 0.5 ? "mist" : "mote",
    };
  }

  getDefinition() {
    return getWeatherDefinition(this.currentWeatherId);
  }

  draw(ctx, camera) {
    const definition = this.getDefinition();
    const style = WEATHER_PARTICLE_STYLES[definition.particleStyle];

    if (!style || this.particles.length === 0) {
      return;
    }

    ctx.save();

    for (const particle of this.particles) {
      const screen = camera.worldToScreen(particle);

      if (screen.x < -40 || screen.y < -40 || screen.x > this.width + 40 || screen.y > this.height + 40) {
        continue;
      }

      if (definition.particleStyle === "fog") {
        const r = particle.size*8;
        const haze = ctx.createRadialGradient(screen.x,screen.y,0,screen.x,screen.y,r);
        haze.addColorStop(0,"rgba(196,204,221,"+particle.alpha*0.21+")");
        haze.addColorStop(1,"rgba(179,192,217,0)");
        ctx.fillStyle = haze;
        ctx.fillRect(screen.x-r,screen.y-r,2*r,2*r);
        continue;
      }
      let color = style.color;

      if (style.dualTone && particle.tone === "mist") {
        color = "rgba(80,90,110,";
      }

      ctx.fillStyle = `${color}${particle.alpha})`;
      ctx.beginPath();
      ctx.arc(screen.x, screen.y, particle.size, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}
