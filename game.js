"use strict";

const canvas = document.querySelector("#game-canvas");
const context = canvas.getContext("2d");
const MAX_FUEL = 180;
const LOW_FUEL_THRESHOLD = 25;
const THROTTLE_STEP = 5;
const MAX_THRUST = 100;
const MISSION_TIME_LIMIT = 180;
const LOW_TIME_WARNING_SECONDS = 30;
const CRITICAL_TIME_WARNING_SECONDS = 15;
const GRAVITY_ACCELERATION = 175;
const MAX_ENGINE_FORCE = 780;
const ROCKET_MASS = 2;
const MIN_ASCENT_THRUST = Math.ceil(GRAVITY_ACCELERATION * ROCKET_MASS / MAX_ENGINE_FORCE * MAX_THRUST);
const EFFICIENT_MIN_THRUST = 50;
const EFFICIENT_MAX_THRUST = 65;
const HIGH_BURN_THRUST = 75;
const STABILITY_BONUS_SECONDS = 3;
const STABILITY_SCORE_PER_SECOND = 12;
const STABILITY_BONUS_POINTS = 100;
const SUCCESSFUL_LAUNCH_BONUS = 200;
const DESTINATION_BONUS_POINTS = 250;
const LANDING_BONUS_POINTS = 350;
const MAX_FUEL_EFFICIENCY_BONUS = 300;
const FUEL_REMAINING_OBJECTIVE_BONUS = 200;
const MAX_LANDING_ACCURACY_BONUS = 200;
const FUEL_BURN_RATE = 24;
const FUEL_THRUST_EXPONENT = 1.3;
const AIR_DRAG = 0.16;
const STEERING_FORCE = 300;
const MAX_HORIZONTAL_SPEED = 170;
const MAX_ASCENT_SPEED = 420;
const MAX_DESCENT_SPEED = 280;
const SAFE_CORRIDOR_MARGIN = 0.08;
const MAX_LANDING_VERTICAL_SPEED = 110;
const MAX_LANDING_HORIZONTAL_SPEED = 85;
const UNSTABLE_WARNING_RATIO = 0.75;
const LEVEL_SETTINGS = {
  1: {
    fuelCapacity: MAX_FUEL,
    timeLimit: MISSION_TIME_LIMIT,
    fuelBurnRate: FUEL_BURN_RATE,
    efficientMinThrust: EFFICIENT_MIN_THRUST,
    efficientMaxThrust: EFFICIENT_MAX_THRUST,
    highBurnThrust: HIGH_BURN_THRUST,
    landingZoneWidth: 0.4,
    landingZoneMinimum: 120,
    destinationScale: 1,
    shiftingCorridor: false,
    movingLandingZone: false,
    stageLabel: "training",
    instruction: "Set thrust to 50–65% with ↑ / ↓ or − / +. Space toggles the engine; fuel drains while it runs. Steer ← / → or A / D to the blue beacon, then the green pad.",
    stageHint: "LEVEL 1 · BLUE BEACON → GREEN PAD"
  },
  2: {
    fuelCapacity: 120,
    timeLimit: 150,
    fuelBurnRate: 30,
    efficientMinThrust: 55,
    efficientMaxThrust: 60,
    highBurnThrust: 70,
    landingZoneWidth: 0.31,
    landingZoneMinimum: 110,
    destinationScale: 0.7,
    shiftingCorridor: true,
    movingLandingZone: true,
    stageLabel: "shifting stage",
    instruction: "Level 2 countdown starts immediately. Launch before 00:00; hold 55–60% thrust to conserve fuel, steer through moving debris to the moving beacon, then land gently on the shifting pad.",
    stageHint: "LEVEL 2 · MOVING DEBRIS · SHIFTING PAD"
  }
};

const game = {
  width: 0,
  height: 0,
  launchX: 0,
  currentLevel: 1,
  levelTime: 0,
  pixelRatio: 1,
  lastFrameTime: 0,
  elapsedTime: 0,
  running: true,
  mode: "menu",
  stars: [],
  planets: [],
  galaxies: [],
  obstacles: [],
  parallaxOffset: 0,
  particles: [],
  launchGlow: 0,
  impactFlash: 0,
  screenShake: 0,
  soundEnabled: false,
  levelBestScores: { 1: 0, 2: 0 },
  rocket: {
    x: 0,
    y: 0,
    width: 42,
    height: 126,
    angle: 0,
    thrust: 0,
    throttle: 0,
    steering: 0,
    engineActive: false,
    fuel: LEVEL_SETTINGS[1].fuelCapacity,
    fuelCapacity: LEVEL_SETTINGS[1].fuelCapacity,
    timeRemaining: LEVEL_SETTINGS[1].timeLimit,
    mass: ROCKET_MASS,
    accelerationX: 0,
    accelerationY: 0,
    velocityX: 0,
    velocityY: 0,
    state: "idle",
    stateTime: 0,
    stableFlightTime: 0,
    stabilityScore: 0,
    flightScore: 0,
    launchBonusAwarded: false,
    completion: null,
    stabilityBonusAwarded: false,
    failureReason: "",
    destinationReached: false
  }
};

const flightStateLabel = document.querySelector("#flight-state");
const levelInstruction = document.querySelector("#level-instruction");
const stageHint = document.querySelector("#stage-hint");
const levelNumber = document.querySelector("#level-number");
const levelStageLabel = document.querySelector("#level-stage-label");
const altitudeValue = document.querySelector("#altitude-value");
const velocityValue = document.querySelector("#velocity-value");
const missionTimeValue = document.querySelector("#mission-time-value");
const missionTimeLabel = document.querySelector("#mission-time-label");
const flightCondition = document.querySelector("#flight-condition");
const flightConditionTitle = document.querySelector("#flight-condition-title");
const flightConditionDetail = document.querySelector("#flight-condition-detail");
const fuelValue = document.querySelector("#fuel-value");
const fuelTrack = document.querySelector("#fuel-track");
const fuelLevel = document.querySelector("#fuel-level");
const fuelWarning = document.querySelector("#fuel-warning");
const throttleValue = document.querySelector("#thrust-value");
const throttleTrack = document.querySelector("#throttle-track");
const throttleLevel = document.querySelector("#throttle-level");
const engineButton = document.querySelector("#engine-button");
const soundToggle = document.querySelector("#sound-toggle");
const decreaseThrustButton = document.querySelector("#decrease-thrust");
const increaseThrustButton = document.querySelector("#increase-thrust");
const steerLeftButton = document.querySelector("#steer-left");
const steerRightButton = document.querySelector("#steer-right");
const balanceStatus = document.querySelector("#balance-status");
const balanceDetail = document.querySelector("#balance-detail");
const flightScore = document.querySelector("#flight-score");
const scoreLevelLabel = document.querySelector("#score-level-label");
const performanceRating = document.querySelector("#performance-rating");
const levelBestScores = document.querySelector("#level-best-scores");
const stabilityTrack = document.querySelector("#stability-track");
const stabilityLevel = document.querySelector("#stability-level");
const stabilityValue = document.querySelector("#stability-value");
const retryButton = document.querySelector("#retry-button");
const flightMessage = document.querySelector("#flight-message");
const missionResultDialog = document.querySelector("#mission-result-dialog");
const completionScore = document.querySelector("#completion-score");
const completionStabilityScore = document.querySelector("#completion-stability-score");
const completionFuelScore = document.querySelector("#completion-fuel-score");
const completionLandingScore = document.querySelector("#completion-landing-score");
const completionMissionScore = document.querySelector("#completion-mission-score");
const completionLaunchScore = document.querySelector("#completion-launch-score");
const completionFuelReserveScore = document.querySelector("#completion-fuel-reserve-score");
const completionFuelSummary = document.querySelector("#completion-fuel-summary");
const nextLevelMessage = document.querySelector("#next-level-message");
const completionLevelLabel = document.querySelector("#completion-level-label");
const completionIntro = document.querySelector("#completion-intro");
const completionResultTitle = document.querySelector("#completion-result-title");
const completionFailureReason = document.querySelector("#completion-failure-reason");
const completionRating = document.querySelector("#completion-rating");
const completionPerformanceSummary = document.querySelector("#completion-performance-summary");
const completionBreakdown = document.querySelector(".completion-breakdown");
const nextLevelButton = document.querySelector("#next-level-button");
const completionRetryButton = document.querySelector("#completion-retry-button");
let audioContext = null;
let engineAudio = null;

function getLevelSettings() {
  return LEVEL_SETTINGS[game.currentLevel];
}

function clamp(value, minimum, maximum) {
  return Math.max(minimum, Math.min(maximum, value));
}

function updateLevelUI() {
  const settings = getLevelSettings();
  levelNumber.textContent = String(game.currentLevel);
  levelStageLabel.textContent = settings.stageLabel;
  levelInstruction.textContent = settings.instruction;
  stageHint.textContent = settings.stageHint;
}

function getPerformanceRating(score) {
  if (score >= 2200) return { label: "ACE", key: "ace" };
  if (score >= 1500) return { label: "ELITE", key: "elite" };
  if (score >= 850) return { label: "SKILLED", key: "skilled" };
  if (score > 0) return { label: "ROOKIE", key: "rookie" };
  return { label: "UNRATED", key: "unrated" };
}

function updateScoreHUD() {
  const score = Math.floor(game.rocket.flightScore);
  const rating = getPerformanceRating(score);
  flightScore.textContent = `${score} PTS`;
  scoreLevelLabel.textContent = `LEVEL ${game.currentLevel} SCORE`;
  performanceRating.textContent = rating.label;
  performanceRating.dataset.rating = rating.key;
  levelBestScores.textContent = `BESTS · L1 ${game.levelBestScores[1]} · L2 ${game.levelBestScores[2]}`;
}

function updateSoundButton() {
  const supported = typeof window.AudioContext === "function"
    || typeof window.webkitAudioContext === "function";
  soundToggle.disabled = !supported;
  soundToggle.textContent = `Sound: ${game.soundEnabled ? "On" : "Off"}`;
  soundToggle.setAttribute("aria-pressed", String(game.soundEnabled));
  soundToggle.setAttribute("aria-label", game.soundEnabled ? "Turn sound off" : "Turn sound on");
  soundToggle.title = supported ? "Toggle game sound effects" : "Sound is not supported in this browser";
}

function reportAudioFailure(error) {
  game.soundEnabled = false;
  updateSoundButton();
  flightMessage.textContent = "Sound could not be enabled. Check your browser audio permissions.";
  console.error("Rocket Engineer audio could not be enabled.", error);
}

function toggleSound() {
  if (game.soundEnabled) {
    game.soundEnabled = false;
    updateSoundButton();
    stopEngineAudio();
    return;
  }

  const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextConstructor) {
    flightMessage.textContent = "Sound is not supported in this browser.";
    return;
  }

  try {
    if (!audioContext) audioContext = new AudioContextConstructor();
    game.soundEnabled = true;
    updateSoundButton();
    audioContext.resume().then(() => {
      if (!game.soundEnabled) return;
      playSoundEffect("soundOn");
      syncEngineAudio();
    }, reportAudioFailure);
  } catch (error) {
    reportAudioFailure(error);
  }
}

