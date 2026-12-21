
// ============================================
// CHAMELEON THERMOPILE
// PHASE 08 - PLATFORM AND COLLISION SYSTEM
// ============================================

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

canvas.width = 900;
canvas.height = 500;

// ============================================
// HTML ELEMENTS
// ============================================

const mainMenu = document.getElementById("mainMenu");
const levelPanel = document.getElementById("levelPanel");
const instructionsPanel = document.getElementById("instructionsPanel");
const introPanel = document.getElementById("introPanel");
const gameScreen = document.getElementById("gameScreen");

const startBtn = document.getElementById("startBtn");
const levelBtn = document.getElementById("levelBtn");
const instructionsBtn = document.getElementById("instructionsBtn");

const levelBackBtn = document.getElementById("levelBackBtn");
const instructionsBackBtn = document.getElementById("instructionsBackBtn");
const introBackBtn = document.getElementById("introBackBtn");

const level1Btn = document.getElementById("level1Btn");
const level2Btn = document.getElementById("level2Btn");
const playLevel1Btn = document.getElementById("playLevel1Btn");

const pauseBtn = document.getElementById("pauseBtn");
const restartBtn = document.getElementById("restartBtn");
const exitBtn = document.getElementById("exitBtn");

const levelName = document.getElementById("levelName");
const healthText = document.getElementById("health");
const energyText = document.getElementById("energy");
const pigmentText = document.getElementById("pigment");
const timerText = document.getElementById("timer");
const energyBar = document.getElementById("energyBar");
const thermopileStatus = document.getElementById("thermopileStatus");

// ============================================
// GAME VARIABLES
// ============================================

let currentLevel = 1;
let gameRunning = false;
let gamePaused = false;
let level2Unlocked = false;

let lastTime = 0;
let jungleTime = 0;

let health = 100;
let energy = 0;
let timer = 120;
let score = 0;

// ============================================
// KEYBOARD CONTROLS
// ============================================

const keys = {
    ArrowLeft: false,
    ArrowRight: false,
    ArrowUp: false,
    ArrowDown: false,
    Space: false
};

document.addEventListener("keydown", function(event) {

    if (event.code === "ArrowLeft") keys.ArrowLeft = true;
    if (event.code === "ArrowRight") keys.ArrowRight = true;
    if (event.code === "ArrowUp") keys.ArrowUp = true;
    if (event.code === "ArrowDown") keys.ArrowDown = true;
    if (event.code === "Space") keys.Space = true;

    if (
        ["ArrowLeft", "ArrowRight", "ArrowUp",
         "ArrowDown", "Space"].includes(event.code)
    ) {
        event.preventDefault();
    }
});

document.addEventListener("keyup", function(event) {

    if (event.code === "ArrowLeft") keys.ArrowLeft = false;
    if (event.code === "ArrowRight") keys.ArrowRight = false;
    if (event.code === "ArrowUp") keys.ArrowUp = false;
    if (event.code === "ArrowDown") keys.ArrowDown = false;
    if (event.code === "Space") keys.Space = false;
});

window.addEventListener("blur", function() {
    Object.keys(keys).forEach(key => keys[key] = false);
});

// ============================================
// PLAYER CHARACTER
// ============================================

const player = {
    x: 100,
    y: 345,
    width: 55,
    height: 45,

    speed: 220,
    color: "#65d64b",
    facing: 1,

    animationTime: 0,

    velocityY: 0,
    gravity: 900,
    jumpPower: -420,

    onGround: true
};

// ============================================
// PIGMENT COLORS
// ============================================

const pigmentColors = {
    GREEN: "#65d64b",
    RED: "#ed5353",
    BLUE: "#4c9be8",
    YELLOW: "#f5d44b"
};

// ============================================
// PLATFORM SYSTEM
// ============================================

const platforms = [
    { x: 100, y: 330, w: 130, h: 20 },
    { x: 310, y: 290, w: 140, h: 20 },
    { x: 530, y: 325, w: 120, h: 20 },
    { x: 720, y: 280, w: 120, h: 20 }
];

// Ground position
const ground = {
    x: 0,
    y: 390,
    width: canvas.width,
    height: 110
};

// ============================================
// MENU NAVIGATION
// ============================================

