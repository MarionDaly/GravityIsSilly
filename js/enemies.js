(function enemiesModule() {
  "use strict";

  const TAU = Math.PI * 2;
  const KILOMETERS_PER_WORLD_UNIT = 0.42;
  const ENGAGEMENT_RANGE_MULTIPLIER = 1.35;
  // Enemies use the same velocity units as the player. Their engines are
  // intentionally powerful enough to reach this cap while pursuing, rather
  // than spending most of an encounter below it.
  const ENEMY_TOP_SPEED = 290 / KILOMETERS_PER_WORLD_UNIT;
  const ENEMY_VARIANTS = Object.freeze({
    scout: Object.freeze({
      radius: 17,
      collisionRadius: 15,
      maxSpeed: ENEMY_TOP_SPEED,
      hull: 1,
      scoreValue: 2,
      muzzleDistance: 22,
      effectColor: "#62e9ff",
      turnRate: 2.15,
      thrustPower: 165,
      engageRange: 650,
      fireDelayMin: 0.78,
      fireDelayMax: 1.22,
      usesLevelFireRate: true,
      isLarge: false,
    }),
    heavy: Object.freeze({
      radius: 31,
      collisionRadius: 27,
      maxSpeed: ENEMY_TOP_SPEED,
      hull: 3,
      scoreValue: 7,
      muzzleDistance: 38,
      effectColor: "#ffad5b",
      turnRate: 1.48,
      thrustPower: 142,
      engageRange: 760,
      fireDelayMin: 1.12,
      fireDelayMax: 1.55,
      usesLevelFireRate: true,
      isLarge: true,
    }),
    bomber: Object.freeze({
      radius: 27,
      collisionRadius: 23,
      maxSpeed: ENEMY_TOP_SPEED,
      hull: 1,
      scoreValue: 5,
      muzzleDistance: 32,
      effectColor: "#ff725e",
      turnRate: 1.7,
      thrustPower: 155,
      engageRange: 820,
      fireDelayMin: 2.35,
      fireDelayMax: 3.1,
      usesLevelFireRate: false,
      isLarge: true,
    }),
    destroyer: Object.freeze({
      radius: 42,
      collisionRadius: 35,
      maxSpeed: ENEMY_TOP_SPEED,
      hull: 5,
      scoreValue: 18,
      muzzleDistance: 51,
      effectColor: "#b78cff",
      turnRate: 1.22,
      thrustPower: 135,
      engageRange: 950,
      fireDelayMin: 2.5,
      fireDelayMax: 3.3,
      usesLevelFireRate: false,
      isLarge: true,
    }),
    carrier: Object.freeze({
      radius: 62,
      collisionRadius: 52,
      maxSpeed: ENEMY_TOP_SPEED,
      hull: 30,
      hullRegenInterval: 10,
      dartLaunchInterval: 20,
      dartLaunchCount: 3,
      scoreValue: 60,
      muzzleDistance: 71,
      effectColor: "#a9ff7c",
      turnRate: 0.8,
      thrustPower: 120,
      engageRange: 1150,
      fireDelayMin: 2.25,
      fireDelayMax: 3,
      usesLevelFireRate: false,
      isLarge: true,
    }),
    dart: Object.freeze({
      radius: 10,
      collisionRadius: 8,
      maxSpeed: ENEMY_TOP_SPEED,
      hull: 1,
      scoreValue: 3,
      muzzleDistance: 14,
      effectColor: "#ff8dce",
      turnRate: 3.25,
      thrustPower: 205,
      engageRange: 560,
      fireDelayMin: 1.05,
      fireDelayMax: 1.55,
      usesLevelFireRate: false,
      isLarge: false,
    }),
  });

  function random(min, max) {
    return min + Math.random() * (max - min);
  }

  function normalizeAngle(angle) {
    return Math.atan2(Math.sin(angle), Math.cos(angle));
  }

  function enemyStats(variant) {
    return ENEMY_VARIANTS[variant] || ENEMY_VARIANTS.scout;
  }

  function chooseOrbitPrimary(world) {
    const planets = world.planets || [];
    if (!planets.length || Math.random() < 0.42) return world.sun;
    return planets[Math.floor(Math.random() * planets.length)];
  }

  function orbitBounds(world, primary, isHeavy = false) {
    const aroundSun = primary.type === "sun";
    const minimum = Math.max(
      primary.radius * (isHeavy ? 5.2 : 4.1),
      world.viewShortSide * (aroundSun ? 0.72 : 0.48),
    );
    const maximum = aroundSun
      ? world.shortSide * (isHeavy ? 0.33 : 0.39)
      : world.shortSide * (isHeavy ? 0.12 : 0.145);
    return { minimum, maximum: Math.max(minimum + 220, maximum) };
  }

  function orbitalPosition(world, primary, minimum, maximum) {
    const angle = random(0, TAU);
    const radius = Math.sqrt(random(minimum * minimum, maximum * maximum));
    return {
      x: primary.x + Math.cos(angle) * radius,
      y: primary.y + Math.sin(angle) * radius,
      radius,
    };
  }

  function createAsteroid(world, options = {}) {
    const inAsteroidBelt =
      typeof options.inAsteroidBelt === "boolean"
        ? options.inAsteroidBelt
        : Boolean(world.asteroidBelt && Math.random() < 0.74);
    const spawnNearPlayer = Boolean(options.nearPlayer && world.player && world.player.active);
    const primary = inAsteroidBelt || spawnNearPlayer ? world.sun : chooseOrbitPrimary(world);
    const bounds = inAsteroidBelt
      ? world.asteroidBelt
      : orbitBounds(world, primary);
    const position = spawnNearPlayer
      ? (() => {
        const angle = random(0, TAU);
        const minimum = Math.max(world.viewShortSide * 0.38, world.player.radius + 150);
        const maximum = Math.max(minimum + 120, world.viewShortSide * 1.6);
        const distance = Math.sqrt(random(minimum * minimum, maximum * maximum));
        return {
          x: world.wrapValue(world.player.x + Math.cos(angle) * distance, world.width),
          y: world.wrapValue(world.player.y + Math.sin(angle) * distance, world.height),
          radius: distance,
        };
      })()
      : orbitalPosition(world, primary, bounds.minimum, bounds.maximum);
    const direction = Math.random() < 0.82 ? 1 : -1;
    const orbit = world.makeOrbitVelocity(
      position.x,
      position.y,
      random(0.78, 1.12),
      direction,
      primary,
    );
    const radius = inAsteroidBelt
      ? random(10, 29)
      : spawnNearPlayer
      ? random(9, 22)
      : random(16, 36);
    const vertexCount = Math.floor(random(7, 12));
    const vertices = [];

    for (let index = 0; index < vertexCount; index += 1) {
      vertices.push({
        angle: (index / vertexCount) * TAU,
        radius: random(0.72, 1.08),
      });
    }

    return {
      type: "asteroid",
      x: world.wrapValue(position.x, world.width),
      y: world.wrapValue(position.y, world.height),
      vx: orbit.vx + random(-16, 16),
      vy: orbit.vy + random(-16, 16),
      radius,
      collisionRadius: radius * 0.82,
      angle: random(0, TAU),
      spin: random(-0.55, 0.55),
      vertices,
      maxSpeed: 245,
      orbitPrimaryId: primary.id,
      inAsteroidBelt,
      spawnedNearPlayer: spawnNearPlayer,
      dead: false,
    };
  }

  function createEnemy(world, level, variant = "scout", primaryOverride = null) {
    const stats = enemyStats(variant);
    const primary = primaryOverride || chooseOrbitPrimary(world);
    const bounds = orbitBounds(world, primary, stats.isLarge);
    const position = orbitalPosition(world, primary, bounds.minimum, bounds.maximum);
    const direction = Math.random() < (stats.isLarge ? 0.86 : 0.72) ? 1 : -1;
    const orbit = world.makeOrbitVelocity(
      position.x,
      position.y,
      random(stats.isLarge ? 0.82 : 0.86, stats.isLarge ? 1.01 : 1.08),
      direction,
      primary,
    );
    const fireScale = stats.usesLevelFireRate ? level.enemyFireInterval : 1;
    const fireInterval = random(stats.fireDelayMin, stats.fireDelayMax) * fireScale;

    return {
      type: "enemy",
      variant,
      x: world.wrapValue(position.x, world.width),
      y: world.wrapValue(position.y, world.height),
      vx: orbit.vx,
      vy: orbit.vy,
      angle: Math.atan2(orbit.vy, orbit.vx),
      radius: stats.radius,
      collisionRadius: stats.collisionRadius,
      maxSpeed: stats.maxSpeed,
      hull: stats.hull,
      maxHull: stats.hull,
      scoreValue: stats.scoreValue,
      muzzleDistance: stats.muzzleDistance,
      effectColor: stats.effectColor,
      turnRate: stats.turnRate,
      thrustPower: stats.thrustPower,
      engageRange: stats.engageRange * ENGAGEMENT_RANGE_MULTIPLIER,
      fireInterval,
      // Close enemies should threaten the player immediately instead of all
      // starting with a full firing delay after they enter the scene.
      fireCooldown: fireInterval * random(0.35, 0.65),
      burstShotsRemaining: 0,
      burstCooldown: 0,
      hullRegenInterval: stats.hullRegenInterval || 0,
      hullRegenTimer: stats.hullRegenInterval || 0,
      dartLaunchInterval: stats.dartLaunchInterval || 0,
      dartLaunchCount: stats.dartLaunchCount || 0,
      launchCooldown: stats.dartLaunchInterval || 0,
      thrusting: false,
      phase: random(0, TAU),
      hitFlash: 0,
      chasingPlayer: false,
      orbitPrimaryId: primary.id,
      dead: false,
    };
  }

  function createCarrierDart(world, carrier, level) {
    const stats = enemyStats("dart");
    const launchAngle = carrier.angle + random(-0.32, 0.32);
    const forwardX = Math.cos(launchAngle);
    const forwardY = Math.sin(launchAngle);
    const launchDistance = carrier.radius + stats.radius + 7;
    const fireInterval = random(stats.fireDelayMin, stats.fireDelayMax);

    return {
      type: "enemy",
      variant: "dart",
      x: world.wrapValue(carrier.x + forwardX * launchDistance, world.width),
      y: world.wrapValue(carrier.y + forwardY * launchDistance, world.height),
      vx: carrier.vx + forwardX * 215,
      vy: carrier.vy + forwardY * 215,
      angle: launchAngle,
      radius: stats.radius,
      collisionRadius: stats.collisionRadius,
      maxSpeed: stats.maxSpeed,
      hull: stats.hull,
      maxHull: stats.hull,
      scoreValue: stats.scoreValue,
      muzzleDistance: stats.muzzleDistance,
      effectColor: stats.effectColor,
      turnRate: stats.turnRate,
      thrustPower: stats.thrustPower,
      engageRange: stats.engageRange * ENGAGEMENT_RANGE_MULTIPLIER,
      fireInterval,
      fireCooldown: fireInterval * random(0.25, 0.5),
      burstShotsRemaining: 0,
      burstCooldown: 0,
      launchCooldown: 0,
      thrusting: true,
      phase: random(0, TAU),
      hitFlash: 0,
      chasingPlayer: false,
      orbitPrimaryId: carrier.orbitPrimaryId,
      launchedByCarrier: true,
      dead: false,
    };
  }

  function updateEnemy(enemy, world, dt, level, passive = false) {
    if (enemy.dead) return;

    enemy.fireCooldown -= dt;
    enemy.phase += dt * 1.7;
    enemy.hitFlash = Math.max(0, enemy.hitFlash - dt);
    if (enemy.burstShotsRemaining > 0) enemy.burstCooldown -= dt;

    let desiredAngle = enemy.angle;
    let distanceToPlayer = Infinity;
    let velocityError = 0;
    let firingAngle = null;

    if (!passive && world.player && world.player.active) {
      const delta = world.shortestDelta(enemy, world.player);
      distanceToPlayer = Math.hypot(delta.x, delta.y);
      const leadSeconds = Math.min(0.55, distanceToPlayer / 720);
      const leadX = delta.x + world.player.vx * leadSeconds;
      const leadY = delta.y + world.player.vy * leadSeconds;
      const leadDistance = Math.max(1, Math.hypot(leadX, leadY));
      // Match the player's velocity plus a closing speed that falls as the
      // range closes. The difference vector naturally points rearward when
      // an enemy is arriving too fast, so ships brake instead of overshooting.
      const desiredClosingSpeed = Math.min(220, Math.max(28, distanceToPlayer * 0.26));
      const desiredVelocityX = world.player.vx + (leadX / leadDistance) * desiredClosingSpeed;
      const desiredVelocityY = world.player.vy + (leadY / leadDistance) * desiredClosingSpeed;
      const velocityErrorX = desiredVelocityX - enemy.vx;
      const velocityErrorY = desiredVelocityY - enemy.vy;
      velocityError = Math.hypot(velocityErrorX, velocityErrorY);
      if (velocityError > 8) {
        desiredAngle = Math.atan2(velocityErrorY, velocityErrorX);
      }

      // Flight control matches velocity, but gun control must lead the ship's
      // actual position. Blending the two gives enemies a stable firing posture
      // rather than demanding that their thrust vector be perfectly aligned.
      const projectileSpeed = enemy.variant === "bomber" ? 170 : 820;
      const firingLeadSeconds = Math.min(
        enemy.variant === "bomber" ? 1.2 : 0.8,
        distanceToPlayer / projectileSpeed,
      );
      const firingDeltaX = delta.x + world.player.vx * firingLeadSeconds;
      const firingDeltaY = delta.y + world.player.vy * firingLeadSeconds;
      firingAngle = Math.atan2(firingDeltaY, firingDeltaX);
      if (distanceToPlayer < enemy.engageRange * 1.15) {
        const aimBias = distanceToPlayer < enemy.engageRange ? 0.82 : 0.5;
        desiredAngle += normalizeAngle(firingAngle - desiredAngle) * aimBias;
      }
    }

    if (!passive) {
      const nearbyCelestial = world.nearestCelestialBody(enemy);
      const nearbyDx = enemy.x - nearbyCelestial.body.x;
      const nearbyDy = enemy.y - nearbyCelestial.body.y;
      if (nearbyCelestial.distance < nearbyCelestial.body.radius * 3.2) {
        desiredAngle = Math.atan2(nearbyDy, nearbyDx) + Math.PI * 0.18;
      }
    }

    const turnDelta = normalizeAngle(desiredAngle - enemy.angle);
    const turnBonus = enemy.variant === "scout" || enemy.variant === "dart"
      ? level.number * 0.09
      : 0;
    const maxTurn = (enemy.turnRate + turnBonus) * dt;
    enemy.angle += Math.max(-maxTurn, Math.min(maxTurn, turnDelta));

    enemy.thrusting = !passive && Math.abs(turnDelta) < 1.3 && velocityError > 8;
    const acceleration = enemy.thrusting
      ? enemy.thrustPower + (enemy.variant === "scout" || enemy.variant === "dart" ? level.number * 5 : level.number * 2)
      : 0;
    world.integrateBody(
      enemy,
      dt,
      Math.cos(enemy.angle) * acceleration,
      Math.sin(enemy.angle) * acceleration,
    );

    const firingCone = enemy.variant === "carrier"
      ? 0.98
      : enemy.variant === "bomber"
      ? 0.86
      : enemy.variant === "destroyer"
      ? 0.78
      : 0.7;
    const aimError = firingAngle === null
      ? Infinity
      : Math.abs(normalizeAngle(firingAngle - enemy.angle));
    const canFire =
      !passive &&
      world.player &&
      world.player.active &&
      distanceToPlayer < Math.min(world.shortSide * 0.68, enemy.engageRange) &&
      aimError < firingCone;

    if (enemy.variant === "destroyer" && enemy.burstShotsRemaining > 0) {
      if (canFire && enemy.burstCooldown <= 0) {
        world.fireEnemyBullet(enemy);
        enemy.burstShotsRemaining -= 1;
        enemy.burstCooldown = 0.15;
      }
    } else if (canFire && enemy.fireCooldown <= 0) {
      world.fireEnemyBullet(enemy);
      if (enemy.variant === "destroyer") {
        enemy.burstShotsRemaining = 2;
        enemy.burstCooldown = 0.15;
        enemy.fireCooldown = enemy.fireInterval;
      } else {
        enemy.fireCooldown = enemy.fireInterval * random(0.62, 0.86);
      }
    }

    if (enemy.variant === "carrier") {
      if (enemy.hull < enemy.maxHull) {
        enemy.hullRegenTimer -= dt;
        if (enemy.hullRegenTimer <= 0) {
          enemy.hull = Math.min(enemy.maxHull, enemy.hull + 1);
          enemy.hullRegenTimer += enemy.hullRegenInterval;
          enemy.hitFlash = 0.16;
        }
      } else {
        enemy.hullRegenTimer = enemy.hullRegenInterval;
      }

      if (!passive) {
        enemy.launchCooldown -= dt;
        if (enemy.launchCooldown <= 0) {
          for (let index = 0; index < enemy.dartLaunchCount; index += 1) {
            world.launchCarrierDart(enemy);
          }
          enemy.launchCooldown = enemy.dartLaunchInterval;
        }
      }
    }
  }

  function drawAsteroid(context, asteroid, lowEffects = false) {
    context.save();
    context.translate(asteroid.x, asteroid.y);
    context.rotate(asteroid.angle);
    context.beginPath();
    asteroid.vertices.forEach((vertex, index) => {
      const x = Math.cos(vertex.angle) * asteroid.radius * vertex.radius;
      const y = Math.sin(vertex.angle) * asteroid.radius * vertex.radius;
      if (index === 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    });
    context.closePath();
    context.fillStyle = "rgba(83, 69, 107, 0.52)";
    context.strokeStyle = "rgba(188, 171, 215, 0.9)";
    context.lineWidth = 1.25;
    context.shadowColor = "rgba(164, 128, 210, 0.45)";
    context.shadowBlur = lowEffects ? 0 : 8;
    context.fill();
    context.stroke();

    context.shadowBlur = 0;
    context.strokeStyle = "rgba(218, 204, 235, 0.22)";
    context.lineWidth = 0.8;
    context.beginPath();
    context.moveTo(-asteroid.radius * 0.35, -asteroid.radius * 0.14);
    context.lineTo(asteroid.radius * 0.08, asteroid.radius * 0.08);
    context.lineTo(asteroid.radius * 0.33, -asteroid.radius * 0.18);
    context.moveTo(-asteroid.radius * 0.04, asteroid.radius * 0.08);
    context.lineTo(-asteroid.radius * 0.22, asteroid.radius * 0.4);
    context.stroke();
    context.restore();
  }

  function drawEnemy(context, enemy, lowEffects = false) {
    if (enemy.variant === "heavy") {
      drawHeavyEnemy(context, enemy, lowEffects);
      return;
    }
    if (enemy.variant === "bomber") {
      drawBomberEnemy(context, enemy, lowEffects);
      return;
    }
    if (enemy.variant === "destroyer") {
      drawDestroyerEnemy(context, enemy, lowEffects);
      return;
    }
    if (enemy.variant === "carrier") {
      drawCarrierEnemy(context, enemy, lowEffects);
      return;
    }
    if (enemy.variant === "dart") {
      drawDartEnemy(context, enemy, lowEffects);
      return;
    }

    context.save();
    context.translate(enemy.x, enemy.y);
    context.rotate(enemy.angle);
    context.shadowColor = "#62e9ff";
    context.shadowBlur = lowEffects ? 0 : 13;
    context.fillStyle = "rgba(98, 233, 255, 0.2)";
    context.strokeStyle = "#7df0ff";
    context.lineWidth = 1.35;

    context.beginPath();
    context.moveTo(19, 0);
    context.lineTo(-11, -12);
    context.lineTo(-6, -3);
    context.lineTo(-18, 0);
    context.lineTo(-6, 3);
    context.lineTo(-11, 12);
    context.closePath();
    context.fill();
    context.stroke();

    context.beginPath();
    context.ellipse(2, 0, 8, 4.5, 0, 0, TAU);
    context.fillStyle = "rgba(98, 233, 255, 0.34)";
    context.fill();
    context.stroke();

    if (enemy.thrusting) {
      const flicker = 7 + Math.sin(enemy.phase * 9) * 2;
      context.beginPath();
      context.moveTo(-17, -2.4);
      context.lineTo(-17 - flicker, 0);
      context.lineTo(-17, 2.4);
      context.strokeStyle = "rgba(255, 216, 74, 0.9)";
      context.stroke();
    }

    context.restore();
  }

  function drawHullMeter(context, enemy, segments, startX, y, spacing, color) {
    const filledSegments = Math.ceil((enemy.hull / enemy.maxHull) * segments);
    context.shadowBlur = 0;
    for (let index = 0; index < segments; index += 1) {
      context.beginPath();
      context.arc(startX + index * spacing, y, 1.8, 0, TAU);
      context.fillStyle = index < filledSegments ? color : "rgba(255, 255, 255, 0.16)";
      context.fill();
    }
  }

  function drawBomberEnemy(context, enemy, lowEffects) {
    const isHit = enemy.hitFlash > 0;
    context.save();
    context.translate(enemy.x, enemy.y);
    context.rotate(enemy.angle);
    context.shadowColor = isHit ? "#fff0e8" : "#ff725e";
    context.shadowBlur = lowEffects ? 0 : isHit ? 20 : 15;
    context.fillStyle = isHit ? "rgba(255, 241, 230, 0.54)" : "rgba(255, 89, 72, 0.24)";
    context.strokeStyle = isHit ? "#fff3e8" : "#ff9d86";
    context.lineWidth = 1.65;

    context.beginPath();
    context.moveTo(30, 0);
    context.lineTo(4, -15);
    context.lineTo(-23, -11);
    context.lineTo(-14, 0);
    context.lineTo(-23, 11);
    context.lineTo(4, 15);
    context.closePath();
    context.fill();
    context.stroke();

    context.beginPath();
    context.ellipse(5, 0, 10, 5, 0, 0, TAU);
    context.fillStyle = "rgba(255, 199, 140, 0.48)";
    context.fill();
    context.stroke();

    context.beginPath();
    context.arc(-11, 0, 5.2, 0, TAU);
    context.fillStyle = "rgba(255, 114, 94, 0.72)";
    context.fill();
    context.strokeStyle = "#ffe0bf";
    context.lineWidth = 1;
    context.stroke();

    if (enemy.thrusting) {
      context.beginPath();
      context.moveTo(-22, -3);
      context.lineTo(-33 - Math.sin(enemy.phase * 9) * 3, 0);
      context.lineTo(-22, 3);
      context.strokeStyle = "rgba(255, 216, 74, 0.9)";
      context.lineWidth = 1.8;
      context.stroke();
    }
    context.restore();
  }

  function drawDestroyerEnemy(context, enemy, lowEffects) {
    const isHit = enemy.hitFlash > 0 && Math.floor(enemy.hitFlash * 30) % 2 === 0;
    context.save();
    context.translate(enemy.x, enemy.y);
    context.rotate(enemy.angle);
    context.shadowColor = isHit ? "#fff4ff" : "#b78cff";
    context.shadowBlur = lowEffects ? 0 : isHit ? 24 : 19;
    context.fillStyle = isHit ? "rgba(255, 245, 255, 0.5)" : "rgba(151, 91, 255, 0.24)";
    context.strokeStyle = isHit ? "#fff4ff" : "#d4bcff";
    context.lineWidth = 1.9;

    context.beginPath();
    context.moveTo(49, 0);
    context.lineTo(21, -22);
    context.lineTo(-24, -22);
    context.lineTo(-39, -11);
    context.lineTo(-31, 0);
    context.lineTo(-39, 11);
    context.lineTo(-24, 22);
    context.lineTo(21, 22);
    context.closePath();
    context.fill();
    context.stroke();

    context.beginPath();
    context.moveTo(26, -15);
    context.lineTo(6, 0);
    context.lineTo(26, 15);
    context.moveTo(-27, -10);
    context.lineTo(6, 0);
    context.lineTo(-27, 10);
    context.strokeStyle = "rgba(240, 222, 255, 0.84)";
    context.lineWidth = 1.05;
    context.stroke();

    context.beginPath();
    context.ellipse(20, 0, 12, 7, 0, 0, TAU);
    context.fillStyle = "rgba(213, 190, 255, 0.44)";
    context.fill();
    context.stroke();
    drawHullMeter(context, enemy, 5, -18, -29, 8, "#e8d7ff");
    context.restore();
  }

  function drawCarrierEnemy(context, enemy, lowEffects) {
    const isHit = enemy.hitFlash > 0 && Math.floor(enemy.hitFlash * 26) % 2 === 0;
    context.save();
    context.translate(enemy.x, enemy.y);
    context.rotate(enemy.angle);
    context.shadowColor = isHit ? "#f0ffe5" : "#a9ff7c";
    context.shadowBlur = lowEffects ? 0 : isHit ? 28 : 23;
    context.fillStyle = isHit ? "rgba(239, 255, 229, 0.52)" : "rgba(93, 221, 113, 0.22)";
    context.strokeStyle = isHit ? "#f4ffe9" : "#c6ff9f";
    context.lineWidth = 2.1;

    context.beginPath();
    context.moveTo(73, 0);
    context.lineTo(46, -27);
    context.lineTo(-42, -27);
    context.lineTo(-63, -15);
    context.lineTo(-56, 0);
    context.lineTo(-63, 15);
    context.lineTo(-42, 27);
    context.lineTo(46, 27);
    context.closePath();
    context.fill();
    context.stroke();

    context.beginPath();
    context.roundRect(-25, -12, 59, 24, 6);
    context.fillStyle = "rgba(6, 24, 15, 0.7)";
    context.fill();
    context.strokeStyle = "rgba(201, 255, 166, 0.8)";
    context.lineWidth = 1.2;
    context.stroke();

    context.beginPath();
    context.moveTo(35, -19);
    context.lineTo(55, 0);
    context.lineTo(35, 19);
    context.strokeStyle = "rgba(244, 255, 211, 0.9)";
    context.stroke();

    for (let index = 0; index < 4; index += 1) {
      context.beginPath();
      context.arc(-9 + index * 9, 0, 2.3, 0, TAU);
      context.fillStyle = "rgba(255, 232, 129, 0.9)";
      context.fill();
    }
    drawHullMeter(context, enemy, 6, -24, -35, 9, "#ddffc6");

    if (enemy.thrusting) {
      context.beginPath();
      context.moveTo(-57, -8);
      context.lineTo(-74 - Math.sin(enemy.phase * 7) * 4, 0);
      context.lineTo(-57, 8);
      context.strokeStyle = "rgba(255, 216, 74, 0.94)";
      context.lineWidth = 2.4;
      context.stroke();
    }
    context.restore();
  }

  function drawDartEnemy(context, enemy, lowEffects) {
    context.save();
    context.translate(enemy.x, enemy.y);
    context.rotate(enemy.angle);
    context.shadowColor = "#ff8dce";
    context.shadowBlur = lowEffects ? 0 : 11;
    context.fillStyle = "rgba(255, 104, 190, 0.34)";
    context.strokeStyle = "#ffb7e5";
    context.lineWidth = 1.1;
    context.beginPath();
    context.moveTo(14, 0);
    context.lineTo(-9, -5);
    context.lineTo(-4, 0);
    context.lineTo(-9, 5);
    context.closePath();
    context.fill();
    context.stroke();
    context.restore();
  }

  function drawHeavyEnemy(context, enemy, lowEffects) {
    const isHit = enemy.hitFlash > 0 && Math.floor(enemy.hitFlash * 30) % 2 === 0;
    context.save();
    context.translate(enemy.x, enemy.y);
    context.rotate(enemy.angle);
    context.shadowColor = isHit ? "#fff7db" : "#ffad5b";
    context.shadowBlur = lowEffects ? 0 : isHit ? 22 : 16;
    context.fillStyle = isHit ? "rgba(255, 247, 219, 0.52)" : "rgba(255, 126, 65, 0.22)";
    context.strokeStyle = isHit ? "#fff5da" : "#ffbd70";
    context.lineWidth = 1.65;

    context.beginPath();
    context.moveTo(37, 0);
    context.lineTo(16, -17);
    context.lineTo(-18, -17);
    context.lineTo(-31, -8);
    context.lineTo(-24, 0);
    context.lineTo(-31, 8);
    context.lineTo(-18, 17);
    context.lineTo(16, 17);
    context.closePath();
    context.fill();
    context.stroke();

    context.beginPath();
    context.moveTo(18, -14);
    context.lineTo(5, 0);
    context.lineTo(18, 14);
    context.moveTo(-20, -8);
    context.lineTo(5, 0);
    context.lineTo(-20, 8);
    context.strokeStyle = isHit ? "#fff" : "rgba(255, 233, 188, 0.92)";
    context.lineWidth = 1;
    context.stroke();

    context.beginPath();
    context.ellipse(14, 0, 9, 6, 0, 0, TAU);
    context.fillStyle = isHit ? "rgba(255, 255, 255, 0.78)" : "rgba(255, 216, 111, 0.45)";
    context.fill();
    context.stroke();

    context.shadowBlur = 0;
    for (let index = 0; index < 3; index += 1) {
      context.beginPath();
      context.arc(-11 + index * 7, -23, 1.8, 0, TAU);
      context.fillStyle = index < enemy.hull ? "#ffe1a0" : "rgba(255, 225, 160, 0.18)";
      context.fill();
    }

    if (enemy.thrusting) {
      const flicker = 11 + Math.sin(enemy.phase * 8) * 3;
      context.beginPath();
      context.moveTo(-29, -5);
      context.lineTo(-29 - flicker, 0);
      context.lineTo(-29, 5);
      context.strokeStyle = "rgba(255, 216, 74, 0.92)";
      context.lineWidth = 2;
      context.stroke();
    }

    context.restore();
  }

  window.SpacewarEnemies = Object.freeze({
    createAsteroid,
    createEnemy,
    createCarrierDart,
    updateEnemy,
    drawAsteroid,
    drawEnemy,
  });
})();