function playSoundEffect(effectName) {
  if (!game.soundEnabled || !audioContext || audioContext.state !== "running") return;

  const cues = {
    soundOn: { start: 660, end: 880, duration: 0.13, type: "sine", volume: 0.035 },
    ignition: { start: 150, end: 360, duration: 0.2, type: "triangle", volume: 0.055 },
    engineOff: { start: 420, end: 220, duration: 0.12, type: "sine", volume: 0.035 },
    launch: { start: 380, end: 920, duration: 0.42, type: "triangle", volume: 0.065 },
    fuelWarning: { start: 620, end: 390, duration: 0.28, type: "sine", volume: 0.05 },
    countdown: { start: 920, end: 720, duration: 0.17, type: "sine", volume: 0.045 },
    critical: { start: 1040, end: 520, duration: 0.34, type: "sawtooth", volume: 0.055 },
    collision: { start: 155, end: 48, duration: 0.48, type: "sawtooth", volume: 0.075 },
    failure: { start: 260, end: 90, duration: 0.38, type: "triangle", volume: 0.06 },
    success: { start: 440, end: 990, duration: 0.52, type: "sine", volume: 0.06 }
  };
  const cue = cues[effectName];
  if (!cue) return;

  const now = audioContext.currentTime;
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  oscillator.type = cue.type;
  oscillator.frequency.setValueAtTime(cue.start, now);
  oscillator.frequency.exponentialRampToValueAtTime(cue.end, now + cue.duration);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(cue.volume, now + 0.025);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + cue.duration);
  oscillator.connect(gain);
  gain.connect(audioContext.destination);
  oscillator.onended = () => {
    oscillator.disconnect();
    gain.disconnect();
  };
  oscillator.start(now);
  oscillator.stop(now + cue.duration + 0.02);
}

function syncEngineAudio() {
  if (!game.soundEnabled || !audioContext || audioContext.state !== "running") return;
  const rocket = game.rocket;
  const shouldRun = game.mode === "playing" && rocket.engineActive && rocket.fuel > 0;
  if (!shouldRun) {
    stopEngineAudio();
    return;
  }

  if (!engineAudio) {
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = "triangle";
    gain.gain.setValueAtTime(0.0001, audioContext.currentTime);
    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start();
    engineAudio = { oscillator, gain };
  }

  const now = audioContext.currentTime;
  engineAudio.oscillator.frequency.setTargetAtTime(62 + rocket.thrust * 118, now, 0.08);
  engineAudio.gain.gain.setTargetAtTime(0.012 + rocket.thrust * 0.035, now, 0.08);
}

function stopEngineAudio() {
  if (!engineAudio) return;
  const audio = engineAudio;
  engineAudio = null;
  if (!audioContext || audioContext.state === "closed") return;

  const stopAt = audioContext.currentTime + 0.18;
  audio.gain.gain.setTargetAtTime(0.0001, audioContext.currentTime, 0.035);
  audio.oscillator.onended = () => {
    audio.oscillator.disconnect();
    audio.gain.disconnect();
  };
  audio.oscillator.stop(stopAt);
}

function resizeCanvas() {
  const bounds = canvas.getBoundingClientRect();
  const previousWidth = game.width;
  game.width = bounds.width;
  game.height = bounds.height;
  game.pixelRatio = Math.min(window.devicePixelRatio || 1, 2);

  canvas.width = Math.round(game.width * game.pixelRatio);
  canvas.height = Math.round(game.height * game.pixelRatio);
  context.setTransform(game.pixelRatio, 0, 0, game.pixelRatio, 0, 0);

  game.launchX = game.width * 0.74;
  game.rocket.x = game.rocket.state === "idle" || game.rocket.state === "failure"
    ? game.launchX
    : game.rocket.x * game.width / (previousWidth || game.width);
  if (game.rocket.state === "idle" || game.rocket.state === "failure" || game.rocket.state === "landed") {
    game.rocket.y = game.height * 0.84 - game.rocket.height / 2;
  }
  createStars();
  createSpaceObjects();
}

function createStars() {
  const starCount = Math.min(260, Math.max(70, Math.floor((game.width * game.height) / 6500)));
  game.stars = Array.from({ length: starCount }, () => ({
    x: Math.random() * game.width,
    y: Math.random() * game.height * 0.84,
    radius: Math.random() * 1.25 + 0.25,
    opacity: Math.random() * 0.65 + 0.2,
    twinkleSpeed: Math.random() * 2 + 0.5,
    phase: Math.random() * Math.PI * 2,
    driftX: (Math.random() - 0.5) * 2.2,
    driftY: Math.random() * 0.8 + 0.2,
    depth: Math.random() * 0.75 + 0.25
  }));
}

function createSpaceObjects() {
  const size = Math.min(game.width, game.height);
  game.planets = [
    { x: game.width * 0.9, y: game.height * 0.27, radius: size * 0.09, ringed: true, phase: 0.4 },
    { x: game.width * 0.12, y: game.height * 0.48, radius: size * 0.027, ringed: false, phase: 2.1 }
  ];
  game.galaxies = [
    { x: game.width * 0.25, y: game.height * 0.66, radius: size * 0.12, tilt: -0.3, phase: 0.2 },
    { x: game.width * 0.51, y: game.height * 0.58, radius: size * 0.075, tilt: 0.55, phase: 1.6 }
  ];
  const obstacleSpecs = game.currentLevel === 1
    ? [{ x: 0.88, y: 0.58, radius: 0.019, drift: 0.004, phase: 0.7 }]
    : [
        { x: 0.88, y: 0.58, radius: 0.024, driftX: 0.018, driftY: 0.012, motionRate: 0.62, verticalRate: 0.8, phase: 0.7 },
        { x: 0.56, y: 0.45, radius: 0.025, driftX: 0.025, driftY: 0.01, motionRate: 0.48, verticalRate: 0.9, phase: 2.2 },
        { x: 0.42, y: 0.3, radius: 0.022, driftX: 0.016, driftY: 0.014, motionRate: 0.72, verticalRate: 0.65, phase: 1.3 }
      ];
  game.obstacles = obstacleSpecs.map((obstacle) => ({
    baseX: game.width * obstacle.x,
    baseY: game.height * obstacle.y,
    x: game.width * obstacle.x,
    y: game.height * obstacle.y,
    radius: size * obstacle.radius,
    driftX: size * (obstacle.driftX === undefined ? obstacle.drift : obstacle.driftX),
    driftY: size * (obstacle.driftY === undefined ? obstacle.drift * 0.35 : obstacle.driftY),
    motionRate: obstacle.motionRate === undefined ? (game.currentLevel === 2 ? 0.62 : 0.3) : obstacle.motionRate,
    verticalRate: obstacle.verticalRate === undefined ? 0.8 : obstacle.verticalRate,
    phase: obstacle.phase
  }));
}

function drawBackground(time) {
  context.clearRect(0, 0, game.width, game.height);
  context.save();
  if (game.screenShake > 0) {
    const shake = game.screenShake * 7;
    context.translate(Math.sin(time * 73) * shake, Math.cos(time * 61) * shake * 0.65);
  }

  drawNebulae(time);
  for (const galaxy of game.galaxies) drawGalaxy(galaxy, time);
  for (const planet of game.planets) drawPlanet(planet, time);

  for (const star of game.stars) {
    const pulse = (Math.sin(time * star.twinkleSpeed + star.phase) + 1) * 0.16;
    context.globalAlpha = Math.min(1, star.opacity + pulse);
    context.fillStyle = star.depth > 0.72 ? "#ffffff" : "#cfe0ff";
    context.beginPath();
    context.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
    context.fill();
    if (star.radius > 1.1) {
      context.globalAlpha *= 0.38;
      context.fillRect(star.x - star.radius * 2.2, star.y, star.radius * 4.4, 0.7);
      context.fillRect(star.x, star.y - star.radius * 2.2, 0.7, star.radius * 4.4);
    }
  }

  context.globalAlpha = 1;
  drawObstacles(time);
  drawDestinationZone(time);
  drawHorizon();
  drawParticles();
  drawRocket();
  context.restore();

  if (game.impactFlash > 0) {
    context.fillStyle = `rgba(255, 235, 220, ${game.impactFlash * 0.38})`;
    context.fillRect(0, 0, game.width, game.height);
  }
}

function drawNebulae(time) {
  const nebulae = [
    { x: game.width * 0.33 + Math.sin(time * 0.05) * 9, y: game.height * 0.3, radius: game.width * 0.32, color: "80, 75, 190" },
    { x: game.width * 0.69 + Math.cos(time * 0.04) * 7, y: game.height * 0.48, radius: game.width * 0.24, color: "35, 122, 176" }
  ];

  for (const cloud of nebulae) {
    const glow = context.createRadialGradient(cloud.x, cloud.y, 0, cloud.x, cloud.y, cloud.radius);
    glow.addColorStop(0, `rgba(${cloud.color}, 0.12)`);
    glow.addColorStop(0.45, `rgba(${cloud.color}, 0.055)`);
    glow.addColorStop(1, `rgba(${cloud.color}, 0)`);
    context.fillStyle = glow;
    context.fillRect(cloud.x - cloud.radius, cloud.y - cloud.radius, cloud.radius * 2, cloud.radius * 2);
  }
}

