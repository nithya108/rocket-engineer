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
    width: 34,
    height: 88,
    angle: 0,
    thrust: 0,
    fuel: 100,
    velocityX: 0,
    velocityY: 0
  }
};

function resizeCanvas() {
  const bounds = canvas.getBoundingClientRect();
  game.width = bounds.width;
  game.height = bounds.height;
  game.pixelRatio = Math.min(window.devicePixelRatio || 1, 2);

  canvas.width = Math.round(game.width * game.pixelRatio);
  canvas.height = Math.round(game.height * game.pixelRatio);
  context.setTransform(game.pixelRatio, 0, 0, game.pixelRatio, 0, 0);

  game.rocket.x = game.width * 0.74;
  game.rocket.y = game.height * 0.72;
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

function drawRocket() {
  const rocket = game.rocket;
  const baseY = game.height * 0.84;

  context.save();
  context.translate(rocket.x, baseY - rocket.height / 2);
  context.rotate(rocket.angle);

  // Fins
  context.fillStyle = "#ff735f";
  context.beginPath();
  context.moveTo(-rocket.width * 0.34, 18);
  context.lineTo(-rocket.width * 0.75, 38);
  context.lineTo(-rocket.width * 0.28, 38);
  context.closePath();
  context.fill();
  context.beginPath();
  context.moveTo(rocket.width * 0.34, 18);
  context.lineTo(rocket.width * 0.75, 38);
  context.lineTo(rocket.width * 0.28, 38);
  context.closePath();
  context.fill();

  // Body and nose cone
  context.fillStyle = "#eaf2ff";
  context.beginPath();
  context.moveTo(0, -rocket.height / 2);
  context.quadraticCurveTo(rocket.width / 2, -rocket.height / 2 + 20, rocket.width / 2, -10);
  context.lineTo(rocket.width / 2, 35);
  context.lineTo(-rocket.width / 2, 35);
  context.lineTo(-rocket.width / 2, -10);
  context.quadraticCurveTo(-rocket.width / 2, -rocket.height / 2 + 20, 0, -rocket.height / 2);
  context.fill();

  context.fillStyle = "#63caff";
  context.beginPath();
  context.arc(0, -7, 7, 0, Math.PI * 2);
  context.fill();

  context.fillStyle = "#9caecd";
  context.fillRect(-6, 34, 12, 9);

  if (rocket.thrust > 0) {
    context.fillStyle = "#ffca67";
    context.beginPath();
    context.moveTo(-5, 43);
    context.lineTo(0, 43 + 10 + Math.random() * 12);
    context.lineTo(5, 43);
    context.closePath();
    context.fill();
  }

  context.restore();

  // Launch platform
  context.fillStyle = "#364264";
  context.fillRect(rocket.x - 42, baseY + 3, 84, 7);
  context.fillStyle = "#687ba8";
  context.fillRect(rocket.x - 28, baseY + 10, 56, 3);
}

function update(deltaTime) {
  game.elapsedTime += deltaTime;
  // The starter scene is ready for controls, physics, and mission objectives.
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
  game.mode = "playing";
  menuScreen.hidden = true;
  flightScreen.hidden = false;
  document.querySelector("#menu-button").focus();
});

document.querySelector("#menu-button").addEventListener("click", () => {
  game.mode = "menu";
  flightScreen.hidden = true;
  menuScreen.hidden = false;
  document.querySelector("#play-button").focus();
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
