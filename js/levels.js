(function levelsModule() {
  "use strict";

  const LEVELS = [
    {
      number: 1,
      name: "Cadet Orbit",
      minScore: 0,
      speed: 1.0,
      asteroidTarget: 5,
      enemyTarget: 1,
      asteroidSpawnInterval: 4.8,
      enemySpawnInterval: 6.5,
      enemyFireInterval: 2.15,
    },
    {
      number: 2,
      name: "Solar Pulse",
      minScore: 10,
      speed: 1.12,
      asteroidTarget: 6,
      enemyTarget: 2,
      asteroidSpawnInterval: 4.2,
      enemySpawnInterval: 5.7,
      enemyFireInterval: 1.85,
    },
    {
      number: 3,
      name: "Slingshot",
      minScore: 25,
      speed: 1.25,
      asteroidTarget: 7,
      enemyTarget: 2,
      asteroidSpawnInterval: 3.6,
      enemySpawnInterval: 4.9,
      enemyFireInterval: 1.58,
    },
    {
      number: 4,
      name: "Supernova",
      minScore: 45,
      speed: 1.38,
      asteroidTarget: 8,
      enemyTarget: 3,
      asteroidSpawnInterval: 3.1,
      enemySpawnInterval: 4.2,
      enemyFireInterval: 1.35,
    },
    {
      number: 5,
      name: "Redline",
      minScore: 70,
      speed: 1.52,
      asteroidTarget: 9,
      enemyTarget: 4,
      asteroidSpawnInterval: 2.6,
      enemySpawnInterval: 3.5,
      enemyFireInterval: 1.12,
    },
  ].map((level) => Object.freeze(level));

  function forScore(score) {
    let result = LEVELS[0];
    for (const level of LEVELS) {
      if (score < level.minScore) break;
      result = level;
    }
    return result;
  }

  window.SpacewarLevels = Object.freeze({
    LEVELS: Object.freeze(LEVELS),
    forScore,
  });
})();
