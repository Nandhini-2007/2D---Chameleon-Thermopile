
/* ==========================================
   CHAMELEON THERMOPILE
   PHASE 05 - CHROMATIC JUNGLE ENVIRONMENT
========================================== */

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const GAME_WIDTH = 900;
const GAME_HEIGHT = 500;

// ==========================================
// GAME VARIABLES
// ==========================================

let currentLevel = 1;
let level2Unlocked = false;

let gameRunning = false;
let gamePaused = false;

let health = 100;
let energy = 0;
let timer = 120;
let pigment = "GREEN";

let lastTime = 0;
let deltaTime = 0;
let animationId = null;

let jungleTime = 0;

// ==========================================
// KEYBOARD INPUT
// ==========================================

const keys = {
    ArrowLeft: false,
    ArrowRight: false,
    ArrowUp: false,
    ArrowDown: false,
    Space: false
};

// ==========================================
// DOM ELEMENTS
// ==========================================

const mainMenu = document.getElementById("mainMenu");
const levelPanel = document.getElementById("levelPanel");
const instructionsPanel =
    document.getElementById("instructionsPanel");
const introPanel = document.getElementById("introPanel");
const gameScreen = document.getElementById("gameScreen");

// ==========================================
// SCREEN MANAGEMENT
// ==========================================

function hideAllScreens() {

    mainMenu.classList.add("hidden");
    levelPanel.classList.add("hidden");
    instructionsPanel.classList.add("hidden");
    introPanel.classList.add("hidden");
    gameScreen.classList.add("hidden");

}

function showMainMenu() {

    hideAllScreens();
    mainMenu.classList.remove("hidden");

}

// ==========================================
// MENU BUTTONS
// ==========================================

document.getElementById("startBtn")
.addEventListener("click", () => {

    hideAllScreens();
    introPanel.classList.remove("hidden");

});

document.getElementById("levelBtn")
.addEventListener("click", () => {

    hideAllScreens();
    levelPanel.classList.remove("hidden");

});

document.getElementById("instructionsBtn")
.addEventListener("click", () => {

    hideAllScreens();
    instructionsPanel.classList.remove("hidden");

});

document.getElementById("levelBackBtn")
.addEventListener("click", showMainMenu);

document.getElementById("instructionsBackBtn")
.addEventListener("click", showMainMenu);

document.getElementById("introBackBtn")
.addEventListener("click", showMainMenu);

// ==========================================
// LEVEL SELECTION
// ==========================================

document.getElementById("level1Btn")
.addEventListener("click", () => startLevel(1));

document.getElementById("level2Btn")
.addEventListener("click", () => {

    if (!level2Unlocked) {
        alert("Complete Level 1 to unlock Level 2!");
        return;
    }

    startLevel(2);

});

document.getElementById("playLevel1Btn")
.addEventListener("click", () => startLevel(1));

// ==========================================
// START LEVEL
// ==========================================

function startLevel(level) {

    if (level === 2 && !level2Unlocked) {
        alert("Level 2 is locked!");
        return;
    }

    currentLevel = level;

    health = 100;
    energy = 0;
    timer = level === 1 ? 120 : 90;
    pigment = "GREEN";

    jungleTime = 0;

    gameRunning = true;
    gamePaused = false;

    lastTime = 0;

    showGameScreen();

    updateHUD();

    if (animationId !== null) {
        cancelAnimationFrame(animationId);
    }

    animationId = requestAnimationFrame(gameLoop);

}

// ==========================================
// KEYBOARD INPUT
// ==========================================

document.addEventListener("keydown", event => {

    if (event.code in keys) {
        keys[event.code] = true;
        event.preventDefault();
    }

});

document.addEventListener("keyup", event => {

    if (event.code in keys) {
        keys[event.code] = false;
    }

});

// ==========================================
// PHASE 05 - SKY BACKGROUND
// ==========================================

function drawSky() {

    const gradient = ctx.createLinearGradient(
        0, 0, 0, GAME_HEIGHT
    );

    gradient.addColorStop(0, "#142f36");
    gradient.addColorStop(0.5, "#28634b");
    gradient.addColorStop(1, "#6b9b4b");

    ctx.fillStyle = gradient;

    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    // Sunlight

    ctx.fillStyle = "rgba(255, 239, 133, 0.15)";

    ctx.beginPath();

    ctx.arc(700, 90, 65, 0, Math.PI * 2);

    ctx.fill();

    // Sun

    ctx.fillStyle = "#e6dc80";

    ctx.beginPath();

    ctx.arc(700, 90, 25, 0, Math.PI * 2);

    ctx.fill();

}

// ==========================================
// DISTANT MOUNTAINS
// ==========================================

