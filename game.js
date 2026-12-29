"use strict";

const canvas = document.querySelector("#game-canvas");
const context = canvas.getContext("2d");
const MAX_FUEL = 180;
const LOW_FUEL_THRESHOLD = 25;
const THROTTLE_STEP = 5;
const MAX_THRUST = 100;
const MISSION_TIME_LIMIT = 180;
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
const DESTINATION_BONUS_POINTS = 250;
const LANDING_BONUS_POINTS = 350;
const MAX_FUEL_EFFICIENCY_BONUS = 300;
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

const game = {
  width: 0,
  height: 0,
  launchX: 0,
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
    fuel: MAX_FUEL,
    timeRemaining: MISSION_TIME_LIMIT,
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
    completion: null,
    stabilityBonusAwarded: false,
    failureReason: "",
    destinationReached: false
  }
};

const flightStateLabel = document.querySelector("#flight-state");
const altitudeValue = document.querySelector("#altitude-value");
const velocityValue = document.querySelector("#velocity-value");
const missionTimeValue = document.querySelector("#mission-time-value");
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
const decreaseThrustButton = document.querySelector("#decrease-thrust");
const increaseThrustButton = document.querySelector("#increase-thrust");
const steerLeftButton = document.querySelector("#steer-left");
const steerRightButton = document.querySelector("#steer-right");
const balanceStatus = document.querySelector("#balance-status");
const balanceDetail = document.querySelector("#balance-detail");
const flightScore = document.querySelector("#flight-score");
const stabilityTrack = document.querySelector("#stability-track");
const stabilityLevel = document.querySelector("#stability-level");
const stabilityValue = document.querySelector("#stability-value");
const retryButton = document.querySelector("#retry-button");
const flightMessage = document.querySelector("#flight-message");
const levelCompleteDialog = document.querySelector("#level-complete-dialog");
const completionScore = document.querySelector("#completion-score");
const completionStabilityScore = document.querySelector("#completion-stability-score");
const completionFuelScore = document.querySelector("#completion-fuel-score");
const completionLandingScore = document.querySelector("#completion-landing-score");
const completionMissionScore = document.querySelector("#completion-mission-score");
const completionFuelSummary = document.querySelector("#completion-fuel-summary");
const nextLevelMessage = document.querySelector("#next-level-message");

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
  game.obstacles = [
    { baseX: game.width * 0.88, baseY: game.height * 0.58, x: game.width * 0.88, y: game.height * 0.58, radius: size * 0.019, drift: size * 0.004, phase: 0.7 }
  ];
}

