
/* ==========================================
   CHAMELEON THERMOPILE
   PHASE 06 - PLAYER CHARACTER CREATION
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
// PLAYER CHARACTER
// ==========================================

const player = {

    x: 100,
    y: 335,

    width: 55,
    height: 45,

    speed: 180,

    color: "#65d64b",

    facing: 1,

    eyeOffset: 0,

    animationTime: 0

};

// ==========================================
// PIGMENT COLORS
// ==========================================

const pigmentColors = {

    GREEN: "#65d64b",

    RED: "#ed5757",

    BLUE: "#55b9ee",

    YELLOW: "#f4d34e"

};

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
// PLAYER COLOR
// ==========================================

function updatePlayerColor() {

    player.color = pigmentColors[pigment];

}

// ==========================================
// DRAW PLAYER SHADOW
// ==========================================

function drawPlayerShadow() {

    ctx.fillStyle = "rgba(0,0,0,0.3)";

    ctx.beginPath();

    ctx.ellipse(
        player.x + player.width / 2,
        player.y + player.height + 5,
        28,
        7,
        0,
        0,
        Math.PI * 2
    );

    ctx.fill();

}

// ==========================================
// DRAW CHAMELEON BODY
// ==========================================

function drawPlayerBody() {

    ctx.fillStyle = player.color;

    ctx.beginPath();

    ctx.ellipse(
        player.x + 27,
        player.y + 25,
        24,
        17,
        0,
        0,
        Math.PI * 2
    );

    ctx.fill();

    // Body highlight

    ctx.fillStyle = "rgba(255,255,255,0.2)";

    ctx.beginPath();

    ctx.ellipse(
        player.x + 25,
        player.y + 19,
        14,
        5,
        -0.2,
        0,
        Math.PI * 2
    );

    ctx.fill();

}

// ==========================================
// DRAW CHAMELEON HEAD
// ==========================================

function drawPlayerHead() {

    const headX = player.x + 43;
    const headY = player.y + 10;

    ctx.fillStyle = player.color;

    ctx.beginPath();

    ctx.arc(
        headX,
        headY,
        15,
        0,
        Math.PI * 2
    );

    ctx.fill();

    // Eye outer circle

    ctx.fillStyle = "#ffffff";

    ctx.beginPath();

    ctx.arc(
        headX + 6,
        headY - 5,
        7,
        0,
        Math.PI * 2
    );

    ctx.fill();

    // Eye pupil

    ctx.fillStyle = "#17251a";

    ctx.beginPath();

    ctx.arc(
        headX + 8,
        headY - 5,
        3,
        0,
        Math.PI * 2
    );

    ctx.fill();

    // Mouth

    ctx.strokeStyle = "#28552a";

    ctx.lineWidth = 2;

    ctx.beginPath();

    ctx.arc(
        headX + 10,
        headY + 5,
        6,
        0.2,
        1.3
    );

    ctx.stroke();

}

// ==========================================
// DRAW CURLED TAIL
// ==========================================

function drawPlayerTail() {

    ctx.strokeStyle = player.color;

    ctx.lineWidth = 8;

    ctx.lineCap = "round";

    ctx.beginPath();

    ctx.moveTo(
        player.x + 8,
        player.y + 27
    );

    ctx.bezierCurveTo(
        player.x - 25,
        player.y + 15,
        player.x - 30,
        player.y + 55,
        player.x - 5,
        player.y + 42
    );

    ctx.stroke();

    // Tail curl

    ctx.lineWidth = 5;

    ctx.beginPath();

    ctx.arc(
        player.x - 5,
        player.y + 42,
        8,
        0,
        Math.PI * 1.7
    );

    ctx.stroke();

}

// ==========================================
// DRAW CHAMELEON LEGS
// ==========================================

function drawPlayerLegs() {

    ctx.strokeStyle = player.color;

    ctx.lineWidth = 6;

    ctx.lineCap = "round";

    const legPositions = [

        [player.x + 15, player.y + 32],

        [player.x + 35, player.y + 32],

        [player.x + 12, player.y + 39],

        [player.x + 37, player.y + 39]

    ];

    legPositions.forEach((position, index) => {

        const movement = Math.sin(
            player.animationTime * 8 + index
        ) * 2;

        ctx.beginPath();

        ctx.moveTo(
            position[0],
            position[1]
        );

        ctx.lineTo(
            position[0] + movement,
            position[1] + 10
        );

        ctx.stroke();

    });

}

// ==========================================
// DRAW COMPLETE PLAYER
// ==========================================

function drawPlayer() {

    drawPlayerShadow();

    drawPlayerTail();

    drawPlayerLegs();

    drawPlayerBody();

    drawPlayerHead();

}

// ==========================================
// JUNGLE ENVIRONMENT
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

    ctx.fillStyle = "rgba(255,239,133,0.15)";

    ctx.beginPath();

    ctx.arc(700, 90, 65, 0, Math.PI * 2);

    ctx.fill();

    ctx.fillStyle = "#e6dc80";

    ctx.beginPath();

    ctx.arc(700, 90, 25, 0, Math.PI * 2);

    ctx.fill();

}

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

function drawBackgroundTrees() {

    const positions = [40, 170, 330, 510, 680, 840];

    positions.forEach((x, index) => {

        const height = 190 + (index % 3) * 35;

        ctx.fillStyle = "#193c2a";

        ctx.fillRect(
            x,
            300 - height,
            25,
            height
        );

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

    });

}

function drawVines() {

    const colors = [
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

        ctx.strokeStyle = colors[i % colors.length];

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

        ctx.fillStyle = colors[i % colors.length];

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

function drawGround() {

    ctx.fillStyle = "#34552d";

    ctx.fillRect(0, 390, GAME_WIDTH, 110);

    ctx.fillStyle = "#619a42";

    ctx.fillRect(0, 390, GAME_WIDTH, 12);

    for (let i = 0; i < 45; i++) {

        const x = (i * 47) % GAME_WIDTH;

        const y = 415 + (i % 4) * 17;

        ctx.fillStyle = "#426a36";

        ctx.fillRect(x, y, 12, 5);

    }

}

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

    });

}

function drawGlowingPlants() {

    for (let i = 0; i < 7; i++) {

        const x = 60 + i * 125;

        const glow =
            0.5 + Math.sin(jungleTime * 2 + i) * 0.3;

        ctx.globalAlpha = glow;

        ctx.fillStyle = "#b5ff72";

        ctx.beginPath();

        ctx.arc(x, 365, 13, 0, Math.PI * 2);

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

    }

}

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

    if (!gameRunning || gamePaused) return;

    jungleTime += dt;

    // Player animation timer

    player.animationTime += dt;

}

// ==========================================
// DRAW GAME
// ==========================================

function drawGame() {

    ctx.clearRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    drawJungleEnvironment();

    // Draw chameleon on jungle

    drawPlayer();

}

// ==========================================
// GAME LOOP
// ==========================================

function gameLoop(timestamp) {

    if (!gameRunning) return;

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

    if (gameRunning) startLevel(currentLevel);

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

    updatePlayerColor();

    // Reset player position

    player.x = 100;

    player.y = 335;

    player.facing = 1;

    player.animationTime = 0;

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

    console.log("Phase 06 - Player Character Ready");

    showMainMenu();

}

initializeGame();
