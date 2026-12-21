
 // ============================================
 // CHAMELEON THERMOPILE
 // PHASE 12 - COMPLETE LEVEL 1 INTEGRATION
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
// CANVAS SETTINGS
// ============================================

const WIDTH = 900;
const HEIGHT = 500;

const ground = {
    x: 0,
    y: 390,
    width: WIDTH,
    height: 110
};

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

let level1Completed = false;

// ============================================
// LEVEL 1 OBJECTIVE
// ============================================

const level1Objective = {
    totalEmbers: 4,
    collectedEmbers: 0,
    message: "Collect 4 cooling embers"
};

function updateLevel1Objective() {

    level1Objective.collectedEmbers =
        embers.filter(ember => !ember.active).length;

    if (energy < 100) {

        level1Objective.message =
            "Collect cooling embers: " +
            level1Objective.collectedEmbers + "/4";

    } else if (!door.opened) {

        level1Objective.message =
            "Reach the door and press E";

    } else {

        level1Objective.message =
            "Enter the opened auxiliary door!";
    }
}

// ============================================
// PIGMENT SYSTEM
// ============================================

const pigments = [
    {
        name: "GREEN",
        color: "#65d64b",
        glow: "#9cff70"
    },
    {
        name: "RED",
        color: "#ed5353",
        glow: "#ff8585"
    },
    {
        name: "BLUE",
        color: "#4c9be8",
        glow: "#83c8ff"
    },
    {
        name: "YELLOW",
        color: "#f5d44b",
        glow: "#fff18a"
    }
];

let currentPigment = 0;

function changePigment(index) {

    if (index < 0 || index >= pigments.length) return;

    currentPigment = index;
    player.color = pigments[index].color;

    createPigmentEffect();
    updateHUD();
}

function nextPigment() {

    changePigment(
        (currentPigment + 1) % pigments.length
    );
}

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

    if (!gameRunning || gamePaused) return;

    if (event.code === "Digit1" || event.code === "Numpad1") {
        changePigment(0);
    }

    if (event.code === "Digit2" || event.code === "Numpad2") {
        changePigment(1);
    }

    if (event.code === "Digit3" || event.code === "Numpad3") {
        changePigment(2);
    }

    if (event.code === "Digit4" || event.code === "Numpad4") {
        changePigment(3);
    }

    if (event.code === "KeyQ" && !event.repeat) {
        nextPigment();
    }

    if (event.code === "KeyE" && !event.repeat) {
        activateDoor();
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

    Object.keys(keys).forEach(key => {
        keys[key] = false;
    });
});

// ============================================
// PLAYER CHARACTER
// ============================================