function drawMountains() {

    ctx.fillStyle = "#285443";

    ctx.beginPath();

    ctx.moveTo(0, 300);
    ctx.lineTo(120, 130);
    ctx.lineTo(250, 300);
    ctx.lineTo(380, 160);
    ctx.lineTo(530, 300);
    ctx.lineTo(690, 140);
    ctx.lineTo(850, 300);
    ctx.lineTo(900, 260);
    ctx.lineTo(900, 500);
    ctx.lineTo(0, 500);

    ctx.closePath();
    ctx.fill();

}

// ==========================================
// BACKGROUND TREES
// ==========================================

function drawBackgroundTrees() {

    const treePositions = [
        40, 170, 330, 510, 680, 840
    ];

    treePositions.forEach((x, index) => {

        const height = 190 + (index % 3) * 35;

        ctx.fillStyle = "#193c2a";

        ctx.fillRect(
            x,
            300 - height,
            25,
            height
        );

        // Tree foliage

        ctx.fillStyle = "#24613a";

        ctx.beginPath();

        ctx.arc(
            x + 12,
            300 - height,
            65,
            0,
            Math.PI * 2
        );

        ctx.fill();

        ctx.fillStyle = "#347c42";

        ctx.beginPath();

        ctx.arc(
            x - 20,
            280 - height,
            35,
            0,
            Math.PI * 2
        );

        ctx.fill();

    });

}

// ==========================================
// COLORFUL JUNGLE VINES
// ==========================================

function drawVines() {

    const vineColors = [
        "#62bd67",
        "#c1c64c",
        "#55b7a1",
        "#b87bd4",
        "#e7a44e"
    ];

    for (let i = 0; i < 9; i++) {

        const x = i * 115 + 25;

        const sway = Math.sin(
            jungleTime * 1.2 + i
        ) * 8;

        ctx.strokeStyle =
            vineColors[i % vineColors.length];

        ctx.lineWidth = 5;

        ctx.beginPath();

        ctx.moveTo(x, 0);

        ctx.quadraticCurveTo(
            x + sway + 30,
            100,
            x + sway,
            200
        );

        ctx.stroke();

        // Vine leaves

        ctx.fillStyle =
            vineColors[i % vineColors.length];

        ctx.beginPath();

        ctx.ellipse(
            x + sway + 10,
            90,
            12,
            6,
            0.6,
            0,
            Math.PI * 2
        );

        ctx.fill();

    }

}

// ==========================================
// GLOWING PLANTS
// ==========================================

function drawGlowingPlants() {

    for (let i = 0; i < 7; i++) {

        const x = 60 + i * 125;

        const glow =
            0.5 + Math.sin(jungleTime * 2 + i) * 0.3;

        ctx.globalAlpha = glow;

        ctx.fillStyle = "#b5ff72";

        ctx.beginPath();

        ctx.arc(
            x,
            365,
            13,
            0,
            Math.PI * 2
        );

        ctx.fill();

        ctx.globalAlpha = 1;

        ctx.strokeStyle = "#7bc94c";

        ctx.lineWidth = 3;

        ctx.beginPath();

        ctx.moveTo(x, 380);
        ctx.lineTo(x, 410);

        ctx.stroke();

    }

}

// ==========================================
// FLOWERS AND MUSHROOMS
// ==========================================

function drawDecorations() {

    const colors = [
        "#e78ac9",
        "#f5c65b",
        "#8ad7df",
        "#d79bfa"
    ];

    for (let i = 0; i < 12; i++) {

        const x = 30 + i * 75;

        const y = 425 + Math.sin(i) * 8;

        ctx.fillStyle = colors[i % colors.length];

        ctx.beginPath();

        ctx.arc(x, y, 6, 0, Math.PI * 2);

        ctx.fill();

        ctx.fillStyle = "#6cae47";

        ctx.fillRect(x - 2, y + 6, 4, 15);

    }

}

// ==========================================
// JUNGLE GROUND
// ==========================================

function drawGround() {

    ctx.fillStyle = "#34552d";

    ctx.fillRect(
        0,
        390,
        GAME_WIDTH,
        110
    );

    ctx.fillStyle = "#619a42";

    ctx.fillRect(
        0,
        390,
        GAME_WIDTH,
        12
    );

    // Ground details

    for (let i = 0; i < 45; i++) {

        const x = (i * 47) % GAME_WIDTH;

        const y = 415 + (i % 4) * 17;

        ctx.fillStyle = i % 2 === 0
            ? "#426a36"
            : "#507d3d";

        ctx.fillRect(x, y, 12, 5);

    }

}

// ==========================================
// STONE PLATFORMS
// ==========================================

