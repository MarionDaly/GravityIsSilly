(function gameModule() {
  "use strict";

  const FIXED_DT = 1 / 90;
  const MAX_FRAME_DT = 0.05;
  const MAX_STEPS = 8;
  const TAU = Math.PI * 2;
  const KILOMETERS_PER_WORLD_UNIT = 0.42;
  const PLAYER_MAX_SPEED = 300 / KILOMETERS_PER_WORLD_UNIT;
  const FORWARD_THRUST = 178;
  const REVERSE_THRUST = 112;
  const TURN_RATE = 3.35;
  const PLAYER_BULLET_SPEED = 350 / KILOMETERS_PER_WORLD_UNIT;
  const BULLET_MAX_SPEED = PLAYER_MAX_SPEED + PLAYER_BULLET_SPEED;
  const PLAYER_BOMB_SPEED = 340;
  const BOMB_MAX_SPEED = 780;
  const BOMB_BLAST_RADIUS = 118;
  const SUPER_BOMB_BLAST_MULTIPLIER = 10;
  const SUPER_BOMB_KILL_INTERVAL = 35;
  const EXTRA_LIFE_DROP_CHANCE = 0.2;
  const BOMB_HOMING_ACCELERATION = 1050;
  const BOMB_HOMING_RESPONSE = 5.5;
  const POWERUP_MAGNET_RANGE = 900;
  const POWERUP_MAGNET_ACCELERATION = 320;
  const ENEMY_BULLET_SPEED = 350 / KILOMETERS_PER_WORLD_UNIT;
  const MAX_ENEMY_PROJECTILES = 180;
  const PLAYER_FIRE_COOLDOWN = 0.18;
  const PLAYER_BOMB_COOLDOWN = 0.65;
  const ENEMY_SPAWN_MULTIPLIERS = Object.freeze([0.42, 0.9, 2, 2.6]);
  const LOW_SPEED_SWARM_THRESHOLD_KM_S = 95;
  const LOW_SPEED_SWARM_MULTIPLIER = 3.6;
  const SWARM_REINFORCEMENT_COOLDOWN = 10;
  const JUPITER_MISSION_INDEX = 2;
  const JUPITER_SWARM_REINFORCEMENT_COOLDOWN = 14;
  const MIN_PURSUING_ENEMIES = 20;
  const MAX_PURSUING_ENEMIES = 100;
  const PURSUIT_GROUP_REFRESH_INTERVAL = 0.4;
  const PLANET_IMPACT_RADIUS_SCALE = 0.52;
  const LARGE_ENEMY_VARIANTS = new Set(["heavy", "bomber", "destroyer", "carrier"]);
  const BOMBER_SPAWN_INTERVAL = 12;
  const CARRIER_SPAWN_INTERVAL = BOMBER_SPAWN_INTERVAL * 5;
  const SHIELD_LAYERS = Object.freeze([
    Object.freeze({ color: "#62e9ff", name: "blue" }),
    Object.freeze({ color: "#79ff9b", name: "green" }),
    Object.freeze({ color: "#ff6868", name: "red" }),
  ]);
  const PLAYER_HULL_MAX = 5;
  // A compressed, playable solar system: the ordering and relative spacing are
  // solar-system based, while the distances remain compact enough for a canvas game.
  const MAP_SCALE = 36;
  const BASE_MAP_SCALE = 15;
  const MAP_DENSITY_MULTIPLIER = MAP_SCALE / BASE_MAP_SCALE;
  const ENEMY_DENSITY_MULTIPLIER = MAP_DENSITY_MULTIPLIER * 1.25;
  const ENEMY_MISSION_COMPLETION_MULTIPLIER = 1.1;
  const ASTEROID_DENSITY_MULTIPLIER = MAP_DENSITY_MULTIPLIER * 1.55;
  const ASTEROID_BELT_ACTIVE_SHARE = 0.7;
  const NEARBY_RANDOM_ASTEROID_TARGET = 60;
  const NEARBY_RANDOM_ASTEROID_RANGE_IN_VIEWPORTS = 1.25;
  const MIN_BELT_ROCK_COUNT = 1500;
  const MAX_BELT_ROCK_COUNT = 3200;
  const ORBIT_MISSION_PLANET_IDS = Object.freeze(["mars", "earth", "jupiter"]);
  const TUTORIAL_MISSION_COUNT = 4;
  const BACKGROUND_MUSIC_GAIN = 0.06;
  const MIN_CAMERA_ZOOM = 0.68;
  const MAX_CAMERA_ZOOM = 1.02;
  const CAMERA_ZOOM_RESPONSE = 5.5;
  const PROJECTION_DT = 1 / 24;
  const PROJECTION_SECONDS = 15;
  const TACTICAL_PROJECTION_SECONDS = 24;
  const PROJECTION_REFRESH_INTERVAL = 1 / 8;
  const DISTANT_SIMULATION_INTERVAL = 1 / 12;
  const SPAWN_UPDATE_INTERVAL = 0.2;
  const MINI_MAP_RENDER_INTERVAL = 1 / 30;
  const MAX_PIXEL_RATIO = 1.5;
  const HIGH_FIDELITY_SIMULATION_RANGE = 3400;
  const MINIMAP_PROJECTION_POINT_STRIDE = 4;
  const TACTICAL_ENEMY_PROXIMITY = 2400;
  const LEVELS = Object.freeze([
    Object.freeze({
      number: 1,
      name: "Cadet Orbit",
      minScore: 0,
      speed: 1,
      asteroidTarget: 90,
      enemyTarget: 25,
      heavyEnemyTarget: 5,
      asteroidSpawnInterval: 0.82,
      enemySpawnInterval: 1.08,
      heavyEnemySpawnInterval: 3.6,
      enemyFireInterval: 2.15,
    }),
    Object.freeze({
      number: 2,
      name: "Solar Pulse",
      minScore: 10,
      speed: 1.12,
      asteroidTarget: 105,
      enemyTarget: 30,
      heavyEnemyTarget: 6,
      asteroidSpawnInterval: 0.72,
      enemySpawnInterval: 0.95,
      heavyEnemySpawnInterval: 3.25,
      enemyFireInterval: 1.85,
    }),
    Object.freeze({
      number: 3,
      name: "Slingshot",
      minScore: 25,
      speed: 1.25,
      asteroidTarget: 120,
      enemyTarget: 35,
      heavyEnemyTarget: 7,
      asteroidSpawnInterval: 0.62,
      enemySpawnInterval: 0.82,
      heavyEnemySpawnInterval: 2.9,
      enemyFireInterval: 1.58,
    }),
    Object.freeze({
      number: 4,
      name: "Supernova",
      minScore: 45,
      speed: 1.38,
      asteroidTarget: 135,
      enemyTarget: 40,
      heavyEnemyTarget: 8,
      asteroidSpawnInterval: 0.54,
      enemySpawnInterval: 0.72,
      heavyEnemySpawnInterval: 2.55,
      enemyFireInterval: 1.35,
    }),
    Object.freeze({
      number: 5,
      name: "Redline",
      minScore: 70,
      speed: 1.52,
      asteroidTarget: 150,
      enemyTarget: 45,
      heavyEnemyTarget: 9,
      asteroidSpawnInterval: 0.47,
      enemySpawnInterval: 0.64,
      heavyEnemySpawnInterval: 2.2,
      enemyFireInterval: 1.12,
    }),
  ]);

  function clamp(value, minimum, maximum) {
    return Math.max(minimum, Math.min(maximum, value));
  }

  function random(minimum, maximum) {
    return minimum + Math.random() * (maximum - minimum);
  }

  function normalizeAngle(angle) {
    return Math.atan2(Math.sin(angle), Math.cos(angle));
  }

  function isBombKind(kind) {
    return kind === "bomb" || kind === "superBomb";
  }

  function powerupColor(kind) {
    if (kind === "spread") return "#ff9bdd";
    if (kind === "superBomb") return "#b87cff";
    if (kind === "life") return "#79ff9b";
    return "#ffd84a";
  }

  function levelForScore(score) {
    let level = LEVELS[0];
    for (const candidate of LEVELS) {
      if (score < candidate.minScore) break;
      level = candidate;
    }
    return level;
  }

  class SpacewarGame {
    constructor() {
      if (!window.SpacewarInput || !window.SpacewarEnemies) {
        throw new Error("Spacewar modules did not load in the required order.");
      }

      this.canvas = document.getElementById("gameCanvas");
      this.context = this.canvas.getContext("2d");
      if (!this.context) throw new Error("Canvas 2D rendering is not available.");
      this.miniMap = document.getElementById("miniMap");
      this.miniMapContext = this.miniMap ? this.miniMap.getContext("2d") : null;
      this.backgroundMusic = document.getElementById("backgroundMusic");
      if (this.backgroundMusic) {
        // Native media playback is the most dependable option across browsers,
        // especially when the game is opened directly from a local file.
        this.backgroundMusic.volume = BACKGROUND_MUSIC_GAIN;
        this.backgroundMusic.muted = false;
        this.backgroundMusic.loop = true;
      }

      this.elements = {
        startScreen: document.getElementById("startScreen"),
        pauseScreen: document.getElementById("pauseScreen"),
        gameOverScreen: document.getElementById("gameOverScreen"),
        startButton: document.getElementById("startButton"),
        pauseRestartButton: document.getElementById("pauseRestartButton"),
        continueButton: document.getElementById("continueButton"),
        restartButton: document.getElementById("restartButton"),
        score: document.getElementById("scoreDisplay"),
        speed: document.getElementById("speedDisplay"),
        hull: document.getElementById("hullDisplay"),
        shield: document.getElementById("shieldDisplay"),
        bombs: document.getElementById("bombDisplay"),
        lives: document.getElementById("livesDisplay"),
        soundStatus: document.getElementById("soundStatus"),
        mission: document.getElementById("missionDisplay"),
        finalScore: document.getElementById("finalScore"),
        levelToast: document.getElementById("levelToast"),
        screenFlash: document.getElementById("screenFlash"),
        announcements: document.getElementById("gameAnnouncements"),
      };

      this.input = new window.SpacewarInput.InputController(window);
      this.state = "start";
      this.score = 0;
      this.lives = 3;
      this.hull = PLAYER_HULL_MAX;
      this.currentLevel = levelForScore(0);
      this.player = null;
      this.spaceStation = null;
      this.asteroids = [];
      this.asteroidBeltRocks = [];
      this.enemies = [];
      this.bullets = [];
      this.debris = [];
      this.powerups = [];
      this.playerKillCount = 0;
      this.missionIndex = 0;
      this.completedMissionCount = 0;
      this.missionProgress = 0;
      this.missionDirection = 0;
      this.missionLastAngle = null;
      this.missionStartAngle = null;
      this.shieldRewards = 0;
      this.carrierObjectiveActive = false;
      this.carrierDestroyed = false;
      this.carrierIntroduced = false;
      this.deliveryState = null;
      this.deliveryTarget = null;
      this.lastDeliveryTargetId = null;
      this.deliveryCount = 0;
      this.cameraX = 0;
      this.cameraY = 0;
      this.cameraZoom = MAX_CAMERA_ZOOM;
      this.respawnTimer = 0;
      this.asteroidSpawnTimer = 0;
      this.enemySpawnTimer = 0;
      this.heavyEnemySpawnTimer = 0;
      this.bomberSpawnTimer = 0;
      this.carrierSpawnTimer = 0;
      this.spawnUpdateTimer = SPAWN_UPDATE_INTERVAL;
      this.nextMiniMapRenderTime = 0;
      this.orbitProjectionTimer = 0;
      this.swarmActive = false;
      this.swarmReinforcementCooldown = 0;
      this.jupiterSwarmReinforcementCooldown = 0;
      this.pursuitGroupRefreshTimer = 0;
      this.lastTimestamp = 0;
      this.accumulator = 0;
      this.orbitProjectionTimer = 0;
      this.audioContext = null;
      this.muted = false;
      this.levelToastTimer = 0;
      this.damageFlashTimer = 0;
      this.reducedMotion = Boolean(
        window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches,
      );
      const userAgent = navigator.userAgent || "";
      this.isSafari =
        /Safari\//.test(userAgent) &&
        !/(Chrome|Chromium|CriOS|FxiOS|EdgiOS|OPiOS|Android)/.test(userAgent);
      this.lowEffects = this.reducedMotion || this.isSafari;
      if (this.isSafari) document.documentElement.classList.add("is-safari");

      this.loop = this.loop.bind(this);
      this.resize = this.resize.bind(this);
      this.handlePrimaryAction = this.handlePrimaryAction.bind(this);

      window.addEventListener("resize", this.resize);
      window.addEventListener("keydown", (event) => {
        if (event.code === "Space" || event.code === "KeyB" || event.code === "KeyV") {
          this.ensureAudio();
          this.startBackgroundMusic();
        }
      });
      document.addEventListener("visibilitychange", () => {
        this.lastTimestamp = 0;
        this.accumulator = 0;
      });
      this.elements.startButton.addEventListener("click", this.handlePrimaryAction);
      this.elements.restartButton.addEventListener("click", this.handlePrimaryAction);
      this.elements.pauseRestartButton.addEventListener("click", () => this.startGame());
      this.elements.continueButton.addEventListener("click", () => this.resumeGame());

      this.resize();
      this.syncHud();
      this.syncSoundStatus();
      requestAnimationFrame(this.loop);
    }

    handlePrimaryAction() {
      this.ensureAudio();
      this.startBackgroundMusic();
      if (this.state === "start" || this.state === "gameOver") {
        this.startGame();
      }
    }

    startGame() {
      this.state = "playing";
      this.score = 0;
      this.lives = 3;
      this.hull = PLAYER_HULL_MAX;
      this.currentLevel = levelForScore(0);
      this.asteroids.length = 0;
      this.enemies.length = 0;
      this.bullets.length = 0;
      this.debris.length = 0;
      this.powerups.length = 0;
      this.playerKillCount = 0;
      this.missionIndex = 0;
      this.completedMissionCount = 0;
      this.shieldRewards = 0;
      this.carrierObjectiveActive = false;
      this.carrierDestroyed = false;
      this.carrierIntroduced = false;
      this.deliveryState = null;
      this.deliveryTarget = null;
      this.lastDeliveryTargetId = null;
      this.deliveryCount = 0;
      this.resetActiveMissionProgress();
      this.respawnTimer = 0;
      this.accumulator = 0;
      const openingEnemyMultiplier = this.enemySpawnMultiplier();
      this.asteroidSpawnTimer = this.currentLevel.asteroidSpawnInterval;
      this.enemySpawnTimer = this.currentLevel.enemySpawnInterval / openingEnemyMultiplier;
      this.heavyEnemySpawnTimer = this.currentLevel.heavyEnemySpawnInterval / openingEnemyMultiplier;
      this.bomberSpawnTimer = BOMBER_SPAWN_INTERVAL / openingEnemyMultiplier;
      this.carrierSpawnTimer = CARRIER_SPAWN_INTERVAL / openingEnemyMultiplier;
      this.spawnUpdateTimer = SPAWN_UPDATE_INTERVAL;
      this.swarmActive = false;
      this.swarmReinforcementCooldown = 0;
      this.jupiterSwarmReinforcementCooldown = 0;
      this.pursuitGroupRefreshTimer = 0;

      this.spawnPlayer();
      this.seedAsteroids();
      for (let index = 0; index < this.enemyPopulationTarget(this.currentLevel.enemyTarget, openingEnemyMultiplier); index += 1) {
        this.addEnemy("scout");
      }
      for (let index = 0; index < this.enemyPopulationTarget(this.currentLevel.heavyEnemyTarget, openingEnemyMultiplier); index += 1) {
        this.addEnemy("heavy");
      }

      this.elements.startScreen.hidden = true;
      this.elements.pauseScreen.hidden = true;
      this.elements.gameOverScreen.hidden = true;
      this.startBackgroundMusic();
      this.input.clearPressed();
      this.syncHud();
      this.announce("Mission launched from Orbital Station. Thrust or reverse to undock; return to the station any time to recharge.");
      this.focusCanvas();
    }

    endGame() {
      this.state = "gameOver";
      this.elements.finalScore.textContent = String(this.score).padStart(4, "0");
      this.elements.gameOverScreen.hidden = false;
      this.elements.startScreen.hidden = true;
      this.elements.pauseScreen.hidden = true;
      this.syncHud();
      this.announce(`Game over. Final score ${this.score}. Press Space to restart.`);
    }

    pauseGame() {
      if (this.state !== "playing") return;
      this.state = "paused";
      this.accumulator = 0;
      this.elements.pauseScreen.hidden = false;
      if (this.backgroundMusic && !this.backgroundMusic.paused) this.backgroundMusic.pause();
      this.input.clearPressed();
      this.announce("Game paused. Press Escape to continue or choose an action.");
    }

    resumeGame() {
      if (this.state !== "paused") return;
      this.state = "playing";
      this.accumulator = 0;
      this.lastTimestamp = 0;
      this.elements.pauseScreen.hidden = true;
      this.startBackgroundMusic();
      this.input.clearPressed();
      this.announce("Mission resumed.");
      this.focusCanvas();
    }

    focusCanvas() {
      try {
        this.canvas.focus({ preventScroll: true });
      } catch (error) {
        this.canvas.focus();
      }
    }

    glowBlur(amount) {
      return this.lowEffects ? 0 : amount;
    }

    resize() {
      const bounds = this.canvas.getBoundingClientRect();
      const newViewWidth = Math.max(320, Math.round(bounds.width || window.innerWidth || 960));
      const newViewHeight = Math.max(360, Math.round(bounds.height || window.innerHeight || 640));
      // The simulation world is square so the square tactical map is a true
      // 1:1 representation of the same wrapped battlefield.
      const newMapSide = Math.max(newViewWidth, newViewHeight) * MAP_SCALE;
      const newWidth = newMapSide;
      const newHeight = newMapSide;
      const previousWidth = this.width || newWidth;
      const previousHeight = this.height || newHeight;
      const previousShortSide = this.shortSide || Math.min(previousWidth, previousHeight);

      this.viewWidth = newViewWidth;
      this.viewHeight = newViewHeight;
      this.width = newWidth;
      this.height = newHeight;
      this.shortSide = Math.min(this.width, this.height);
      this.viewShortSide = Math.min(this.viewWidth, this.viewHeight);
      this.centerX = this.width / 2;
      this.centerY = this.height / 2;
      this.sunRadius = clamp(this.viewShortSide * 0.065, 37, 70) * 3.6;
      this.orbitRadius = Math.max(this.sunRadius * 3.2, this.viewShortSide * 0.42);
      this.softening = Math.max(this.sunRadius * 0.36, this.viewShortSide * 0.032);

      const softenedRadiusSquared =
        this.orbitRadius * this.orbitRadius + this.softening * this.softening;
      this.gravityMu =
        (105 * Math.pow(softenedRadiusSquared, 1.5)) / Math.max(this.orbitRadius, 1);

      this.sun = {
        id: "sun",
        type: "sun",
        x: this.centerX,
        y: this.centerY,
        radius: this.sunRadius,
        softening: this.softening,
        mu: this.gravityMu,
      };
      // The outer orbit sits just inside the square world's wrap boundary, so
      // Pluto defines the far edge of the playable solar system.
      const outerSystemRadius = this.shortSide * 0.98;
      const planetSpecs = [
        { id: "mercury", name: "Mercury", orbitFactor: 0.065, angle: -1.92, radius: 16, muFactor: 0.016, kind: "rocky", coreColor: "#c4ae91", edgeColor: "#695b50", orbitLineColor: "rgba(196, 174, 145, 0.24)" },
        { id: "venus", name: "Venus", orbitFactor: 0.105, angle: 0.58, radius: 26, muFactor: 0.036, kind: "rocky", coreColor: "#ffd28c", edgeColor: "#c8702d", orbitLineColor: "rgba(255, 205, 136, 0.26)" },
        { id: "earth", name: "Earth", orbitFactor: 0.15, angle: 2.46, radius: 29, muFactor: 0.056, kind: "rocky", coreColor: "#69d5ff", edgeColor: "#2468d3", orbitLineColor: "rgba(105, 213, 255, 0.3)" },
        { id: "mars", name: "Mars", orbitFactor: 0.22, angle: -0.42, radius: 22, muFactor: 0.035, kind: "rocky", coreColor: "#ff8363", edgeColor: "#a3342b", orbitLineColor: "rgba(255, 131, 99, 0.3)" },
        { id: "jupiter", name: "Jupiter", orbitFactor: 0.34, angle: 1.26, radius: 88, muFactor: 0.48, kind: "gas", coreColor: "#f6bd86", edgeColor: "#bd6339", bandColor: "rgba(255, 235, 200, 0.7)", orbitLineColor: "rgba(246, 189, 134, 0.34)" },
        { id: "saturn", name: "Saturn", orbitFactor: 0.40, angle: -2.55, radius: 76, muFactor: 0.32, kind: "gas", hasRings: true, coreColor: "#f4d68d", edgeColor: "#bb9650", bandColor: "rgba(255, 239, 191, 0.7)", orbitLineColor: "rgba(244, 214, 141, 0.32)" },
        { id: "uranus", name: "Uranus", orbitFactor: 0.445, angle: 0.1, radius: 47, muFactor: 0.135, kind: "gas", coreColor: "#8df4f1", edgeColor: "#2da0c8", bandColor: "rgba(213, 255, 255, 0.62)", orbitLineColor: "rgba(141, 244, 241, 0.3)" },
        { id: "neptune", name: "Neptune", orbitFactor: 0.472, angle: 2.9, radius: 46, muFactor: 0.165, kind: "gas", coreColor: "#7a9dff", edgeColor: "#263fc5", bandColor: "rgba(212, 223, 255, 0.62)", orbitLineColor: "rgba(122, 157, 255, 0.3)" },
        { id: "pluto", name: "Pluto", orbitFactor: 0.49, angle: -0.9, radius: 14, muFactor: 0.012, kind: "dwarf", coreColor: "#d7c6aa", edgeColor: "#756457", orbitLineColor: "rgba(215, 198, 170, 0.24)" },
      ];
      this.planets = planetSpecs.map((spec) => {
        const orbitRadius = outerSystemRadius * spec.orbitFactor;
        return {
          ...spec,
          type: "planet",
          orbitRadius,
          orbitAngle: spec.angle,
          orbitDirection: 1,
          x: this.centerX + Math.cos(spec.angle) * orbitRadius,
          y: this.centerY + Math.sin(spec.angle) * orbitRadius,
          // Planet artwork deliberately extends beyond the solid impact core.
          // The player must reach this inner disk to collide.
          collisionRadius: spec.radius * PLANET_IMPACT_RADIUS_SCALE,
          softening: Math.max(spec.radius * 0.42, 8),
          mu: this.gravityMu * spec.muFactor,
        };
      });
      for (const planet of this.planets) {
        const orbit = this.makeOrbitVelocity(
          planet.x,
          planet.y,
          1,
          planet.orbitDirection,
          this.sun,
        );
        planet.vx = orbit.vx;
        planet.vy = orbit.vy;
        planet.orbitAngularVelocity =
          (Math.hypot(orbit.vx, orbit.vy) / planet.orbitRadius) * planet.orbitDirection;
      }
      const mars = this.planets.find((planet) => planet.id === "mars");
      const jupiter = this.planets.find((planet) => planet.id === "jupiter");
      this.asteroidBelt = {
        minimum: mars.orbitRadius * 1.22,
        maximum: jupiter.orbitRadius * 0.86,
      };
      this.asteroidBeltRocks = this.createAsteroidBeltRocks();
      const stationOrbitRadius = Math.max(this.sunRadius * 4.7, this.viewShortSide * 0.86);
      const stationOrbitAngle = this.spaceStation ? this.spaceStation.orbitAngle : 2.55;
      const stationX = this.centerX + Math.cos(stationOrbitAngle) * stationOrbitRadius;
      const stationY = this.centerY + Math.sin(stationOrbitAngle) * stationOrbitRadius;
      const stationOrbit = this.makeOrbitVelocity(stationX, stationY, 1, 1, this.sun);
      this.spaceStation = {
        type: "spaceStation",
        name: "Orbital Station",
        orbitAngle: stationOrbitAngle,
        orbitRadius: stationOrbitRadius,
        orbitAngularVelocity: Math.hypot(stationOrbit.vx, stationOrbit.vy) / stationOrbitRadius,
        x: stationX,
        y: stationY,
        vx: stationOrbit.vx,
        vy: stationOrbit.vy,
        angle: Math.atan2(stationOrbit.vy, stationOrbit.vx),
        radius: 34,
        shieldRadius: 76,
        dockingRadius: 94,
        dockOffset: 54,
      };
      this.celestialBodies = [this.sun, ...this.planets];

      if (previousWidth !== newWidth || previousHeight !== newHeight) {
        const scaleX = newWidth / previousWidth;
        const scaleY = newHeight / previousHeight;
        const velocityScale = Math.sqrt(this.shortSide / previousShortSide);
        const movingBodies = [
          this.player,
          ...this.asteroids,
          ...this.enemies,
          ...this.bullets,
          ...this.debris,
          ...this.powerups,
        ].filter(Boolean);

        for (const body of movingBodies) {
          body.x *= scaleX;
          body.y *= scaleY;
          body.vx *= velocityScale;
          body.vy *= velocityScale;
          if (body.trail) {
            for (const point of body.trail) {
              point.x *= scaleX;
              point.y *= scaleY;
            }
          }
          if (body.projectedOrbit) {
            for (const point of body.projectedOrbit) {
              point.x *= scaleX;
              point.y *= scaleY;
            }
          }
        }

        if (this.cameraX || this.cameraY) {
          this.cameraX *= scaleX;
          this.cameraY *= scaleY;
        }
      }

      if (!this.cameraX && !this.cameraY) {
        this.cameraX = this.centerX;
        this.cameraY = this.centerY;
      }

      const pixelRatioCap = this.isSafari ? 1 : MAX_PIXEL_RATIO;
      this.pixelRatio = clamp(window.devicePixelRatio || 1, 1, pixelRatioCap);
      this.canvas.width = Math.round(this.viewWidth * this.pixelRatio);
      this.canvas.height = Math.round(this.viewHeight * this.pixelRatio);
      this.context.setTransform(this.pixelRatio, 0, 0, this.pixelRatio, 0, 0);

      if (this.miniMap && this.miniMapContext) {
        const miniMapBounds = this.miniMap.getBoundingClientRect();
        this.miniMapWidth = Math.max(96, Math.round(miniMapBounds.width));
        this.miniMapHeight = Math.max(64, Math.round(miniMapBounds.height));
        this.miniMap.width = Math.round(this.miniMapWidth * this.pixelRatio);
        this.miniMap.height = Math.round(this.miniMapHeight * this.pixelRatio);
        this.miniMapContext.setTransform(this.pixelRatio, 0, 0, this.pixelRatio, 0, 0);
      }
    }

    createAsteroidBeltRocks() {
      if (!this.asteroidBelt || !this.sun) return [];

      const rockCount = Math.round(clamp(
        this.viewShortSide * 2.55,
        MIN_BELT_ROCK_COUNT,
        MAX_BELT_ROCK_COUNT,
      ));
      const centerRadius = (this.asteroidBelt.minimum + this.asteroidBelt.maximum) / 2;
      const halfWidth = (this.asteroidBelt.maximum - this.asteroidBelt.minimum) / 2;
      const rocks = [];

      for (let index = 0; index < rockCount; index += 1) {
        // Stratified angles keep the whole band filled while the jitter prevents
        // it from reading as a mechanically even dotted circle.
        const angle = TAU * ((index + Math.random()) / rockCount);
        const radialOffset = (Math.random() + Math.random() - 1) * halfWidth;
        const orbitRadius = centerRadius + radialOffset;
        const largeRock = Math.random() < 0.075;
        const radius = largeRock ? random(7, 15) : random(1.8, 6.2);
        rocks.push({
          x: this.centerX + Math.cos(angle) * orbitRadius,
          y: this.centerY + Math.sin(angle) * orbitRadius,
          radius,
          tilt: random(0, TAU),
          brightness: largeRock ? random(0.52, 0.78) : random(0.22, 0.54),
        });
      }

      return rocks;
    }

    loop(timestamp) {
      const rawDelta = this.lastTimestamp
        ? Math.min((timestamp - this.lastTimestamp) / 1000, MAX_FRAME_DT)
        : 0;
      this.lastTimestamp = timestamp;

      if (this.input.consumePressed("mute")) {
        this.muted = !this.muted;
        this.syncSoundStatus();
        this.syncBackgroundMusic();
        this.announce(this.muted ? "Sound muted." : "Sound enabled.");
      }

      if (this.input.consumePressed("pause")) {
        if (this.state === "playing") this.pauseGame();
        else if (this.state === "paused") this.resumeGame();
      }

      const firePressed = this.input.consumePressed("fire");
      if (firePressed && (this.state === "start" || this.state === "gameOver")) {
        this.startGame();
      }

      if (this.state === "playing") {
        this.accumulator += rawDelta * this.currentLevel.speed;
        let steps = 0;
        while (this.accumulator >= FIXED_DT && steps < MAX_STEPS) {
          this.update(FIXED_DT);
          this.accumulator -= FIXED_DT;
          steps += 1;
        }
      }

      this.draw(timestamp / 1000);
      requestAnimationFrame(this.loop);
    }

    update(dt) {
      this.updatePlanets(dt);
      this.updateSpaceStation(dt);

      if (this.player && this.player.active) {
        this.updatePlayer(dt);
      } else if (this.respawnTimer > 0) {
        this.respawnTimer -= dt;
        if (this.respawnTimer <= 0 && this.lives > 0) this.spawnPlayer();
      }

      for (const asteroid of this.asteroids) {
        if (asteroid.dead) continue;
        const simulationDt = this.simulationStep(asteroid, dt);
        asteroid.simulatedThisTick = simulationDt !== 0;
        if (simulationDt === 0) continue;
        this.integrateBody(asteroid, simulationDt);
        asteroid.angle += asteroid.spin * simulationDt;
      }

      this.pursuitGroupRefreshTimer -= dt;
      if (this.pursuitGroupRefreshTimer <= 0) {
        this.refreshPursuitGroup();
        this.pursuitGroupRefreshTimer += PURSUIT_GROUP_REFRESH_INTERVAL;
      }

      for (const enemy of this.enemies) {
        if (enemy.dead) continue;
        const simulationDt = this.simulationStep(
          enemy,
          dt,
          Boolean(enemy.missionEnemy || enemy.chasingPlayer),
        );
        enemy.simulatedThisTick = simulationDt !== 0;
        if (simulationDt === 0) continue;
        window.SpacewarEnemies.updateEnemy(
          enemy,
          this,
          simulationDt,
          this.currentLevel,
          Boolean(enemy.backgroundSimulation || !enemy.chasingPlayer),
        );
      }

      for (const bullet of this.bullets) {
        if (bullet.dead) continue;
        bullet.trail.push({ x: bullet.x, y: bullet.y });
        if (bullet.trail.length > 18) bullet.trail.shift();
        const guidance = isBombKind(bullet.kind) ? this.bombGuidance(bullet) : { x: 0, y: 0 };
        this.integrateBody(bullet, dt, guidance.x, guidance.y);
        bullet.ttl -= dt;
        if (bullet.ttl <= 0) bullet.dead = true;
      }

      for (const fragment of this.debris) {
        if (fragment.dead) continue;
        this.integrateBody(fragment, dt);
        fragment.angle += fragment.spin * dt;
        fragment.ttl -= dt;
        if (fragment.ttl <= 0) fragment.dead = true;
      }

      for (const powerup of this.powerups) {
        if (powerup.dead) continue;
        const attraction = this.powerupAttraction(powerup);
        this.integrateBody(powerup, dt, attraction.x, attraction.y);
        powerup.phase += dt * 3.2;
        powerup.ttl -= dt / this.currentLevel.speed;
        if (powerup.ttl <= 0) powerup.dead = true;
      }

      this.resolveCollisions();
      this.updateMission();
      this.pruneDeadObjects();
      this.spawnUpdateTimer -= dt;
      if (this.spawnUpdateTimer <= 0) {
        this.updateSpawning(SPAWN_UPDATE_INTERVAL);
        this.spawnUpdateTimer += SPAWN_UPDATE_INTERVAL;
      }
      this.updateCamera(dt);
      this.orbitProjectionTimer -= dt;
      if (this.orbitProjectionTimer <= 0) {
        this.projectPlayerOrbit();
        this.orbitProjectionTimer += PROJECTION_REFRESH_INTERVAL;
      }
    }

    simulationStep(body, dt, forceHighFidelity = false) {
      if (forceHighFidelity || !this.player || !this.player.active) {
        body.backgroundSimulation = false;
        body.backgroundElapsed = 0;
        return dt;
      }

      if (body.backgroundSimulation) {
        body.backgroundElapsed = (body.backgroundElapsed || 0) + dt;
        if (body.backgroundElapsed < DISTANT_SIMULATION_INTERVAL) return 0;

        const elapsed = body.backgroundElapsed;
        body.backgroundElapsed = 0;
        if (
          this.distanceSquaredWrapped(body, this.player) <=
          HIGH_FIDELITY_SIMULATION_RANGE * HIGH_FIDELITY_SIMULATION_RANGE
        ) {
          body.backgroundSimulation = false;
        }
        return elapsed;
      }

      if (
        this.distanceSquaredWrapped(body, this.player) >
        HIGH_FIDELITY_SIMULATION_RANGE * HIGH_FIDELITY_SIMULATION_RANGE
      ) {
        body.backgroundSimulation = true;
        body.backgroundElapsed = 0;
      }
      return dt;
    }

    updatePlayer(dt) {
      const player = this.player;
      player.shootCooldown = Math.max(0, player.shootCooldown - dt);
      player.bombCooldown = Math.max(0, player.bombCooldown - dt);
      player.damageCooldown = Math.max(0, player.damageCooldown - dt);
      player.invulnerable = Math.max(0, player.invulnerable - dt);
      const hadSpread = player.spreadTimer > 0;
      player.spreadTimer = Math.max(0, player.spreadTimer - dt / this.currentLevel.speed);
      if (hadSpread && player.spreadTimer === 0) {
        this.showToast("Triple spread expired");
        this.announce("Triple spread expired.");
      }

      player.dockCooldown = Math.max(0, player.dockCooldown - dt);
      if (player.docked) {
        this.placeDockedPlayer(player);
        player.thrusting = false;
        player.reversing = false;
        this.syncSpeedDisplay();
        if (!this.input.isDown("thrust") && !this.input.isDown("reverse")) return;

        player.docked = false;
        player.dockCooldown = 0.85;
        this.showToast("Undocking // inertial control restored");
        this.announce("Undocked from Orbital Station. Thrust changes your orbit; momentum carries you onward.");
      }

      const turnDirection =
        (this.input.isDown("right") ? 1 : 0) - (this.input.isDown("left") ? 1 : 0);
      player.angle += turnDirection * TURN_RATE * dt;

      player.thrusting = this.input.isDown("thrust");
      player.reversing = this.input.isDown("reverse");
      const forwardX = Math.cos(player.angle);
      const forwardY = Math.sin(player.angle);

      const thrust = (player.thrusting ? FORWARD_THRUST : 0) -
        (player.reversing ? REVERSE_THRUST : 0);
      this.integrateBody(player, dt, forwardX * thrust, forwardY * thrust);
      this.syncSpeedDisplay();

      if (this.input.isDown("fire") && player.shootCooldown <= 0) {
        this.firePlayerBullet();
        player.shootCooldown = PLAYER_FIRE_COOLDOWN;
      }

      if (this.input.isDown("bomb") && player.bombCooldown <= 0 && this.firePlayerBomb()) {
        player.bombCooldown = PLAYER_BOMB_COOLDOWN;
      }

      if (
        this.input.isDown("superBomb") &&
        player.bombCooldown <= 0 &&
        this.firePlayerBomb("superBomb")
      ) {
        player.bombCooldown = PLAYER_BOMB_COOLDOWN;
      }
    }

    enemySpawnMultiplier() {
      const stageMultiplier = ENEMY_SPAWN_MULTIPLIERS[
        Math.min(this.missionIndex, ENEMY_SPAWN_MULTIPLIERS.length - 1)
      ];
      const pastPlanetTutorial = this.missionIndex >= ORBIT_MISSION_PLANET_IDS.length;
      const playerSpeed = this.speedInKilometersPerSecond();
      if (pastPlanetTutorial && playerSpeed <= LOW_SPEED_SWARM_THRESHOLD_KM_S) {
        return LOW_SPEED_SWARM_MULTIPLIER;
      }
      return stageMultiplier;
    }

    pursuitEnemyTarget() {
      let baseTarget = MIN_PURSUING_ENEMIES;
      if (this.missionIndex >= ORBIT_MISSION_PLANET_IDS.length) baseTarget = MAX_PURSUING_ENEMIES;
      else if (this.missionIndex === JUPITER_MISSION_INDEX) baseTarget = 72;
      else if (this.missionIndex === 1) baseTarget = 40;
      return Math.min(MAX_PURSUING_ENEMIES, Math.round(
        baseTarget * this.completedMissionEnemyMultiplier(),
      ));
    }

    refreshPursuitGroup() {
      if (!this.player || !this.player.active) return;

      const available = [];
      for (const enemy of this.enemies) {
        if (enemy.dead) continue;
        enemy.chasingPlayer = false;
        available.push(enemy);
      }
      if (!available.length) return;

      available.sort((first, second) => {
        const missionPriority = Number(Boolean(second.missionEnemy)) - Number(Boolean(first.missionEnemy));
        if (missionPriority) return missionPriority;
        return this.distanceSquaredWrapped(first, this.player) -
          this.distanceSquaredWrapped(second, this.player);
      });

      const target = clamp(
        this.pursuitEnemyTarget(),
        MIN_PURSUING_ENEMIES,
        MAX_PURSUING_ENEMIES,
      );
      const pursuerCount = Math.min(target, available.length);
      for (let index = 0; index < pursuerCount; index += 1) {
        available[index].chasingPlayer = true;
      }
    }

    asteroidPopulationTarget() {
      return Math.round(this.currentLevel.asteroidTarget * ASTEROID_DENSITY_MULTIPLIER);
    }

    asteroidBeltPopulationTarget() {
      return Math.round(this.asteroidPopulationTarget() * ASTEROID_BELT_ACTIVE_SHARE);
    }

    nearbyRandomAsteroidCount() {
      if (!this.player || !this.player.active) return 0;
      const range = this.viewShortSide * NEARBY_RANDOM_ASTEROID_RANGE_IN_VIEWPORTS;
      const rangeSquared = range * range;
      return this.asteroids.filter((asteroid) =>
        !asteroid.dead &&
        !asteroid.inAsteroidBelt &&
        this.distanceSquaredWrapped(asteroid, this.player) <= rangeSquared,
      ).length;
    }

    seedAsteroids() {
      const total = this.asteroidPopulationTarget();
      const beltTarget = this.asteroidBeltPopulationTarget();
      const nearbyTarget = Math.min(NEARBY_RANDOM_ASTEROID_TARGET, total - beltTarget);

      for (let index = 0; index < beltTarget; index += 1) {
        this.addAsteroid({ inAsteroidBelt: true });
      }
      for (let index = 0; index < nearbyTarget; index += 1) {
        this.addAsteroid({ inAsteroidBelt: false, nearPlayer: true });
      }
      for (let index = this.asteroids.length; index < total; index += 1) {
        this.addAsteroid({ inAsteroidBelt: false });
      }
    }

    enemyPopulationTarget(baseTarget, missionMultiplier = this.enemySpawnMultiplier()) {
      return Math.round(
        baseTarget *
        missionMultiplier *
        ENEMY_DENSITY_MULTIPLIER *
        this.completedMissionEnemyMultiplier(),
      );
    }

    completedMissionEnemyMultiplier() {
      return Math.pow(ENEMY_MISSION_COMPLETION_MULTIPLIER, this.completedMissionCount);
    }

    registerCompletedMission() {
      this.completedMissionCount += 1;
      return this.completedMissionEnemyMultiplier();
    }

    updateSpawning(dt) {
      this.swarmReinforcementCooldown = Math.max(0, this.swarmReinforcementCooldown - dt);
      this.jupiterSwarmReinforcementCooldown = Math.max(
        0,
        this.jupiterSwarmReinforcementCooldown - dt,
      );
      this.asteroidSpawnTimer -= dt;
      this.enemySpawnTimer -= dt;
      this.heavyEnemySpawnTimer -= dt;
      this.bomberSpawnTimer -= dt;
      this.carrierSpawnTimer -= dt;

      const asteroidTarget = this.asteroidPopulationTarget();
      const beltAsteroidCount = this.asteroids.filter((asteroid) =>
        !asteroid.dead && asteroid.inAsteroidBelt,
      ).length;
      if (this.asteroidSpawnTimer <= 0 && beltAsteroidCount < this.asteroidBeltPopulationTarget()) {
        this.addAsteroid({ inAsteroidBelt: true });
        this.asteroidSpawnTimer = this.currentLevel.asteroidSpawnInterval / ASTEROID_DENSITY_MULTIPLIER;
      } else if (
        this.asteroidSpawnTimer <= 0 &&
        this.nearbyRandomAsteroidCount() < NEARBY_RANDOM_ASTEROID_TARGET &&
        this.asteroids.length < asteroidTarget
      ) {
        this.addAsteroid({ inAsteroidBelt: false, nearPlayer: true });
        this.asteroidSpawnTimer = this.currentLevel.asteroidSpawnInterval / ASTEROID_DENSITY_MULTIPLIER;
      } else if (this.asteroidSpawnTimer <= 0 && this.asteroids.length < asteroidTarget) {
        this.addAsteroid({ inAsteroidBelt: false });
        this.asteroidSpawnTimer = this.currentLevel.asteroidSpawnInterval / ASTEROID_DENSITY_MULTIPLIER;
      }

      const enemyMultiplier = this.enemySpawnMultiplier();
      const swarmActive =
        this.missionIndex >= ORBIT_MISSION_PLANET_IDS.length &&
        enemyMultiplier === LOW_SPEED_SWARM_MULTIPLIER;
      if (swarmActive && !this.swarmActive && this.swarmReinforcementCooldown <= 0) {
        this.launchSwarmReinforcements();
        this.swarmReinforcementCooldown = SWARM_REINFORCEMENT_COOLDOWN;
      }
      this.swarmActive = swarmActive;
      if (
        this.missionIndex === JUPITER_MISSION_INDEX &&
        this.jupiterSwarmReinforcementCooldown <= 0
      ) {
        this.launchJupiterBlockade();
        this.jupiterSwarmReinforcementCooldown = JUPITER_SWARM_REINFORCEMENT_COOLDOWN;
      }
      const scoutTarget = this.enemyPopulationTarget(this.currentLevel.enemyTarget, enemyMultiplier);
      const scoutCount = this.enemies.filter((enemy) => enemy.variant === "scout").length;
      if (scoutCount < scoutTarget && this.enemySpawnTimer <= 0) {
        this.addEnemy("scout");
        this.enemySpawnTimer = this.currentLevel.enemySpawnInterval /
          (enemyMultiplier * ENEMY_DENSITY_MULTIPLIER);
      }

      const heavyTarget = this.enemyPopulationTarget(this.currentLevel.heavyEnemyTarget, enemyMultiplier);
      const heavyCount = this.enemies.filter((enemy) => enemy.variant === "heavy").length;
      if (heavyCount < heavyTarget && this.heavyEnemySpawnTimer <= 0) {
        this.addEnemy("heavy");
        this.heavyEnemySpawnTimer = this.currentLevel.heavyEnemySpawnInterval /
          (enemyMultiplier * ENEMY_DENSITY_MULTIPLIER);
      }

      // Bombers join the regular enemy pool once the first one has been introduced.
      if (this.missionIndex >= 1) {
        const bomberTarget = Math.max(1, Math.round(
          3 *
          enemyMultiplier *
          ENEMY_DENSITY_MULTIPLIER *
          this.completedMissionEnemyMultiplier(),
        ));
        const bomberCount = this.enemies.filter((enemy) =>
          enemy.variant === "bomber" && !enemy.missionEnemy,
        ).length;
        if (bomberCount < bomberTarget && this.bomberSpawnTimer <= 0) {
          this.addEnemy("bomber");
          this.bomberSpawnTimer = BOMBER_SPAWN_INTERVAL /
            (enemyMultiplier * ENEMY_DENSITY_MULTIPLIER);
        }
      }

      // Once the mission Carrier has appeared, recurring Carriers arrive at one-fifth
      // the bomber rate. These are reinforcements, not the final-objective ship.
      if (this.carrierIntroduced) {
        const regularCarrierCount = this.enemies.filter((enemy) =>
          enemy.variant === "carrier" && !enemy.missionEnemy,
        ).length;
        const regularCarrierTarget = Math.max(1, Math.round(
          this.completedMissionEnemyMultiplier(),
        ));
        if (regularCarrierCount < regularCarrierTarget && this.carrierSpawnTimer <= 0) {
          this.addEnemy("carrier");
          this.carrierSpawnTimer = CARRIER_SPAWN_INTERVAL /
            (enemyMultiplier * ENEMY_DENSITY_MULTIPLIER);
        }
      }
    }

    spawnPlayer() {
      const station = this.spaceStation;
      const dockAngle = station ? station.angle : 0;
      const dockOffset = station ? station.dockOffset : 0;
      const x = station
        ? this.wrapValue(station.x + Math.cos(dockAngle) * dockOffset, this.width)
        : this.centerX + this.orbitRadius;
      const y = station
        ? this.wrapValue(station.y + Math.sin(dockAngle) * dockOffset, this.height)
        : this.centerY;
      const orbit = station
        ? { vx: station.vx, vy: station.vy }
        : this.makeOrbitVelocity(x, y, 1, 1);
      this.player = {
        type: "player",
        x,
        y,
        vx: orbit.vx,
        vy: orbit.vy,
        angle: Math.atan2(orbit.vy, orbit.vx),
        radius: 20,
        collisionRadius: 6,
        maxSpeed: PLAYER_MAX_SPEED,
        shootCooldown: 0.24,
        bombCooldown: 0,
        damageCooldown: 0,
        invulnerable: 1.65,
        damage: 0,
        shieldCharges: this.shieldRewards,
        thrusting: false,
        reversing: false,
        bombCharges: 0,
        superBombCharges: 0,
        spreadTimer: 0,
        cargoPackage: this.deliveryState === "deliver",
        docked: Boolean(station),
        dockCooldown: 0,
        active: true,
        projectedOrbit: [],
        projectedCelestialCollision: null,
        tacticalProjectedOrbit: [],
        tacticalProjectedCelestialCollision: null,
      };
      this.cameraX = x;
      this.cameraY = y;
      this.cameraZoom = this.zoomForSpeed(Math.hypot(orbit.vx, orbit.vy));
      this.projectPlayerOrbit();
      this.orbitProjectionTimer = PROJECTION_REFRESH_INTERVAL;
      this.hull = PLAYER_HULL_MAX;
      if (this.deliveryState === "collect") this.pickupDeliveryPackage();
      this.syncHud();
    }

    addAsteroid(options = {}) {
      let candidate = null;
      for (let attempt = 0; attempt < 16; attempt += 1) {
        candidate = window.SpacewarEnemies.createAsteroid(this, options);
        if (
          !this.collidingCelestial(candidate) &&
          (
            !this.player ||
            !this.player.active ||
            this.distanceSquaredWrapped(candidate, this.player) > Math.pow(candidate.radius + 120, 2)
          )
        ) {
          break;
        }
      }
      this.asteroids.push(candidate);
    }

    offscreenEnemySpawnDistance() {
      const halfViewportDiagonal = Math.hypot(this.viewWidth, this.viewHeight) /
        (2 * Math.max(this.cameraZoom || 1, 0.1));
      return halfViewportDiagonal + 260;
    }

    addEnemy(variant, minimumPlayerDistance = this.offscreenEnemySpawnDistance()) {
      let candidate = null;
      for (let attempt = 0; attempt < 14; attempt += 1) {
        candidate = window.SpacewarEnemies.createEnemy(this, this.currentLevel, variant);
        if (
          !this.collidingCelestial(candidate) &&
          (
            !this.player ||
            !this.player.active ||
            this.distanceSquaredWrapped(candidate, this.player) >
              Math.pow(Math.max(candidate.radius + 165, minimumPlayerDistance), 2)
          )
        ) {
          this.enemies.push(candidate);
          return candidate;
        }
      }
      return null;
    }

    launchSwarmReinforcements(options = {}) {
      if (!this.player || !this.player.active) return;

      const reinforcements = options.reinforcements || [
        ["scout", 14],
        ["heavy", 4],
        ["bomber", 2],
      ];
      const toastPrefix = options.toastPrefix || "Low speed detected //";
      const announcementPrefix = options.announcementPrefix || "Low speed detected.";
      let deployed = 0;
      for (const [variant, count] of reinforcements) {
        const scaledCount = Math.max(1, Math.round(
          count * this.completedMissionEnemyMultiplier(),
        ));
        for (let index = 0; index < scaledCount; index += 1) {
          if (this.addEnemy(variant)) deployed += 1;
        }
      }

      if (deployed > 0) {
        this.showToast(`${toastPrefix} ${deployed} hostiles inbound`);
        this.announce(`${announcementPrefix} ${deployed} hostile reinforcements are converging on your position.`);
      }
    }

    launchJupiterBlockade() {
      this.launchSwarmReinforcements({
        reinforcements: [
          ["scout", 32],
          ["heavy", 8],
          ["bomber", 5],
          ["destroyer", 2],
        ],
        toastPrefix: "Jupiter blockade //",
        announcementPrefix: "Jupiter blockade activated.",
      });
    }

    spawnMissionEnemy(variant, primary) {
      let candidate = null;
      for (let attempt = 0; attempt < 20; attempt += 1) {
        candidate = window.SpacewarEnemies.createEnemy(this, this.currentLevel, variant, primary);
        if (
          !this.collidingCelestial(candidate) &&
          (
            !this.player ||
            !this.player.active ||
            this.distanceSquaredWrapped(candidate, this.player) >
              Math.pow(candidate.radius + 260, 2)
          )
        ) {
          break;
        }
      }
      candidate.missionEnemy = true;
      this.enemies.push(candidate);
      return candidate;
    }

    launchCarrierDart(carrier) {
      const dart = window.SpacewarEnemies.createCarrierDart(this, carrier, this.currentLevel);
      if (!this.collidingCelestial(dart)) this.enemies.push(dart);
    }

    findBombTarget(from) {
      let target = null;
      let closestDistanceSquared = Infinity;
      for (const enemy of this.enemies) {
        if (enemy.dead) continue;
        const distanceSquared = this.distanceSquaredWrapped(from, enemy);
        if (distanceSquared < closestDistanceSquared) {
          target = enemy;
          closestDistanceSquared = distanceSquared;
        }
      }
      return target;
    }

    bombGuidance(bomb) {
      // Reacquire every frame so the bomb always chases the closest surviving ship.
      bomb.target = this.findBombTarget(bomb);
      if (!bomb.target) return { x: 0, y: 0 };

      const targetDelta = this.shortestDelta(bomb, bomb.target);
      const distance = Math.max(1, Math.hypot(targetDelta.x, targetDelta.y));
      const speed = Math.max(PLAYER_BOMB_SPEED, Math.hypot(bomb.vx, bomb.vy));
      const leadTime = Math.min(1.1, distance / speed);
      const leadX = targetDelta.x + (bomb.target.vx || 0) * leadTime;
      const leadY = targetDelta.y + (bomb.target.vy || 0) * leadTime;
      const leadDistance = Math.max(1, Math.hypot(leadX, leadY));
      const desiredSpeed = Math.min(BOMB_MAX_SPEED, Math.max(PLAYER_BOMB_SPEED + 90, speed + 220));
      let accelerationX = ((leadX / leadDistance) * desiredSpeed - bomb.vx) * BOMB_HOMING_RESPONSE;
      let accelerationY = ((leadY / leadDistance) * desiredSpeed - bomb.vy) * BOMB_HOMING_RESPONSE;
      const accelerationMagnitude = Math.hypot(accelerationX, accelerationY);
      if (accelerationMagnitude > BOMB_HOMING_ACCELERATION) {
        const scale = BOMB_HOMING_ACCELERATION / accelerationMagnitude;
        accelerationX *= scale;
        accelerationY *= scale;
      }

      return {
        x: accelerationX,
        y: accelerationY,
      };
    }

    powerupAttraction(powerup) {
      if (!this.player || !this.player.active) return { x: 0, y: 0 };

      const delta = this.shortestDelta(powerup, this.player);
      const distance = Math.hypot(delta.x, delta.y);
      if (distance === 0 || distance >= POWERUP_MAGNET_RANGE) return { x: 0, y: 0 };

      const falloff = 1 - distance / POWERUP_MAGNET_RANGE;
      const acceleration = POWERUP_MAGNET_ACCELERATION * Math.pow(falloff, 0.72);
      return {
        x: (delta.x / distance) * acceleration,
        y: (delta.y / distance) * acceleration,
      };
    }

    firePlayerBullet() {
      const player = this.player;
      if (player.spreadTimer > 0) {
        for (const spreadAngle of [-0.22, 0, 0.22]) {
          this.spawnPlayerProjectile(spreadAngle);
        }
        this.playSound("shoot");
        return;
      }

      this.spawnPlayerProjectile();
      this.playSound("shoot");
    }

    firePlayerBomb(kind = "bomb") {
      const player = this.player;
      if (kind === "superBomb" && player.superBombCharges > 0) {
        player.superBombCharges -= 1;
        this.spawnPlayerProjectile(0, "superBomb");
        this.showToast("Superbomb launched // 10× blast radius");
        this.playSound("superBombLaunch");
        this.syncHud();
        return true;
      }

      if (kind === "bomb" && player.bombCharges > 0) {
        player.bombCharges -= 1;
        this.spawnPlayerProjectile(0, "bomb");
        this.showToast("Impact bomb launched");
        this.playSound("bombLaunch");
        this.syncHud();
        return true;
      }

      return false;
    }

    spawnPlayerProjectile(angleOffset = 0, kind = "bolt") {
      const player = this.player;
      const angle = player.angle + angleOffset;
      const forwardX = Math.cos(angle);
      const forwardY = Math.sin(angle);
      const isBomb = isBombKind(kind);
      const isSuperBomb = kind === "superBomb";
      const muzzleDistance = isBomb ? 35 : 31;
      const launchSpeed = isBomb ? PLAYER_BOMB_SPEED : PLAYER_BULLET_SPEED;
      const projectile = {
        type: isBomb ? "bomb" : "bullet",
        kind,
        owner: "player",
        x: this.wrapValue(player.x + forwardX * muzzleDistance, this.width),
        y: this.wrapValue(player.y + forwardY * muzzleDistance, this.height),
        vx: player.vx + forwardX * launchSpeed,
        vy: player.vy + forwardY * launchSpeed,
        radius: isSuperBomb ? 8.5 : isBomb ? 6.5 : 2.6,
        collisionRadius: isSuperBomb ? 8.5 : isBomb ? 6.5 : 3,
        maxSpeed: isBomb ? BOMB_MAX_SPEED : BULLET_MAX_SPEED,
        ttl: isBomb ? 5.6 : 2.4,
        explosionRadius: isSuperBomb
          ? BOMB_BLAST_RADIUS * SUPER_BOMB_BLAST_MULTIPLIER
          : isBomb
          ? BOMB_BLAST_RADIUS
          : 0,
        trail: [],
        dead: false,
      };
      if (isBomb) projectile.target = this.findBombTarget(projectile);
      this.bullets.push(projectile);
    }

    fireEnemyBullet(enemy) {
      let activeEnemyProjectileCount = 0;
      for (const bullet of this.bullets) {
        if (!bullet.dead && bullet.owner === "enemy") activeEnemyProjectileCount += 1;
      }
      if (activeEnemyProjectileCount >= MAX_ENEMY_PROJECTILES) return false;

      const forwardX = Math.cos(enemy.angle);
      const forwardY = Math.sin(enemy.angle);
      const isBomberBomb = enemy.variant === "bomber";
      this.bullets.push({
        type: isBomberBomb ? "bomb" : "bullet",
        kind: isBomberBomb ? "enemyBomb" : "enemyBolt",
        owner: "enemy",
        x: this.wrapValue(enemy.x + forwardX * enemy.muzzleDistance, this.width),
        y: this.wrapValue(enemy.y + forwardY * enemy.muzzleDistance, this.height),
        vx: enemy.vx + forwardX * (isBomberBomb ? 170 : ENEMY_BULLET_SPEED),
        vy: enemy.vy + forwardY * (isBomberBomb ? 170 : ENEMY_BULLET_SPEED),
        radius: isBomberBomb ? 6.5 : 2.4,
        collisionRadius: isBomberBomb ? 6.5 : 3,
        maxSpeed: isBomberBomb ? 385 : BULLET_MAX_SPEED,
        ttl: isBomberBomb ? 4.8 : 3,
        explosionRadius: isBomberBomb ? 118 : 0,
        trail: [],
        dead: false,
      });
      this.playSound(isBomberBomb ? "enemyBomb" : "enemyShoot");
      return true;
    }

    resolveCollisions() {
      for (const bullet of this.bullets) {
        if (bullet.dead) continue;

        if (
          bullet.owner === "enemy" &&
          this.spaceStation &&
          this.distanceSquaredWrapped(bullet, this.spaceStation) <=
            this.spaceStation.shieldRadius * this.spaceStation.shieldRadius
        ) {
          bullet.dead = true;
          this.spawnBurst(bullet, "#62e9ff", 5);
          continue;
        }

        if (this.collidingCelestial(bullet)) {
          if (isBombKind(bullet.kind)) this.detonateBomb(bullet);
          else if (bullet.kind === "enemyBomb") this.detonateEnemyBomb(bullet);
          else bullet.dead = true;
          continue;
        }

        if (bullet.owner === "player") {
          for (const powerup of this.powerups) {
            if (powerup.dead || bullet.dead) continue;
            if (this.objectsOverlap(bullet, powerup)) {
              bullet.dead = true;
              this.collectPowerup(powerup);
              break;
            }
          }
          if (bullet.dead) continue;

          if (isBombKind(bullet.kind)) {
            const enemyImpact = this.enemies.some(
              (enemy) => !enemy.dead && this.objectsOverlap(bullet, enemy),
            );
            const asteroidImpact = this.asteroids.some(
              (asteroid) => !asteroid.dead && this.objectsOverlap(bullet, asteroid),
            );
            if (enemyImpact || asteroidImpact) this.detonateBomb(bullet);
            continue;
          }

          for (const enemy of this.enemies) {
            if (enemy.dead || bullet.dead) continue;
            if (this.objectsOverlap(bullet, enemy)) {
              bullet.dead = true;
              this.damageEnemy(enemy, true);
            }
          }

          for (const asteroid of this.asteroids) {
            if (asteroid.dead || bullet.dead) continue;
            if (this.objectsOverlap(bullet, asteroid)) {
              bullet.dead = true;
              this.destroyAsteroid(asteroid, true);
            }
          }
        } else {
          if (bullet.kind === "enemyBomb") {
            if (
              this.player &&
              this.player.active &&
              this.distanceSquaredWrapped(bullet, this.player) <=
                Math.pow(bullet.explosionRadius + this.player.collisionRadius, 2)
            ) {
              this.detonateEnemyBomb(bullet);
            }
            continue;
          }
          if (
            this.player &&
            this.player.active &&
            !this.player.docked &&
            this.objectsOverlap(bullet, this.player)
          ) {
            bullet.dead = true;
            if (this.player.invulnerable <= 0) this.damagePlayer();
          }
        }
      }

      for (const asteroid of this.asteroids) {
        if (asteroid.dead || (asteroid.backgroundSimulation && !asteroid.simulatedThisTick)) continue;
        if (this.collidingCelestial(asteroid)) {
          this.destroyAsteroid(asteroid, false, true);
        }
      }

      for (const enemy of this.enemies) {
        if (enemy.dead || (enemy.backgroundSimulation && !enemy.simulatedThisTick)) continue;
        if (this.collidingCelestial(enemy)) {
          this.destroyEnemy(enemy, false, true);
          continue;
        }

      }

      if (!this.player || !this.player.active) return;

      if (
        this.spaceStation &&
        !this.player.docked &&
        this.player.dockCooldown <= 0 &&
        this.distanceSquaredWrapped(this.player, this.spaceStation) <=
          this.spaceStation.dockingRadius * this.spaceStation.dockingRadius
      ) {
        this.dockPlayer();
      }
      if (this.player.docked) return;

      const celestialCollision = this.collidingCelestial(this.player);
      if (celestialCollision) {
        this.loseLife(
          celestialCollision.type === "sun" ? "solar collision" : `${celestialCollision.name} collision`,
        );
        return;
      }

      for (const asteroid of this.asteroids) {
        if (!asteroid.dead && !asteroid.backgroundSimulation && this.objectsOverlap(this.player, asteroid)) {
          this.destroyAsteroid(asteroid, false, true);
          this.damagePlayer();
          return;
        }
      }

      for (const enemy of this.enemies) {
        if (!enemy.dead && !enemy.backgroundSimulation && this.objectsOverlap(this.player, enemy)) {
          this.destroyEnemy(enemy, false, true);
          this.damagePlayer();
          return;
        }
      }

      for (const powerup of this.powerups) {
        if (
          !powerup.dead &&
          this.distanceSquaredWrapped(this.player, powerup) <=
            powerup.collectionRadius * powerup.collectionRadius
        ) {
          this.collectPowerup(powerup);
        }
      }
    }

    detonateBomb(bomb) {
      if (bomb.dead) return;
      bomb.dead = true;
      const isSuperBomb = bomb.kind === "superBomb";
      const color = isSuperBomb ? "#b87cff" : "#ffd84a";
      this.spawnBurst(bomb, color, isSuperBomb ? 62 : 28);
      this.spawnShockwave(bomb, color, isSuperBomb);

      for (const enemy of this.enemies) {
        if (enemy.dead) continue;
        const blastRadius = bomb.explosionRadius + enemy.collisionRadius;
        if (this.distanceSquaredWrapped(bomb, enemy) <= blastRadius * blastRadius) {
          this.destroyEnemy(enemy, true);
        }
      }

      for (const asteroid of this.asteroids) {
        if (asteroid.dead) continue;
        const blastRadius = bomb.explosionRadius + asteroid.collisionRadius;
        if (this.distanceSquaredWrapped(bomb, asteroid) <= blastRadius * blastRadius) {
          this.destroyAsteroid(asteroid, true);
        }
      }

      this.playSound(isSuperBomb ? "superExplosion" : "explosion");
    }

    detonateEnemyBomb(bomb) {
      if (bomb.dead) return;
      bomb.dead = true;
      this.spawnBurst(bomb, "#ff725e", 22);
      this.spawnShockwave(bomb, "#ff725e", false);
      if (
        this.player &&
        this.player.active &&
        this.distanceSquaredWrapped(bomb, this.player) <=
          Math.pow(bomb.explosionRadius + this.player.collisionRadius, 2)
      ) {
        this.damagePlayer();
      }
      this.playSound("explosion");
    }

    damagePlayer() {
      if (
        !this.player ||
        !this.player.active ||
        this.player.docked ||
        this.player.damageCooldown > 0
      ) return;

      if (this.player.shieldCharges > 0) {
        this.player.shieldCharges -= 1;
        this.player.damageCooldown = 0.26;
        this.spawnBurst(this.player, "#62e9ff", 12);
        this.showToast(`Shield absorbed impact // ${this.player.shieldCharges} remaining`);
        this.playSound("shieldHit");
        this.syncHud();
        return;
      }

      this.hull -= 1;
      this.player.damage += 1;
      this.player.damageCooldown = 0.48;
      this.spawnDamagePiece(this.player.damage);
      this.spawnBurst(this.player, "#ff7acb", 5);
      this.flashDamage();
      this.playSound("hit");
      this.syncHud();

      if (this.hull <= 0) {
        this.loseLife("hull failure");
      } else {
        this.announce(`Hull hit. ${this.hull} of ${PLAYER_HULL_MAX} integrity remaining.`);
      }
    }

    loseLife(reason) {
      if (!this.player || !this.player.active) return;

      const player = this.player;
      player.active = false;
      player.spreadTimer = 0;
      player.bombCharges = 0;
      player.superBombCharges = 0;
      this.powerups.length = 0;
      for (const bullet of this.bullets) {
        if (isBombKind(bullet.kind)) bullet.dead = true;
      }
      for (let damageStage = player.damage + 1; damageStage <= PLAYER_HULL_MAX; damageStage += 1) {
        this.spawnDamagePiece(damageStage);
      }
      this.spawnBurst(player, "#ff4fbd", 18);
      this.hull = 0;
      this.lives -= 1;
      this.flashDamage();
      this.playSound("collision");
      this.syncHud();

      if (this.lives <= 0) {
        this.endGame();
      } else {
        this.respawnTimer = 1.05;
        this.announce(
          `${reason}. ${this.lives} lives remaining. Respawning at Space Station; mission progress retained.`,
        );
      }
    }

    damageEnemy(enemy, awardsScore) {
      if (enemy.dead) return;
      enemy.hull -= 1;
      if (enemy.hull <= 0) {
        this.destroyEnemy(enemy, awardsScore);
        return;
      }

      if (enemy.variant === "carrier") {
        enemy.hullRegenTimer = enemy.hullRegenInterval;
      }
      enemy.hitFlash = 0.22;
      this.spawnBurst(enemy, enemy.effectColor, 6);
      this.playSound("hit");
    }

    destroyEnemy(enemy, awardsScore, quiet = false) {
      if (enemy.dead) return;
      enemy.dead = true;
      const burstCount = enemy.variant === "carrier"
        ? 58
        : enemy.variant === "destroyer"
        ? 34
        : enemy.variant === "heavy"
        ? 22
        : enemy.variant === "bomber"
        ? 18
        : 13;
      this.spawnBurst(enemy, enemy.effectColor, burstCount);
      if (awardsScore) {
        this.addScore(enemy.scoreValue);
        this.registerPlayerKill(enemy);
        if (LARGE_ENEMY_VARIANTS.has(enemy.variant) && Math.random() < EXTRA_LIFE_DROP_CHANCE) {
          this.spawnPowerup("life", enemy);
        }
        if (enemy.variant === "carrier" && enemy.missionEnemy && !this.carrierDestroyed) {
          this.completeCarrierObjective();
        }
      }
      if (!quiet) this.playSound("hit");
    }

    destroyAsteroid(asteroid, awardsScore, quiet = false) {
      if (asteroid.dead) return;
      asteroid.dead = true;
      this.spawnBurst(asteroid, "#bda7da", 9);
      if (awardsScore) {
        this.addScore(1);
        this.registerPlayerKill(asteroid);
      }
      if (!quiet) this.playSound("hit");
    }

    registerPlayerKill(body) {
      this.playerKillCount += 1;
      if (this.playerKillCount % 3 === 0) this.spawnPowerup("spread", body);
      if (this.playerKillCount % SUPER_BOMB_KILL_INTERVAL === 0) {
        this.spawnPowerup("superBomb", body);
      } else if (this.playerKillCount % 7 === 0) {
        this.spawnPowerup("bomb", body);
      }
    }

    spawnPowerup(kind, body) {
      this.powerups.push({
        type: "powerup",
        kind,
        x: body.x,
        y: body.y,
        vx: body.vx || 0,
        vy: body.vy || 0,
        radius: 13,
        collisionRadius: 17,
        collectionRadius: 100,
        maxSpeed: 350,
        phase: random(0, TAU),
        ttl: 60,
        dead: false,
      });
      this.showToast(
        kind === "spread"
          ? "Spread cache detected"
          : kind === "superBomb"
          ? "Superbomb detected // 10× blast radius"
          : kind === "life"
          ? "Extra life detected"
          : "Impact bomb detected",
      );
    }

    collectPowerup(powerup) {
      powerup.dead = true;
      this.spawnBurst(powerup, powerupColor(powerup.kind), powerup.kind === "superBomb" ? 24 : 12);
      if (!this.player) return;

      if (powerup.kind === "spread") {
        this.player.spreadTimer = 60;
        const repaired = this.repairPlayerHull();
        this.showToast(
          repaired ? "Triple spread online // hull + shields restored" : "Triple spread online // 60 seconds",
        );
        this.announce(
          repaired
            ? "Spread pickup collected. Hull and earned shields restored; triple fire is active for 60 seconds."
            : "Spread pickup collected. Triple fire is active for 60 seconds.",
        );
      } else if (powerup.kind === "bomb") {
        this.player.bombCharges += 1;
        this.showToast(`Impact bomb stored // ${this.player.bombCharges} ready`);
        this.announce("Impact bomb collected. Press B to launch it.");
      } else if (powerup.kind === "life") {
        this.lives += 1;
        this.showToast(`Extra life secured // ${this.lives} lives`);
        this.announce("Extra life collected.");
      } else {
        this.player.superBombCharges += 1;
        this.showToast(`Superbomb stored // ${this.player.superBombCharges} ready`);
        this.announce("Superbomb collected. Press V to launch it; it homes and detonates with a tenfold blast radius.");
      }
      this.playSound("pickup");
      this.syncHud();
    }

    repairPlayerHull() {
      if (!this.player) return false;
      const hullDamaged = this.player.damage > 0;
      const shieldDamaged = this.player.shieldCharges < this.shieldRewards;
      if (!hullDamaged && !shieldDamaged) return false;

      this.player.damage = 0;
      this.hull = PLAYER_HULL_MAX;
      this.player.shieldCharges = this.shieldRewards;
      this.spawnBurst(this.player, "#ffb2e0", 14);
      if (shieldDamaged) {
        for (const layer of SHIELD_LAYERS.slice(0, this.shieldRewards)) {
          this.spawnBurst(this.player, layer.color, 6);
        }
      }
      this.syncHud();
      return true;
    }

    addScore(points) {
      this.score += points;
      const nextLevel = levelForScore(this.score);
      if (nextLevel.number !== this.currentLevel.number) {
        this.currentLevel = nextLevel;
        this.showLevelToast();
        this.announce(`Speed level ${nextLevel.number}. ${nextLevel.name}.`);
      }
      this.syncHud();
    }

    spawnDamagePiece(stage) {
      if (!this.player) return;
      const player = this.player;
      const pieceByStage = [
        "",
        "portNacelle",
        "starboardNacelle",
        "portPylon",
        "starboardPylon",
        "saucer",
      ];
      const localOffsets = [
        null,
        { x: -12, y: 11 },
        { x: -12, y: -11 },
        { x: -11, y: 9 },
        { x: -11, y: -9 },
        { x: 12, y: 0 },
      ];
      const offset = localOffsets[stage] || { x: 0, y: 0 };
      const cosine = Math.cos(player.angle);
      const sine = Math.sin(player.angle);
      const worldOffsetX = offset.x * cosine - offset.y * sine;
      const worldOffsetY = offset.x * sine + offset.y * cosine;
      const kickDirections = [0, Math.PI / 2, -Math.PI / 2, Math.PI * 0.72, -Math.PI * 0.72, 0];
      const kickAngle = player.angle + (kickDirections[stage] || 0);

      this.debris.push({
        type: "shipPiece",
        piece: pieceByStage[stage] || "saucer",
        x: this.wrapValue(player.x + worldOffsetX, this.width),
        y: this.wrapValue(player.y + worldOffsetY, this.height),
        vx: player.vx + Math.cos(kickAngle) * random(42, 76),
        vy: player.vy + Math.sin(kickAngle) * random(42, 76),
        angle: player.angle,
        spin: random(-4.6, 4.6),
        radius: stage === PLAYER_HULL_MAX ? 10 : stage >= 3 ? 5 : 7,
        ttl: random(2.4, 3.7),
        dead: false,
      });
    }

    spawnBurst(body, color, count) {
      for (let index = 0; index < count; index += 1) {
        const angle = random(0, TAU);
        const speed = random(32, 155);
        this.debris.push({
          type: "spark",
          color,
          x: body.x,
          y: body.y,
          vx: (body.vx || 0) * 0.32 + Math.cos(angle) * speed,
          vy: (body.vy || 0) * 0.32 + Math.sin(angle) * speed,
          angle,
          spin: random(-5, 5),
          radius: random(1.2, 2.8),
          ttl: random(0.45, 1.25),
          dead: false,
        });
      }
    }

    spawnShockwave(bomb, color, isSuperBomb) {
      this.debris.push({
        type: "shockwave",
        color,
        x: bomb.x,
        y: bomb.y,
        vx: 0,
        vy: 0,
        angle: 0,
        spin: 0,
        maxRadius: bomb.explosionRadius,
        maxTtl: isSuperBomb ? 0.8 : 0.5,
        ttl: isSuperBomb ? 0.8 : 0.5,
        isSuperBomb,
        dead: false,
      });
    }

    pruneDeadObjects() {
      const prune = (objects) => {
        for (const object of objects) {
          if (object.dead) return objects.filter((candidate) => !candidate.dead);
        }
        return objects;
      };
      this.asteroids = prune(this.asteroids);
      this.enemies = prune(this.enemies);
      this.bullets = prune(this.bullets);
      this.debris = prune(this.debris);
      this.powerups = prune(this.powerups);
    }

    gravityAccelerationFromBody(body, x, y, futureSeconds = 0) {
      let bodyX = body.x;
      let bodyY = body.y;
      if (futureSeconds !== 0 && body.type === "planet") {
        const futureAngle = body.orbitAngle + body.orbitAngularVelocity * futureSeconds;
        bodyX = this.centerX + Math.cos(futureAngle) * body.orbitRadius;
        bodyY = this.centerY + Math.sin(futureAngle) * body.orbitRadius;
      }

      const delta = this.wrappedDeltaXY(x, y, bodyX, bodyY);
      const deltaX = delta.x;
      const deltaY = delta.y;
      const distanceSquared = deltaX * deltaX + deltaY * deltaY;
      const denominator = Math.pow(distanceSquared + body.softening * body.softening, 1.5);
      return {
        x: (body.mu * deltaX) / denominator,
        y: (body.mu * deltaY) / denominator,
      };
    }

    gravityAccelerationAt(x, y, futureSeconds = 0) {
      let accelerationX = 0;
      let accelerationY = 0;
      for (const body of this.celestialBodies) {
        let bodyX = body.x;
        let bodyY = body.y;
        if (futureSeconds !== 0 && body.type === "planet") {
          const futureAngle = body.orbitAngle + body.orbitAngularVelocity * futureSeconds;
          bodyX = this.centerX + Math.cos(futureAngle) * body.orbitRadius;
          bodyY = this.centerY + Math.sin(futureAngle) * body.orbitRadius;
        }

        let deltaX = bodyX - x;
        let deltaY = bodyY - y;
        if (Math.abs(deltaX) > this.width / 2) deltaX -= Math.sign(deltaX) * this.width;
        if (Math.abs(deltaY) > this.height / 2) deltaY -= Math.sign(deltaY) * this.height;
        const distanceSquared = deltaX * deltaX + deltaY * deltaY;
        const denominator = Math.pow(
          distanceSquared + body.softening * body.softening,
          1.5,
        );
        accelerationX += (body.mu * deltaX) / denominator;
        accelerationY += (body.mu * deltaY) / denominator;
      }
      return { x: accelerationX, y: accelerationY };
    }

    updatePlanets(dt) {
      for (const planet of this.planets) {
        planet.orbitAngle = (planet.orbitAngle + planet.orbitAngularVelocity * dt) % TAU;
        planet.x = this.centerX + Math.cos(planet.orbitAngle) * planet.orbitRadius;
        planet.y = this.centerY + Math.sin(planet.orbitAngle) * planet.orbitRadius;
        planet.vx = -Math.sin(planet.orbitAngle) * planet.orbitRadius * planet.orbitAngularVelocity;
        planet.vy = Math.cos(planet.orbitAngle) * planet.orbitRadius * planet.orbitAngularVelocity;
      }
    }

    updateSpaceStation(dt) {
      const station = this.spaceStation;
      if (!station) return;

      station.orbitAngle = (station.orbitAngle + station.orbitAngularVelocity * dt) % TAU;
      station.x = this.centerX + Math.cos(station.orbitAngle) * station.orbitRadius;
      station.y = this.centerY + Math.sin(station.orbitAngle) * station.orbitRadius;
      station.vx = -Math.sin(station.orbitAngle) * station.orbitRadius * station.orbitAngularVelocity;
      station.vy = Math.cos(station.orbitAngle) * station.orbitRadius * station.orbitAngularVelocity;
      station.angle = Math.atan2(station.vy, station.vx);
    }

    placeDockedPlayer(player = this.player) {
      const station = this.spaceStation;
      if (!station || !player) return;
      player.x = this.wrapValue(station.x + Math.cos(station.angle) * station.dockOffset, this.width);
      player.y = this.wrapValue(station.y + Math.sin(station.angle) * station.dockOffset, this.height);
      player.vx = station.vx;
      player.vy = station.vy;
      player.angle = station.angle;
    }

    dockPlayer() {
      if (!this.player || !this.player.active || !this.spaceStation || this.player.docked) return;
      this.player.docked = true;
      this.player.dockCooldown = 0;
      this.placeDockedPlayer();
      const repaired = this.repairPlayerHull();
      this.hull = PLAYER_HULL_MAX;
      this.player.damage = 0;
      this.player.shieldCharges = this.shieldRewards;
      this.spawnBurst(this.spaceStation, "#62e9ff", 18);
      this.showToast(repaired ? "Station docked // hull + shields recharged" : "Station docked // systems nominal");
      this.announce(
        repaired
          ? "Docked with Orbital Station. Hull and earned shields are fully recharged. Thrust or reverse to undock."
          : "Docked with Orbital Station. Systems are nominal. Thrust or reverse to undock.",
      );
      if (this.missionIndex === 4 && this.deliveryState === "collect") {
        this.pickupDeliveryPackage();
      }
      this.syncHud();
    }

    // Velocity Verlet keeps circular and elliptical trajectories stable while
    // still allowing thrust to reshape the orbit in real time.
    integrateBody(body, dt, extraAccelerationX = 0, extraAccelerationY = 0, futureSeconds = 0) {
      const initialGravity = this.gravityAccelerationAt(body.x, body.y, futureSeconds);
      body.vx += (initialGravity.x + extraAccelerationX) * dt * 0.5;
      body.vy += (initialGravity.y + extraAccelerationY) * dt * 0.5;
      body.x += body.vx * dt;
      body.y += body.vy * dt;
      this.wrap(body);

      const finalGravity = this.gravityAccelerationAt(body.x, body.y, futureSeconds + dt);
      body.vx += (finalGravity.x + extraAccelerationX) * dt * 0.5;
      body.vy += (finalGravity.y + extraAccelerationY) * dt * 0.5;
      if (body.maxSpeed) this.limitSpeed(body, body.maxSpeed);
    }

    makeOrbitVelocity(x, y, speedMultiplier = 1, direction = 1, primary = this.sun) {
      const radial = this.wrappedDeltaXY(primary.x, primary.y, x, y);
      const radialX = radial.x;
      const radialY = radial.y;
      const radius = Math.max(1, Math.hypot(radialX, radialY));
      const accelerationVector = this.gravityAccelerationFromBody(primary, x, y);
      const acceleration = Math.hypot(
        accelerationVector.x,
        accelerationVector.y,
      );
      const circularSpeed = Math.sqrt(acceleration * radius) * speedMultiplier;
      return {
        vx: (primary.vx || 0) + (-radialY / radius) * circularSpeed * direction,
        vy: (primary.vy || 0) + (radialX / radius) * circularSpeed * direction,
      };
    }

    limitSpeed(body, maximum) {
      const speed = Math.hypot(body.vx, body.vy);
      if (speed <= maximum || speed === 0) return;
      const scale = maximum / speed;
      body.vx *= scale;
      body.vy *= scale;
    }

    wrapValue(value, maximum) {
      return ((value % maximum) + maximum) % maximum;
    }

    wrap(body) {
      body.x = this.wrapValue(body.x, this.width);
      body.y = this.wrapValue(body.y, this.height);
    }

    wrappedDeltaXY(fromX, fromY, toX, toY) {
      let deltaX = toX - fromX;
      let deltaY = toY - fromY;
      if (Math.abs(deltaX) > this.width / 2) deltaX -= Math.sign(deltaX) * this.width;
      if (Math.abs(deltaY) > this.height / 2) deltaY -= Math.sign(deltaY) * this.height;
      return { x: deltaX, y: deltaY };
    }

    shortestDelta(from, to) {
      return this.wrappedDeltaXY(from.x, from.y, to.x, to.y);
    }

    distanceSquaredWrapped(first, second) {
      let deltaX = second.x - first.x;
      let deltaY = second.y - first.y;
      if (Math.abs(deltaX) > this.width / 2) deltaX -= Math.sign(deltaX) * this.width;
      if (Math.abs(deltaY) > this.height / 2) deltaY -= Math.sign(deltaY) * this.height;
      return deltaX * deltaX + deltaY * deltaY;
    }

    distanceSquaredFromSun(body) {
      return this.distanceSquaredFromBody(body, this.sun);
    }

    distanceSquaredFromBody(body, celestialBody, futureSeconds = 0) {
      let celestialX = celestialBody.x;
      let celestialY = celestialBody.y;
      if (futureSeconds !== 0 && celestialBody.type === "planet") {
        const futureAngle = celestialBody.orbitAngle + celestialBody.orbitAngularVelocity * futureSeconds;
        celestialX = this.centerX + Math.cos(futureAngle) * celestialBody.orbitRadius;
        celestialY = this.centerY + Math.sin(futureAngle) * celestialBody.orbitRadius;
      }

      let deltaX = body.x - celestialX;
      let deltaY = body.y - celestialY;
      if (Math.abs(deltaX) > this.width / 2) deltaX -= Math.sign(deltaX) * this.width;
      if (Math.abs(deltaY) > this.height / 2) deltaY -= Math.sign(deltaY) * this.height;
      return deltaX * deltaX + deltaY * deltaY;
    }

    collidingCelestial(body, futureSeconds = 0) {
      const bodyRadius = body.collisionRadius || body.radius || 0;
      return this.celestialBodies.find((celestialBody) => {
        const combinedRadius = (celestialBody.collisionRadius || celestialBody.radius) + bodyRadius;
        return this.distanceSquaredFromBody(body, celestialBody, futureSeconds) <= combinedRadius * combinedRadius;
      }) || null;
    }

    nearestCelestialBody(body) {
      let nearest = null;
      let shortestDistance = Infinity;
      for (const celestialBody of this.celestialBodies) {
        const delta = this.wrappedDeltaXY(body.x, body.y, celestialBody.x, celestialBody.y);
        const distance = Math.hypot(delta.x, delta.y);
        if (distance < shortestDistance) {
          nearest = celestialBody;
          shortestDistance = distance;
        }
      }
      return { body: nearest, distance: shortestDistance };
    }

    objectsOverlap(first, second) {
      const combinedRadius = first.collisionRadius + second.collisionRadius;
      return this.distanceSquaredWrapped(first, second) <= combinedRadius * combinedRadius;
    }

    zoomForSpeed(speed) {
      const speedRatio = clamp(speed / PLAYER_MAX_SPEED, 0, 1);
      return MAX_CAMERA_ZOOM -
        (MAX_CAMERA_ZOOM - MIN_CAMERA_ZOOM) * Math.pow(speedRatio, 0.82);
    }

    speedInKilometersPerSecond(body = this.player) {
      if (!body || (body === this.player && !body.active)) return 0;
      return Math.hypot(body.vx, body.vy) * KILOMETERS_PER_WORLD_UNIT;
    }

    syncSpeedDisplay() {
      const speed = this.speedInKilometersPerSecond();
      const speedText = `${speed.toFixed(1)} km/s`;
      this.elements.speed.textContent = speedText;
      this.elements.speed.setAttribute("aria-label", `Speed ${speed.toFixed(1)} kilometers per second`);
    }

    updateCamera(dt) {
      if (!this.player || !this.player.active) return;
      this.cameraX = this.player.x;
      this.cameraY = this.player.y;
      const targetZoom = this.zoomForSpeed(Math.hypot(this.player.vx, this.player.vy));
      const smoothing = Math.min(1, dt * CAMERA_ZOOM_RESPONSE);
      this.cameraZoom += (targetZoom - this.cameraZoom) * smoothing;
    }

    missionTarget() {
      if (this.missionIndex === 4) {
        return this.deliveryState === "deliver" ? this.deliveryTarget : null;
      }
      if (this.missionIndex >= ORBIT_MISSION_PLANET_IDS.length) return null;
      const targetId = ORBIT_MISSION_PLANET_IDS[this.missionIndex];
      return this.planets.find((planet) => planet.id === targetId) || null;
    }

    missionOrbitRadius(target) {
      return Math.max(target.radius * 4.8, 100);
    }

    missionOrbitTolerance(target) {
      return Math.max(34, target.radius * 0.7);
    }

    resetActiveMissionProgress() {
      this.missionProgress = 0;
      this.missionDirection = 0;
      this.missionLastAngle = null;
      this.missionStartAngle = null;
      this.updateMissionDisplay();
    }

    updateMission() {
      const target = this.missionTarget();
      if (!target || !this.player || !this.player.active) return;

      const delta = this.shortestDelta(target, this.player);
      const distance = Math.hypot(delta.x, delta.y);
      const onMissionOrbit =
        Math.abs(distance - this.missionOrbitRadius(target)) <= this.missionOrbitTolerance(target);

      if (!onMissionOrbit) {
        this.missionLastAngle = null;
        this.updateMissionDisplay();
        return;
      }

      const currentAngle = Math.atan2(delta.y, delta.x);
      if (this.missionLastAngle !== null) {
        const angularChange = normalizeAngle(currentAngle - this.missionLastAngle);
        if (Math.abs(angularChange) <= 0.15 && Math.abs(angularChange) > 0.0001) {
          const direction = Math.sign(angularChange);
          if (this.missionDirection === 0) {
            this.missionDirection = direction;
            this.missionStartAngle = this.missionLastAngle;
          }

          if (direction === this.missionDirection) {
            this.missionProgress = Math.min(TAU, this.missionProgress + Math.abs(angularChange));
          } else {
            this.missionProgress = Math.max(0, this.missionProgress - Math.abs(angularChange) * 1.5);
          }
        }
      }
      this.missionLastAngle = currentAngle;

      if (this.missionProgress >= TAU - 0.001) {
        if (this.deliveryState === "deliver") this.completeDelivery(target);
        else this.completeMission(target);
      } else {
        this.updateMissionDisplay();
      }
    }

    completeMission(target) {
      const completedName = target.name.toUpperCase();
      const completedMissionNumber = this.missionIndex + 1;
      const enemyPopulationMultiplier = this.registerCompletedMission();
      const introducedEnemy = this.awardMissionPrize(target, completedMissionNumber);
      this.missionIndex += 1;
      if (this.missionIndex === JUPITER_MISSION_INDEX) {
        this.launchJupiterBlockade();
        this.jupiterSwarmReinforcementCooldown = JUPITER_SWARM_REINFORCEMENT_COOLDOWN;
      }
      if (this.missionIndex >= ORBIT_MISSION_PLANET_IDS.length) {
        this.showToast(`Tutorial orbit complete // hostiles +10% // first carrier inbound`);
        this.announce(
          `Orbit of ${completedName} complete. Hull restored, shield ${this.shieldRewards} online. Hostile population is now ${Math.round(enemyPopulationMultiplier * 100)} percent of its launch strength. Tutorial mission four is now active: destroy the first carrier.`,
        );
      } else {
        const nextTarget = this.missionTarget();
        this.showToast(
          `${completedName} orbit complete // hostiles +10% // ${introducedEnemy} inbound`,
        );
        this.announce(
          `Orbit of ${completedName} complete. Hull restored, shield ${this.shieldRewards} online, and ${introducedEnemy} inbound. Hostile population is now ${Math.round(enemyPopulationMultiplier * 100)} percent of its launch strength. Next mission: orbit ${nextTarget.name}.`,
        );
      }
      this.resetActiveMissionProgress();
    }

    awardMissionPrize(target, missionNumber) {
      this.shieldRewards = Math.min(3, this.shieldRewards + 1);
      if (this.player && this.player.active) {
        this.player.damage = 0;
        this.player.damageCooldown = 0;
        this.player.shieldCharges = this.shieldRewards;
        this.hull = PLAYER_HULL_MAX;
        this.spawnBurst(this.player, "#62e9ff", 20);
        this.syncHud();
      }

      const variant = ["bomber", "destroyer", "carrier"][missionNumber - 1];
      this.spawnMissionEnemy(variant, target);
      if (variant === "carrier") {
        this.carrierObjectiveActive = true;
        this.carrierIntroduced = true;
      }
      return variant.toUpperCase();
    }

    completeCarrierObjective() {
      if (!this.carrierObjectiveActive) return;
      const enemyPopulationMultiplier = this.registerCompletedMission();
      this.carrierObjectiveActive = false;
      this.carrierDestroyed = true;
      this.missionIndex = 4;
      this.deliveryState = "collect";
      this.deliveryTarget = null;
      this.resetActiveMissionProgress();
      this.showToast("Tutorial complete // hostiles +10% // collect a station package");
      this.announce(`The tutorial carrier is destroyed. Hostile population is now ${Math.round(enemyPopulationMultiplier * 100)} percent of its launch strength. Return to Orbital Station, collect a package, then orbit its assigned destination. Future carriers are ordinary enemies, not objectives.`);
      if (this.player && this.player.active && this.player.docked) this.pickupDeliveryPackage();
    }

    pickupDeliveryPackage() {
      if (
        this.missionIndex !== 4 ||
        this.deliveryState !== "collect" ||
        !this.player ||
        !this.player.active
      ) return;
      const destinations = this.planets.filter((planet) => planet.id !== this.lastDeliveryTargetId);
      this.deliveryTarget = destinations[Math.floor(Math.random() * destinations.length)] || this.planets[0];
      this.deliveryState = "deliver";
      this.deliveryCount += 1;
      this.player.cargoPackage = true;
      this.resetActiveMissionProgress();
      this.showToast(`Package ${this.deliveryCount} aboard // orbit ${this.deliveryTarget.name}`);
      this.announce(
        `Package ${this.deliveryCount} collected. Deliver it by completing an orbit of ${this.deliveryTarget.name}.`,
      );
    }

    completeDelivery(target) {
      if (this.deliveryState !== "deliver" || target !== this.deliveryTarget) return;
      const enemyPopulationMultiplier = this.registerCompletedMission();
      this.lastDeliveryTargetId = target.id;
      this.deliveryTarget = null;
      this.deliveryState = "collect";
      if (this.player) this.player.cargoPackage = false;
      this.resetActiveMissionProgress();
      this.showToast(`Package ${this.deliveryCount} delivered // hostiles +10% // return to station`);
      this.announce(
        `Package ${this.deliveryCount} delivered to ${target.name}. Hostile population is now ${Math.round(enemyPopulationMultiplier * 100)} percent of its launch strength. Return to Orbital Station for the next package.`,
      );
    }

    updateMissionDisplay() {
      if (!this.elements.mission) return;
      if (this.carrierObjectiveActive) {
        this.elements.mission.textContent = "TUTORIAL 04/04 // DESTROY FIRST CARRIER";
        this.elements.mission.setAttribute("aria-label", "Tutorial mission four: destroy the first carrier");
        return;
      }
      if (this.missionIndex === 4) {
        const nextDeliveryNumber = String(this.deliveryCount + (this.deliveryState === "collect" ? 1 : 0)).padStart(2, "0");
        if (this.deliveryState === "collect") {
          this.elements.mission.textContent = `DELIVERY ${nextDeliveryNumber} // RETURN TO STATION // COLLECT PACKAGE`;
          this.elements.mission.setAttribute("aria-label", `Delivery ${nextDeliveryNumber}: return to Orbital Station to collect a package`);
          return;
        }
        const target = this.missionTarget();
        const percent = Math.floor((this.missionProgress / TAU) * 100);
        const label = target
          ? `DELIVERY ${String(this.deliveryCount).padStart(2, "0")} // ORBIT ${target.name.toUpperCase()} // PACKAGE ${String(percent).padStart(2, "0")}%`
          : "DELIVERY ROUTE // AWAITING DESTINATION";
        this.elements.mission.textContent = label;
        this.elements.mission.setAttribute("aria-label", label);
        return;
      }
      const target = this.missionTarget();
      if (!target) {
        this.elements.mission.textContent = "ORBITAL MISSIONS // COMPLETE";
        this.elements.mission.setAttribute("aria-label", "All orbital missions complete");
        return;
      }

      const percent = Math.floor((this.missionProgress / TAU) * 100);
      const label = `TUTORIAL ${String(this.missionIndex + 1).padStart(2, "0")}/${String(TUTORIAL_MISSION_COUNT).padStart(2, "0")} // ORBIT ${target.name.toUpperCase()} ${String(percent).padStart(2, "0")}%`;
      this.elements.mission.textContent = label;
      this.elements.mission.setAttribute("aria-label", label);
    }

    projectPlayerOrbit() {
      if (!this.player || !this.player.active) return;

      const projected = [];
      const tacticalProjected = [];
      let projectedCelestialCollision = null;
      let tacticalProjectedCelestialCollision = null;
      const probe = {
        x: this.player.x,
        y: this.player.y,
        vx: this.player.vx,
        vy: this.player.vy,
        // Use the player's real collision geometry so the warning cannot lag
        // behind a physical planet impact.
        collisionRadius: this.player.collisionRadius,
        maxSpeed: this.player.maxSpeed,
      };
      const displaySteps = Math.ceil(PROJECTION_SECONDS / PROJECTION_DT);
      const tacticalSteps = Math.ceil(TACTICAL_PROJECTION_SECONDS / PROJECTION_DT);

      for (let step = 0; step < tacticalSteps; step += 1) {
        const point = { x: probe.x, y: probe.y };
        tacticalProjected.push(point);
        if (step < displaySteps) projected.push(point);
        const futureSeconds = step * PROJECTION_DT;
        this.integrateBody(probe, PROJECTION_DT, 0, 0, futureSeconds);
        const collision = this.collidingCelestial(probe, futureSeconds + PROJECTION_DT);
        if (collision) {
          const collisionPoint = { x: probe.x, y: probe.y };
          tacticalProjected.push(collisionPoint);
          if (step < displaySteps) projected.push(collisionPoint);
          // This is the same collision test used by live physics and therefore
          // covers the sun as well as every planet.
          tacticalProjectedCelestialCollision = collision;
          projectedCelestialCollision = collision;
          break;
        }
      }

      this.player.projectedOrbit = projected;
      this.player.projectedCelestialCollision = projectedCelestialCollision;
      this.player.tacticalProjectedOrbit = tacticalProjected;
      this.player.tacticalProjectedCelestialCollision = tacticalProjectedCelestialCollision;
    }

    screenDelta(value, focus, maximum) {
      let delta = value - focus;
      if (delta > maximum / 2) delta -= maximum;
      if (delta < -maximum / 2) delta += maximum;
      return delta;
    }

    worldToScreen(x, y) {
      return {
        x: this.viewWidth / 2 + this.screenDelta(x, this.cameraX, this.width) * this.cameraZoom,
        y: this.viewHeight / 2 + this.screenDelta(y, this.cameraY, this.height) * this.cameraZoom,
      };
    }

    isOnScreen(position, padding = 0) {
      return (
        position.x >= -padding &&
        position.x <= this.viewWidth + padding &&
        position.y >= -padding &&
        position.y <= this.viewHeight + padding
      );
    }

    drawWorldBody(body, drawBody) {
      const position = this.worldToScreen(body.x, body.y);
      if (!this.isOnScreen(position, body.radius + 50)) return;
      this.context.save();
      this.context.translate(
        position.x - body.x * this.cameraZoom,
        position.y - body.y * this.cameraZoom,
      );
      this.context.scale(this.cameraZoom, this.cameraZoom);
      drawBody();
      this.context.restore();
    }

    draw(time) {
      const context = this.context;
      context.setTransform(this.pixelRatio, 0, 0, this.pixelRatio, 0, 0);
      context.clearRect(0, 0, this.viewWidth, this.viewHeight);
      context.fillStyle = "#05020c";
      context.fillRect(0, 0, this.viewWidth, this.viewHeight);

      this.drawGrid();
      this.drawAsteroidBelt();
      this.drawOrbitProjection();
      this.drawSun(time);
      this.drawPlanets(time);
      if (this.spaceStation) {
        this.drawWorldBody(this.spaceStation, () => this.drawSpaceStation(time));
      }
      this.drawMissionOrbit();

      for (const asteroid of this.asteroids) {
        this.drawWorldBody(asteroid, () =>
          window.SpacewarEnemies.drawAsteroid(context, asteroid, this.lowEffects),
        );
      }
      for (const fragment of this.debris) {
        this.drawWorldBody(fragment, () => this.drawDebris(fragment));
      }
      for (const powerup of this.powerups) {
        this.drawWorldBody(powerup, () => this.drawPowerup(powerup));
      }
      for (const enemy of this.enemies) {
        this.drawWorldBody(enemy, () =>
          window.SpacewarEnemies.drawEnemy(context, enemy, this.lowEffects),
        );
      }
      for (const bullet of this.bullets) {
        this.drawWorldBody(bullet, () => this.drawBullet(bullet));
      }
      if (this.player && this.player.active) {
        this.drawWorldBody(this.player, () => this.drawPlayer(time));
      }
      this.drawCelestialPointers(time);

      if (!this.lowEffects) {
        const vignette = context.createRadialGradient(
          this.viewWidth / 2,
          this.viewHeight / 2,
          this.viewShortSide * 0.2,
          this.viewWidth / 2,
          this.viewHeight / 2,
          this.viewShortSide * 0.78,
        );
        vignette.addColorStop(0, "rgba(0, 0, 0, 0)");
        vignette.addColorStop(1, "rgba(0, 0, 0, 0.34)");
        context.fillStyle = vignette;
        context.fillRect(0, 0, this.viewWidth, this.viewHeight);
      }
      if (time >= this.nextMiniMapRenderTime) {
        this.drawMiniMap();
        this.nextMiniMapRenderTime = time + MINI_MAP_RENDER_INTERVAL;
      }
    }

    drawAsteroidBelt() {
      if (!this.asteroidBeltRocks.length) return;

      const cameraToSunX = this.screenDelta(this.centerX, this.cameraX, this.width);
      const cameraToSunY = this.screenDelta(this.centerY, this.cameraY, this.height);
      const cameraDistanceToSun = Math.hypot(cameraToSunX, cameraToSunY);
      const viewportRadius = Math.hypot(this.viewWidth, this.viewHeight) /
        (2 * Math.max(this.cameraZoom, 0.1));
      if (
        cameraDistanceToSun + viewportRadius < this.asteroidBelt.minimum ||
        cameraDistanceToSun - viewportRadius > this.asteroidBelt.maximum
      ) return;

      const context = this.context;
      context.save();
      for (const rock of this.asteroidBeltRocks) {
        const position = this.worldToScreen(rock.x, rock.y);
        const size = rock.radius * this.cameraZoom;
        if (!this.isOnScreen(position, size + 2)) continue;

        context.fillStyle = `rgba(206, 187, 225, ${rock.brightness})`;
        context.beginPath();
        for (let side = 0; side < 5; side += 1) {
          const angle = rock.tilt + (side / 5) * TAU;
          const variance = side % 2 === 0 ? 1 : 0.72;
          const x = position.x + Math.cos(angle) * size * variance;
          const y = position.y + Math.sin(angle) * size * variance;
          if (side === 0) context.moveTo(x, y);
          else context.lineTo(x, y);
        }
        context.closePath();
        context.fill();
      }
      context.restore();
    }

    drawCelestialPointers(time) {
      if (!this.player || !this.player.active) return;

      const context = this.context;
      const shipPosition = this.worldToScreen(this.player.x, this.player.y);
      const targets = [
        { body: this.sun, label: "SUN", color: "#ffd84a" },
        ...this.planets.map((planet) => ({
          body: planet,
          label: planet.name.toUpperCase(),
          color: planet.coreColor,
        })),
      ];
      const activeMissionTarget = this.missionTarget();
      const activeStation = this.missionIndex === 4 && this.deliveryState === "collect"
        ? this.spaceStation
        : null;
      const activeCarrier = this.carrierObjectiveActive
        ? this.enemies.find((enemy) => !enemy.dead && enemy.variant === "carrier" && enemy.missionEnemy)
        : null;
      if (activeCarrier) {
        targets.push({ body: activeCarrier, label: "CARRIER", color: activeCarrier.effectColor });
      }
      if (activeStation) {
        targets.push({ body: activeStation, label: "STATION", color: "#dffaff" });
      }

      context.save();
      context.textBaseline = "middle";

      for (let index = 0; index < targets.length; index += 1) {
        const target = targets[index];
        const isMissionTarget =
          target.body === activeMissionTarget || target.body === activeCarrier || target.body === activeStation;
        const delta = this.shortestDelta(this.player, target.body);
        const distance = Math.hypot(delta.x, delta.y);
        if (distance === 0) continue;

        const directionX = delta.x / distance;
        const directionY = delta.y / distance;
        const arrowRadius = 41 + index * 11;
        const arrowX = shipPosition.x + directionX * arrowRadius;
        const arrowY = shipPosition.y + directionY * arrowRadius;
        const pulse = isMissionTarget ? (Math.sin(time * 6.2) + 1) / 2 : 0;
        const arrowScale = isMissionTarget ? 1.24 + pulse * 0.22 : 1;

        context.save();
        context.translate(arrowX, arrowY);
        context.rotate(Math.atan2(directionY, directionX));
        context.globalAlpha = isMissionTarget ? 0.76 + pulse * 0.24 : 0.3;
        context.fillStyle = target.color;
        context.shadowColor = target.color;
        context.shadowBlur = this.glowBlur(isMissionTarget ? 12 + pulse * 18 : 5);
        if (isMissionTarget) {
          context.strokeStyle = target.color;
          context.globalAlpha = 0.2 + pulse * 0.35;
          context.lineWidth = 1.2;
          context.beginPath();
          context.arc(0, 0, 10 + pulse * 8, 0, TAU);
          context.stroke();
          context.globalAlpha = 0.76 + pulse * 0.24;
        }
        context.beginPath();
        context.moveTo(6.4 * arrowScale, 0);
        context.lineTo(-4.7 * arrowScale, -3.8 * arrowScale);
        context.lineTo(-2.5 * arrowScale, 0);
        context.lineTo(-4.7 * arrowScale, 3.8 * arrowScale);
        context.closePath();
        context.fill();
        context.restore();

        const labelRadius = arrowRadius + 12;
        const labelX = shipPosition.x + directionX * labelRadius;
        const labelY = shipPosition.y + directionY * labelRadius;
        context.globalAlpha = isMissionTarget ? 0.82 + pulse * 0.18 : 0.38;
        context.fillStyle = target.color;
        context.shadowColor = target.color;
        context.shadowBlur = this.glowBlur(isMissionTarget ? 10 : 4);
        context.font = isMissionTarget
          ? '700 10px "SFMono-Regular", ui-monospace, monospace'
          : '700 8.5px "SFMono-Regular", ui-monospace, monospace';
        context.textAlign = Math.abs(directionX) < 0.28 ? "center" : directionX > 0 ? "left" : "right";
        const distanceLabel = `${Math.round(distance * KILOMETERS_PER_WORLD_UNIT).toLocaleString()} km`;
        context.fillText(
          isMissionTarget ? `▶ ${target.label} // ${distanceLabel}` : target.label,
          labelX,
          labelY,
        );
      }

      context.restore();
    }

    drawMissionOrbit() {
      const target = this.missionTarget();
      if (!target) return;

      const position = this.worldToScreen(target.x, target.y);
      const radius = this.missionOrbitRadius(target) * this.cameraZoom;
      if (!this.isOnScreen(position, radius + 24)) return;

      const context = this.context;
      context.save();
      context.strokeStyle = target.coreColor;
      context.shadowColor = target.coreColor;
      context.shadowBlur = this.glowBlur(9);
      context.globalAlpha = 0.38;
      context.lineWidth = 1.35;
      context.setLineDash([8, 7]);
      context.beginPath();
      context.arc(position.x, position.y, radius, 0, TAU);
      context.stroke();

      if (this.missionProgress > 0 && this.missionStartAngle !== null) {
        const progressEnd = this.missionStartAngle + this.missionDirection * this.missionProgress;
        context.globalAlpha = 0.78;
        context.lineWidth = 2.25;
        context.setLineDash([]);
        context.beginPath();
        context.arc(
          position.x,
          position.y,
          radius,
          this.missionStartAngle,
          progressEnd,
          this.missionDirection < 0,
        );
        context.stroke();

        if (this.missionDirection !== 0) {
          const arrowAngle =
            this.missionStartAngle +
            this.missionDirection * Math.max(this.missionProgress, 0.12);
          const arrowX = position.x + Math.cos(arrowAngle) * radius;
          const arrowY = position.y + Math.sin(arrowAngle) * radius;
          const tangentAngle = arrowAngle + this.missionDirection * (Math.PI / 2);

          context.save();
          context.translate(arrowX, arrowY);
          context.rotate(tangentAngle);
          context.globalAlpha = 0.96;
          context.fillStyle = target.coreColor;
          context.shadowColor = target.coreColor;
          context.shadowBlur = this.glowBlur(14);
          context.beginPath();
          context.moveTo(9, 0);
          context.lineTo(-5.5, -5.2);
          context.lineTo(-2.2, 0);
          context.lineTo(-5.5, 5.2);
          context.closePath();
          context.fill();
          context.restore();
        }
      }

      context.restore();
    }

    drawMiniMap() {
      if (!this.miniMapContext || !this.miniMapWidth || !this.miniMapHeight) return;

      const context = this.miniMapContext;
      const width = this.miniMapWidth;
      const height = this.miniMapHeight;
      const padding = 8;
      const scale = Math.min(
        (width - padding * 2) / this.width,
        (height - padding * 2) / this.height,
      );
      const mapWidth = this.width * scale;
      const mapHeight = this.height * scale;
      const mapX = (width - mapWidth) / 2;
      const mapY = (height - mapHeight) / 2;
      const mapPosition = (body) => ({
        x: mapX + body.x * scale,
        y: mapY + body.y * scale,
      });

      context.setTransform(this.pixelRatio, 0, 0, this.pixelRatio, 0, 0);
      context.clearRect(0, 0, width, height);
      context.fillStyle = "rgba(4, 2, 12, 0.9)";
      context.fillRect(0, 0, width, height);
      context.strokeStyle = "rgba(98, 233, 255, 0.35)";
      context.lineWidth = 1;
      context.strokeRect(mapX + 0.5, mapY + 0.5, mapWidth - 1, mapHeight - 1);

      const sun = mapPosition(this.sun);
      const rings = [this.orbitRadius, this.orbitRadius * 1.6];
      context.save();
      context.setLineDash([2, 3]);
      context.strokeStyle = "rgba(255, 216, 74, 0.18)";
      for (const radius of rings) {
        context.beginPath();
        context.arc(sun.x, sun.y, radius * scale, 0, TAU);
        context.stroke();
      }
      context.restore();

      context.save();
      context.setLineDash([3, 4]);
      for (const planet of this.planets) {
        context.beginPath();
        context.arc(sun.x, sun.y, planet.orbitRadius * scale, 0, TAU);
        context.strokeStyle = planet.orbitLineColor;
        context.lineWidth = 1;
        context.stroke();
      }
      context.restore();

      if (this.asteroidBelt) {
        context.save();
        context.fillStyle = "rgba(182, 151, 225, 0.08)";
        context.beginPath();
        context.arc(sun.x, sun.y, this.asteroidBelt.maximum * scale, 0, TAU);
        context.arc(sun.x, sun.y, this.asteroidBelt.minimum * scale, 0, TAU, true);
        context.fill("evenodd");
        context.setLineDash([1.5, 2.5]);
        context.strokeStyle = "rgba(202, 177, 235, 0.26)";
        context.lineWidth = 0.8;
        context.beginPath();
        context.arc(sun.x, sun.y, this.asteroidBelt.minimum * scale, 0, TAU);
        context.arc(sun.x, sun.y, this.asteroidBelt.maximum * scale, 0, TAU);
        context.stroke();
        context.restore();
      }

      if (this.player && this.player.active && this.player.tacticalProjectedOrbit.length > 1) {
        const path = this.player.tacticalProjectedOrbit;
        context.save();
        context.strokeStyle = this.player.tacticalProjectedCelestialCollision
          ? "rgba(255, 56, 66, 0.72)"
          : "rgba(255, 126, 173, 0.38)";
        context.lineWidth = this.player.tacticalProjectedCelestialCollision ? 1.2 : 0.8;
        context.setLineDash([2, 2]);
        context.beginPath();
        for (let index = 0; index < path.length; index += MINIMAP_PROJECTION_POINT_STRIDE) {
          const point = path[index];
          const previousPoint = path[index - MINIMAP_PROJECTION_POINT_STRIDE];
          const position = mapPosition(point);
          const wrapped = previousPoint && (
            Math.abs(point.x - previousPoint.x) > this.width / 2 ||
            Math.abs(point.y - previousPoint.y) > this.height / 2
          );
          if (index === 0 || wrapped) context.moveTo(position.x, position.y);
          else context.lineTo(position.x, position.y);
        }
        context.stroke();
        context.restore();
      }

      context.fillStyle = "#ffd84a";
      context.shadowColor = "#ffd84a";
      context.shadowBlur = this.glowBlur(7);
      context.beginPath();
      context.arc(sun.x, sun.y, 3.2, 0, TAU);
      context.fill();
      context.shadowBlur = 0;

      for (const planet of this.planets) {
        const position = mapPosition(planet);
        context.save();
        context.shadowColor = planet.coreColor;
        context.shadowBlur = this.glowBlur(5);
        context.fillStyle = planet.coreColor;
        context.beginPath();
        context.arc(position.x, position.y, 2.6, 0, TAU);
        context.fill();
        context.strokeStyle = planet.edgeColor;
        context.lineWidth = 1;
        context.stroke();
        context.restore();
      }

      if (this.spaceStation) {
        const position = mapPosition(this.spaceStation);
        context.save();
        context.translate(position.x, position.y);
        context.rotate(this.spaceStation.angle);
        context.shadowColor = "#dffaff";
        context.shadowBlur = this.glowBlur(6);
        context.fillStyle = "#dffaff";
        context.fillRect(-3.5, -0.8, 7, 1.6);
        context.fillStyle = "#4e95df";
        context.fillRect(-6, -2.1, 2.2, 4.2);
        context.fillRect(3.8, -2.1, 2.2, 4.2);
        context.restore();
      }

      for (const enemy of this.enemies) {
        if (enemy.dead) continue;
        if (
          !this.player ||
          !this.player.active ||
          this.distanceSquaredWrapped(enemy, this.player) >
            TACTICAL_ENEMY_PROXIMITY * TACTICAL_ENEMY_PROXIMITY
        ) continue;
        const position = mapPosition(enemy);
        context.fillStyle = enemy.effectColor || "#62e9ff";
        context.beginPath();
        context.arc(
          position.x,
          position.y,
          enemy.variant === "carrier" ? 4.3 : enemy.radius > 30 ? 2.9 : 1.65,
          0,
          TAU,
        );
        context.fill();
      }

      for (const powerup of this.powerups) {
        if (powerup.dead) continue;
        const position = mapPosition(powerup);
        context.save();
        context.translate(position.x, position.y);
        context.rotate(Math.PI / 4);
        context.fillStyle = powerupColor(powerup.kind);
        const size = powerup.kind === "superBomb" ? 5.6 : 4.4;
        context.fillRect(-size / 2, -size / 2, size, size);
        context.restore();
      }

      if (this.player && this.player.active) {
        const position = mapPosition(this.player);
        context.save();
        context.translate(position.x, position.y);
        context.rotate(this.player.angle);
        context.fillStyle = "#ff6bc5";
        context.shadowColor = "#ff4fbd";
        context.shadowBlur = this.glowBlur(6);
        context.beginPath();
        context.moveTo(4.8, 0);
        context.lineTo(-3.6, -2.7);
        context.lineTo(-2.1, 0);
        context.lineTo(-3.6, 2.7);
        context.closePath();
        context.fill();
        context.restore();
      }

      context.fillStyle = "rgba(232, 247, 255, 0.72)";
      context.font = '700 7px "SFMono-Regular", ui-monospace, monospace';
      context.textBaseline = "top";
      context.fillText("TACTICAL MAP", padding, 3);
    }

    drawGrid() {
      const context = this.context;
      const spacing = 44 * this.cameraZoom;
      const gridOffsetX = this.wrapValue(this.viewWidth / 2 - this.cameraX * this.cameraZoom, spacing);
      const gridOffsetY = this.wrapValue(this.viewHeight / 2 - this.cameraY * this.cameraZoom, spacing);
      const sunPosition = this.worldToScreen(this.centerX, this.centerY);
      context.save();
      context.lineWidth = 1;

      for (let x = gridOffsetX; x <= this.viewWidth; x += spacing) {
        const major = Math.round((x - gridOffsetX) / spacing) % 4 === 0;
        context.strokeStyle = major
          ? "rgba(255, 79, 189, 0.105)"
          : "rgba(150, 115, 190, 0.055)";
        context.beginPath();
        context.moveTo(x + 0.5, 0);
        context.lineTo(x + 0.5, this.viewHeight);
        context.stroke();
      }

      for (let y = gridOffsetY; y <= this.viewHeight; y += spacing) {
        const major = Math.round((y - gridOffsetY) / spacing) % 4 === 0;
        context.strokeStyle = major
          ? "rgba(255, 79, 189, 0.105)"
          : "rgba(150, 115, 190, 0.055)";
        context.beginPath();
        context.moveTo(0, y + 0.5);
        context.lineTo(this.viewWidth, y + 0.5);
        context.stroke();
      }

      context.setLineDash([4, 8]);
      for (let ring = 1; ring <= 4; ring += 1) {
        context.beginPath();
        context.arc(
          sunPosition.x,
          sunPosition.y,
          this.orbitRadius * ring * 0.5 * this.cameraZoom,
          0,
          TAU,
        );
        context.strokeStyle =
          ring === 2 ? "rgba(255, 216, 74, 0.15)" : "rgba(126, 93, 166, 0.1)";
        context.stroke();
      }

      context.setLineDash([7, 10]);
      for (const planet of this.planets) {
        context.beginPath();
        context.arc(
          sunPosition.x,
          sunPosition.y,
          planet.orbitRadius * this.cameraZoom,
          0,
          TAU,
        );
        context.strokeStyle = planet.orbitLineColor;
        context.lineWidth = 1.2;
        context.stroke();
      }

      context.setLineDash([]);
      context.fillStyle = "rgba(214, 195, 235, 0.5)";
      const starOffset = this.wrapValue(27 - this.cameraX * 0.14, 137);
      for (let x = starOffset; x < this.viewWidth; x += 137) {
        const y = this.wrapValue(x * 1.83 + 71 - this.cameraY * 0.14, this.viewHeight);
        context.fillRect(x, y, 1, 1);
      }
      context.restore();
    }

    drawOrbitProjection() {
      if (!this.player || !this.player.active || this.player.projectedOrbit.length < 2) return;

      const context = this.context;
      const path = this.player.projectedOrbit;
      const celestialCollision = this.player.projectedCelestialCollision;
      context.save();
      context.strokeStyle = celestialCollision ? "rgba(255, 38, 50, 0.98)" : "rgba(255, 68, 95, 0.42)";
      context.shadowColor = celestialCollision ? "rgba(255, 24, 36, 0.95)" : "rgba(255, 43, 82, 0.5)";
      context.shadowBlur = this.glowBlur(celestialCollision ? 12 : 5);
      context.lineWidth = celestialCollision ? 2.1 : 1.15;
      context.setLineDash([5, 5]);
      context.beginPath();

      for (let index = 0; index < path.length; index += 2) {
        const point = path[index];
        const previousPoint = path[index - 2];
        const position = this.worldToScreen(point.x, point.y);
        const wrapped = previousPoint && (
          Math.abs(point.x - previousPoint.x) > this.width / 2 ||
          Math.abs(point.y - previousPoint.y) > this.height / 2
        );
        if (index === 0 || wrapped) context.moveTo(position.x, position.y);
        else context.lineTo(position.x, position.y);
      }

      context.stroke();
      context.restore();
    }

    drawSun(time) {
      const context = this.context;
      const pulse = this.reducedMotion ? 1 : 1 + Math.sin(time * 2.2) * 0.035;
      const radius = this.sun.radius * pulse * this.cameraZoom;
      const position = this.worldToScreen(this.sun.x, this.sun.y);
      if (!this.isOnScreen(position, radius * 3)) return;
      if (!this.lowEffects) {
        const halo = context.createRadialGradient(
          position.x,
          position.y,
          radius * 0.15,
          position.x,
          position.y,
          radius * 2.7,
        );
        halo.addColorStop(0, "rgba(255, 250, 192, 0.95)");
        halo.addColorStop(0.22, "rgba(255, 216, 74, 0.72)");
        halo.addColorStop(0.55, "rgba(255, 157, 38, 0.16)");
        halo.addColorStop(1, "rgba(255, 128, 32, 0)");
        context.fillStyle = halo;
        context.beginPath();
        context.arc(position.x, position.y, radius * 2.7, 0, TAU);
        context.fill();
      }

      const core = this.lowEffects
        ? "#ffe76a"
        : (() => {
          const gradient = context.createRadialGradient(
            position.x - radius * 0.25,
            position.y - radius * 0.25,
            radius * 0.1,
            position.x,
            position.y,
            radius,
          );
          gradient.addColorStop(0, "#fffbe5");
          gradient.addColorStop(0.42, "#ffe76a");
          gradient.addColorStop(1, "#ffae28");
          return gradient;
        })();
      context.save();
      context.shadowColor = "#ffd84a";
      context.shadowBlur = this.glowBlur(30);
      context.fillStyle = core;
      context.beginPath();
      context.arc(position.x, position.y, radius, 0, TAU);
      context.fill();
      context.strokeStyle = "rgba(255, 251, 229, 0.72)";
      context.lineWidth = 1.2;
      context.stroke();
      context.restore();
    }

    drawPlanets(time) {
      for (const planet of this.planets) this.drawPlanet(planet, time);
    }

    drawPlanet(planet, time) {
      const context = this.context;
      const pulse = this.reducedMotion ? 1 : 1 + Math.sin(time * 1.35 + planet.x) * 0.02;
      const radius = planet.radius * pulse * this.cameraZoom;
      const position = this.worldToScreen(planet.x, planet.y);
      if (!this.isOnScreen(position, radius * 2.5)) return;

      if (!this.lowEffects) {
        const halo = context.createRadialGradient(
          position.x,
          position.y,
          radius * 0.2,
          position.x,
          position.y,
          radius * 2.35,
        );
        halo.addColorStop(0, planet.coreColor);
        halo.addColorStop(0.38, planet.edgeColor);
        halo.addColorStop(1, "rgba(35, 15, 86, 0)");
        context.fillStyle = halo;
        context.beginPath();
        context.arc(position.x, position.y, radius * 2.35, 0, TAU);
        context.fill();
      }

      if (planet.hasRings) {
        context.save();
        context.translate(position.x, position.y);
        context.rotate(-0.32);
        context.strokeStyle = "rgba(255, 232, 171, 0.78)";
        context.shadowColor = planet.coreColor;
        context.shadowBlur = this.glowBlur(10);
        context.lineWidth = Math.max(1.1, radius * 0.13);
        context.beginPath();
        context.ellipse(0, 0, radius * 1.65, radius * 0.52, 0, 0, TAU);
        context.stroke();
        context.restore();
      }

      const core = this.lowEffects
        ? planet.coreColor
        : (() => {
          const gradient = context.createRadialGradient(
            position.x - radius * 0.25,
            position.y - radius * 0.28,
            radius * 0.08,
            position.x,
            position.y,
            radius,
          );
          gradient.addColorStop(0, "#fff7ff");
          gradient.addColorStop(0.18, planet.coreColor);
          gradient.addColorStop(1, planet.edgeColor);
          return gradient;
        })();
      context.save();
      context.shadowColor = planet.coreColor;
      context.shadowBlur = this.glowBlur(18);
      context.fillStyle = core;
      context.beginPath();
      context.arc(position.x, position.y, radius, 0, TAU);
      context.fill();
      context.restore();

      context.save();
      context.beginPath();
      context.arc(position.x, position.y, radius * 0.97, 0, TAU);
      context.clip();
      if (planet.kind === "gas") {
        context.strokeStyle = planet.bandColor;
        context.lineWidth = Math.max(1.1, radius * 0.11);
        context.globalAlpha = 0.56;
        for (const offset of [-0.5, -0.15, 0.24, 0.58]) {
          context.beginPath();
          context.ellipse(
            position.x - radius * 0.08,
            position.y + radius * offset,
            radius * 0.96,
            radius * 0.24,
            -0.08,
            0,
            TAU,
          );
          context.stroke();
        }
      } else {
        context.fillStyle = "rgba(51, 28, 48, 0.28)";
        context.globalAlpha = 0.72;
        for (const crater of [[-0.28, -0.08, 0.18], [0.18, 0.28, 0.12], [0.24, -0.3, 0.08]]) {
          context.beginPath();
          context.arc(
            position.x + crater[0] * radius,
            position.y + crater[1] * radius,
            Math.max(1, crater[2] * radius),
            0,
            TAU,
          );
          context.fill();
        }
      }
      context.restore();

      context.save();
      context.strokeStyle = "rgba(255, 255, 255, 0.64)";
      context.lineWidth = 1.1;
      context.beginPath();
      context.arc(position.x, position.y, radius, 0, TAU);
      context.stroke();
      context.restore();
    }

    drawPlayer(time) {
      const player = this.player;
      if (player.invulnerable > 0 && Math.floor(time * 11) % 2 === 0) return;

      const context = this.context;
      context.save();
      context.translate(player.x, player.y);
      context.rotate(player.angle);
      context.globalAlpha = player.invulnerable > 0 ? 0.72 : 1;
      context.shadowColor = "#ff4fbd";
      context.shadowBlur = this.glowBlur(18);
      context.strokeStyle = "#ff89d4";
      context.fillStyle = "rgba(255, 79, 189, 0.22)";
      context.lineWidth = 1.25;

      if (player.shieldCharges > 0) {
        context.save();
        context.globalAlpha = 0.34;
        context.shadowBlur = this.glowBlur(12);
        context.lineWidth = 0.95;
        for (let index = 0; index < player.shieldCharges; index += 1) {
          const layer = SHIELD_LAYERS[index];
          context.strokeStyle = layer.color;
          context.shadowColor = layer.color;
          context.beginPath();
          context.arc(0, 0, 32 + index * 4 + Math.sin(time * 2 + index) * 0.6, 0, TAU);
          context.stroke();
        }
        context.restore();
      }

      if (player.thrusting) {
        context.fillStyle = "rgba(255, 232, 250, 0.9)";
        for (const y of [-11, 11]) {
          context.beginPath();
          context.moveTo(-24, y - 2.2);
          context.lineTo(-36 - Math.random() * 4, y);
          context.lineTo(-24, y + 2.2);
          context.closePath();
          context.fill();
        }
      }

      if (player.reversing) {
        context.fillStyle = "rgba(98, 233, 255, 0.82)";
        context.beginPath();
        context.moveTo(25, -5);
        context.lineTo(32, -2.5);
        context.lineTo(24, -1.5);
        context.closePath();
        context.fill();
        context.beginPath();
        context.moveTo(25, 5);
        context.lineTo(32, 2.5);
        context.lineTo(24, 1.5);
        context.closePath();
        context.fill();
      }

      context.fillStyle = "rgba(255, 79, 189, 0.2)";
      context.beginPath();
      context.moveTo(-13, -5);
      context.lineTo(5, -3.5);
      context.lineTo(8, 0);
      context.lineTo(5, 3.5);
      context.lineTo(-13, 5);
      context.closePath();
      context.fill();
      context.stroke();

      if (player.damage < 4) {
        context.beginPath();
        context.moveTo(-8, -4);
        context.lineTo(-15, -10);
        context.stroke();
      }
      if (player.damage < 3) {
        context.beginPath();
        context.moveTo(-8, 4);
        context.lineTo(-15, 10);
        context.stroke();
      }

      if (player.damage < 2) this.drawNacelle(context, -11);
      if (player.damage < 1) this.drawNacelle(context, 11);

      if (player.cargoPackage) {
        context.save();
        context.translate(-20, 0);
        context.shadowColor = "#ffd84a";
        context.shadowBlur = this.glowBlur(10);
        context.fillStyle = "rgba(255, 216, 74, 0.56)";
        context.strokeStyle = "#fff1a7";
        context.lineWidth = 1;
        context.fillRect(-4.5, -4.5, 9, 9);
        context.strokeRect(-4.5, -4.5, 9, 9);
        context.restore();
      }

      context.beginPath();
      context.ellipse(11, 0, 16.5, 10, 0, 0, TAU);
      context.fillStyle = "rgba(255, 79, 189, 0.25)";
      context.fill();
      context.stroke();

      context.beginPath();
      context.ellipse(12.5, 0, 5.2, 3.2, 0, 0, TAU);
      context.fillStyle = "rgba(255, 227, 246, 0.35)";
      context.fill();
      context.strokeStyle = "rgba(255, 218, 242, 0.92)";
      context.stroke();

      context.beginPath();
      context.moveTo(27, 0);
      context.lineTo(23, -1.8);
      context.lineTo(23, 1.8);
      context.closePath();
      context.fillStyle = "#fff4fb";
      context.fill();
      context.restore();
    }

    drawNacelle(context, y) {
      context.beginPath();
      context.roundRect(-27, y - 3, 20, 6, 3);
      context.fillStyle = "rgba(255, 79, 189, 0.2)";
      context.fill();
      context.strokeStyle = "#ff89d4";
      context.stroke();
      context.beginPath();
      context.arc(-7, y, 2, 0, TAU);
      context.fillStyle = "rgba(98, 233, 255, 0.72)";
      context.fill();
    }

    drawBullet(bullet) {
      const context = this.context;
      const isBomb = isBombKind(bullet.kind);
      const isSuperBomb = bullet.kind === "superBomb";
      const isEnemyBomb = bullet.kind === "enemyBomb";
      const color = isSuperBomb
        ? "#b87cff"
        : isBomb
        ? "#ffd84a"
        : isEnemyBomb
        ? "#ff725e"
        : bullet.owner === "player"
        ? "#ff9bdd"
        : "#62e9ff";
      context.save();
      context.strokeStyle = isSuperBomb
        ? "rgba(184, 124, 255, 0.82)"
        : isBomb
        ? "rgba(255, 216, 74, 0.72)"
        : isEnemyBomb
        ? "rgba(255, 114, 94, 0.76)"
        : bullet.owner === "player"
        ? "rgba(255, 79, 189, 0.58)"
        : "rgba(98, 233, 255, 0.52)";
      context.lineWidth = isSuperBomb ? 3.2 : isBomb || isEnemyBomb ? 2.1 : 1.25;
      context.beginPath();
      let started = false;
      let previousPoint = null;
      for (const point of [...bullet.trail, bullet]) {
        if (!started) {
          context.moveTo(point.x, point.y);
          started = true;
          previousPoint = point;
          continue;
        }
        if (
          Math.abs(point.x - previousPoint.x) > this.width / 2 ||
          Math.abs(point.y - previousPoint.y) > this.height / 2
        ) {
          context.moveTo(point.x, point.y);
        } else {
          context.lineTo(point.x, point.y);
        }
        previousPoint = point;
      }
      context.stroke();

      context.shadowColor = color;
      context.shadowBlur = this.glowBlur(
        isSuperBomb ? 28 : isBomb || isEnemyBomb ? 18 : 12,
      );
      context.fillStyle = color;
      context.beginPath();
      context.arc(bullet.x, bullet.y, bullet.radius, 0, TAU);
      context.fill();
      context.restore();
    }

    drawDebris(fragment) {
      const context = this.context;
      context.save();
      context.translate(fragment.x, fragment.y);
      context.rotate(fragment.angle);

      if (fragment.type === "shockwave") {
        const progress = 1 - clamp(fragment.ttl / fragment.maxTtl, 0, 1);
        context.globalAlpha = (1 - progress) * (fragment.isSuperBomb ? 0.84 : 0.62);
        context.strokeStyle = fragment.color;
        context.shadowColor = fragment.color;
        context.shadowBlur = this.glowBlur(fragment.isSuperBomb ? 32 : 16);
        context.lineWidth = fragment.isSuperBomb ? 5 : 2.4;
        context.beginPath();
        context.arc(0, 0, Math.max(4, fragment.maxRadius * progress), 0, TAU);
        context.stroke();
        context.restore();
        return;
      }

      context.globalAlpha = clamp(fragment.ttl / 0.45, 0, 1);

      if (fragment.type === "spark") {
        context.strokeStyle = fragment.color;
        context.shadowColor = fragment.color;
        context.shadowBlur = this.glowBlur(8);
        context.lineWidth = fragment.radius;
        context.beginPath();
        context.moveTo(-fragment.radius * 2, 0);
        context.lineTo(fragment.radius * 2, 0);
        context.stroke();
      } else {
        context.strokeStyle = "#ff89d4";
        context.fillStyle = "rgba(255, 79, 189, 0.24)";
        context.shadowColor = "#ff4fbd";
        context.shadowBlur = this.glowBlur(12);
        context.lineWidth = 1.2;
        if (fragment.piece === "saucer") {
          context.beginPath();
          context.arc(0, 0, 9, -1.2, 1.25);
          context.lineTo(-2, 0);
          context.closePath();
        } else if (fragment.piece === "portPylon" || fragment.piece === "starboardPylon") {
          context.beginPath();
          context.moveTo(-7, -2);
          context.lineTo(7, 2);
          context.lineTo(7, -2);
          context.lineTo(-7, 2);
          context.closePath();
        } else {
          context.beginPath();
          context.roundRect(-9, -2.5, 18, 5, 2.5);
        }
        context.fill();
        context.stroke();
      }

      context.restore();
    }

    drawSpaceStation(time) {
      const station = this.spaceStation;
      if (!station) return;

      const context = this.context;
      const shieldPulse = this.reducedMotion ? 1 : 1 + Math.sin(time * 2.4) * 0.035;
      context.save();
      context.translate(station.x, station.y);
      context.rotate(station.angle);

      context.save();
      context.globalAlpha = 0.42;
      context.strokeStyle = "#62e9ff";
      context.shadowColor = "#62e9ff";
      context.shadowBlur = this.glowBlur(16);
      context.lineWidth = 1.3;
      context.setLineDash([7, 6]);
      context.beginPath();
      context.arc(0, 0, station.shieldRadius * shieldPulse, 0, TAU);
      context.stroke();
      context.restore();

      context.shadowColor = "#dffaff";
      context.shadowBlur = this.glowBlur(10);
      context.fillStyle = "rgba(224, 245, 255, 0.94)";
      context.fillRect(-43, -2.4, 86, 4.8);
      context.fillStyle = "#4f92d8";
      for (const x of [-66, -43, 43, 66]) {
        context.fillRect(x - 9, -21, 18, 14);
        context.fillRect(x - 9, 7, 18, 14);
      }

      context.fillStyle = "#dffaff";
      context.fillRect(-17, -8, 34, 16);
      context.fillStyle = "#819bb4";
      context.fillRect(-26, -4.5, 52, 9);
      context.fillStyle = "#f7fdff";
      context.fillRect(-8, -12, 16, 24);
      context.fillStyle = "#ffb94d";
      context.fillRect(-2.2, -2.2, 4.4, 4.4);

      context.shadowBlur = 0;
      context.strokeStyle = "rgba(15, 54, 92, 0.9)";
      context.lineWidth = 0.8;
      for (const x of [-66, -43, 43, 66]) {
        context.strokeRect(x - 9, -21, 18, 14);
        context.strokeRect(x - 9, 7, 18, 14);
      }
      context.strokeRect(-17, -8, 34, 16);
      context.restore();
    }

    drawPowerup(powerup) {
      const context = this.context;
      const isSpread = powerup.kind === "spread";
      const isSuperBomb = powerup.kind === "superBomb";
      const isLife = powerup.kind === "life";
      const isExpiring = powerup.ttl < 10;
      const pulse = 1 + Math.sin(powerup.phase * 2.4) * 0.1;
      const opacity = isExpiring ? 0.38 + (Math.sin(powerup.phase * 9) + 1) * 0.28 : 1;
      const color = powerupColor(powerup.kind);

      context.save();
      context.translate(powerup.x, powerup.y);
      context.rotate(powerup.phase * 0.55);
      context.scale(pulse, pulse);
      context.globalAlpha = opacity;
      context.shadowColor = color;
      context.shadowBlur = this.glowBlur(isSuperBomb ? 26 : 18);
      context.strokeStyle = color;
      context.fillStyle = isSpread
        ? "rgba(255, 79, 189, 0.22)"
        : isSuperBomb
        ? "rgba(184, 124, 255, 0.25)"
        : isLife
        ? "rgba(121, 255, 155, 0.22)"
        : "rgba(255, 216, 74, 0.2)";
      context.lineWidth = isSuperBomb ? 2 : 1.4;

      context.beginPath();
      context.moveTo(0, -12);
      context.lineTo(12, 0);
      context.lineTo(0, 12);
      context.lineTo(-12, 0);
      context.closePath();
      context.fill();
      context.stroke();

      context.shadowBlur = 0;
      context.fillStyle = color;
      if (isSpread) {
        for (const offset of [-4, 0, 4]) {
          context.beginPath();
          context.arc(offset, 0, 1.6, 0, TAU);
          context.fill();
        }
      } else if (isLife) {
        context.fillRect(-5.5, -1.6, 11, 3.2);
        context.fillRect(-1.6, -5.5, 3.2, 11);
        context.fillStyle = "#f0fff3";
        context.beginPath();
        context.arc(0, 0, 1.5, 0, TAU);
        context.fill();
      } else if (!isSuperBomb) {
        context.beginPath();
        context.arc(0, 0, 4.2, 0, TAU);
        context.fill();
        context.fillStyle = "#fff9d3";
        context.beginPath();
        context.arc(0, 0, 1.5, 0, TAU);
        context.fill();
      } else {
        context.rotate(Math.PI / 4);
        context.fillRect(-5, -1.5, 10, 3);
        context.fillRect(-1.5, -5, 3, 10);
        context.fillStyle = "#f4e5ff";
        context.beginPath();
        context.arc(0, 0, 2.1, 0, TAU);
        context.fill();
      }
      context.restore();
    }

    syncHud() {
      const scoreText = String(this.score).padStart(4, "0");
      const hullPips = Array.from({ length: PLAYER_HULL_MAX }, (_, index) =>
        index < this.hull ? "●" : "○",
      ).join(" ");
      const shieldCount = this.player && this.player.active ? this.player.shieldCharges : 0;
      const bombCount = this.player && this.player.active ? this.player.bombCharges : 0;
      const superBombCount = this.player && this.player.active ? this.player.superBombCharges : 0;
      const shieldPips = Array.from({ length: 3 }, (_, index) => {
        const layer = SHIELD_LAYERS[index];
        const pip = index < shieldCount ? "◈" : "◇";
        return `<span class="shield-pip shield-pip--${layer.name} ${index < shieldCount ? "is-active" : ""}">${pip}</span>`;
      }).join(" ");
      const lifePips = Array.from({ length: Math.max(3, this.lives) }, (_, index) =>
        index < this.lives ? "◆" : "◇",
      ).join(" ");

      this.elements.score.textContent = scoreText;
      this.syncSpeedDisplay();
      this.elements.hull.textContent = hullPips;
      this.elements.hull.setAttribute("aria-label", `Hull ${this.hull} of ${PLAYER_HULL_MAX}`);
      this.elements.shield.innerHTML = shieldPips;
      this.elements.shield.setAttribute("aria-label", `${shieldCount} shields active`);
      this.elements.bombs.textContent = `${bombCount} / ${superBombCount}`;
      this.elements.bombs.setAttribute(
        "aria-label",
        `${bombCount} bombs and ${superBombCount} superbombs ready`,
      );
      this.elements.lives.textContent = lifePips;
      this.elements.lives.setAttribute("aria-label", `${this.lives} lives remaining`);
      this.updateMissionDisplay();
    }

    syncSoundStatus() {
      if (!this.elements.soundStatus) return;
      this.elements.soundStatus.textContent = this.muted ? "off" : "on";
      this.elements.soundStatus.setAttribute(
        "aria-label",
        this.muted ? "Sound off" : "Sound on",
      );
    }

    startBackgroundMusic() {
      const music = this.backgroundMusic;
      if (!music || this.muted) return;
      music.muted = false;
      music.volume = BACKGROUND_MUSIC_GAIN;
      const playAttempt = music.play();
      if (playAttempt && typeof playAttempt.catch === "function") {
        // A future key press or Start button activation will retry if a browser
        // temporarily blocks this first playback attempt.
        playAttempt.catch(() => {});
      }
    }

    syncBackgroundMusic() {
      if (!this.backgroundMusic) return;
      this.backgroundMusic.muted = this.muted;
      this.backgroundMusic.volume = BACKGROUND_MUSIC_GAIN;
      if (!this.muted) this.startBackgroundMusic();
    }

    showLevelToast() {
      this.showToast(`Speed level ${this.currentLevel.number} // ${this.currentLevel.name}`);
    }

    showToast(message) {
      clearTimeout(this.levelToastTimer);
      this.elements.levelToast.textContent = message;
      this.elements.levelToast.classList.add("is-visible");
      this.levelToastTimer = window.setTimeout(() => {
        this.elements.levelToast.classList.remove("is-visible");
      }, 1450);
    }

    flashDamage() {
      if (this.reducedMotion) return;
      clearTimeout(this.damageFlashTimer);
      this.elements.screenFlash.classList.remove("is-active");
      void this.elements.screenFlash.offsetWidth;
      this.elements.screenFlash.classList.add("is-active");
      this.damageFlashTimer = window.setTimeout(() => {
        this.elements.screenFlash.classList.remove("is-active");
      }, 190);
    }

    announce(message) {
      this.elements.announcements.textContent = message;
    }

    ensureAudio() {
      if (!this.audioContext) {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) return null;
        try {
          this.audioContext = new AudioContextClass();
        } catch (error) {
          this.audioContext = null;
          return null;
        }
      }

      if (this.audioContext.state === "suspended") {
        const resumeResult = this.audioContext.resume();
        if (resumeResult && typeof resumeResult.catch === "function") {
          resumeResult.catch(() => {});
        }
      }
      return this.audioContext;
    }

    playSound(kind) {
      if (this.muted || !this.audioContext) return;
      const audio = this.audioContext;
      if (audio.state === "suspended") {
        const resumeResult = audio.resume();
        if (resumeResult && typeof resumeResult.then === "function") {
          resumeResult.then(() => this.playSound(kind)).catch(() => {});
        }
        return;
      }
      if (audio.state && audio.state !== "running") return;
      const now = audio.currentTime;

      const tone = (type, startFrequency, endFrequency, duration, volume, delay = 0) => {
        const oscillator = audio.createOscillator();
        const gain = audio.createGain();
        const startsAt = now + delay;
        oscillator.type = type;
        oscillator.frequency.setValueAtTime(startFrequency, startsAt);
        oscillator.frequency.exponentialRampToValueAtTime(
          Math.max(20, endFrequency),
          startsAt + duration,
        );
        gain.gain.setValueAtTime(0.0001, startsAt);
        gain.gain.exponentialRampToValueAtTime(volume, startsAt + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.0001, startsAt + duration);
        oscillator.connect(gain);
        gain.connect(audio.destination);
        oscillator.start(startsAt);
        oscillator.stop(startsAt + duration + 0.02);
      };

      if (kind === "shoot") {
        tone("sawtooth", 780, 250, 0.095, 0.075);
      } else if (kind === "bombLaunch") {
        tone("triangle", 230, 85, 0.24, 0.09);
      } else if (kind === "superBombLaunch") {
        tone("sawtooth", 155, 48, 0.34, 0.12);
        tone("triangle", 310, 96, 0.28, 0.07, 0.04);
      } else if (kind === "enemyShoot") {
        tone("square", 330, 150, 0.11, 0.026);
      } else if (kind === "enemyBomb") {
        tone("triangle", 180, 64, 0.32, 0.065);
      } else if (kind === "pickup") {
        tone("sine", 440, 880, 0.16, 0.07);
        tone("triangle", 660, 1320, 0.2, 0.045, 0.05);
      } else if (kind === "hit") {
        tone("square", 190, 72, 0.16, 0.065);
        tone("triangle", 520, 120, 0.12, 0.035, 0.018);
      } else if (kind === "shieldHit") {
        tone("sine", 980, 420, 0.19, 0.075);
        tone("triangle", 1420, 620, 0.15, 0.042, 0.025);
      } else if (kind === "explosion") {
        tone("sawtooth", 180, 32, 0.48, 0.13);
        tone("triangle", 510, 68, 0.3, 0.065, 0.03);
      } else if (kind === "superExplosion") {
        tone("sawtooth", 104, 18, 0.72, 0.18);
        tone("triangle", 260, 38, 0.55, 0.11, 0.04);
      } else if (kind === "collision") {
        tone("sawtooth", 125, 34, 0.42, 0.1);
        tone("square", 72, 24, 0.5, 0.055, 0.035);
      }
    }
  }

  window.SpacewarGame = SpacewarGame;
  document.addEventListener("DOMContentLoaded", () => {
    window.spacewarGame = new SpacewarGame();
  });
})();