function hideAllScreens() {

    mainMenu.style.display = "none";
    levelPanel.style.display = "none";
    instructionsPanel.style.display = "none";
    introPanel.style.display = "none";
    gameScreen.style.display = "none";
}

function showMainMenu() {

    gameRunning = false;
    gamePaused = false;

    hideAllScreens();
    mainMenu.style.display = "block";
}

startBtn.addEventListener("click", function() {

    hideAllScreens();
    introPanel.style.display = "block";
});

levelBtn.addEventListener("click", function() {

    hideAllScreens();
    levelPanel.style.display = "block";
});

instructionsBtn.addEventListener("click", function() {

    hideAllScreens();
    instructionsPanel.style.display = "block";
});

levelBackBtn.addEventListener("click", showMainMenu);
instructionsBackBtn.addEventListener("click", showMainMenu);
introBackBtn.addEventListener("click", showMainMenu);

playLevel1Btn.addEventListener("click", function() {
    startLevel(1);
});

level1Btn.addEventListener("click", function() {
    startLevel(1);
});

level2Btn.addEventListener("click", function() {

    if (!level2Unlocked) {
        alert("Complete Level 1 to unlock Level 2!");
        return;
    }

    startLevel(2);
});

// ============================================
// START LEVEL
// ============================================

function startLevel(level) {

    if (level === 2 && !level2Unlocked) {
        alert("Level 2 is locked! Complete Level 1 first.");
        return;
    }

    currentLevel = level;

    health = 100;
    energy = 0;
    score = 0;
    timer = level === 1 ? 120 : 90;

    player.x = 50;
    player.y = ground.y - player.height;
    player.velocityY = 0;
    player.onGround = true;
    player.facing = 1;
    player.color = pigmentColors.GREEN;
    player.animationTime = 0;

    Object.keys(keys).forEach(key => keys[key] = false);

    hideAllScreens();
    gameScreen.style.display = "block";

    gameRunning = true;
    gamePaused = false;

    updateHUD();

    lastTime = performance.now();
    requestAnimationFrame(gameLoop);
}

// ============================================
// GAME LOOP
// ============================================

function gameLoop(timestamp) {

    if (!gameRunning) return;

    let deltaTime = (timestamp - lastTime) / 1000;
    lastTime = timestamp;

    deltaTime = Math.min(deltaTime, 0.05);

    if (!gamePaused) {

        jungleTime += deltaTime;

        updatePlayer(deltaTime);
        drawGame();
    }

    requestAnimationFrame(gameLoop);
}

// ============================================
// PHASE 08 - RECTANGLE COLLISION
// ============================================

function rectanglesOverlap(a, b) {

    return (
        a.x < b.x + b.w &&
        a.x + a.width > b.x &&
        a.y < b.y + b.h &&
        a.y + a.height > b.y
    );
}

// ============================================
// PHASE 08 - PLATFORM COLLISION
// ============================================

function checkPlatformCollisions(previousBottom) {

    player.onGround = false;

    // Check each platform
    for (const platform of platforms) {

        const playerBottom = player.y + player.height;

        const horizontalOverlap =
            player.x + player.width > platform.x &&
            player.x < platform.x + platform.w;

        const crossedPlatformTop =
            previousBottom <= platform.y &&
            playerBottom >= platform.y;

        // Landing on top of a platform
        if (
            horizontalOverlap &&
            crossedPlatformTop &&
            player.velocityY >= 0
        ) {

            player.y = platform.y - player.height;
            player.velocityY = 0;
            player.onGround = true;

            return;
        }
    }

    // Ground collision
    const groundTop = ground.y;

    if (player.y + player.height >= groundTop) {

        player.y = groundTop - player.height;
        player.velocityY = 0;
        player.onGround = true;
    }
}

// ============================================
// PLAYER MOVEMENT AND COLLISION UPDATE
// ============================================

function updatePlayer(deltaTime) {

    // Save previous position before movement
    const previousBottom = player.y + player.height;

    // Horizontal movement
    if (keys.ArrowLeft) {
        player.x -= player.speed * deltaTime;
        player.facing = -1;
    }

    if (keys.ArrowRight) {
        player.x += player.speed * deltaTime;
        player.facing = 1;
    }

    // Jump
    if (
        (keys.Space || keys.ArrowUp) &&
        player.onGround
    ) {

        player.velocityY = player.jumpPower;
        player.onGround = false;
    }

    // Gravity
    player.velocityY += player.gravity * deltaTime;

    // Vertical movement
    player.y += player.velocityY * deltaTime;

    // Platform and ground collision
    checkPlatformCollisions(previousBottom);

    // Screen boundaries
    if (player.x < 0) {
        player.x = 0;
    }

    if (player.x + player.width > canvas.width) {
        player.x = canvas.width - player.width;
    }

    player.animationTime += deltaTime;
}

