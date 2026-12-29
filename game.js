"use strict";

const canvas = document.querySelector("#game-canvas");
const context = canvas.getContext("2d");

const game = {
  width: 0,
  height: 0,
  pixelRatio: 1,
  lastFrameTime: 0,
  elapsedTime: 0,
  running: true,
  mode: "menu",
  stars: [],
  rocket: {
    x: 0,
    y: 0,
    width: 42,
    height: 126,
    angle: 0,
    thrust: 0,
    fuel: 100,
    velocityX: 0,
    velocityY: 0,
    state: "idle",
    stateTime: 0,
    thrusting: false
  }
};

const flightStateLabel = document.querySelector("#flight-state");
const fuelValue = document.querySelector("#fuel-value");
const fuelTrack = document.querySelector("#fuel-track");
const fuelLevel = document.querySelector("#fuel-level");
const thrustButton = document.querySelector("#thrust-button");
const retryButton = document.querySelector("#retry-button");
const flightMessage = document.querySelector("#flight-message");

function resizeCanvas() {
  const bounds = canvas.getBoundingClientRect();
  game.width = bounds.width;
  game.height = bounds.height;
  game.pixelRatio = Math.min(window.devicePixelRatio || 1, 2);

  canvas.width = Math.round(game.width * game.pixelRatio);
  canvas.height = Math.round(game.height * game.pixelRatio);
  context.setTransform(game.pixelRatio, 0, 0, game.pixelRatio, 0, 0);

  game.rocket.x = game.width * 0.74;
  if (game.rocket.state === "idle" || game.rocket.state === "failure") {
    game.rocket.y = game.height * 0.84 - game.rocket.height / 2;
  }
  createStars();
}

function createStars() {
  const starCount = Math.max(70, Math.floor((game.width * game.height) / 9000));
  game.stars = Array.from({ length: starCount }, () => ({
    x: Math.random() * game.width,
    y: Math.random() * game.height,
    radius: Math.random() * 1.4 + 0.3,
    opacity: Math.random() * 0.65 + 0.2,
    twinkleSpeed: Math.random() * 2 + 0.5,
    phase: Math.random() * Math.PI * 2
  }));
}

function drawBackground(time) {
  context.clearRect(0, 0, game.width, game.height);

  for (const star of game.stars) {
    const pulse = (Math.sin(time * star.twinkleSpeed + star.phase) + 1) * 0.16;
    context.globalAlpha = Math.min(1, star.opacity + pulse);
    context.fillStyle = "#e2edff";
    context.beginPath();
    context.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
    context.fill();
  }

  context.globalAlpha = 1;
  drawHorizon();
  drawRocket();
}

function drawHorizon() {
  const horizonY = game.height * 0.84;
  const glow = context.createLinearGradient(0, horizonY - 38, 0, horizonY + 28);
  glow.addColorStop(0, "rgba(90, 150, 255, 0)");
  glow.addColorStop(0.55, "rgba(90, 150, 255, 0.2)");
  glow.addColorStop(1, "rgba(90, 150, 255, 0)");

  context.fillStyle = glow;
  context.fillRect(0, horizonY - 38, game.width, 66);
  context.fillStyle = "#111a35";
  context.fillRect(0, horizonY + 10, game.width, game.height - horizonY);
  context.fillStyle = "rgba(130, 170, 255, 0.45)";
  context.fillRect(0, horizonY + 9, game.width, 1);
}