function drawGalaxy(galaxy, time) {
  const centerX = galaxy.x + Math.sin(time * 0.08 + galaxy.phase) * 3;
  const centerY = galaxy.y + Math.cos(time * 0.07 + galaxy.phase) * 2;
  const radius = galaxy.radius;

  context.save();
  context.translate(centerX, centerY);
  context.rotate(galaxy.tilt + Math.sin(time * 0.025 + galaxy.phase) * 0.025);
  context.scale(1, 0.48);

  const haze = context.createRadialGradient(0, 0, radius * 0.04, 0, 0, radius);
  haze.addColorStop(0, "rgba(219, 231, 255, 0.22)");
  haze.addColorStop(0.16, "rgba(128, 160, 255, 0.15)");
  haze.addColorStop(0.52, "rgba(111, 102, 228, 0.075)");
  haze.addColorStop(1, "rgba(101, 125, 225, 0)");
  context.fillStyle = haze;
  context.beginPath();
  context.ellipse(0, 0, radius, radius * 0.72, 0, 0, Math.PI * 2);
  context.fill();

  context.rotate(time * 0.012 + galaxy.phase);
  for (let arm = 0; arm < 3; arm += 1) {
    context.globalAlpha = 0.32;
    context.strokeStyle = arm === 1 ? "rgba(202, 190, 255, 0.48)" : "rgba(130, 195, 255, 0.42)";
    context.lineWidth = Math.max(0.7, radius * 0.018);
    context.beginPath();
    for (let index = 0; index < 19; index += 1) {
      const progress = index / 19;
      const angle = arm * (Math.PI * 2 / 3) + progress * 4.5;
      const distance = radius * (0.12 + progress * 0.78);
      const x = Math.cos(angle) * distance;
      const y = Math.sin(angle) * distance;
      if (index === 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    }
    context.stroke();

    for (let index = 0; index < 19; index += 1) {
      const progress = index / 19;
      const angle = arm * (Math.PI * 2 / 3) + progress * 4.5;
      const distance = radius * (0.12 + progress * 0.78);
      const x = Math.cos(angle) * distance;
      const y = Math.sin(angle) * distance;
      context.globalAlpha = (1 - progress * 0.5) * 0.45;
      context.fillStyle = index % 4 === 0 ? "#d9caff" : "#9bcfff";
      context.beginPath();
      context.arc(x, y, Math.max(0.7, radius * (0.016 - progress * 0.006)), 0, Math.PI * 2);
      context.fill();
    }
    context.stroke();
  }

  const core = context.createRadialGradient(0, 0, 0, 0, 0, radius * 0.22);
  core.addColorStop(0, "rgba(242, 238, 255, 0.55)");
  core.addColorStop(0.36, "rgba(164, 185, 255, 0.24)");
  core.addColorStop(1, "rgba(144, 158, 255, 0)");
  context.globalAlpha = 1;
  context.fillStyle = core;
  context.beginPath();
  context.arc(0, 0, radius * 0.22, 0, Math.PI * 2);
  context.fill();

  context.restore();
  context.globalAlpha = 1;
}

function drawPlanet(planet, time) {
  const drift = Math.sin(time * 0.12 + planet.phase) * 2;
  const x = planet.x + drift;
  const y = planet.y + Math.cos(time * 0.1 + planet.phase) * 1.5;
  const radius = planet.radius;

  context.save();
  context.translate(x, y);

  if (planet.ringed) {
    context.save();
    context.rotate(-0.2);
    context.strokeStyle = "rgba(170, 192, 255, 0.24)";
    context.lineWidth = Math.max(2, radius * 0.11);
    context.beginPath();
    context.ellipse(0, 0, radius * 1.75, radius * 0.48, 0, Math.PI * 0.08, Math.PI * 0.92);
    context.stroke();
    context.strokeStyle = "rgba(111, 197, 255, 0.18)";
    context.lineWidth = Math.max(1, radius * 0.035);
    context.beginPath();
    context.ellipse(0, 0, radius * 1.92, radius * 0.58, 0, Math.PI * 1.08, Math.PI * 1.92);
    context.stroke();
    context.restore();
  }

  const surface = context.createRadialGradient(-radius * 0.38, -radius * 0.42, radius * 0.04, 0, 0, radius * 1.08);
  surface.addColorStop(0, planet.ringed ? "#a4c7f5" : "#c4a9ed");
  surface.addColorStop(0.34, planet.ringed ? "#536da9" : "#735d9d");
  surface.addColorStop(0.75, planet.ringed ? "#273a70" : "#3c396e");
  surface.addColorStop(1, "#111a3b");
  context.fillStyle = surface;
  context.beginPath();
  context.arc(0, 0, radius, 0, Math.PI * 2);
  context.fill();
  context.save();
  context.beginPath();
  context.arc(0, 0, radius * 0.97, 0, Math.PI * 2);
  context.clip();
  context.globalAlpha = 0.13;
  context.fillStyle = "#c8d7ff";
  for (let band = -2; band <= 2; band += 1) {
    context.beginPath();
    context.ellipse(0, band * radius * 0.29, radius * 1.1, radius * 0.1, 0.12, 0, Math.PI * 2);
    context.fill();
  }
  context.restore();
  context.restore();
}

function getDestinationZone() {
  const settings = getLevelSettings();
  const baseRadius = Math.max(25, Math.min(game.width, game.height) * 0.047);
  return {
    x: game.launchX + (settings.shiftingCorridor ? Math.sin(game.levelTime * 0.24) * game.width * 0.045 : 0),
    y: game.height * 0.18 - game.parallaxOffset * 0.12,
    radius: Math.max(17, baseRadius * settings.destinationScale)
  };
}

function drawDestinationZone(time) {
  const { x, y, radius } = getDestinationZone();
  const pulse = (Math.sin(time * 1.5) + 1) * 0.5;

  context.save();
  context.globalAlpha = 0.32 + pulse * 0.24;
  const glow = context.createRadialGradient(x, y, radius * 0.3, x, y, radius * 2.5);
  glow.addColorStop(0, "rgba(100, 217, 255, 0.18)");
  glow.addColorStop(1, "rgba(100, 217, 255, 0)");
  context.fillStyle = glow;
  context.beginPath();
  context.arc(x, y, radius * 2.5, 0, Math.PI * 2);
  context.fill();

  context.globalAlpha = 0.52 + pulse * 0.32;
  context.strokeStyle = "#75dcff";
  context.lineWidth = 1.3;
  context.setLineDash([3, 5]);
  context.beginPath();
  context.ellipse(x, y, radius * 1.48, radius * 0.55, 0, 0, Math.PI * 2);
  context.stroke();
  context.setLineDash([]);

  context.globalAlpha = 0.8;
  context.beginPath();
  context.arc(x, y, radius * (0.68 + pulse * 0.08), 0, Math.PI * 2);
  context.stroke();
  context.lineWidth = 1;
  context.beginPath();
  context.moveTo(x - radius * 1.3, y);
  context.lineTo(x - radius * 0.84, y);
  context.moveTo(x + radius * 0.84, y);
  context.lineTo(x + radius * 1.3, y);
  context.moveTo(x, y - radius * 1.15);
  context.lineTo(x, y - radius * 0.8);
  context.stroke();

  context.globalAlpha = 0.75;
  context.fillStyle = "#a9eaff";
  context.font = "600 9px ui-sans-serif, system-ui, sans-serif";
  context.textAlign = "center";
  context.letterSpacing = "1px";
  context.fillText(
    getLevelSettings().shiftingCorridor ? "MOVING TARGET" : "DESTINATION",
    x,
    y + radius * 1.5 + 13
  );
  context.restore();
}

function drawObstacles(time) {
  for (const obstacle of game.obstacles) {
    const pulse = (Math.sin(time * 1.4 + obstacle.phase) + 1) * 0.5;
    context.save();
    context.translate(obstacle.x, obstacle.y);
    context.rotate(time * 0.12 + obstacle.phase);

    const glow = context.createRadialGradient(0, 0, obstacle.radius * 0.2, 0, 0, obstacle.radius * 1.8);
    glow.addColorStop(0, "rgba(255, 142, 106, 0.1)");
    glow.addColorStop(1, "rgba(255, 100, 91, 0)");
    context.fillStyle = glow;
    context.beginPath();
    context.arc(0, 0, obstacle.radius * 1.8, 0, Math.PI * 2);
    context.fill();

    const rock = context.createLinearGradient(-obstacle.radius, -obstacle.radius, obstacle.radius, obstacle.radius);
    rock.addColorStop(0, "#79809f");
    rock.addColorStop(0.52, "#3e4969");
    rock.addColorStop(1, "#222c49");
    context.fillStyle = rock;
    context.strokeStyle = `rgba(255, 169, 132, ${0.42 + pulse * 0.24})`;
    context.lineWidth = 1.2;
    context.beginPath();
    for (let point = 0; point < 9; point += 1) {
      const angle = point / 9 * Math.PI * 2;
      const roughness = 0.82 + (Math.sin(point * 8.31 + obstacle.phase) + 1) * 0.09;
      const x = Math.cos(angle) * obstacle.radius * roughness;
      const y = Math.sin(angle) * obstacle.radius * roughness;
      if (point === 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    }
    context.closePath();
    context.fill();
    context.stroke();

    context.fillStyle = "rgba(19, 27, 47, 0.58)";
    for (let crater = 0; crater < 3; crater += 1) {
      const angle = crater * Math.PI * 0.8 + obstacle.phase;
      context.beginPath();
      context.arc(Math.cos(angle) * obstacle.radius * 0.42, Math.sin(angle) * obstacle.radius * 0.38, obstacle.radius * (0.12 + crater * 0.025), 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 0.82;
    context.fillStyle = "#ffb18e";
    context.font = "600 7px ui-sans-serif, system-ui, sans-serif";
    context.textAlign = "center";
    context.fillText("DEBRIS", 0, obstacle.radius + 11);
    context.restore();
  }
}

function drawHorizon() {
  const horizonY = game.height * 0.84;
  const glow = context.createLinearGradient(0, horizonY - 48, 0, horizonY + 36);
  glow.addColorStop(0, "rgba(90, 150, 255, 0)");
  glow.addColorStop(0.52, "rgba(90, 150, 255, 0.24)");
  glow.addColorStop(1, "rgba(90, 150, 255, 0)");

  context.fillStyle = glow;
  context.fillRect(0, horizonY - 48, game.width, 84);

  const ground = context.createLinearGradient(0, horizonY + 10, 0, game.height);
  ground.addColorStop(0, "#192443");
  ground.addColorStop(0.45, "#101a34");
  ground.addColorStop(1, "#090f22");
  context.fillStyle = ground;
  context.fillRect(0, horizonY + 10, game.width, game.height - horizonY);

  context.fillStyle = "rgba(130, 170, 255, 0.56)";
  context.fillRect(0, horizonY + 9, game.width, 1.5);
  context.fillStyle = "rgba(91, 128, 203, 0.09)";
  context.fillRect(0, horizonY + 14, game.width, 1);

  const vanishingX = game.launchX;
  context.strokeStyle = "rgba(116, 151, 218, 0.12)";
  context.lineWidth = 1;
  for (let lane = -5; lane <= 5; lane += 1) {
    const edgeX = vanishingX + lane * game.width * 0.16;
    context.beginPath();
    context.moveTo(vanishingX, horizonY + 12);
    context.lineTo(edgeX, game.height + 8);
    context.stroke();
  }

  for (let row = 0; row < 5; row += 1) {
    const progress = (row + 1) / 6;
    const rowY = horizonY + 18 + Math.pow(progress, 2) * (game.height - horizonY - 18);
    context.globalAlpha = 0.14 - row * 0.018;
    context.fillStyle = "#9bb6ed";
    context.fillRect(0, rowY, game.width, 1);
  }
  context.globalAlpha = 1;

  drawSafeCorridor();
  drawLandingZone(horizonY);
  const corridor = getSafeCorridor();
  drawBoundaryMarker(corridor.bottomLeft, horizonY);
  drawBoundaryMarker(corridor.bottomRight, horizonY);
}

function getSafeCorridor() {
  const topY = game.height * 0.14;
  const bottomY = game.height * 0.84 + 9;
  const settings = getLevelSettings();
  if (!settings.shiftingCorridor) {
    return {
      topY,
      bottomY,
      topLeft: game.width * SAFE_CORRIDOR_MARGIN,
      topRight: game.width * (1 - SAFE_CORRIDOR_MARGIN),
      bottomLeft: game.width * SAFE_CORRIDOR_MARGIN,
      bottomRight: game.width * (1 - SAFE_CORRIDOR_MARGIN)
    };
  }

  const centerX = game.width * (0.5 + Math.sin(game.levelTime * 0.32) * 0.05);
  const halfWidth = game.width * (0.36 + Math.sin(game.levelTime * 0.22 + 0.7) * 0.012);
  const bend = Math.sin(game.levelTime * 0.38 + 0.9) * game.width * 0.035;
  return {
    topY,
    bottomY,
    topLeft: centerX - halfWidth - bend / 2,
    topRight: centerX + halfWidth - bend / 2,
    bottomLeft: centerX - halfWidth + bend / 2,
    bottomRight: centerX + halfWidth + bend / 2
  };
}

function getCorridorBoundsAtY(y, corridor) {
  const progress = Math.max(0, Math.min(1, (y - corridor.topY) / (corridor.bottomY - corridor.topY)));
  return {
    left: corridor.topLeft + (corridor.bottomLeft - corridor.topLeft) * progress,
    right: corridor.topRight + (corridor.bottomRight - corridor.topRight) * progress
  };
}

function drawSafeCorridor() {
  const corridor = getSafeCorridor();
  context.save();
  context.globalAlpha = 0.06;
  context.fillStyle = getLevelSettings().shiftingCorridor ? "#f2aeff" : "#71d9ff";
  context.beginPath();
  context.moveTo(corridor.topLeft, corridor.topY);
  context.lineTo(corridor.topRight, corridor.topY);
  context.lineTo(corridor.bottomRight, corridor.bottomY);
  context.lineTo(corridor.bottomLeft, corridor.bottomY);
  context.closePath();
  context.fill();

  context.globalAlpha = 0.4;
  context.strokeStyle = "#71d9ff";
  context.lineWidth = 1;
  context.setLineDash([6, 9]);
  context.beginPath();
  context.moveTo(corridor.topLeft, corridor.topY);
  context.lineTo(corridor.bottomLeft, corridor.bottomY);
  context.moveTo(corridor.topRight, corridor.topY);
  context.lineTo(corridor.bottomRight, corridor.bottomY);
  context.stroke();
  context.setLineDash([]);
  if (getLevelSettings().shiftingCorridor) {
    const gateY = corridor.topY + (corridor.bottomY - corridor.topY) * 0.54;
    const gate = getCorridorBoundsAtY(gateY, corridor);
    context.globalAlpha = 0.32;
    context.setLineDash([2, 6]);
    context.beginPath();
    context.moveTo(gate.left, gateY);
    context.lineTo(gate.right, gateY);
    context.stroke();
    context.setLineDash([]);
  }
  context.globalAlpha = 0.72;
  context.fillStyle = getLevelSettings().shiftingCorridor ? "#f1c5ff" : "#a9eaff";
  context.font = "600 8px ui-sans-serif, system-ui, sans-serif";
  context.textAlign = "center";
  context.fillText(
    getLevelSettings().shiftingCorridor ? "SHIFTING FLIGHT CORRIDOR" : "SAFE FLIGHT CORRIDOR",
    game.width / 2,
    corridor.topY - 7
  );
  context.restore();
}

function getLandingZone() {
  const settings = getLevelSettings();
  const width = Math.max(settings.landingZoneMinimum, game.width * settings.landingZoneWidth);
  const phase = game.levelTime * 0.22 + 0.6;
  const desiredCenterX = game.width * (0.28 + Math.sin(phase) * 0.1);
  const minimumCenterX = Math.min(game.width / 2, width / 2 + 12);
  const maximumCenterX = Math.max(minimumCenterX, game.width - width / 2 - 12);
  const centerX = settings.movingLandingZone
    ? clamp(desiredCenterX, minimumCenterX, maximumCenterX)
    : game.width * 0.28;
  return {
    centerX,
    width,
    left: centerX - width / 2,
    right: centerX + width / 2,
    velocityX: settings.movingLandingZone && centerX === desiredCenterX
      ? game.width * 0.1 * 0.22 * Math.cos(phase)
      : 0
  };
}

function getLandingAccuracy(rocket, landingZone) {
  const collisionHalfWidth = rocket.width * 0.8;
  const maxCenterOffset = Math.max(1, landingZone.width / 2 - collisionHalfWidth);
  return Math.max(0, Math.min(
    1,
    1 - Math.abs(rocket.x - landingZone.centerX) / maxCenterOffset
  ));
}

function drawLandingZone(horizonY) {
  const zone = getLandingZone();
  const padY = horizonY + 10;

  context.save();
  context.fillStyle = "rgba(49, 194, 151, 0.12)";
  context.fillRect(zone.left, padY - 12, zone.width, 28);
  context.strokeStyle = "rgba(107, 241, 190, 0.72)";
  context.lineWidth = 1.5;
  context.strokeRect(zone.left, padY - 12, zone.width, 28);
  context.fillStyle = "#54dbb0";
  context.fillRect(zone.left + 7, padY - 4, zone.width - 14, 3);

  for (const lightX of [zone.left + 4, zone.right - 8]) {
    context.fillStyle = "#73f2c0";
    context.fillRect(lightX, padY - 9, 4, 4);
    context.fillStyle = "rgba(115, 242, 192, 0.28)";
    context.fillRect(lightX - 2, padY - 11, 8, 8);
  }

  context.fillStyle = "rgba(174, 255, 218, 0.78)";
  context.font = "600 8px ui-sans-serif, system-ui, sans-serif";
  context.textAlign = "center";
  const zoneLabel = getLevelSettings().movingLandingZone
    ? "MOVING PRECISION PAD"
    : "LANDING ZONE · LOW SPEED";
  context.fillText(zoneLabel, zone.centerX, padY - 18);
  context.restore();
}

function drawBoundaryMarker(x, horizonY) {
  const markerHeight = Math.min(24, Math.max(13, game.height * 0.03));
  context.fillStyle = "rgba(105, 139, 199, 0.42)";
  context.fillRect(x - 1, horizonY - markerHeight, 2, markerHeight);
  context.fillStyle = "rgba(118, 221, 255, 0.72)";
  context.fillRect(x - 2, horizonY - markerHeight, 4, 2);
}

function drawLaunchPlatform(baseY) {
  const launchX = game.launchX;
  const towerTop = Math.max(38, baseY - 112);

  context.strokeStyle = "rgba(110, 139, 192, 0.52)";
  context.lineWidth = 2;
  for (const side of [-1, 1]) {
    const towerX = launchX + side * 30;
    context.beginPath();
    context.moveTo(towerX, towerTop);
    context.lineTo(towerX, baseY + 3);
    context.moveTo(towerX + side * 9, towerTop + 9);
    context.lineTo(towerX + side * 9, baseY + 3);
    context.stroke();

    for (let rungY = towerTop + 16; rungY < baseY - 2; rungY += 19) {
      context.beginPath();
      context.moveTo(towerX - 1, rungY);
      context.lineTo(towerX + side * 8, rungY);
      context.stroke();
    }

    context.fillStyle = "#ff8c79";
    context.beginPath();
    context.arc(towerX + side * 4, towerTop + 4, 2.2, 0, Math.PI * 2);
    context.fill();
  }

  context.fillStyle = "#273453";
  context.fillRect(launchX - 49, baseY + 2, 98, 11);
  context.fillStyle = "#61769f";
  context.fillRect(launchX - 41, baseY + 2, 82, 2);
  context.fillStyle = "#364264";
  context.fillRect(launchX - 34, baseY + 13, 68, 7);
  context.fillStyle = "#687ba8";
  context.fillRect(launchX - 27, baseY + 20, 54, 3);

  for (const supportX of [-27, 27]) {
    context.fillStyle = "#435478";
    context.fillRect(launchX + supportX - 2, baseY + 6, 4, 8);
  }
}

function drawFailureSmoke(time) {
  const puff = (offset, x, y, radius) => {
    const drift = (time * 9 + offset * 8) % 25;
    context.globalAlpha = Math.max(0, 0.24 - drift / 140);
    context.fillStyle = "#b2bfd2";
    context.beginPath();
    context.ellipse(x + Math.sin(time * 2 + offset) * 3, y - drift, radius + drift * 0.15, radius * 0.72 + drift * 0.12, 0, 0, Math.PI * 2);
    context.fill();
  };

  puff(0, -6, 54, 9);
  puff(0.7, 5, 59, 7);
  puff(1.3, 0, 66, 6);
  context.globalAlpha = 1;
}

function spawnParticleBurst(x, y, count, colors, speed, lifetime) {
  for (let index = 0; index < count && game.particles.length < 120; index += 1) {
    const angle = Math.random() * Math.PI * 2;
    const velocity = speed * (0.4 + Math.random() * 0.8);
    const life = lifetime * (0.65 + Math.random() * 0.7);
    game.particles.push({
      x,
      y,
      velocityX: Math.cos(angle) * velocity,
      velocityY: Math.sin(angle) * velocity,
      life,
      maxLife: life,
      radius: 1.2 + Math.random() * 2.4,
      color: colors[Math.floor(Math.random() * colors.length)]
    });
  }
}

function updateVisualEffects(deltaTime) {
  game.launchGlow = Math.max(0, game.launchGlow - deltaTime);
  game.impactFlash = Math.max(0, game.impactFlash - deltaTime);
  game.screenShake = Math.max(0, game.screenShake - deltaTime * 1.8);
  for (const particle of game.particles) {
    particle.x += particle.velocityX * deltaTime;
    particle.y += particle.velocityY * deltaTime;
    particle.velocityX *= Math.max(0, 1 - deltaTime * 1.8);
    particle.velocityY = particle.velocityY * Math.max(0, 1 - deltaTime * 1.2) + 32 * deltaTime;
    particle.life -= deltaTime;
  }
  game.particles = game.particles.filter((particle) => particle.life > 0);
}

function drawParticles() {
  context.save();
  for (const particle of game.particles) {
    context.globalAlpha = Math.max(0, particle.life / particle.maxLife);
    context.fillStyle = particle.color;
    context.beginPath();
    context.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
    context.fill();
  }
  context.restore();
}

function drawRocket() {
  const rocket = game.rocket;
  const baseY = game.height * 0.84;
  const animationTime = game.elapsedTime;
  drawLaunchPlatform(baseY);
  if (game.mode === "menu") return;

  let bob = 0;
  let shakeX = 0;
  let angle = rocket.angle;

  if (rocket.state === "idle") {
    bob = Math.sin(animationTime * 1.5) * 1.3;
    angle = Math.sin(animationTime * 0.8) * 0.012;
  } else if (rocket.state === "launching") {
    shakeX = Math.sin(rocket.stateTime * 52) * 1.1;
    angle = Math.sin(rocket.stateTime * 42) * 0.018;
  } else if (rocket.state === "flying") {
    angle = Math.max(-0.3, Math.min(0.3, rocket.velocityX * 0.0014)) + Math.sin(animationTime * 2.2) * 0.012;
  } else if (rocket.state === "returning") {
    angle = Math.max(-0.3, Math.min(0.3, rocket.velocityX * 0.0014));
  } else if (rocket.state === "failure") {
    angle = 0.2 + Math.sin(rocket.stateTime * 4.5) * 0.075;
  }

  context.save();
  context.translate(rocket.x + shakeX, rocket.y + bob);
  context.rotate(angle);

  if (game.launchGlow > 0) {
    const glowRadius = rocket.width * 2.6;
    const glow = context.createRadialGradient(0, 0, 2, 0, 0, glowRadius);
    glow.addColorStop(0, `rgba(137, 226, 255, ${game.launchGlow * 0.42})`);
    glow.addColorStop(1, "rgba(80, 175, 255, 0)");
    context.fillStyle = glow;
    context.beginPath();
    context.arc(0, 0, glowRadius, 0, Math.PI * 2);
    context.fill();
  }

  if (rocket.thrust > 0) {
    const intensity = Math.max(0, Math.min(1, rocket.thrust));
    const flicker = Math.sin(animationTime * 39) + Math.sin(animationTime * 23 + 1.3) * 0.35;
    const flameLength = 14 + intensity * 42 + flicker * (2 + intensity * 3);
    const flameWidth = 3 + intensity * 5;
    context.globalAlpha = 0.32 + intensity * 0.28;
    context.fillStyle = "rgba(81, 194, 255, 0.35)";
    context.beginPath();
    context.ellipse(0, 61 + flameLength * 0.3, flameWidth * 1.8, flameLength * 0.44, 0, 0, Math.PI * 2);
    context.fill();
    context.globalAlpha = 1;

    const flame = context.createLinearGradient(0, 54, 0, 54 + flameLength);
    flame.addColorStop(0, "#f5fcff");
    flame.addColorStop(0.17, "#7de5ff");
    flame.addColorStop(0.55, intensity > 0.55 ? "#ffd56d" : "#8ce9ff");
    flame.addColorStop(1, "rgba(255, 104, 73, 0)");
    context.fillStyle = flame;
    context.beginPath();
    context.moveTo(-8, 52);
    context.quadraticCurveTo(-flameWidth, 59, -flameWidth * 0.35, 58 + flameLength);
    context.lineTo(0, 62 + flameLength);
    context.lineTo(flameWidth * 0.35, 58 + flameLength);
    context.quadraticCurveTo(flameWidth, 59, 8, 52);
    context.closePath();
    context.fill();
  } else if (rocket.state === "failure") {
    drawFailureSmoke(rocket.stateTime);
  }

  const finGradient = context.createLinearGradient(-34, 20, 0, 50);
  finGradient.addColorStop(0, "#ff9b78");
  finGradient.addColorStop(1, "#e34d59");
  context.fillStyle = finGradient;

  context.beginPath();
  context.moveTo(-15, 20);
  context.lineTo(-34, 49);
  context.quadraticCurveTo(-35, 53, -29, 52);
  context.lineTo(-11, 45);
  context.closePath();
  context.fill();
  context.beginPath();
  context.moveTo(15, 20);
  context.lineTo(34, 49);
  context.quadraticCurveTo(35, 53, 29, 52);
  context.lineTo(11, 45);
  context.closePath();
  context.fill();

  context.fillStyle = "rgba(255, 226, 202, 0.65)";
  context.beginPath();
  context.moveTo(-28, 47);
  context.lineTo(-13, 42);
  context.lineTo(-14, 46);
  context.closePath();
  context.fill();
  context.beginPath();
  context.moveTo(28, 47);
  context.lineTo(13, 42);
  context.lineTo(14, 46);
  context.closePath();
  context.fill();

  const bodyGradient = context.createLinearGradient(-20, 0, 20, 0);
  bodyGradient.addColorStop(0, "#97a9c5");
  bodyGradient.addColorStop(0.18, "#edf5ff");
  bodyGradient.addColorStop(0.55, "#ffffff");
  bodyGradient.addColorStop(1, "#b8c8dd");
  context.fillStyle = bodyGradient;
  context.beginPath();
  context.moveTo(0, -62);
  context.bezierCurveTo(8, -56, 17, -42, 18, -30);
  context.lineTo(18, 42);
  context.quadraticCurveTo(18, 49, 11, 51);
  context.lineTo(-11, 51);
  context.quadraticCurveTo(-18, 49, -18, 42);
  context.lineTo(-18, -30);
  context.bezierCurveTo(-17, -42, -8, -56, 0, -62);
  context.fill();

  const noseGradient = context.createLinearGradient(-17, -50, 17, -31);
  noseGradient.addColorStop(0, "#e95763");
  noseGradient.addColorStop(0.48, "#ff8b72");
  noseGradient.addColorStop(1, "#d9455a");
  context.fillStyle = noseGradient;
  context.beginPath();
  context.moveTo(0, -62);
  context.bezierCurveTo(7, -57, 15, -45, 18, -32);
  context.lineTo(-18, -32);
  context.bezierCurveTo(-15, -45, -7, -57, 0, -62);
  context.closePath();
  context.fill();

  context.fillStyle = "#64cafa";
  context.fillRect(-17, -29, 34, 3);
  context.fillStyle = "rgba(60, 94, 135, 0.38)";
  context.fillRect(13, -28, 2, 67);
  context.fillStyle = "#ff7a66";
  context.fillRect(-18, 38, 36, 4);
  context.fillStyle = "#667894";
  context.fillRect(-18, 43, 36, 3);

  for (const windowY of [-15, 4, 23]) {
    context.fillStyle = "#667b98";
    context.beginPath();
    context.arc(0, windowY, 7, 0, Math.PI * 2);
    context.fill();
    const glass = context.createRadialGradient(-2, windowY - 2, 1, 0, windowY, 5.5);
    glass.addColorStop(0, "#ddfbff");
    glass.addColorStop(0.35, "#69d8ff");
    glass.addColorStop(1, "#2474b4");
    context.fillStyle = glass;
    context.beginPath();
    context.arc(0, windowY, 5.2, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = "rgba(255, 255, 255, 0.85)";
    context.beginPath();
    context.arc(-1.7, windowY - 2, 1.2, 0, Math.PI * 2);
    context.fill();
  }

  context.fillStyle = "#4b5e7d";
  context.beginPath();
  context.moveTo(-9, 48);
  context.lineTo(-7, 57);
  context.lineTo(7, 57);
  context.lineTo(9, 48);
  context.closePath();
  context.fill();
  context.fillStyle = "#9bb2cb";
  context.fillRect(-6, 49, 12, 3);
  context.fillStyle = "#263650";
  context.fillRect(-5, 54, 10, 4);

  context.restore();
}

function updateObstaclePositions() {
  const horizonY = game.height * 0.84;
  for (const obstacle of game.obstacles) {
    const time = game.levelTime * obstacle.motionRate + obstacle.phase;
    const horizontalMargin = Math.min(obstacle.radius + 10, game.width / 2);
    const verticalMargin = Math.min(obstacle.radius + 10, horizonY / 2);
    const minY = verticalMargin;
    const maxY = Math.max(minY, horizonY - obstacle.radius - 10);
    obstacle.x = clamp(
      obstacle.baseX + Math.sin(time) * obstacle.driftX,
      horizontalMargin,
      Math.max(horizontalMargin, game.width - horizontalMargin)
    );
    obstacle.y = clamp(
      obstacle.baseY + Math.cos(time * obstacle.verticalRate) * obstacle.driftY,
      minY,
      maxY
    );
  }
}

function isWithinSafeCorridor() {
  const rocket = game.rocket;
  const halfWidth = rocket.width * 0.8;
  const halfHeight = rocket.height * 0.43;
  const corridor = getSafeCorridor();
  const upperBounds = getCorridorBoundsAtY(rocket.y - halfHeight, corridor);
  const lowerBounds = getCorridorBoundsAtY(rocket.y + halfHeight, corridor);
  const leftBoundary = Math.max(upperBounds.left, lowerBounds.left);
  const rightBoundary = Math.min(upperBounds.right, lowerBounds.right);
  return rocket.x - halfWidth >= leftBoundary
    && rocket.x + halfWidth <= rightBoundary;
}

function collidingObstacle() {
  const rocket = game.rocket;
  const halfWidth = rocket.width * 0.8;
  const halfHeight = rocket.height * 0.43;

  return game.obstacles.find((obstacle) => {
    const nearestX = Math.max(rocket.x - halfWidth, Math.min(obstacle.x, rocket.x + halfWidth));
    const nearestY = Math.max(rocket.y - halfHeight, Math.min(obstacle.y, rocket.y + halfHeight));
    const distanceX = obstacle.x - nearestX;
    const distanceY = obstacle.y - nearestY;
    return distanceX * distanceX + distanceY * distanceY <= obstacle.radius * obstacle.radius;
  });
}

function crashRocket(reason) {
  const rocket = game.rocket;
  rocket.failureReason = reason;
  rocket.engineActive = false;
  rocket.thrust = 0;
  rocket.steering = 0;
  rocket.velocityX = 0;
  rocket.velocityY = 0;
  rocket.accelerationX = 0;
  rocket.accelerationY = 0;
  setRocketState("failure");
  game.impactFlash = 0.42;
  game.screenShake = 0.5;
  spawnParticleBurst(
    rocket.x,
    rocket.y,
    26,
    ["#ff896f", "#ffd16f", "#e7f2ff"],
    115,
    0.62
  );
  const lowercaseReason = reason.toLowerCase();
  const collision = lowercaseReason.includes("collision")
    || lowercaseReason.includes("crossed the safe flight corridor");
  playSoundEffect(collision ? "collision" : "failure");
  syncEngineAudio();
}

function update(deltaTime) {
  game.elapsedTime += deltaTime;
  updateVisualEffects(deltaTime);
  const rocket = game.rocket;
  const activeFlight = rocket.state === "launching" || rocket.state === "flying" || rocket.state === "returning";
  const levelTwoLaunchWindow = game.currentLevel === 2 && game.mode === "playing" && rocket.state === "idle";
  if (game.mode === "playing" && (activeFlight || levelTwoLaunchWindow)) {
    game.levelTime += deltaTime;
  }

  const scrollSpeed = rocket.state === "launching" || rocket.state === "flying" || rocket.state === "returning"
    ? Math.min(16, Math.max(0, -rocket.velocityY * 0.03))
    : 0;
  const targetParallax = rocket.state === "flying" || rocket.state === "returning"
    ? Math.min(35, Math.max(0, (game.height * 0.84 - rocket.y) * 0.04))
    : 0;
  game.parallaxOffset += (targetParallax - game.parallaxOffset) * Math.min(1, deltaTime * 0.65);
  updateObstaclePositions();

  for (const star of game.stars) {
    star.x += star.driftX * deltaTime;
    star.y += (star.driftY + scrollSpeed * star.depth) * deltaTime;
    if (star.x < -2) star.x = game.width + 2;
    if (star.x > game.width + 2) star.x = -2;
    if (star.y > game.height * 0.84) {
      star.y = -2;
      star.x = Math.random() * game.width;
    }
  }

  rocket.stateTime += deltaTime;
  rocket.thrust = rocket.engineActive && rocket.fuel > 0 ? rocket.throttle / MAX_THRUST : 0;

  if (rocket.state === "idle" && rocket.thrust > 0) {
    setRocketState("launching");
  }

  if (activeFlight || levelTwoLaunchWindow) {
    rocket.timeRemaining = Math.max(0, rocket.timeRemaining - deltaTime);
    if (rocket.timeRemaining === 0) {
      const failureReason = levelTwoLaunchWindow
        ? "Level 2 launch window expired before liftoff."
        : "Mission timer expired before the rocket landed safely.";
      crashRocket(failureReason);
      updateFlightRewards(deltaTime);
      updateFuelReadout();
      updateFlightHUD();
      showMissionResultScreen();
      return;
    }
  }

  if (rocket.state !== "launching" && rocket.state !== "flying" && rocket.state !== "returning") {
    rocket.accelerationX = 0;
    rocket.accelerationY = 0;
    updateBalanceFeedback();
    updateFlightHUD();
    return;
  }

  if (rocket.thrust > 0) {
    const fuelBurn = getLevelSettings().fuelBurnRate * Math.pow(rocket.thrust, FUEL_THRUST_EXPONENT) * deltaTime;
    rocket.fuel = Math.max(0, rocket.fuel - fuelBurn);
    if (rocket.fuel === 0) {
      rocket.engineActive = false;
      flightMessage.textContent = "Fuel depleted. The engine is offline.";
    }
  }
  syncEngineAudio();

  const thrustForce = MAX_ENGINE_FORCE * rocket.thrust;
  rocket.accelerationX = (rocket.steering * STEERING_FORCE - rocket.velocityX * AIR_DRAG) / rocket.mass;
  rocket.accelerationY = GRAVITY_ACCELERATION
    - thrustForce / rocket.mass
    - rocket.velocityY * AIR_DRAG / rocket.mass;

  rocket.velocityX += rocket.accelerationX * deltaTime;
  rocket.velocityX = Math.max(-MAX_HORIZONTAL_SPEED, Math.min(MAX_HORIZONTAL_SPEED, rocket.velocityX));
  rocket.velocityY += rocket.accelerationY * deltaTime;
  rocket.velocityY = Math.max(-MAX_ASCENT_SPEED, Math.min(MAX_DESCENT_SPEED, rocket.velocityY));
  rocket.x += rocket.velocityX * deltaTime;
  rocket.y += rocket.velocityY * deltaTime;

  if (rocket.state === "launching" && rocket.y < game.height * 0.84 - rocket.height / 2 - 38) {
    setRocketState("flying");
    if (!rocket.launchBonusAwarded) {
      rocket.launchBonusAwarded = true;
      rocket.flightScore += SUCCESSFUL_LAUNCH_BONUS;
      flightMessage.textContent = `Successful launch! +${SUCCESSFUL_LAUNCH_BONUS} points.`;
      game.launchGlow = 0.52;
      game.screenShake = Math.max(game.screenShake, 0.16);
      spawnParticleBurst(
        rocket.x,
        rocket.y + rocket.height * 0.42,
        18,
        ["#8de6ff", "#fff0a5", "#ff9b72"],
        72,
        0.48
      );
      playSoundEffect("launch");
    }
  }

  if (!isWithinSafeCorridor()) {
    crashRocket("Rocket crossed the safe flight corridor boundary.");
  }
  const obstacle = rocket.state === "failure" ? null : collidingObstacle();
  if (obstacle) {
    crashRocket("Collision with orbital debris. Steer around the marked hazards.");
  }
  if (rocket.state === "failure") {
    updateFlightRewards(deltaTime);
    updateFuelReadout();
    updateFlightHUD();
    showMissionResultScreen();
    return;
  }

  const platformY = game.height * 0.84;
  if (rocket.y + rocket.height / 2 >= platformY && rocket.velocityY > 0) {
    const landingZone = getLandingZone();
    const collisionHalfWidth = rocket.width * 0.8;
    const landingAccuracy = getLandingAccuracy(rocket, landingZone);
    const insideLandingZone = rocket.x - collisionHalfWidth >= landingZone.left
      && rocket.x + collisionHalfWidth <= landingZone.right;
    const relativeHorizontalSpeed = rocket.velocityX - landingZone.velocityX;
    const gentleTouchdown = rocket.velocityY <= MAX_LANDING_VERTICAL_SPEED
      && Math.abs(relativeHorizontalSpeed) <= MAX_LANDING_HORIZONTAL_SPEED;

    rocket.y = platformY - rocket.height / 2;
    if (rocket.destinationReached && insideLandingZone && gentleTouchdown) {
      const fuelRemainingPercent = Math.round(rocket.fuel / rocket.fuelCapacity * 100);
      const fuelEfficiencyBonus = Math.round(rocket.fuel / rocket.fuelCapacity * MAX_FUEL_EFFICIENCY_BONUS);
      const fuelRemainingBonus = rocket.fuel > 0 ? FUEL_REMAINING_OBJECTIVE_BONUS : 0;
      const landingAccuracyBonus = Math.round(landingAccuracy * MAX_LANDING_ACCURACY_BONUS);
      rocket.velocityX = 0;
      rocket.velocityY = 0;
      rocket.accelerationX = 0;
      rocket.accelerationY = 0;
      rocket.engineActive = false;
      rocket.thrust = 0;
      rocket.steering = 0;
      rocket.completion = {
        fuelUsedPercent: 100 - fuelRemainingPercent,
        fuelRemainingPercent,
        launchBonus: rocket.launchBonusAwarded ? SUCCESSFUL_LAUNCH_BONUS : 0,
        fuelEfficiencyBonus,
        fuelRemainingBonus,
        stabilityPoints: Math.floor(rocket.stabilityScore),
        landingAccuracyPercent: Math.round(landingAccuracy * 100),
        landingAccuracyBonus,
        missionBonus: DESTINATION_BONUS_POINTS + LANDING_BONUS_POINTS
      };
      rocket.flightScore += LANDING_BONUS_POINTS
        + fuelEfficiencyBonus
        + fuelRemainingBonus
        + landingAccuracyBonus;
      setRocketState("landed");
    } else {
      const failureReason = !rocket.destinationReached
        ? rocket.fuel <= 0
          ? "Fuel depleted before reaching the destination."
          : rocket.throttle < MIN_ASCENT_THRUST
            ? `Thrust stayed below the ${MIN_ASCENT_THRUST}% lift threshold.`
            : "Rocket returned to the ground before reaching its destination."
        : !insideLandingZone
          ? "Missed the green landing zone. Steer over the pad before touchdown."
          : rocket.velocityY > MAX_LANDING_VERTICAL_SPEED
            ? "Landing impact was too fast. Reduce your descent speed."
            : "Horizontal drift was too high for a safe landing.";
      crashRocket(failureReason);
    }

    updateFlightRewards(deltaTime);
    updateFuelReadout();
    updateFlightHUD();
    showMissionResultScreen();
    return;
  }

  if (rocket.y < rocket.height / 2 + 12) {
    rocket.y = rocket.height / 2 + 12;
    rocket.velocityY = Math.max(0, rocket.velocityY);
  }

  const destination = getDestinationZone();
  if (rocket.state === "flying"
    && rocket.y - rocket.height / 2 <= destination.y + destination.radius * 0.45
    && Math.abs(rocket.x - destination.x) <= destination.radius) {
    rocket.destinationReached = true;
    rocket.flightScore += DESTINATION_BONUS_POINTS;
    setRocketState("returning");
  }

  updateFlightRewards(deltaTime);
  updateFuelReadout();
  updateFlightHUD();
}

function updateFlightHUD() {
  const rocket = game.rocket;
  const platformY = game.height * 0.84;
  const altitude = Math.max(0, platformY - (rocket.y + rocket.height / 2));
  const verticalSpeed = Math.round(rocket.velocityY);
  const horizontalSpeed = Math.round(rocket.velocityX);
  const direction = verticalSpeed < -1 ? "ascending" : verticalSpeed > 1 ? "descending" : "steady";
  altitudeValue.textContent = `${Math.round(altitude)} m`;
  const verticalIndicator = Math.abs(verticalSpeed) <= 1
    ? "0"
    : `${direction === "ascending" ? "↑" : "↓"}${Math.abs(verticalSpeed)}`;
  const horizontalIndicator = Math.abs(horizontalSpeed) <= 1
    ? "0"
    : `${horizontalSpeed < 0 ? "←" : "→"}${Math.abs(horizontalSpeed)}`;
  const altitudeText = `${Math.round(altitude)} m`;
  const velocityText = `${verticalIndicator} / ${horizontalIndicator}`;
  const velocityLabel = `Vertical ${direction} speed ${Math.abs(verticalSpeed)} and lateral speed ${Math.abs(horizontalSpeed)} pixels per second`;
  if (altitudeValue.textContent !== altitudeText) altitudeValue.textContent = altitudeText;
  if (velocityValue.textContent !== velocityText) velocityValue.textContent = velocityText;
  if (velocityValue.getAttribute("aria-label") !== velocityLabel) {
    velocityValue.setAttribute("aria-label", velocityLabel);
  }
  if (velocityValue.dataset.direction !== direction) velocityValue.dataset.direction = direction;

  const totalSeconds = Math.max(0, Math.ceil(rocket.timeRemaining));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = String(totalSeconds % 60).padStart(2, "0");
  const timeText = `${String(minutes).padStart(2, "0")}:${seconds}`;
  const launchWindowActive = game.currentLevel === 2 && game.mode === "playing" && rocket.state === "idle";
  const timeLevel = totalSeconds <= CRITICAL_TIME_WARNING_SECONDS
    ? "critical"
    : game.currentLevel === 2 && totalSeconds <= LOW_TIME_WARNING_SECONDS
      ? "warning"
      : "normal";
  if (missionTimeValue.textContent !== timeText) missionTimeValue.textContent = timeText;
  if (missionTimeValue.dataset.level !== timeLevel) {
    missionTimeValue.dataset.level = timeLevel;
    if (timeLevel === "warning") playSoundEffect("countdown");
    if (timeLevel === "critical") playSoundEffect("critical");
  }
  const timeLabel = launchWindowActive ? "LAUNCH WINDOW" : "TIME REMAINING";
  if (missionTimeLabel.textContent !== timeLabel) missionTimeLabel.textContent = timeLabel;
  const timeAriaLabel = launchWindowActive ? "Level 2 launch window countdown" : "Mission time remaining";
  if (missionTimeValue.getAttribute("aria-label") !== timeAriaLabel) {
    missionTimeValue.setAttribute("aria-label", timeAriaLabel);
  }

  const activeFlight = rocket.state === "launching" || rocket.state === "flying" || rocket.state === "returning";
  const lateralDrift = Math.abs(rocket.velocityX);
  const fastDescent = rocket.velocityY;
  let level = "nominal";
  let title = "FLIGHT NOMINAL";
  let detail = "Velocity is within controlled flight limits.";

  if (rocket.state === "failure") {
    level = "failure";
    title = "FLIGHT TERMINATED";
    detail = rocket.failureReason;
  } else if (rocket.state === "landed") {
    level = "nominal";
    title = "SAFE LANDING";
    detail = "Mission complete. Rocket is secured on the pad.";
  } else if (game.currentLevel === 2 && totalSeconds <= LOW_TIME_WARNING_SECONDS) {
    const critical = totalSeconds <= CRITICAL_TIME_WARNING_SECONDS;
    level = critical ? "unstable" : "warning";
    title = launchWindowActive
      ? critical ? "LAUNCH WINDOW CLOSING" : "TIME TO LAUNCH"
      : critical ? "MISSION TIME CRITICAL" : "MISSION TIME LOW";
    detail = launchWindowActive
      ? "Launch before the countdown reaches zero or this level will fail."
      : "Mission deadline is approaching. Reach the destination and land before time expires.";
  } else if (activeFlight && (lateralDrift > MAX_LANDING_HORIZONTAL_SPEED || fastDescent > MAX_LANDING_VERTICAL_SPEED)) {
    level = "unstable";
    title = "UNSTABLE FLIGHT";
    detail = lateralDrift > MAX_LANDING_HORIZONTAL_SPEED
      ? "High lateral drift — counter-steer to stabilize."
      : "Descent is too fast — increase thrust to slow down.";
  } else if (activeFlight && (lateralDrift > MAX_LANDING_HORIZONTAL_SPEED * UNSTABLE_WARNING_RATIO
    || fastDescent > MAX_LANDING_VERTICAL_SPEED * UNSTABLE_WARNING_RATIO)) {
    level = "warning";
    title = "FLIGHT CAUTION";
    detail = lateralDrift > MAX_LANDING_HORIZONTAL_SPEED * UNSTABLE_WARNING_RATIO
      ? "Lateral drift is building. Prepare to counter-steer."
      : "Descent speed is building. Prepare to slow down.";
  } else if (rocket.state === "idle") {
    title = game.currentLevel === 2 ? "LAUNCH WINDOW ACTIVE" : "FLIGHT NOMINAL";
    detail = game.currentLevel === 2
      ? "Countdown is running. Launch before it reaches 00:00."
      : "Systems ready. Mission clock starts at liftoff.";
  }

  if (flightCondition.dataset.level !== level) flightCondition.dataset.level = level;
  flightCondition.hidden = level === "nominal" && activeFlight;
  if (flightConditionTitle.textContent !== title) flightConditionTitle.textContent = title;
  if (flightConditionDetail.textContent !== detail) flightConditionDetail.textContent = detail;
}

function getFailureCategory(reason) {
  const lowercaseReason = reason.toLowerCase();
  if (lowercaseReason.includes("fuel")) return "FUEL DEPLETED";
  if (lowercaseReason.includes("collision") || lowercaseReason.includes("corridor boundary")) return "COLLISION";
  if (lowercaseReason.includes("timer") || lowercaseReason.includes("time") || lowercaseReason.includes("window expired")) {
    return "TIMEOUT";
  }
  return "UNSAFE LANDING";
}

function showMissionResultScreen() {
  const rocket = game.rocket;
  const result = rocket.completion;
  const victory = rocket.state === "landed";
  if ((!victory && rocket.state !== "failure") || (victory && !result) || missionResultDialog.open) return;

  if (victory) {
    playSoundEffect("success");
    game.levelBestScores[game.currentLevel] = Math.max(
      game.levelBestScores[game.currentLevel],
      Math.floor(rocket.flightScore)
    );
  }
  updateScoreHUD();
  const rating = getPerformanceRating(rocket.flightScore);
  const fuelRemainingPercent = Math.round(rocket.fuel / rocket.fuelCapacity * 100);
  const remainingSeconds = Math.max(0, Math.ceil(rocket.timeRemaining));
  const remainingTime = `${String(Math.floor(remainingSeconds / 60)).padStart(2, "0")}:${String(remainingSeconds % 60).padStart(2, "0")}`;
  const levelName = game.currentLevel === 1 ? "TRAINING" : "PRECISION";

  missionResultDialog.dataset.result = victory ? "victory" : "failure";
  missionResultDialog.dataset.level = String(game.currentLevel);
  completionResultTitle.textContent = victory ? "successful." : "failed.";
  completionLevelLabel.textContent = `LEVEL ${game.currentLevel} · ${levelName} ${victory ? "VICTORY" : "FLIGHT FAILED"}`;
  completionIntro.textContent = victory
    ? game.currentLevel === 1
      ? "Training flight complete. Destination reached and a safe landing confirmed."
      : "Precision flight complete. You navigated the shifting corridor and landed safely."
    : game.currentLevel === 1
      ? "The training flight ended before a safe landing. Review the flight report and try again."
      : "The precision flight ended before a safe landing. Review the flight report and try again.";
  completionFailureReason.hidden = victory;
  completionFailureReason.textContent = victory
    ? ""
    : `${getFailureCategory(rocket.failureReason)} — ${rocket.failureReason}`;
  completionScore.textContent = `${Math.floor(rocket.flightScore)} PTS`;
  completionRating.textContent = rating.label;
  completionRating.dataset.rating = rating.key;
  completionPerformanceSummary.textContent = `Stable flight: ${Math.floor(rocket.stabilityScore)} pts · Fuel remaining: ${fuelRemainingPercent}% · Time remaining: ${remainingTime}.`;
  completionBreakdown.hidden = !victory;
  completionFuelSummary.hidden = !victory;
  if (victory) {
    completionLaunchScore.textContent = `+${result.launchBonus} PTS`;
    completionStabilityScore.textContent = `+${result.stabilityPoints} PTS`;
    completionFuelScore.textContent = `+${result.fuelEfficiencyBonus} PTS`;
    completionFuelReserveScore.textContent = `+${result.fuelRemainingBonus} PTS`;
    completionLandingScore.textContent = `${result.landingAccuracyPercent}% · +${result.landingAccuracyBonus} PTS`;
    completionMissionScore.textContent = `+${result.missionBonus} PTS`;
    completionFuelSummary.textContent = `Fuel used: ${result.fuelUsedPercent}% · reserve at landing: ${result.fuelRemainingPercent}%.`;
  }
  completionRetryButton.textContent = `Restart Level ${game.currentLevel}`;
  nextLevelButton.hidden = !victory || game.currentLevel !== 1;
  nextLevelMessage.textContent = victory && game.currentLevel === 2
    ? "All available levels complete. Nice flying, engineer."
    : "";
  nextLevelMessage.hidden = !victory || game.currentLevel !== 2;
  missionResultDialog.showModal();
}

function updateFuelReadout() {
  const rocket = game.rocket;
  const fuelAmount = Math.max(0, Math.min(rocket.fuelCapacity, rocket.fuel));
  const exactPercent = fuelAmount / rocket.fuelCapacity * 100;
  const fuelPercent = Math.round(exactPercent);
  fuelValue.textContent = `${fuelPercent}%`;
  fuelLevel.style.width = `${exactPercent}%`;
  fuelLevel.classList.toggle("low-fuel", fuelPercent <= LOW_FUEL_THRESHOLD);
  fuelTrack.setAttribute("aria-valuenow", String(fuelPercent));

  const warningText = fuelAmount === 0
    ? "FUEL EMPTY — ENGINE OFFLINE"
    : fuelPercent <= LOW_FUEL_THRESHOLD
      ? "LOW FUEL — EASE OFF THE THRUST"
      : "";
  const warningChanged = fuelWarning.textContent !== warningText;
  if (warningChanged) {
    fuelWarning.textContent = warningText;
    if (warningText !== "") playSoundEffect(fuelAmount === 0 ? "critical" : "fuelWarning");
  }
  fuelWarning.hidden = warningText === "";
  fuelWarning.dataset.level = fuelAmount === 0 ? "empty" : "low";
  updateThrottleReadout();
  syncThrottleControls();
}

function updateThrottleReadout() {
  const throttle = game.rocket.throttle;
  const throttlePercent = Math.round(throttle);
  throttleValue.textContent = `${throttlePercent}%`;
  throttleLevel.style.width = `${throttle}%`;
  throttleTrack.setAttribute("aria-valuenow", String(throttlePercent));
}

function updateBalanceFeedback() {
  const rocket = game.rocket;
  const settings = getLevelSettings();
  let status;
  let detail;
  let level;

  if (rocket.state === "landed") {
    status = "SAFE LANDING";
    detail = `Mission complete. Final score: ${Math.floor(rocket.flightScore)} points.`;
    level = "good";
  } else if (rocket.state === "failure") {
    status = "MISSION FAILED";
    detail = rocket.failureReason;
    level = "danger";
  } else if (rocket.state === "returning") {
    status = "RETURN TO LANDING ZONE";
    const landingAccuracy = Math.round(getLandingAccuracy(rocket, getLandingZone()) * 100);
    detail = `Landing alignment: ${landingAccuracy}%. Center on the green pad; touch down below ${MAX_LANDING_VERTICAL_SPEED} px/s.`;
    level = "warning";
  } else if (!rocket.engineActive) {
    if (rocket.state !== "idle") {
      status = "ENGINE OFF — COASTING";
      detail = "Gravity is acting on the rocket. Re-engage thrust to keep climbing.";
      level = "warning";
    } else if (rocket.throttle < MIN_ASCENT_THRUST) {
      status = "THRUST TOO LOW";
      detail = `Below ${MIN_ASCENT_THRUST}%, gravity wins. Raise the setpoint before launch.`;
      level = "danger";
    } else {
      status = rocket.throttle > settings.highBurnThrust ? "HIGH BURN SET" : "READY TO ASCEND";
      detail = `Engine off at ${rocket.throttle}%. Engage it when ready; watch the fuel reserve.`;
      level = rocket.throttle > settings.highBurnThrust ? "warning" : "neutral";
    }
  } else if (rocket.throttle < MIN_ASCENT_THRUST) {
    status = "THRUST TOO LOW";
    detail = `Below ${MIN_ASCENT_THRUST}%, gravity wins. Raise the setpoint before launch.`;
    level = "danger";
  } else if (rocket.throttle > settings.highBurnThrust) {
    status = "HIGH FUEL BURN";
    detail = "Thrust is strong, but fuel drains quickly. Reduce power for a longer flight.";
    level = "warning";
  } else if (rocket.throttle < settings.efficientMinThrust) {
    status = "LOW ASCENT MARGIN";
    detail = "You are above lift-off, but close to gravity's limit. Add a little thrust.";
    level = "warning";
  } else if (rocket.throttle <= settings.efficientMaxThrust) {
    const stable = isStableEfficientFlight(rocket);
    status = stable ? "STABLE EFFICIENT FLIGHT" : "EFFICIENT THRUST";
    detail = stable
      ? "Excellent balance. Hold steady to build your stability reward."
      : "This range balances lift and fuel. Keep it steady to earn bonus points.";
    level = "good";
  } else {
    status = "STRONG ASCENT";
    detail = "Climbing quickly with increased fuel use. Ease back to fly more efficiently.";
    level = "warning";
  }

  if (balanceStatus.textContent !== status) balanceStatus.textContent = status;
  if (balanceDetail.textContent !== detail) balanceDetail.textContent = detail;
  balanceStatus.dataset.level = level;
}

function isStableEfficientFlight(rocket) {
  const settings = getLevelSettings();
  return rocket.state === "flying"
    && rocket.engineActive
    && rocket.throttle >= settings.efficientMinThrust
    && rocket.throttle <= settings.efficientMaxThrust
    && rocket.velocityY <= -35
    && Math.abs(rocket.accelerationY) <= 70;
}

function updateFlightRewards(deltaTime) {
  const rocket = game.rocket;
  if (isStableEfficientFlight(rocket)) {
    rocket.stableFlightTime += deltaTime;
    rocket.stabilityScore += STABILITY_SCORE_PER_SECOND * deltaTime;
    rocket.flightScore += STABILITY_SCORE_PER_SECOND * deltaTime;

    if (!rocket.stabilityBonusAwarded && rocket.stableFlightTime >= STABILITY_BONUS_SECONDS) {
      rocket.stabilityScore += STABILITY_BONUS_POINTS;
      rocket.flightScore += STABILITY_BONUS_POINTS;
      rocket.stabilityBonusAwarded = true;
      flightMessage.textContent = `Stable flight bonus: +${STABILITY_BONUS_POINTS} points!`;
    }
  } else if (rocket.state !== "landed" && rocket.state !== "failure") {
    rocket.stableFlightTime = Math.max(0, rocket.stableFlightTime - deltaTime * 1.5);
  }

  const streak = Math.min(rocket.stableFlightTime, STABILITY_BONUS_SECONDS);
  stabilityValue.textContent = `${streak.toFixed(1)} / ${STABILITY_BONUS_SECONDS.toFixed(1)} SEC`;
  stabilityLevel.style.width = `${streak / STABILITY_BONUS_SECONDS * 100}%`;
  stabilityTrack.setAttribute("aria-valuenow", streak.toFixed(1));
  updateScoreHUD();
  updateBalanceFeedback();
}

function syncThrottleControls() {
  const rocket = game.rocket;
  const flightEnded = rocket.state === "failure" || rocket.state === "landed";
  const engineUnavailable = flightEnded || rocket.fuel <= 0;
  engineButton.disabled = engineUnavailable;
  decreaseThrustButton.disabled = engineUnavailable || rocket.throttle <= 0;
  increaseThrustButton.disabled = engineUnavailable || rocket.throttle >= MAX_THRUST;
  steerLeftButton.disabled = flightEnded;
  steerRightButton.disabled = flightEnded;
  engineButton.setAttribute("aria-pressed", String(rocket.engineActive));
  engineButton.textContent = rocket.fuel <= 0
    ? "Fuel empty"
    : rocket.engineActive
      ? "Stop engine"
      : "Start engine";
}

function setRocketState(state) {
  const rocket = game.rocket;
  rocket.state = state;
  rocket.stateTime = 0;
  flightStateLabel.textContent = state.toUpperCase();
  flightStateLabel.dataset.state = state;
  retryButton.hidden = state !== "failure" && state !== "landed";
  retryButton.textContent = state === "landed" ? "Fly again" : "Reset rocket";

  const messages = {
    idle: "Ready on the launch platform.",
    launching: "Engines firing—lift off!",
    flying: "In flight. Manage your remaining fuel.",
    returning: "Destination reached. Steer into the green landing zone and descend gently.",
    failure: rocket.failureReason || "Launch failed: the rocket returned to the platform.",
    landed: `Safe landing! +${LANDING_BONUS_POINTS} landing points.`
  };
  flightMessage.textContent = messages[state];
  syncThrottleControls();
  updateBalanceFeedback();
}

function resetRocket() {
  const rocket = game.rocket;
  game.parallaxOffset = 0;
  game.particles = [];
  game.launchGlow = 0;
  game.impactFlash = 0;
  game.screenShake = 0;
  rocket.x = game.launchX;
  rocket.y = game.height * 0.84 - rocket.height / 2;
  rocket.angle = 0;
  rocket.thrust = 0;
  rocket.throttle = 0;
  rocket.steering = 0;
  rocket.engineActive = false;
  rocket.fuelCapacity = getLevelSettings().fuelCapacity;
  rocket.fuel = rocket.fuelCapacity;
  rocket.timeRemaining = getLevelSettings().timeLimit;
  game.levelTime = 0;
  updateObstaclePositions();
  rocket.accelerationX = 0;
  rocket.accelerationY = 0;
  rocket.velocityX = 0;
  rocket.velocityY = 0;
  rocket.stableFlightTime = 0;
  rocket.stabilityScore = 0;
  rocket.flightScore = 0;
  rocket.launchBonusAwarded = false;
  rocket.completion = null;
  rocket.stabilityBonusAwarded = false;
  rocket.failureReason = "";
  rocket.destinationReached = false;
  setRocketState("idle");
  syncEngineAudio();
  updateThrottleReadout();
  updateFlightRewards(0);
  updateFuelReadout();
  updateFlightHUD();
}

function adjustThrottle(amount) {
  const rocket = game.rocket;
  if (game.mode !== "playing" || rocket.state === "failure" || rocket.state === "landed" || rocket.fuel <= 0) return;

  const nextThrottle = Math.max(0, Math.min(MAX_THRUST, rocket.throttle + amount));
  if (nextThrottle === rocket.throttle) return;

  rocket.throttle = nextThrottle;
  updateThrottleReadout();
  syncThrottleControls();
  flightMessage.textContent = rocket.engineActive
    ? `Engine active at ${nextThrottle}% thrust.`
    : `Thrust set to ${nextThrottle}%. Start the engine when ready.`;
}

function toggleEngine() {
  const rocket = game.rocket;
  if (game.mode !== "playing" || rocket.state === "failure" || rocket.state === "landed" || rocket.fuel <= 0) return;

  if (!rocket.engineActive && rocket.throttle === 0) {
    flightMessage.textContent = "Increase thrust above 0% before starting the engine.";
    return;
  }

  rocket.engineActive = !rocket.engineActive;
  syncThrottleControls();
  playSoundEffect(rocket.engineActive ? "ignition" : "engineOff");
  syncEngineAudio();
  flightMessage.textContent = rocket.engineActive
    ? `Engine active at ${rocket.throttle}% thrust.`
    : "Engine stopped. Adjust thrust or restart when ready.";
}

function stopEngine() {
  if (!game.rocket.engineActive) return;
  game.rocket.engineActive = false;
  syncThrottleControls();
  syncEngineAudio();
  flightMessage.textContent = "Engine stopped after focus changed.";
}

function setSteering(direction) {
  const rocket = game.rocket;
  if (game.mode !== "playing" || rocket.state === "failure" || rocket.state === "landed") return;
  rocket.steering = direction;
}

function releaseSteering(direction) {
  if (direction === undefined || game.rocket.steering === direction) {
    game.rocket.steering = 0;
  }
}

function gameLoop(timestamp) {
  if (!game.running) return;

  const deltaTime = game.lastFrameTime
    ? Math.min((timestamp - game.lastFrameTime) / 1000, 0.05)
    : 0;
  game.lastFrameTime = timestamp;

  update(deltaTime);
  drawBackground(game.elapsedTime);
  window.requestAnimationFrame(gameLoop);
}

const menuScreen = document.querySelector("#menu-screen");
const flightScreen = document.querySelector("#flight-screen");
const instructionsDialog = document.querySelector("#instructions-dialog");
const menuMessage = document.querySelector("#menu-message");

function startLevel(level) {
  if (!LEVEL_SETTINGS[level]) throw new RangeError(`Unknown level: ${level}`);
  game.currentLevel = level;
  updateLevelUI();
  createSpaceObjects();
  resetRocket();
  game.mode = "playing";
  menuScreen.hidden = true;
  flightScreen.hidden = false;
  if (missionResultDialog.open) missionResultDialog.close();
  document.querySelector("#menu-button").focus();
}

document.querySelector("#play-button").addEventListener("click", () => startLevel(1));

document.querySelector("#menu-button").addEventListener("click", () => {
  if (missionResultDialog.open) missionResultDialog.close();
  game.currentLevel = 1;
  updateLevelUI();
  createSpaceObjects();
  resetRocket();
  game.mode = "menu";
  flightScreen.hidden = true;
  menuScreen.hidden = false;
  document.querySelector("#play-button").focus();
});

decreaseThrustButton.addEventListener("click", () => adjustThrottle(-THROTTLE_STEP));
increaseThrustButton.addEventListener("click", () => adjustThrottle(THROTTLE_STEP));
engineButton.addEventListener("click", toggleEngine);
soundToggle.addEventListener("click", toggleSound);
retryButton.addEventListener("click", resetRocket);
document.querySelector("#next-level-button").addEventListener("click", () => {
  startLevel(2);
});
document.querySelector("#completion-retry-button").addEventListener("click", () => {
  startLevel(game.currentLevel);
  engineButton.focus();
});
document.querySelector("#completion-menu-button").addEventListener("click", () => {
  missionResultDialog.close();
  document.querySelector("#menu-button").click();
});
missionResultDialog.addEventListener("cancel", (event) => {
  event.preventDefault();
});
steerLeftButton.addEventListener("pointerdown", (event) => {
  event.preventDefault();
  setSteering(-1);
});
steerRightButton.addEventListener("pointerdown", (event) => {
  event.preventDefault();
  setSteering(1);
});
window.addEventListener("pointerup", () => releaseSteering());
window.addEventListener("pointercancel", () => releaseSteering());

window.addEventListener("keydown", (event) => {
  if (game.mode !== "playing" || missionResultDialog.open) return;
  if (event.code === "Space") {
    event.preventDefault();
    if (!event.repeat) toggleEngine();
  } else if (event.code === "ArrowLeft" || event.code === "KeyA") {
    event.preventDefault();
    setSteering(-1);
  } else if (event.code === "ArrowRight" || event.code === "KeyD") {
    event.preventDefault();
    setSteering(1);
  } else if (event.code === "ArrowUp" || event.code === "KeyW" || event.code === "Equal" || event.code === "NumpadAdd") {
    event.preventDefault();
    adjustThrottle(THROTTLE_STEP);
  } else if (event.code === "ArrowDown" || event.code === "KeyS" || event.code === "Minus" || event.code === "NumpadSubtract") {
    event.preventDefault();
    adjustThrottle(-THROTTLE_STEP);
  } else if (event.key.toLowerCase() === "r" && !event.repeat) {
    resetRocket();
  }
});
window.addEventListener("keyup", (event) => {
  if (event.code === "ArrowLeft" || event.code === "KeyA") releaseSteering(-1);
  if (event.code === "ArrowRight" || event.code === "KeyD") releaseSteering(1);
});
window.addEventListener("blur", () => {
  stopEngine();
  releaseSteering();
});

document.querySelector("#instructions-button").addEventListener("click", () => {
  instructionsDialog.showModal();
  document.querySelector("#close-instructions").focus();
});

document.querySelector("#close-instructions").addEventListener("click", () => {
  instructionsDialog.close();
});

document.querySelector("#done-instructions").addEventListener("click", () => {
  instructionsDialog.close();
  document.querySelector("#instructions-button").focus();
});

document.querySelector("#exit-button").addEventListener("click", () => {
  menuMessage.textContent = "You can close this browser tab to exit the game.";
});

updateSoundButton();
window.addEventListener("resize", resizeCanvas);
resizeCanvas();
window.requestAnimationFrame(gameLoop);