// ============================================
// DRAW GAME
// ============================================

function drawGame() {

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    drawJungleEnvironment();
    drawPlayer();
}

// ============================================
// JUNGLE ENVIRONMENT
// ============================================

function drawSky() {

    const gradient = ctx.createLinearGradient(0, 0, 0, 500);

    gradient.addColorStop(0, "#153d43");
    gradient.addColorStop(1, "#4d9662");

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
}

function drawMountains() {

    ctx.fillStyle = "#285b48";

    ctx.beginPath();
    ctx.moveTo(0, 300);
    ctx.lineTo(150, 100);
    ctx.lineTo(300, 300);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#36704e";

    ctx.beginPath();
    ctx.moveTo(250, 300);
    ctx.lineTo(450, 130);
    ctx.lineTo(650, 300);
    ctx.closePath();
    ctx.fill();
}

function drawBackgroundTrees() {

    for (let i = 0; i < 9; i++) {

        let x = i * 115;

        ctx.fillStyle = "#17452e";
        ctx.fillRect(x + 25, 180, 25, 220);

        ctx.fillStyle = "#267747";

        ctx.beginPath();
        ctx.arc(x + 37, 175, 65, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#389253";

        ctx.beginPath();
        ctx.arc(x + 5, 190, 35, 0, Math.PI * 2);
        ctx.fill();
    }
}

function drawVines() {

    ctx.strokeStyle = "#55ad52";
    ctx.lineWidth = 5;

    for (let i = 0; i < 7; i++) {

        let x = 60 + i * 130;
        let movement = Math.sin(jungleTime * 1.5 + i) * 12;

        ctx.beginPath();
        ctx.moveTo(x, 0);

        ctx.quadraticCurveTo(
            x + movement,
            100,
            x + 20,
            200
        );

        ctx.stroke();
    }
}

function drawGround() {

    ctx.fillStyle = "#68472c";

    ctx.fillRect(
        ground.x,
        ground.y,
        ground.width,
        ground.height
    );

    ctx.fillStyle = "#398b43";
    ctx.fillRect(0, ground.y, canvas.width, 15);

    ctx.fillStyle = "#236b38";

    for (let i = 0; i < canvas.width; i += 35) {
        ctx.fillRect(i, ground.y + 15, 20, 8);
    }
}

function drawPlatforms() {

    platforms.forEach(platform => {

        ctx.fillStyle = "#714d2e";

        ctx.fillRect(
            platform.x,
            platform.y,
            platform.w,
            platform.h
        );

        ctx.fillStyle = "#55a94c";

        ctx.fillRect(
            platform.x,
            platform.y,
            platform.w,
            7
        );

        // Platform edge details
        ctx.fillStyle = "#a77a43";

        ctx.fillRect(
            platform.x + 8,
            platform.y + 10,
            12,
            4
        );
    });
}

function drawGlowingPlants() {

    for (let i = 0; i < 8; i++) {

        const x = 45 + i * 115;
        const y = 370;

        const glow =
            0.5 + Math.sin(jungleTime * 3 + i) * 0.3;

        ctx.save();

        ctx.globalAlpha = glow;
        ctx.fillStyle = "#e6ff72";
        ctx.shadowColor = "#b8ff45";
        ctx.shadowBlur = 20;

        ctx.beginPath();
        ctx.arc(x, y, 6, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }
}

function drawDecorations() {

    ctx.fillStyle = "#e7d66b";

    for (let i = 0; i < 15; i++) {

        let x = (i * 67 + 25) % canvas.width;
        let y = 70 + (i * 37) % 240;

        ctx.beginPath();
        ctx.arc(x, y, 2, 0, Math.PI * 2);
        ctx.fill();
    }
}

function drawParticles() {

    for (let i = 0; i < 15; i++) {

        let x =
            (i * 83 + jungleTime * 15) % canvas.width;

        let y =
            100 + Math.sin(jungleTime + i) * 40 + i * 15;

        ctx.fillStyle = "rgba(210,255,160,0.7)";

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

// ============================================
// CHAMELEON DRAWING
// ============================================

function drawPlayerShadow() {

    ctx.fillStyle = "rgba(0,0,0,0.25)";

    ctx.beginPath();

    ctx.ellipse(
        player.x + 27,
        player.y + 45,
        27,
        6,
        0,
        0,
        Math.PI * 2
    );

    ctx.fill();
}

function drawPlayerBody() {

    ctx.fillStyle = player.color;

    ctx.beginPath();

    ctx.ellipse(
        player.x + 25,
        player.y + 27,
        24,
        16,
        0,
        0,
        Math.PI * 2
    );

    ctx.fill();

    ctx.fillStyle = "rgba(255,255,255,0.2)";

    ctx.beginPath();

    ctx.ellipse(
        player.x + 20,
        player.y + 20,
        10,
        5,
        0,
        0,
        Math.PI * 2
    );

    ctx.fill();
}

function drawPlayerHead() {

    const headX = player.facing === 1
        ? player.x + 43
        : player.x + 12;

    ctx.fillStyle = player.color;

    ctx.beginPath();

    ctx.arc(
        headX,
        player.y + 18,
        15,
        0,
        Math.PI * 2
    );

    ctx.fill();

    ctx.fillStyle = "white";

    ctx.beginPath();

    ctx.arc(
        headX + player.facing * 5,
        player.y + 13,
        6,
        0,
        Math.PI * 2
    );

    ctx.fill();

    ctx.fillStyle = "#172b1b";

    ctx.beginPath();

    ctx.arc(
        headX + player.facing * 7,
        player.y + 13,
        3,
        0,
        Math.PI * 2
    );

    ctx.fill();
}

function drawPlayerTail() {

    ctx.strokeStyle = player.color;
    ctx.lineWidth = 8;
    ctx.lineCap = "round";

    ctx.beginPath();

    ctx.moveTo(
        player.x + (player.facing === 1 ? 8 : 45),
        player.y + 28
    );

    ctx.quadraticCurveTo(
        player.x - player.facing * 15,
        player.y + 45,
        player.x + 15,
        player.y + 35
    );

    ctx.stroke();
}

function drawPlayerLegs() {

    ctx.strokeStyle = "#3b963d";
    ctx.lineWidth = 5;

    const legMovement = player.onGround
        ? Math.sin(player.animationTime * 10) * 3
        : 0;

    for (let i = 0; i < 2; i++) {

        let x = player.x + 15 + i * 23;

        ctx.beginPath();

        ctx.moveTo(x, player.y + 35);

        ctx.lineTo(
            x - 4,
            player.y + 43 + legMovement
        );

        ctx.stroke();
    }
}

function drawPlayer() {

    drawPlayerShadow();
    drawPlayerTail();
    drawPlayerBody();
    drawPlayerLegs();
    drawPlayerHead();
}

// ============================================
// HUD UPDATE
// ============================================

function updateHUD() {

    if (levelName) {
        levelName.textContent = "LEVEL " + currentLevel;
    }

    if (healthText) {
        healthText.textContent = health;
    }

    if (energyText) {
        energyText.textContent = energy;
    }

    if (pigmentText) {
        pigmentText.textContent = "GREEN";
    }

    if (timerText) {
        timerText.textContent = timer;
    }

    if (energyBar) {
        energyBar.style.width = energy + "%";
    }

    if (thermopileStatus) {
        thermopileStatus.textContent = "Waiting for energy";
    }
}

// ============================================
// PAUSE AND RESUME
// ============================================

pauseBtn.addEventListener("click", function() {

    if (!gameRunning) return;

    gamePaused = !gamePaused;

    pauseBtn.textContent = gamePaused
        ? "Resume"
        : "Pause";
});

// ============================================
// RESTART
// ============================================

restartBtn.addEventListener("click", function() {

    if (gameRunning) {
        startLevel(currentLevel);
    }
});

// ============================================
// EXIT
// ============================================

exitBtn.addEventListener("click", function() {

    gameRunning = false;
    gamePaused = false;

    showMainMenu();
});

// ============================================
// INITIALIZE
// ============================================

showMainMenu();
drawGame();

// ============================================
// END OF PHASE 08
// ============================================