function drawBackground(time) {
  context.clearRect(0, 0, game.width, game.height);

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
  drawRocket();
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

function drawDestinationZone(time) {
  const x = game.launchX;
  const y = game.height * 0.18 - game.parallaxOffset * 0.12;
  const pulse = (Math.sin(time * 1.5) + 1) * 0.5;
  const radius = Math.max(25, Math.min(game.width, game.height) * 0.047);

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
  context.fillText("DESTINATION", x, y + radius * 1.5 + 13);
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

  drawSafeCorridor(horizonY);
  drawLandingZone(horizonY);
  drawBoundaryMarker(game.width * 0.06, horizonY);
  drawBoundaryMarker(game.width * 0.94, horizonY);
}

function drawSafeCorridor(horizonY) {
  const topY = game.height * 0.14;
  const leftX = game.width * SAFE_CORRIDOR_MARGIN;
  const rightX = game.width * (1 - SAFE_CORRIDOR_MARGIN);
  context.save();
  context.globalAlpha = 0.24;
  context.strokeStyle = "#71d9ff";
  context.lineWidth = 1;
  context.setLineDash([6, 9]);
  for (const x of [leftX, rightX]) {
    context.beginPath();
    context.moveTo(x, topY);
    context.lineTo(x, horizonY + 9);
    context.stroke();
  }
  context.setLineDash([]);
  context.globalAlpha = 0.6;
  context.fillStyle = "#a9eaff";
  context.font = "600 8px ui-sans-serif, system-ui, sans-serif";
  context.textAlign = "center";
  context.fillText("SAFE FLIGHT CORRIDOR", game.width / 2, topY - 7);
  context.restore();
}

function getLandingZone() {
  const width = Math.max(120, game.width * 0.4);
  return {
    centerX: game.width * 0.28,
    width,
    left: game.width * 0.28 - width / 2,
    right: game.width * 0.28 + width / 2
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
  context.fillText("LANDING ZONE · LOW SPEED", zone.centerX, padY - 18);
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

  if (rocket.thrust > 0) {
    const flameLength = 21 + Math.sin(animationTime * 34) * 7 + rocket.thrust * 5;
    const flame = context.createLinearGradient(0, 54, 0, 54 + flameLength);
    flame.addColorStop(0, "#e9fbff");
    flame.addColorStop(0.2, "#7de5ff");
    flame.addColorStop(0.62, "#ffcb68");
    flame.addColorStop(1, "rgba(255, 104, 73, 0)");
    context.fillStyle = flame;
    context.beginPath();
    context.moveTo(-8, 52);
    context.quadraticCurveTo(-7, 59, -3, 58 + flameLength);
    context.lineTo(0, 62 + flameLength);
    context.lineTo(3, 58 + flameLength);
    context.quadraticCurveTo(7, 59, 8, 52);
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
  for (const obstacle of game.obstacles) {
    const time = game.elapsedTime * 0.3 + obstacle.phase;
    obstacle.x = obstacle.baseX + Math.sin(time) * obstacle.drift;
    obstacle.y = obstacle.baseY + Math.cos(time * 0.8) * obstacle.drift * 0.35;
  }
}

function isWithinSafeCorridor() {
  const halfWidth = game.rocket.width * 0.8;
  const leftBoundary = game.width * SAFE_CORRIDOR_MARGIN;
  const rightBoundary = game.width * (1 - SAFE_CORRIDOR_MARGIN);
  return game.rocket.x - halfWidth >= leftBoundary
    && game.rocket.x + halfWidth <= rightBoundary;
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
}

function update(deltaTime) {
  game.elapsedTime += deltaTime;
  const rocket = game.rocket;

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

  if (rocket.state === "launching" || rocket.state === "flying" || rocket.state === "returning") {
    rocket.timeRemaining = Math.max(0, rocket.timeRemaining - deltaTime);
    if (rocket.timeRemaining === 0) {
      crashRocket("Mission timer expired before the rocket landed safely.");
      updateFlightRewards(deltaTime);
      updateFuelReadout();
      updateFlightHUD();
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
    const fuelBurn = FUEL_BURN_RATE * Math.pow(rocket.thrust, FUEL_THRUST_EXPONENT) * deltaTime;
    rocket.fuel = Math.max(0, rocket.fuel - fuelBurn);
    if (rocket.fuel === 0) {
      rocket.engineActive = false;
      flightMessage.textContent = "Fuel depleted. The engine is offline.";
    }
  }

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
    return;
  }

  const platformY = game.height * 0.84;
  if (rocket.y + rocket.height / 2 >= platformY && rocket.velocityY > 0) {
    const landingZone = getLandingZone();
    const collisionHalfWidth = rocket.width * 0.8;
    const landingAccuracy = getLandingAccuracy(rocket, landingZone);
    const insideLandingZone = rocket.x - collisionHalfWidth >= landingZone.left
      && rocket.x + collisionHalfWidth <= landingZone.right;
    const gentleTouchdown = rocket.velocityY <= MAX_LANDING_VERTICAL_SPEED
      && Math.abs(rocket.velocityX) <= MAX_LANDING_HORIZONTAL_SPEED;

    rocket.y = platformY - rocket.height / 2;
    if (rocket.destinationReached && insideLandingZone && gentleTouchdown) {
      const fuelRemainingPercent = Math.round(rocket.fuel / MAX_FUEL * 100);
      const fuelEfficiencyBonus = Math.round(rocket.fuel / MAX_FUEL * MAX_FUEL_EFFICIENCY_BONUS);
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
        fuelEfficiencyBonus,
        stabilityPoints: Math.floor(rocket.stabilityScore),
        landingAccuracyPercent: Math.round(landingAccuracy * 100),
        landingAccuracyBonus,
        missionBonus: DESTINATION_BONUS_POINTS + LANDING_BONUS_POINTS
      };
      rocket.flightScore += LANDING_BONUS_POINTS + fuelEfficiencyBonus + landingAccuracyBonus;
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
    if (rocket.state === "landed") showLevelCompleteScreen();
    return;
  }

  if (rocket.y < rocket.height / 2 + 12) {
    rocket.y = rocket.height / 2 + 12;
    rocket.velocityY = Math.max(0, rocket.velocityY);
  }

  const destinationY = game.height * 0.18 - game.parallaxOffset * 0.12;
  const destinationRadius = Math.max(25, Math.min(game.width, game.height) * 0.047);
  if (rocket.state === "flying"
    && rocket.y - rocket.height / 2 <= destinationY + destinationRadius * 0.45
    && Math.abs(rocket.x - game.launchX) <= destinationRadius) {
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
  const timeLevel = totalSeconds <= 15 ? "warning" : "normal";
  if (missionTimeValue.textContent !== timeText) missionTimeValue.textContent = timeText;
  if (missionTimeValue.dataset.level !== timeLevel) missionTimeValue.dataset.level = timeLevel;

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
    detail = "Systems ready. Mission clock starts at liftoff.";
  }

  if (flightCondition.dataset.level !== level) flightCondition.dataset.level = level;
  flightCondition.hidden = level === "nominal" && activeFlight;
  if (flightConditionTitle.textContent !== title) flightConditionTitle.textContent = title;
  if (flightConditionDetail.textContent !== detail) flightConditionDetail.textContent = detail;
}

function showLevelCompleteScreen() {
  const rocket = game.rocket;
  const result = rocket.completion;
  if (!result || levelCompleteDialog.open) return;

  completionScore.textContent = `${Math.floor(rocket.flightScore)} PTS`;
  completionStabilityScore.textContent = `+${result.stabilityPoints} PTS`;
  completionFuelScore.textContent = `+${result.fuelEfficiencyBonus} PTS`;
  completionLandingScore.textContent = `${result.landingAccuracyPercent}% · +${result.landingAccuracyBonus} PTS`;
  completionMissionScore.textContent = `+${result.missionBonus} PTS`;
  completionFuelSummary.textContent = `Fuel used: ${result.fuelUsedPercent}% · reserve at landing: ${result.fuelRemainingPercent}%.`;
  nextLevelMessage.hidden = true;
  levelCompleteDialog.showModal();
}

function updateFuelReadout() {
  const rocket = game.rocket;
  const fuelAmount = Math.max(0, Math.min(MAX_FUEL, rocket.fuel));
  const exactPercent = fuelAmount / MAX_FUEL * 100;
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
  if (fuelWarning.textContent !== warningText) {
    fuelWarning.textContent = warningText;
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
      status = rocket.throttle > HIGH_BURN_THRUST ? "HIGH BURN SET" : "READY TO ASCEND";
      detail = `Engine off at ${rocket.throttle}%. Engage it when ready; watch the fuel reserve.`;
      level = rocket.throttle > HIGH_BURN_THRUST ? "warning" : "neutral";
    }
  } else if (rocket.throttle < MIN_ASCENT_THRUST) {
    status = "THRUST TOO LOW";
    detail = `Below ${MIN_ASCENT_THRUST}%, gravity wins. Raise the setpoint before launch.`;
    level = "danger";
  } else if (rocket.throttle > HIGH_BURN_THRUST) {
    status = "HIGH FUEL BURN";
    detail = "Thrust is strong, but fuel drains quickly. Reduce power for a longer flight.";
    level = "warning";
  } else if (rocket.throttle < EFFICIENT_MIN_THRUST) {
    status = "LOW ASCENT MARGIN";
    detail = "You are above lift-off, but close to gravity's limit. Add a little thrust.";
    level = "warning";
  } else if (rocket.throttle <= EFFICIENT_MAX_THRUST) {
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
  return rocket.state === "flying"
    && rocket.engineActive
    && rocket.throttle >= EFFICIENT_MIN_THRUST
    && rocket.throttle <= EFFICIENT_MAX_THRUST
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
  flightScore.textContent = `${Math.floor(rocket.flightScore)} PTS`;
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
  rocket.x = game.launchX;
  rocket.y = game.height * 0.84 - rocket.height / 2;
  rocket.angle = 0;
  rocket.thrust = 0;
  rocket.throttle = 0;
  rocket.steering = 0;
  rocket.engineActive = false;
  rocket.fuel = MAX_FUEL;
  rocket.timeRemaining = MISSION_TIME_LIMIT;
  rocket.accelerationX = 0;
  rocket.accelerationY = 0;
  rocket.velocityX = 0;
  rocket.velocityY = 0;
  rocket.stableFlightTime = 0;
  rocket.stabilityScore = 0;
  rocket.flightScore = 0;
  rocket.completion = null;
  rocket.stabilityBonusAwarded = false;
  rocket.failureReason = "";
  rocket.destinationReached = false;
  setRocketState("idle");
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
  flightMessage.textContent = rocket.engineActive
    ? `Engine active at ${rocket.throttle}% thrust.`
    : "Engine stopped. Adjust thrust or restart when ready.";
}

function stopEngine() {
  if (!game.rocket.engineActive) return;
  game.rocket.engineActive = false;
  syncThrottleControls();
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

document.querySelector("#play-button").addEventListener("click", () => {
  resetRocket();
  game.mode = "playing";
  menuScreen.hidden = true;
  flightScreen.hidden = false;
  document.querySelector("#menu-button").focus();
});

document.querySelector("#menu-button").addEventListener("click", () => {
  if (levelCompleteDialog.open) levelCompleteDialog.close();
  resetRocket();
  game.mode = "menu";
  flightScreen.hidden = true;
  menuScreen.hidden = false;
  document.querySelector("#play-button").focus();
});

decreaseThrustButton.addEventListener("click", () => adjustThrottle(-THROTTLE_STEP));
increaseThrustButton.addEventListener("click", () => adjustThrottle(THROTTLE_STEP));
engineButton.addEventListener("click", toggleEngine);
retryButton.addEventListener("click", resetRocket);
document.querySelector("#next-level-button").addEventListener("click", () => {
  nextLevelMessage.hidden = false;
});
document.querySelector("#completion-retry-button").addEventListener("click", () => {
  levelCompleteDialog.close();
  resetRocket();
  engineButton.focus();
});
document.querySelector("#completion-menu-button").addEventListener("click", () => {
  levelCompleteDialog.close();
  document.querySelector("#menu-button").click();
});
levelCompleteDialog.addEventListener("cancel", (event) => {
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
  if (game.mode !== "playing") return;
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

window.addEventListener("resize", resizeCanvas);
resizeCanvas();
window.requestAnimationFrame(gameLoop);