const player = {

    x: 50,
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
// PLATFORM SYSTEM
// ============================================

const platforms = [
    { x: 100, y: 330, w: 130, h: 20 },
    { x: 310, y: 290, w: 140, h: 20 },
    { x: 530, y: 325, w: 120, h: 20 },
    { x: 720, y: 280, w: 120, h: 20 }
];

// ============================================
// PIGMENT PARTICLES
// ============================================

let pigmentParticles = [];

function createPigmentEffect() {

    pigmentParticles = [];

    for (let i = 0; i < 12; i++) {

        pigmentParticles.push({

            x: player.x + player.width / 2,
            y: player.y + player.height / 2,

            vx: (Math.random() - 0.5) * 140,
            vy: (Math.random() - 0.5) * 140,

            life: 0.5,
            color: player.color
        });
    }
}

function updatePigmentParticles(deltaTime) {

    pigmentParticles.forEach(particle => {

        particle.x += particle.vx * deltaTime;
        particle.y += particle.vy * deltaTime;

        particle.life -= deltaTime;
    });

    pigmentParticles = pigmentParticles.filter(
        particle => particle.life > 0
    );
}

function drawPigmentParticles() {

    pigmentParticles.forEach(particle => {

        ctx.save();

        ctx.globalAlpha = Math.max(0, particle.life / 0.5);
        ctx.fillStyle = particle.color;

        ctx.beginPath();
        ctx.arc(particle.x, particle.y, 4, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    });
}

// ============================================
// COOLING EMBER SYSTEM
// ============================================

const EMBER_ENERGY = 25;
const MAX_ENERGY = 100;

let embers = [];
let emberParticles = [];

let emberMessage = "";
let emberMessageTimer = 0;

function createEmbers() {

    embers = [

        { x: 180, y: 350, active: true, phase: 0 },
        { x: 360, y: 250, active: true, phase: 1 },
        { x: 575, y: 285, active: true, phase: 2 },
        { x: 770, y: 240, active: true, phase: 3 }
    ];

    emberParticles = [];

    emberMessage = "";
    emberMessageTimer = 0;
}

function collectEmber(ember) {

    if (!ember.active) return;

    ember.active = false;

    energy = Math.min(
        MAX_ENERGY,
        energy + EMBER_ENERGY
    );

    score += 100;

    emberMessage = "+25 ENERGY";
    emberMessageTimer = 1.2;

    for (let i = 0; i < 14; i++) {

        const angle = Math.random() * Math.PI * 2;
        const speed = 70 + Math.random() * 100;

        emberParticles.push({

            x: ember.x,
            y: ember.y,

            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,

            life: 0.7,
            color: "#ffcc62"
        });
    }

    updateHUD();
}

function updateEmbers(deltaTime) {

    for (const ember of embers) {

        if (!ember.active) continue;

        const dx =
            player.x + player.width / 2 - ember.x;

        const dy =
            player.y + player.height / 2 - ember.y;

        if (Math.sqrt(dx * dx + dy * dy) < 31) {
            collectEmber(ember);
        }
    }

    emberParticles.forEach(particle => {

        particle.x += particle.vx * deltaTime;
        particle.y += particle.vy * deltaTime;

        particle.vy += 120 * deltaTime;
        particle.life -= deltaTime;
    });

    emberParticles = emberParticles.filter(
        particle => particle.life > 0
    );

    if (emberMessageTimer > 0) {

        emberMessageTimer -= deltaTime;

        if (emberMessageTimer <= 0) {
            emberMessage = "";
        }
    }

    updateLevel1Objective();
}

function drawEmbers() {

    embers.forEach(ember => {

        if (!ember.active) return;

        const pulse =
            1 + Math.sin(
                jungleTime * 4 + ember.phase
            ) * 0.15;

        ctx.save();

        ctx.translate(ember.x, ember.y);
        ctx.scale(pulse, pulse);

        ctx.shadowColor = "#ff9d36";
        ctx.shadowBlur = 25;

        ctx.fillStyle = "#ff9d36";

        ctx.beginPath();
        ctx.arc(0, 0, 12, 0, Math.PI * 2);
        ctx.fill();

        ctx.shadowBlur = 10;
        ctx.fillStyle = "#fff1a0";

        ctx.beginPath();
        ctx.arc(0, 0, 6, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    });
}

function drawEmberParticles() {

    emberParticles.forEach(particle => {

        ctx.save();

        ctx.globalAlpha = Math.max(0, particle.life / 0.7);
        ctx.fillStyle = particle.color;

        ctx.beginPath();
        ctx.arc(particle.x, particle.y, 3, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    });
}

function drawEmberMessage() {

    if (emberMessageTimer <= 0) return;

    ctx.save();

    ctx.globalAlpha = Math.min(1, emberMessageTimer);

    ctx.fillStyle = "#fff1a0";
    ctx.font = "bold 22px Arial";
    ctx.textAlign = "center";

    ctx.shadowColor = "#ff9d36";
    ctx.shadowBlur = 12;

    ctx.fillText(
        emberMessage,
        player.x + player.width / 2,
        player.y - 15
    );

    ctx.restore();
}

// ============================================
// AUXILIARY POWER DOOR
// ============================================

const door = {

    x: 815,
    y: 300,

    width: 65,
    height: 90,

    requiredEnergy: 100,

    active: false,
    opened: false,

    openingProgress: 0,

    interactionRange: 100
};

let doorMessage = "";
let doorMessageTimer = 0;

function resetDoor() {

    door.active = false;
    door.opened = false;
    door.openingProgress = 0;

    doorMessage = "";
    doorMessageTimer = 0;
}

function playerNearDoor() {

    const playerCenterX =
        player.x + player.width / 2;

    const playerCenterY =
        player.y + player.height / 2;

    const doorCenterX =
        door.x + door.width / 2;

    const doorCenterY =
        door.y + door.height / 2;

    const dx = playerCenterX - doorCenterX;
    const dy = playerCenterY - doorCenterY;

    return Math.sqrt(dx * dx + dy * dy)
        <= door.interactionRange;
}

function activateDoor() {

    if (!gameRunning || gamePaused) return;
    if (currentLevel !== 1) return;

    if (door.opened) {

        doorMessage = "DOOR ALREADY OPEN!";
        doorMessageTimer = 1.5;

        return;
    }

    if (!playerNearDoor()) {

        doorMessage = "MOVE CLOSER TO THE DOOR!";
        doorMessageTimer = 1.5;

        return;
    }

    if (energy < door.requiredEnergy) {

        doorMessage = "COLLECT ALL 4 COOLING EMBERS!";
        doorMessageTimer = 2;

        return;
    }

    door.active = true;

    doorMessage = "THERMOPILE ACTIVATED!";
    doorMessageTimer = 2;

    thermopileStatus.textContent =
        "Auxiliary door activating!";
}

function updateDoor(deltaTime) {

    if (door.active && !door.opened) {

        door.openingProgress += deltaTime * 0.7;

        if (door.openingProgress >= 1) {

            door.openingProgress = 1;
            door.opened = true;

            doorMessage = "AUXILIARY DOOR OPEN!";
            doorMessageTimer = 3;
        }
    }

    if (doorMessageTimer > 0) {

        doorMessageTimer -= deltaTime;

        if (doorMessageTimer <= 0) {
            doorMessage = "";
        }
    }
}

function drawDoor() {

    ctx.save();

    // Door frame
    ctx.fillStyle = "#473323";

    ctx.fillRect(
        door.x - 7,
        door.y - 7,
        door.width + 14,
        door.height + 14
    );

    // Door background
    ctx.fillStyle = "#152d27";

    ctx.fillRect(
        door.x,
        door.y,
        door.width,
        door.height
    );

    // Opening panel
    const visibleWidth =
        door.width * (1 - door.openingProgress);

    if (visibleWidth > 0) {

        ctx.fillStyle = door.active
            ? "#d2a747"
            : "#8a673d";

        ctx.fillRect(
            door.x,
            door.y,
            visibleWidth,
            door.height
        );
    }

    // Door outline
    ctx.strokeStyle =
        door.active ? "#fff18a" : "#c39b5a";

    ctx.lineWidth = 3;

    ctx.strokeRect(
        door.x,
        door.y,
        door.width,
        door.height
    );

    // Energy symbol
    ctx.fillStyle = "#fff18a";
    ctx.font = "bold 24px Arial";
    ctx.textAlign = "center";

    ctx.fillText(
        door.opened ? "✓" : "⚡",
        door.x + door.width / 2,
        door.y + 48
    );

    // Door label
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 11px Arial";

    ctx.fillText(
        door.opened ? "OPEN" : "POWER GATE",
        door.x + door.width / 2,
        door.y - 15
    );

    ctx.restore();
}

function drawDoorMessage() {

    if (!doorMessage || doorMessageTimer <= 0) return;

    ctx.save();

    ctx.fillStyle = "#fff18a";
    ctx.font = "bold 15px Arial";
    ctx.textAlign = "center";

    ctx.shadowColor = "#ffcc62";
    ctx.shadowBlur = 10;

    ctx.fillText(
        doorMessage,
        canvas.width / 2,
        110
    );

    ctx.restore();
}

function drawDoorPrompt() {

    if (door.opened || !playerNearDoor()) return;

    ctx.save();

    ctx.fillStyle = "rgba(0,0,0,0.75)";
    ctx.fillRect(650, 410, 235, 55);

    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.font = "bold 13px Arial";

    ctx.fillText(
        energy >= 100
            ? "PRESS E TO OPEN DOOR"
            : "NEED 100 ENERGY",
        767,
        433
    );

    ctx.fillStyle = "#f5d44b";
    ctx.font = "bold 12px Arial";

    ctx.fillText(
        "ENERGY: " + energy + "/100",
        767,
        452
    );

    ctx.restore();
}

// ============================================
// LEVEL 1 OBJECTIVE DISPLAY
// ============================================

function drawLevel1Objective() {

    if (currentLevel !== 1) return;

    ctx.save();

    ctx.fillStyle = "rgba(0,0,0,0.75)";
    ctx.fillRect(290, 15, 320, 55);

    ctx.strokeStyle = "#a9e879";
    ctx.lineWidth = 2;

    ctx.strokeRect(290, 15, 320, 55);

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 13px Arial";
    ctx.textAlign = "center";

    ctx.fillText(
        "LEVEL 1 OBJECTIVE",
        450,
        35
    );

    ctx.fillStyle = "#d9ff9b";
    ctx.font = "bold 14px Arial";

    ctx.fillText(
        level1Objective.message,
        450,
        55
    );

    ctx.restore();
}

// ============================================
// PLAYER MOVEMENT AND COLLISION
// ============================================

function checkPlatformCollisions(previousBottom) {

    player.onGround = false;

    for (const platform of platforms) {

        const playerBottom =
            player.y + player.height;

        const horizontalOverlap =
            player.x + player.width > platform.x &&
            player.x < platform.x + platform.w;

        const crossedPlatformTop =
            previousBottom <= platform.y &&
            playerBottom >= platform.y;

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

    if (player.y + player.height >= ground.y) {

        player.y = ground.y - player.height;

        player.velocityY = 0;
        player.onGround = true;
    }
}

function updatePlayer(deltaTime) {

    const previousBottom =
        player.y + player.height;

    if (keys.ArrowLeft) {

        player.x -= player.speed * deltaTime;
        player.facing = -1;
    }

    if (keys.ArrowRight) {

        player.x += player.speed * deltaTime;
        player.facing = 1;
    }

    if (
        (keys.Space || keys.ArrowUp) &&
        player.onGround
    ) {

        player.velocityY = player.jumpPower;
        player.onGround = false;
    }

    player.velocityY += player.gravity * deltaTime;
    player.y += player.velocityY * deltaTime;

    checkPlatformCollisions(previousBottom);

    if (player.x < 0) {
        player.x = 0;
    }

    if (player.x + player.width > canvas.width) {
        player.x = canvas.width - player.width;
    }

    player.animationTime += deltaTime;

    // Complete Level 1 by entering the opened door
    if (
        currentLevel === 1 &&
        door.opened &&
        !level1Completed
    ) {

        const playerTouchesDoor =
            player.x + player.width > door.x &&
            player.x < door.x + door.width &&
            player.y + player.height > door.y &&
            player.y < door.y + door.height;

        if (playerTouchesDoor) {
            finishLevelOne();
        }
    }
}

// ============================================
// LEVEL 1 COMPLETION
// ============================================

function finishLevelOne() {

    if (level1Completed) return;

    level1Completed = true;
    gamePaused = true;

    Object.keys(keys).forEach(key => {
        keys[key] = false;
    });

    updateHUD();
}

function drawLevelCompleteScreen() {

    if (!level1Completed) return;

    ctx.save();

    ctx.fillStyle = "rgba(0,0,0,0.85)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.textAlign = "center";

    ctx.fillStyle = "#f5d44b";
    ctx.font = "bold 42px Arial";

    ctx.fillText(
        "LEVEL 1 COMPLETE!",
        450,
        205
    );

    ctx.fillStyle = "#ffffff";
    ctx.font = "20px Arial";

    ctx.fillText(
        "You powered the auxiliary door!",
        450,
        250
    );

    ctx.fillStyle = "#d9ff9b";
    ctx.font = "17px Arial";

    ctx.fillText(
        "Cooling embers collected: 4/4",
        450,
        285
    );

    ctx.font = "15px Arial";

    ctx.fillText(
        "Use Restart or Exit to return to the menu.",
        450,
        325
    );

    ctx.restore();
}

// ============================================
// JUNGLE ENVIRONMENT
// ============================================

function drawSky() {

    const gradient =
        ctx.createLinearGradient(0, 0, 0, 500);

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

        const x = i * 115;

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

        const x = 60 + i * 130;

        const movement =
            Math.sin(jungleTime * 1.5 + i) * 12;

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
    });
}

function drawGlowingPlants() {

    for (let i = 0; i < 8; i++) {

        const x = 45 + i * 115;

        const glow =
            0.5 + Math.sin(jungleTime * 3 + i) * 0.3;

        ctx.save();

        ctx.globalAlpha = glow;
        ctx.fillStyle = "#e6ff72";

        ctx.shadowColor = "#b8ff45";
        ctx.shadowBlur = 20;

        ctx.beginPath();
        ctx.arc(x, 370, 6, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }
}

function drawDecorations() {

    ctx.fillStyle = "#e7d66b";

    for (let i = 0; i < 15; i++) {

        const x = (i * 67 + 25) % canvas.width;
        const y = 70 + (i * 37) % 240;

        ctx.beginPath();
        ctx.arc(x, y, 2, 0, Math.PI * 2);
        ctx.fill();
    }
}

function drawParticles() {

    for (let i = 0; i < 15; i++) {

        const x =
            (i * 83 + jungleTime * 15) % canvas.width;

        const y =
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
// CHAMELEON CHARACTER DRAWING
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

        const x = player.x + 15 + i * 23;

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
// PIGMENT INDICATOR
// ============================================

function drawPigmentIndicator() {

    const pigment = pigments[currentPigment];

    ctx.save();

    ctx.fillStyle = "rgba(0,0,0,0.65)";
    ctx.fillRect(15, 15, 190, 65);

    ctx.strokeStyle = pigment.color;
    ctx.lineWidth = 3;

    ctx.strokeRect(15, 15, 190, 65);

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 13px Arial";

    ctx.fillText(
        "ACTIVE PIGMENT",
        28,
        37
    );

    ctx.fillStyle = pigment.color;
    ctx.shadowColor = pigment.glow;
    ctx.shadowBlur = 12;

    ctx.beginPath();
    ctx.arc(40, 59, 9, 0, Math.PI * 2);
    ctx.fill();

    ctx.shadowBlur = 0;

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 15px Arial";

    ctx.fillText(
        pigment.name,
        60,
        64
    );

    ctx.restore();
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

        pigmentText.textContent =
            pigments[currentPigment].name;

        pigmentText.style.color =
            pigments[currentPigment].color;
    }

    if (timerText) {
        timerText.textContent = timer;
    }

    if (energyBar) {
        energyBar.style.width = energy + "%";
    }

    if (thermopileStatus) {

        if (level1Completed) {

            thermopileStatus.textContent =
                "Level 1 completed!";

        } else if (door.opened) {

            thermopileStatus.textContent =
                "Door opened - enter the gate!";

        } else if (door.active) {

            thermopileStatus.textContent =
                "Auxiliary door activating!";

        } else if (energy >= 100) {

            thermopileStatus.textContent =
                "Energy full - activate door!";

        } else {

            thermopileStatus.textContent =
                "Collect cooling embers";
        }
    }
}

// ============================================
// DRAW COMPLETE GAME
// ============================================

function drawGame() {

    ctx.clearRect(
        0,
        0,
        canvas.width,
        canvas.height
    );

    drawJungleEnvironment();

    drawEmbers();
    drawDoor();

    drawPlayer();

    drawPigmentParticles();
    drawEmberParticles();
    drawEmberMessage();

    drawPigmentIndicator();

    drawLevel1Objective();

    drawDoorPrompt();
    drawDoorMessage();

    drawLevelCompleteScreen();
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
        updatePigmentParticles(deltaTime);
        updateEmbers(deltaTime);
        updateDoor(deltaTime);
    }

    drawGame();

    requestAnimationFrame(gameLoop);
}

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

    Object.keys(keys).forEach(key => {
        keys[key] = false;
    });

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

        alert(
            "Level 2 is locked! Complete Level 1 first."
        );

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
    player.animationTime = 0;

    currentPigment = 0;
    player.color = pigments[0].color;

    pigmentParticles = [];

    createEmbers();
    resetDoor();

    level1Completed = false;

    level1Objective.collectedEmbers = 0;
    level1Objective.message = "Collect 4 cooling embers";

    Object.keys(keys).forEach(key => {
        keys[key] = false;
    });

    hideAllScreens();

    gameScreen.style.display = "block";

    gameRunning = true;
    gamePaused = false;

    if (pauseBtn) {
        pauseBtn.textContent = "Pause";
    }

    updateHUD();

    lastTime = performance.now();

    requestAnimationFrame(gameLoop);
}

// ============================================
// PAUSE AND RESUME
// ============================================

pauseBtn.addEventListener("click", function() {

    if (!gameRunning || level1Completed) return;

    gamePaused = !gamePaused;

    pauseBtn.textContent =
        gamePaused ? "Resume" : "Pause";

    Object.keys(keys).forEach(key => {
        keys[key] = false;
    });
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
// INITIALIZE GAME
// ============================================

showMainMenu();
drawGame();

// ============================================
// END OF PHASE 12
// ============================================