function drawPlatforms() {

    const platforms = [
        { x: 100, y: 330, w: 130, h: 20 },
        { x: 310, y: 290, w: 140, h: 20 },
        { x: 530, y: 325, w: 120, h: 20 },
        { x: 720, y: 280, w: 120, h: 20 }
    ];

    platforms.forEach(platform => {

        ctx.fillStyle = "#777d62";

        ctx.fillRect(
            platform.x,
            platform.y,
            platform.w,
            platform.h
        );

        ctx.fillStyle = "#9bad70";

        ctx.fillRect(
            platform.x,
            platform.y,
            platform.w,
            5
        );

        ctx.fillStyle = "#515a47";

        ctx.fillRect(
            platform.x + 10,
            platform.y + 12,
            platform.w - 20,
            5
        );

    });

}

// ==========================================
// PARTICLE EFFECTS
// ==========================================

function drawParticles() {

    for (let i = 0; i < 25; i++) {

        const x =
            (i * 137 + jungleTime * 12) % GAME_WIDTH;

        const y =
            (i * 71 + Math.sin(jungleTime + i) * 15) % 380;

        ctx.fillStyle = "rgba(210,255,150,0.65)";

        ctx.beginPath();

        ctx.arc(x, y, 2, 0, Math.PI * 2);

        ctx.fill();

    }

}

// ==========================================
// DRAW COMPLETE JUNGLE
// ==========================================

function drawJungleEnvironment() {

    drawSky();

    drawMountains();

    drawBackgroundTrees();

    drawVines();

    drawGround();

    drawPlatforms();

    drawGlowingPlants();

    drawDecorations();

    drawParticles();

}

// ==========================================
// GAME UPDATE
// ==========================================

function updateGame(dt) {

    if (!gameRunning || gamePaused) {
        return;
    }

    jungleTime += dt;

}

// ==========================================
// DRAW GAME
// ==========================================

function drawGame() {

    ctx.clearRect(
        0,
        0,
        GAME_WIDTH,
        GAME_HEIGHT
    );

    drawJungleEnvironment();

}

// ==========================================
// GAME LOOP
// ==========================================

function gameLoop(timestamp) {

    if (!gameRunning) {
        return;
    }

    if (lastTime === 0) {
        lastTime = timestamp;
    }

    deltaTime = Math.min(
        (timestamp - lastTime) / 1000,
        0.05
    );

    lastTime = timestamp;

    updateGame(deltaTime);

    drawGame();

    animationId = requestAnimationFrame(gameLoop);

}

// ==========================================
// HUD
// ==========================================

function updateHUD() {

    document.getElementById("levelName").textContent =
        currentLevel === 1
        ? "LEVEL 1 - STARTER JUNGLE"
        : "LEVEL 2 - DANGEROUS JUNGLE";

    document.getElementById("health").textContent = health;

    document.getElementById("energy").textContent =
        energy + " / " + (currentLevel === 1 ? 3 : 6);

    document.getElementById("pigment").textContent = pigment;

    document.getElementById("timer").textContent = timer;

    document.getElementById("energyBar").style.width =
        (energy / (currentLevel === 1 ? 3 : 6) * 100) + "%";

    document.getElementById("thermopileStatus").textContent =
        "Waiting for cooling ember energy...";

}

// ==========================================
// PAUSE
// ==========================================

document.getElementById("pauseBtn")
.addEventListener("click", () => {

    if (!gameRunning) return;

    gamePaused = !gamePaused;

    document.getElementById("pauseBtn").textContent =
        gamePaused ? "▶ RESUME" : "⏸ PAUSE";

});

// ==========================================
// RESTART
// ==========================================

document.getElementById("restartBtn")
.addEventListener("click", () => {

    if (gameRunning) {
        startLevel(currentLevel);
    }

});

// ==========================================
// EXIT
// ==========================================

document.getElementById("exitBtn")
.addEventListener("click", () => {

    gameRunning = false;
    gamePaused = false;

    if (animationId !== null) {
        cancelAnimationFrame(animationId);
        animationId = null;
    }

    showMainMenu();

});

// ==========================================
// START LEVEL
// ==========================================

function startLevel(level) {

    if (level === 2 && !level2Unlocked) {
        alert("Level 2 is locked!");
        return;
    }

    currentLevel = level;

    health = 100;
    energy = 0;

    timer = level === 1 ? 120 : 90;

    pigment = "GREEN";

    jungleTime = 0;

    gameRunning = true;
    gamePaused = false;

    lastTime = 0;

    document.getElementById("pauseBtn").textContent =
        "⏸ PAUSE";

    hideAllScreens();

    gameScreen.classList.remove("hidden");

    updateHUD();

    if (animationId !== null) {
        cancelAnimationFrame(animationId);
    }

    animationId = requestAnimationFrame(gameLoop);

}

// ==========================================
// INITIALIZATION
// ==========================================

function initializeGame() {

    console.log("Chameleon Thermopile Initialized");

    console.log("Phase 05 - Jungle Environment Ready");

    showMainMenu();

}

initializeGame();