function drawLaunchPlatform(baseY) {
  const rocket = game.rocket;

  context.fillStyle = "#273453";
  context.fillRect(rocket.x - 49, baseY + 2, 98, 11);
  context.fillStyle = "#61769f";
  context.fillRect(rocket.x - 41, baseY + 2, 82, 2);
  context.fillStyle = "#364264";
  context.fillRect(rocket.x - 34, baseY + 13, 68, 7);
  context.fillStyle = "#687ba8";
  context.fillRect(rocket.x - 27, baseY + 20, 54, 3);

  for (const supportX of [-27, 27]) {
    context.fillStyle = "#435478";
    context.fillRect(rocket.x + supportX - 2, baseY + 6, 4, 8);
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
    angle = Math.sin(animationTime * 2.2) * 0.025;
  } else if (rocket.state === "failure") {
    angle = 0.2 + Math.sin(rocket.stateTime * 4.5) * 0.075;
  }

  drawLaunchPlatform(baseY);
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

function update(deltaTime) {
  game.elapsedTime += deltaTime;
  const rocket = game.rocket;

  rocket.stateTime += deltaTime;
  rocket.thrust = rocket.thrusting && rocket.fuel > 0 ? 1 : 0;

  if (rocket.state === "idle" && rocket.thrust > 0) {
    setRocketState("launching");
  }

  if (rocket.state !== "launching" && rocket.state !== "flying") {
    return;
  }

  if (rocket.thrust > 0) {
    rocket.fuel = Math.max(0, rocket.fuel - 28 * deltaTime);
    rocket.velocityY -= 390 * deltaTime;
    if (rocket.fuel === 0) {
      rocket.thrusting = false;
      rocket.thrust = 0;
      flightMessage.textContent = "Fuel depleted. The rocket is coasting.";
    }
  }

  rocket.velocityY += 175 * deltaTime;
  rocket.y += rocket.velocityY * deltaTime;

  if (rocket.state === "launching" && rocket.y < game.height * 0.84 - rocket.height / 2 - 38) {
    setRocketState("flying");
  }

  const platformY = game.height * 0.84;
  if (rocket.y + rocket.height / 2 >= platformY && rocket.velocityY > 0) {
    rocket.y = platformY - rocket.height / 2;
    rocket.velocityY = 0;
    rocket.thrusting = false;
    rocket.thrust = 0;
    setRocketState("failure");
  }

  if (rocket.y < rocket.height / 2 + 12) {
    rocket.y = rocket.height / 2 + 12;
    rocket.velocityY = Math.max(0, rocket.velocityY);
  }

  updateFuelReadout();
}

function updateFuelReadout() {
  const fuelPercent = Math.round(game.rocket.fuel);
  fuelValue.textContent = `${fuelPercent}%`;
  fuelLevel.style.width = `${fuelPercent}%`;
  fuelLevel.classList.toggle("low-fuel", fuelPercent <= 25);
  fuelTrack.setAttribute("aria-valuenow", String(fuelPercent));
}

function setRocketState(state) {
  const rocket = game.rocket;
  rocket.state = state;
  rocket.stateTime = 0;
  flightStateLabel.textContent = state.toUpperCase();
  flightStateLabel.dataset.state = state;
  retryButton.hidden = state !== "failure";
  thrustButton.disabled = state === "failure";

  const messages = {
    idle: "Ready on the launch platform.",
    launching: "Engines firing—lift off!",
    flying: "In flight. Manage your remaining fuel.",
    failure: "Launch failed: the rocket returned to the platform."
  };
  flightMessage.textContent = messages[state];
}

function resetRocket() {
  const rocket = game.rocket;
  rocket.x = game.width * 0.74;
  rocket.y = game.height * 0.84 - rocket.height / 2;
  rocket.angle = 0;
  rocket.thrust = 0;
  rocket.thrusting = false;
  rocket.fuel = 100;
  rocket.velocityX = 0;
  rocket.velocityY = 0;
  setRocketState("idle");
  updateFuelReadout();
}

function engageThrust() {
  const rocket = game.rocket;
  if (game.mode !== "playing" || rocket.state === "failure" || rocket.fuel <= 0) return;
  rocket.thrusting = true;
}

function releaseThrust() {
  game.rocket.thrusting = false;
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
  resetRocket();
  game.mode = "menu";
  flightScreen.hidden = true;
  menuScreen.hidden = false;
  document.querySelector("#play-button").focus();
});

thrustButton.addEventListener("pointerdown", (event) => {
  event.preventDefault();
  engageThrust();
});
window.addEventListener("pointerup", releaseThrust);
window.addEventListener("pointercancel", releaseThrust);
thrustButton.addEventListener("lostpointercapture", releaseThrust);
retryButton.addEventListener("click", resetRocket);

window.addEventListener("keydown", (event) => {
  if (game.mode !== "playing") return;
  if (event.code === "Space") {
    event.preventDefault();
    engageThrust();
  } else if (event.key.toLowerCase() === "r") {
    resetRocket();
  }
});
window.addEventListener("keyup", (event) => {
  if (event.code === "Space") releaseThrust();
});
window.addEventListener("blur", releaseThrust);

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
