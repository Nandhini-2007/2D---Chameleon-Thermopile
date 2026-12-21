
/* ==========================================
   CHAMELEON THERMOPILE
   PHASE 04 - CANVAS AND GAME ENGINE
========================================== */

// CANVAS INITIALIZATION

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const GAME_WIDTH = 900;
const GAME_HEIGHT = 500;

// GAME STATE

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

// KEYBOARD INPUT

const keys = {
    ArrowLeft: false,
    ArrowRight: false,
    ArrowUp: false,
    ArrowDown: false,
    Space: false
};

// DOM ELEMENTS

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

function showGameScreen() {

    hideAllScreens();

    gameScreen.classList.remove("hidden");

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
.addEventListener("click", () => {

    startLevel(1);

});

document.getElementById("level2Btn")
.addEventListener("click", () => {

    if (!level2Unlocked) {

        alert("Complete Level 1 to unlock Level 2!");

        return;

    }

    startLevel(2);

});

document.getElementById("playLevel1Btn")
.addEventListener("click", () => {

    startLevel(1);

});

// ==========================================
// START GAME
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

    gameRunning = true;
    gamePaused = false;

    lastTime = 0;

    showGameScreen();

    updateHUD();

    // Cancel any previous animation loop
    if (animationId !== null) {
        cancelAnimationFrame(animationId);
    }

    animationId = requestAnimationFrame(gameLoop);

    console.log("Level " + currentLevel + " started");

}

// ==========================================
// KEYBOARD INPUT
// ==========================================

document.addEventListener("keydown", (event) => {

    if (event.code in keys) {

        keys[event.code] = true;

        event.preventDefault();

    }

});

document.addEventListener("keyup", (event) => {

    if (event.code in keys) {

        keys[event.code] = false;

    }

});

// ==========================================
// GAME UPDATE
// ==========================================

function updateGame(dt) {

    if (!gameRunning || gamePaused) {
        return;
    }

    // Timer will be updated in later phases.
    // Player movement will be added in Phase 07.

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

    // Temporary jungle background

    ctx.fillStyle = "#263d2d";

    ctx.fillRect(
        0,
        0,
        GAME_WIDTH,
        GAME_HEIGHT
    );

    // Jungle title

    ctx.fillStyle = "#a5ed75";

    ctx.font = "bold 30px Arial";

    ctx.textAlign = "center";

    ctx.fillText(
        "CHROMATIC JUNGLE",
        GAME_WIDTH / 2,
        220
    );

    ctx.fillStyle = "white";

    ctx.font = "18px Arial";

    ctx.fillText(
        "Game Engine Running",
        GAME_WIDTH / 2,
        260
    );

    ctx.font = "14px Arial";

    ctx.fillText(
        "Level " + currentLevel,
        GAME_WIDTH / 2,
        300
    );

}

// ==========================================
// MAIN GAME LOOP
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
// HUD UPDATE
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
// PAUSE AND RESUME
// ==========================================

document.getElementById("pauseBtn")
.addEventListener("click", () => {

    if (!gameRunning) {
        return;
    }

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
// EXIT GAME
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
// INITIALIZATION
// ==========================================

function initializeGame() {

    console.log("Chameleon Thermopile Initialized");

    console.log("Canvas:", GAME_WIDTH, GAME_HEIGHT);

    console.log("Level 2 Locked:", !level2Unlocked);

    showMainMenu();

}

initializeGame();
