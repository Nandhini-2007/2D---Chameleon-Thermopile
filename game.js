
/* =====================================================
   CHAMELEON THERMOPILE
   PHASE 16 - COMPLETE GAME CODE
   ===================================================== */

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// =====================================================
// HTML ELEMENTS
// =====================================================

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

const levelNameText = document.getElementById("levelName");
const healthText = document.getElementById("health");
const energyText = document.getElementById("energy");
const pigmentText = document.getElementById("pigment");
const timerText = document.getElementById("timer");
const energyBar = document.getElementById("energyBar");
const thermopileStatus = document.getElementById("thermopileStatus");

// =====================================================
// GAME STATE
// =====================================================

let gameRunning = false;
let gamePaused = false;
let gameOver = false;

let currentLevel = 1;

let level1Completed = false;
let level2Completed = false;
let level2Unlocked = false;

let health = 100;
let energy = 0;
let score = 0;
let timer = 120;

let jungleTime = 0;
let lastTime = 0;
let animationFrame = null;

let damageCooldown = 0;
let gameOverReason = "";

try {
    level2Unlocked =
        localStorage.getItem("chameleonLevel2Unlocked") === "true";
} catch (error) {
    level2Unlocked = false;
}

// =====================================================
// PLAYER
// =====================================================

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

    onGround: false
};

// =====================================================
// PIGMENTS
// =====================================================

const pigments = [
    { name: "GREEN", color: "#65d64b" },
    { name: "RED", color: "#ed5353" },
    { name: "BLUE", color: "#4c9be8" },
    { name: "YELLOW", color: "#f5d44b" }
];

let currentPigment = 0;

// =====================================================
// LEVEL 1 PLATFORMS
// =====================================================

const level1Platforms = [
    { x: 100, y: 330, w: 130, h: 20 },
    { x: 310, y: 290, w: 140, h: 20 },
    { x: 530, y: 325, w: 120, h: 20 },
    { x: 720, y: 280, w: 120, h: 20 }
];

// =====================================================
// LEVEL 2 PLATFORMS
// =====================================================

const level2Platforms = [

    // Upper lane
    { x: 170, y: 245, w: 120, h: 20 },
    { x: 360, y: 245, w: 120, h: 20 },
    { x: 550, y: 245, w: 120, h: 20 },

    // Exit platform
    { x: 700, y: 320, w: 140, h: 20 }

];

function getActivePlatforms() {

    return currentLevel === 2
        ? level2Platforms
        : level1Platforms;

}

// =====================================================
// HAZARDS
// =====================================================

let hazards = [];

function resetHazards() {

    if (currentLevel === 1) {

        hazards = [
            { x: 255, y: 365, width: 35, height: 25 },
            { x: 465, y: 365, width: 35, height: 25 },
            { x: 675, y: 365, width: 35, height: 25 }
        ];

    } else {

        hazards = [
            { x: 210, y: 365, width: 35, height: 25 },
            { x: 385, y: 365, width: 35, height: 25 },
            { x: 560, y: 365, width: 35, height: 25 },
            { x: 665, y: 365, width: 35, height: 25 }
        ];

    }

}

// =====================================================
// COOLING EMBERS
// =====================================================

let embers = [];

function resetEmbers() {

    if (currentLevel === 1) {

        embers = [
            { x: 180, y: 350, collected: false, pulse: 0 },
            { x: 360, y: 250, collected: false, pulse: 0 },
            { x: 575, y: 285, collected: false, pulse: 0 },
            { x: 770, y: 240, collected: false, pulse: 0 }
        ];

    } else {

        embers = [
            { x: 130, y: 300, collected: false, pulse: 0 },
            { x: 230, y: 210, collected: false, pulse: 0 },
            { x: 420, y: 210, collected: false, pulse: 0 },
            { x: 750, y: 285, collected: false, pulse: 0 }
        ];

    }

}

// =====================================================
// DOOR
// =====================================================

let door = {};

function resetDoor() {

    door = {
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

}

// =====================================================
// PARTICLES
// =====================================================

let particles = [];

function createParticles(x, y, color) {

    for (let i = 0; i < 8; i++) {

        particles.push({
            x,
            y,

            vx: (Math.random() - 0.5) * 150,
            vy: (Math.random() - 0.5) * 150,

            life: 0.7,
            color
        });

    }

}

function updateParticles(deltaTime) {

    particles.forEach(particle => {

        particle.x += particle.vx * deltaTime;
        particle.y += particle.vy * deltaTime;

        particle.life -= deltaTime;

    });

    particles = particles.filter(particle => particle.life > 0);

}

function drawParticles() {

    particles.forEach(particle => {

        ctx.globalAlpha = Math.max(0, particle.life);

        ctx.fillStyle = particle.color;

        ctx.beginPath();

        ctx.arc(
            particle.x,
            particle.y,
            4,
            0,
            Math.PI * 2
        );

        ctx.fill();

    });

    ctx.globalAlpha = 1;

}

// =====================================================
// PHASE 16 - UNSTABLE FLOOR TILE SYSTEM
// =====================================================

const unstableTileSettings = {
    crumbleTime: 2,
    warningTime: 0.8
};

let unstableTiles = [];

function resetUnstableTiles() {

    if (currentLevel !== 2) {

        unstableTiles = [];

        return;

    }

    unstableTiles = [

        {
            x: 80,
            y: 390,
            width: 120,
            height: 18,
            timer: 0,
            triggered: false,
            collapsed: false
        },

        {
            x: 250,
            y: 390,
            width: 110,
            height: 18,
            timer: 0,
            triggered: false,
            collapsed: false
        },

        {
            x: 420,
            y: 390,
            width: 110,
            height: 18,
            timer: 0,
            triggered: false,
            collapsed: false
        },

        {
            x: 590,
            y: 390,
            width: 100,
            height: 18,
            timer: 0,
            triggered: false,
            collapsed: false
        },

        {
            x: 720,
            y: 390,
            width: 120,
            height: 18,
            timer: 0,
            triggered: false,
            collapsed: false
        }

    ];

}

// =====================================================
// UNSTABLE TILE UPDATE
// =====================================================

function updateUnstableTiles(deltaTime) {

    if (currentLevel !== 2) return;

    unstableTiles.forEach(tile => {

        if (tile.collapsed) return;

        const playerBottom = player.y + player.height;

        const overlapsX =
            player.x + player.width > tile.x &&
            player.x < tile.x + tile.width;

        const standingOnTile =
            overlapsX &&
            Math.abs(playerBottom - tile.y) < 3 &&
            player.velocityY === 0;

        if (standingOnTile) {

            if (!tile.triggered) {

                tile.triggered = true;

                tile.timer = unstableTileSettings.crumbleTime;

            }

            tile.timer -= deltaTime;

            if (tile.timer <= 0) {

                tile.timer = 0;

                tile.collapsed = true;

                player.onGround = false;

                player.velocityY = 50;

                createParticles(
                    tile.x + tile.width / 2,
                    tile.y,
                    "#b98b55"
                );

            }

        }

    });

}

// =====================================================
// DRAW UNSTABLE TILES
// =====================================================

function drawUnstableTiles() {

    if (currentLevel !== 2) return;

    unstableTiles.forEach(tile => {

        if (tile.collapsed) return;

        // Tile base
        ctx.fillStyle = "#805532";

        ctx.fillRect(
            tile.x,
            tile.y,
            tile.width,
            tile.height
        );

        // Grass surface
        ctx.fillStyle = "#72bd47";

        ctx.fillRect(
            tile.x,
            tile.y,
            tile.width,
            5
        );

        // Wood texture
        ctx.strokeStyle = "#4b3020";
        ctx.lineWidth = 2;

        ctx.beginPath();

        ctx.moveTo(
            tile.x + 10,
            tile.y + 10
        );

        ctx.lineTo(
            tile.x + tile.width - 10,
            tile.y + 10
        );

        ctx.stroke();

        // Warning cracks
        if (tile.triggered) {

            ctx.strokeStyle =
                tile.timer < unstableTileSettings.warningTime
                    ? "#ff3939"
                    : "#ffe26b";

            ctx.lineWidth = 3;

            ctx.beginPath();

            ctx.moveTo(
                tile.x + tile.width / 2,
                tile.y + 4
            );

            ctx.lineTo(
                tile.x + tile.width / 2 - 8,
                tile.y + 10
            );

            ctx.lineTo(
                tile.x + tile.width / 2 + 4,
                tile.y + 15
            );

            ctx.stroke();

            // Countdown
            ctx.fillStyle = "#ffffff";

            ctx.font = "bold 12px Arial";

            ctx.fillText(
                tile.timer.toFixed(1),
                tile.x + tile.width / 2 - 10,
                tile.y - 8
            );

        }

    });

}

// =====================================================
// PANEL MANAGEMENT
// =====================================================

function showPanel(panel) {

    [
        mainMenu,
        levelPanel,
        instructionsPanel,
        introPanel,
        gameScreen
    ].forEach(element => {

        if (element) {
            element.style.display = "none";
        }

    });

    if (panel) {
        panel.style.display = "flex";
    }

}

function showMainMenu() {

    gameRunning = false;
    gamePaused = false;

    if (animationFrame !== null) {

        cancelAnimationFrame(animationFrame);

        animationFrame = null;

    }

    showPanel(mainMenu);

}

function openLevelPanel() {

    updateLevelButtons();

    showPanel(levelPanel);

}

function openInstructions() {

    showPanel(instructionsPanel);

}

// =====================================================
// LEVEL UNLOCK SYSTEM
// =====================================================

function saveLevelProgress() {

    level2Unlocked = true;

    try {

        localStorage.setItem(
            "chameleonLevel2Unlocked",
            "true"
        );

    } catch (error) {

        console.log("Progress could not be saved.");

    }

    updateLevelButtons();

}

function updateLevelButtons() {

    if (!level1Btn || !level2Btn) return;

    level1Btn.disabled = false;

    level2Btn.disabled = !level2Unlocked;

    if (level2Unlocked) {

        level2Btn.textContent = "LEVEL 2 - UNLOCKED";

    } else {

        level2Btn.textContent = "LEVEL 2 - LOCKED 🔒";

    }

}

// =====================================================
// START LEVEL
// =====================================================

function startLevel(level) {

    if (level === 2 && !level2Unlocked) {

        alert("Complete Level 1 first to unlock Level 2!");

        return;

    }

    currentLevel = level;

    gameRunning = true;
    gamePaused = false;
    gameOver = false;

    health = 100;
    energy = 0;
    score = 0;

    timer = currentLevel === 1 ? 120 : 90;

    jungleTime = 0;
    damageCooldown = 0;

    currentPigment = 0;

    player.x = 50;
    player.y = 345;

    player.velocityY = 0;
    player.onGround = false;
    player.facing = 1;

    player.color = pigments[0].color;

    resetEmbers();
    resetHazards();
    resetDoor();
    resetUnstableTiles();

    particles = [];

    if (levelNameText) {

        levelNameText.textContent =
            currentLevel === 1
                ? "LEVEL 1 - CHROMATIC JUNGLE"
                : "LEVEL 2 - SPLIT-LANE JUNGLE";

    }

    if (thermopileStatus) {

        thermopileStatus.textContent =
            "Collect cooling embers!";

    }

    if (pauseBtn) {
        pauseBtn.textContent = "PAUSE";
    }

    showPanel(gameScreen);

    updateHUD();

    lastTime = performance.now();

    if (animationFrame !== null) {

        cancelAnimationFrame(animationFrame);

    }

    animationFrame = requestAnimationFrame(gameLoop);

}

// =====================================================
// RESTART
// =====================================================

function restartGame() {

    startLevel(currentLevel);

}

// =====================================================
// PAUSE
// =====================================================

function togglePause() {

    if (!gameRunning || gameOver) return;

    gamePaused = !gamePaused;

    if (pauseBtn) {

        pauseBtn.textContent =
            gamePaused ? "RESUME" : "PAUSE";

    }

    if (!gamePaused) {

        lastTime = performance.now();

        animationFrame = requestAnimationFrame(gameLoop);

    }

}

// =====================================================
// KEYBOARD INPUT
// =====================================================

const keys = {};

document.addEventListener("keydown", event => {

    const key = event.key.toLowerCase();

    keys[key] = true;

    if (
        [" ", "arrowup", "arrowleft", "arrowright"].includes(key)
    ) {

        event.preventDefault();

    }

    if (
        event.code === "Space" &&
        !event.repeat &&
        gameRunning &&
        !gamePaused
    ) {

        jump();

    }

    if (
        key === "e" &&
        !event.repeat &&
        gameRunning &&
        !gamePaused
    ) {

        activateDoor();

    }

    if (
        ["1", "2", "3", "4"].includes(key) &&
        gameRunning &&
        !gamePaused
    ) {

        changePigment(Number(key) - 1);

    }

    if (
        key === "q" &&
        gameRunning &&
        !gamePaused
    ) {

        cyclePigment();

    }

});

document.addEventListener("keyup", event => {

    keys[event.key.toLowerCase()] = false;

});

// =====================================================
// PLAYER MOVEMENT AND COLLISION
// =====================================================

function updatePlayer(deltaTime) {

    if (!gameRunning || gamePaused || gameOver) return;

    let movement = 0;

    if (keys["a"] || keys["arrowleft"]) {
        movement = -1;
    }

    if (keys["d"] || keys["arrowright"]) {
        movement = 1;
    }

    player.x += movement * player.speed * deltaTime;

    if (movement !== 0) {

        player.facing = movement;

        player.animationTime += deltaTime;

    }

    player.x = Math.max(
        0,
        Math.min(
            canvas.width - player.width,
            player.x
        )
    );

    // Gravity
    player.velocityY += player.gravity * deltaTime;

    const previousBottom = player.y + player.height;

    player.y += player.velocityY * deltaTime;

    player.onGround = false;

    // Normal platforms
    for (const platform of getActivePlatforms()) {

        const currentBottom = player.y + player.height;

        const overlapsX =
            player.x + player.width > platform.x &&
            player.x < platform.x + platform.w;

        const crossedPlatform =
            previousBottom <= platform.y &&
            currentBottom >= platform.y;

        if (
            overlapsX &&
            crossedPlatform &&
            player.velocityY >= 0
        ) {

            player.y = platform.y - player.height;

            player.velocityY = 0;

            player.onGround = true;

        }

    }

    // Level 2 unstable floor tile collision
    if (currentLevel === 2) {

        for (const tile of unstableTiles) {

            if (tile.collapsed) continue;

            const currentBottom = player.y + player.height;

            const overlapsX =
                player.x + player.width > tile.x &&
                player.x < tile.x + tile.width;

            const crossedTile =
                previousBottom <= tile.y &&
                currentBottom >= tile.y;

            if (
                overlapsX &&
                crossedTile &&
                player.velocityY >= 0
            ) {

                player.y = tile.y - player.height;

                player.velocityY = 0;

                player.onGround = true;

            }

        }

    }

    // Level 1 solid ground
    if (currentLevel === 1) {

        if (player.y + player.height >= 390) {

            player.y = 390 - player.height;

            player.velocityY = 0;

            player.onGround = true;

        }

    }

    // Falling out of the world
    if (player.y > canvas.height) {

        triggerGameOver("You fell out of the jungle!");

    }

}

// =====================================================
// JUMP
// =====================================================

function jump() {

    if (!player.onGround) return;

    player.velocityY = player.jumpPower;

    player.onGround = false;

}

// =====================================================
// PIGMENT SHIFT
// =====================================================

function changePigment(index) {

    if (index < 0 || index >= pigments.length) return;

    currentPigment = index;

    player.color = pigments[index].color;

    updateHUD();

}

function cyclePigment() {

    currentPigment =
        (currentPigment + 1) % pigments.length;

    player.color = pigments[currentPigment].color;

    updateHUD();

}

// =====================================================
// EMBER COLLECTION
// =====================================================

function updateEmbers(deltaTime) {

    embers.forEach(ember => {

        if (ember.collected) return;

        ember.pulse += deltaTime * 4;

        const dx =
            player.x + player.width / 2 - ember.x;

        const dy =
            player.y + player.height / 2 - ember.y;

        const distance = Math.sqrt(dx * dx + dy * dy);

        if (distance < 38) {

            ember.collected = true;

            energy = Math.min(100, energy + 25);

            score += 100;

            createParticles(
                ember.x,
                ember.y,
                "#ffdc55"
            );

        }

    });

}

// =====================================================
// HAZARDS
// =====================================================

function updateHazards(deltaTime) {

    if (damageCooldown > 0) {

        damageCooldown -= deltaTime;

    }

    hazards.forEach(hazard => {

        const collision =
            player.x < hazard.x + hazard.width &&
            player.x + player.width > hazard.x &&
            player.y < hazard.y + hazard.height &&
            player.y + player.height > hazard.y;

        if (collision && damageCooldown <= 0) {

            health -= 20;

            damageCooldown = 1;

            createParticles(
                player.x + player.width / 2,
                player.y + player.height / 2,
                "#ed5353"
            );

            if (health <= 0) {

                health = 0;

                triggerGameOver(
                    "Your chameleon lost all health!"
                );

            }

        }

    });

}

function drawHazards() {

    hazards.forEach(hazard => {

        ctx.fillStyle = "#3d2920";

        ctx.beginPath();

        ctx.moveTo(
            hazard.x,
            hazard.y + hazard.height
        );

        ctx.lineTo(
            hazard.x + hazard.width / 2,
            hazard.y
        );

        ctx.lineTo(
            hazard.x + hazard.width,
            hazard.y + hazard.height
        );

        ctx.closePath();

        ctx.fill();

        ctx.fillStyle = "#ff5733";

        ctx.beginPath();

        ctx.arc(
            hazard.x + hazard.width / 2,
            hazard.y + 12,
            4,
            0,
            Math.PI * 2
        );

        ctx.fill();

    });

}

// =====================================================
// DOOR ACTIVATION
// =====================================================

function activateDoor() {

    const playerCenter =
        player.x + player.width / 2;

    const doorCenter =
        door.x + door.width / 2;

    const distance = Math.abs(
        playerCenter - doorCenter
    );

    if (distance > door.interactionRange) return;

    if (energy < door.requiredEnergy) {

        if (thermopileStatus) {

            thermopileStatus.textContent =
                "Collect more cooling embers!";

        }

        return;

    }

    door.active = true;

    if (thermopileStatus) {

        thermopileStatus.textContent =
            "Auxiliary door activated!";

    }

}

function updateDoor(deltaTime) {

    if (!door.active || door.opened) return;

    door.openingProgress += deltaTime;

    if (door.openingProgress >= 1.4) {

        door.opened = true;

        createParticles(
            door.x + door.width / 2,
            door.y + door.height / 2,
            "#c6ff75"
        );

    }

}

function drawDoor() {

    ctx.fillStyle = "#392b24";

    ctx.fillRect(
        door.x,
        door.y,
        door.width,
        door.height
    );

    ctx.fillStyle = door.opened
        ? "#b7ff72"
        : door.active
            ? "#f5d44b"
            : "#8a5937";

    ctx.fillRect(
        door.x + 8,
        door.y + 8,
        door.width - 16,
        door.height - 8
    );

    ctx.fillStyle = "#35251b";

    ctx.fillRect(
        door.x + 15,
        door.y + 15,
        door.width - 30,
        door.height - 15
    );

    if (door.opened) {

        ctx.fillStyle = "#c6ff75";

        ctx.font = "bold 14px Arial";

        ctx.fillText(
            "OPEN",
            door.x + 13,
            door.y - 8
        );

    }

    const distance = Math.abs(
        player.x + player.width / 2 -
        (door.x + door.width / 2)
    );

    if (distance < door.interactionRange) {

        ctx.fillStyle = "#ffffff";

        ctx.font = "bold 14px Arial";

        ctx.fillText(
            door.active ? "DOOR ACTIVATING" : "PRESS E",
            door.x - 15,
            door.y - 20
        );

    }

}

// =====================================================
// LEVEL COMPLETION
// =====================================================

function finishLevelOne() {

    if (level1Completed) return;

    level1Completed = true;

    gamePaused = true;

    saveLevelProgress();

    drawLevelCompleteScreen(
        "LEVEL 1 COMPLETED!",
        "Level 2 is now unlocked!"
    );

}

function finishLevelTwo() {

    if (level2Completed) return;

    level2Completed = true;

    gamePaused = true;

    drawLevelCompleteScreen(
        "LEVEL 2 COMPLETED!",
        "You mastered the Chromatic Jungle!"
    );

}

// =====================================================
// TIMER
// =====================================================

function updateGameTimer(deltaTime) {

    timer -= deltaTime;

    if (timer <= 0) {

        timer = 0;

        triggerGameOver("Time is over!");

    }

}

// =====================================================
// GAME OVER
// =====================================================

function triggerGameOver(reason) {

    if (gameOver) return;

    gameOver = true;

    gameRunning = false;

    gameOverReason = reason;

    drawGameOverScreen();

}

function drawGameOverScreen() {

    ctx.fillStyle = "rgba(0,0,0,0.78)";

    ctx.fillRect(
        0,
        0,
        canvas.width,
        canvas.height
    );

    ctx.textAlign = "center";

    ctx.fillStyle = "#ff5c5c";

    ctx.font = "bold 42px Arial";

    ctx.fillText(
        "GAME OVER",
        canvas.width / 2,
        190
    );

    ctx.fillStyle = "#ffffff";

    ctx.font = "20px Arial";

    ctx.fillText(
        gameOverReason,
        canvas.width / 2,
        240
    );

    ctx.font = "18px Arial";

    ctx.fillText(
        "Press RESTART to try again",
        canvas.width / 2,
        290
    );

    ctx.textAlign = "left";

}

// =====================================================
// LEVEL COMPLETE SCREEN
// =====================================================

function drawLevelCompleteScreen(title, message) {

    drawGame();

    ctx.fillStyle = "rgba(0,0,0,0.78)";

    ctx.fillRect(
        0,
        0,
        canvas.width,
        canvas.height
    );

    ctx.textAlign = "center";

    ctx.fillStyle = "#c6ff75";

    ctx.font = "bold 38px Arial";

    ctx.fillText(
        title,
        canvas.width / 2,
        195
    );

    ctx.fillStyle = "#ffffff";

    ctx.font = "20px Arial";

    ctx.fillText(
        message,
        canvas.width / 2,
        245
    );

    ctx.fillText(
        "Score: " + score,
        canvas.width / 2,
        290
    );

    ctx.font = "16px Arial";

    ctx.fillText(
        "Press RESTART or EXIT",
        canvas.width / 2,
        335
    );

    ctx.textAlign = "left";

}

// =====================================================
// BACKGROUND
// =====================================================

function drawSky() {

    const gradient = ctx.createLinearGradient(
        0, 0, 0, canvas.height
    );

    gradient.addColorStop(0, "#162f48");
    gradient.addColorStop(0.55, "#39765d");
    gradient.addColorStop(1, "#203e2c");

    ctx.fillStyle = gradient;

    ctx.fillRect(
        0,
        0,
        canvas.width,
        canvas.height
    );

    ctx.fillStyle = "rgba(255,230,130,0.65)";

    ctx.beginPath();

    ctx.arc(
        750,
        85,
        42,
        0,
        Math.PI * 2
    );

    ctx.fill();

}

function drawMountains() {

    ctx.fillStyle = "#294c3d";

    ctx.beginPath();

    ctx.moveTo(0, 300);
    ctx.lineTo(150, 115);
    ctx.lineTo(300, 300);
    ctx.lineTo(470, 130);
    ctx.lineTo(650, 300);
    ctx.lineTo(800, 140);
    ctx.lineTo(900, 300);

    ctx.closePath();

    ctx.fill();

}

function drawBackgroundTrees() {

    for (let x = 20; x < 900; x += 130) {

        ctx.fillStyle = "#573b29";

        ctx.fillRect(
            x,
            180,
            22,
            210
        );

        ctx.fillStyle = "#205a3b";

        ctx.beginPath();

        ctx.arc(
            x + 10,
            175,
            55,
            0,
            Math.PI * 2
        );

        ctx.fill();

    }

}

function drawVines() {

    ctx.strokeStyle = "#327d42";

    ctx.lineWidth = 7;

    for (let x = 80; x < 900; x += 160) {

        ctx.beginPath();

        ctx.moveTo(x, 0);

        ctx.bezierCurveTo(
            x + 40,
            100,
            x - 35,
            180,
            x + 20,
            280
        );

        ctx.stroke();

    }

}

// =====================================================
// LEVEL 1 GROUND
// =====================================================

function drawGround() {

    ctx.fillStyle = "#315c32";

    ctx.fillRect(
        0,
        390,
        900,
        110
    );

    ctx.fillStyle = "#478a3c";

    ctx.fillRect(
        0,
        390,
        900,
        12
    );

    ctx.fillStyle = "#6b4c2e";

    for (let x = 0; x < 900; x += 60) {

        ctx.fillRect(
            x,
            415,
            35,
            5
        );

    }

}

// =====================================================
// LEVEL 2 ENVIRONMENT
// =====================================================

function drawLevelTwoEnvironment() {

    // Ground background
    ctx.fillStyle = "#315c32";

    ctx.fillRect(
        0,
        390,
        900,
        110
    );

    // Dark openings under collapsed tiles
    ctx.fillStyle = "#172b20";

    unstableTiles.forEach(tile => {

        if (tile.collapsed) {

            ctx.fillRect(
                tile.x,
                tile.y,
                tile.width,
                110
            );

        }

    });

    // Split-lane background
    ctx.fillStyle = "rgba(35,100,65,0.25)";

    ctx.fillRect(
        0,
        200,
        900,
        170
    );

    // Lane separator
    ctx.strokeStyle = "#8bce62";

    ctx.lineWidth = 2;

    ctx.setLineDash([12, 10]);

    ctx.beginPath();

    ctx.moveTo(0, 300);

    ctx.lineTo(900, 300);

    ctx.stroke();

    ctx.setLineDash([]);

    // Lane decorations
    for (let x = 40; x < 900; x += 120) {

        ctx.fillStyle = "#714b2b";

        ctx.fillRect(
            x,
            370,
            45,
            8
        );

        ctx.fillStyle = "#9be66a";

        ctx.fillRect(
            x + 5,
            367,
            8,
            4
        );

    }

    // Glowing markers
    for (let x = 120; x < 900; x += 180) {

        ctx.fillStyle = "#c6ff75";

        ctx.beginPath();

        ctx.arc(
            x,
            310,
            5,
            0,
            Math.PI * 2
        );

        ctx.fill();

    }

    // Upper lane vines
    ctx.strokeStyle = "#78b84f";

    ctx.lineWidth = 4;

    for (let x = 100; x < 900; x += 180) {

        ctx.beginPath();

        ctx.moveTo(x, 180);

        ctx.quadraticCurveTo(
            x + 40,
            210,
            x + 20,
            245
        );

        ctx.stroke();

    }

}

// =====================================================
// PLATFORM DRAWING
// =====================================================

function drawPlatforms() {

    for (const platform of getActivePlatforms()) {

        ctx.fillStyle =
            currentLevel === 2
                ? "#79543a"
                : "#68452d";

        ctx.fillRect(
            platform.x,
            platform.y,
            platform.w,
            platform.h
        );

        ctx.fillStyle = "#72bd47";

        ctx.fillRect(
            platform.x,
            platform.y,
            platform.w,
            6
        );

        ctx.fillStyle = "#a16b3d";

        for (
            let x = platform.x + 12;
            x < platform.x + platform.w - 5;
            x += 30
        ) {

            ctx.fillRect(
                x,
                platform.y + 10,
                14,
                3
            );

        }

        if (currentLevel === 2) {

            ctx.fillStyle = "#c6ff75";

            ctx.fillRect(
                platform.x + 8,
                platform.y + 7,
                12,
                3
            );

            ctx.fillRect(
                platform.x + platform.w - 22,
                platform.y + 7,
                12,
                3
            );

        }

    }

}

// =====================================================
// GLOWING PLANTS
// =====================================================

function drawGlowingPlants() {

    for (let x = 35; x < 900; x += 115) {

        ctx.fillStyle = "#337f3c";

        ctx.fillRect(
            x,
            355,
            5,
            35
        );

        ctx.fillStyle = "#b9ff65";

        ctx.beginPath();

        ctx.arc(
            x + 2,
            350,
            9,
            0,
            Math.PI * 2
        );

        ctx.fill();

    }

}

// =====================================================
// DECORATIONS
// =====================================================

function drawDecorations() {

    for (let x = 90; x < 900; x += 180) {

        ctx.fillStyle = "#c5ed76";

        ctx.globalAlpha =
            0.5 + Math.sin(jungleTime + x) * 0.2;

        ctx.beginPath();

        ctx.arc(
            x,
            110 + Math.sin(jungleTime + x) * 12,
            3,
            0,
            Math.PI * 2
        );

        ctx.fill();

    }

    ctx.globalAlpha = 1;

}

// =====================================================
// COMPLETE ENVIRONMENT
// =====================================================

function drawJungleEnvironment() {

    drawSky();

    drawMountains();

    drawBackgroundTrees();

    drawVines();

    if (currentLevel === 1) {

        drawGround();

    } else {

        drawLevelTwoEnvironment();

    }

    drawPlatforms();

    drawGlowingPlants();

    drawDecorations();

}

// =====================================================
// PLAYER DRAWING
// =====================================================

function drawPlayer() {

    const x = player.x;
    const y = player.y;

    const blink =
        damageCooldown > 0 &&
        Math.floor(damageCooldown * 10) % 2 === 0;

    if (blink) return;

    ctx.save();

    // Body
    ctx.fillStyle = player.color;

    ctx.beginPath();

    ctx.ellipse(
        x + 27,
        y + 26,
        25,
        17,
        0,
        0,
        Math.PI * 2
    );

    ctx.fill();

    // Head
    ctx.beginPath();

    ctx.arc(
        x + (player.facing === 1 ? 42 : 12),
        y + 13,
        15,
        0,
        Math.PI * 2
    );

    ctx.fill();

    // Eye
    ctx.fillStyle = "#ffffff";

    ctx.beginPath();

    ctx.arc(
        x + (player.facing === 1 ? 47 : 7),
        y + 9,
        5,
        0,
        Math.PI * 2
    );

    ctx.fill();

    ctx.fillStyle = "#111111";

    ctx.beginPath();

    ctx.arc(
        x + (player.facing === 1 ? 49 : 5),
        y + 9,
        2,
        0,
        Math.PI * 2
    );

    ctx.fill();

    // Tail
    ctx.strokeStyle = player.color;

    ctx.lineWidth = 7;

    ctx.beginPath();

    ctx.moveTo(x + 8, y + 28);

    ctx.quadraticCurveTo(
        x - 15,
        y + 10,
        x - 5,
        y + 4
    );

    ctx.stroke();

    // Legs
    ctx.strokeStyle = "#357b32";

    ctx.lineWidth = 5;

    ctx.beginPath();

    ctx.moveTo(x + 14, y + 38);
    ctx.lineTo(x + 10, y + 44);

    ctx.moveTo(x + 37, y + 38);
    ctx.lineTo(x + 41, y + 44);

    ctx.stroke();

    ctx.restore();

}

// =====================================================
// EMBER DRAWING
// =====================================================

function drawEmbers() {

    embers.forEach(ember => {

        if (ember.collected) return;

        const glow =
            10 + Math.sin(ember.pulse) * 4;

        ctx.shadowBlur = 18;

        ctx.shadowColor = "#ffdc55";

        ctx.fillStyle = "#ffdc55";

        ctx.beginPath();

        ctx.arc(
            ember.x,
            ember.y,
            glow,
            0,
            Math.PI * 2
        );

        ctx.fill();

        ctx.shadowBlur = 0;

        ctx.fillStyle = "#ffffff";

        ctx.beginPath();

        ctx.arc(
            ember.x,
            ember.y,
            5,
            0,
            Math.PI * 2
        );

        ctx.fill();

    });

}

// =====================================================
// DRAW GAME
// =====================================================

function drawGame() {

    ctx.clearRect(
        0,
        0,
        canvas.width,
        canvas.height
    );

    drawJungleEnvironment();

    // Phase 16 unstable tiles
    drawUnstableTiles();

    drawEmbers();

    drawHazards();

    drawDoor();

    drawPlayer();

    drawParticles();

    ctx.fillStyle = "#ffffff";

    ctx.font = "bold 16px Arial";

    ctx.fillText(
        "COLLECT 4 COOLING EMBERS",
        20,
        28
    );

    if (currentLevel === 2) {

        ctx.fillStyle = "#c6ff75";

        ctx.font = "bold 18px Arial";

        ctx.fillText(
            "LEVEL 2 - SPLIT-LANE JUNGLE",
            590,
            30
        );

        ctx.fillStyle = "#ffffff";

        ctx.font = "14px Arial";

        ctx.fillText(
            "Watch out! Floor tiles crumble.",
            590,
            53
        );

    }

}

// =====================================================
// HUD
// =====================================================

function updateHUD() {

    if (healthText) {
        healthText.textContent = health;
    }

    if (energyText) {
        energyText.textContent = energy;
    }

    if (pigmentText) {
        pigmentText.textContent =
            pigments[currentPigment].name;
    }

    if (timerText) {
        timerText.textContent = Math.ceil(timer);
    }

    if (energyBar) {
        energyBar.style.width = energy + "%";
    }

    if (thermopileStatus && energy >= 100) {

        thermopileStatus.textContent =
            "Thermopile fully charged!";

    }

}

// =====================================================
// MAIN GAME LOOP
// =====================================================

function gameLoop(timestamp) {

    if (!gameRunning || gamePaused || gameOver) {
        return;
    }

    const deltaTime = Math.min(
        (timestamp - lastTime) / 1000,
        0.05
    );

    lastTime = timestamp;

    jungleTime += deltaTime;

    updatePlayer(deltaTime);

    updateUnstableTiles(deltaTime);

    updateEmbers(deltaTime);

    updateHazards(deltaTime);

    updateDoor(deltaTime);

    updateParticles(deltaTime);

    updateGameTimer(deltaTime);

    if (gameOver) return;

    drawGame();

    updateHUD();

    // Door collision
    if (door.opened) {

        const playerTouchesDoor =
            player.x + player.width > door.x &&
            player.x < door.x + door.width &&
            player.y + player.height > door.y &&
            player.y < door.y + door.height;

        if (playerTouchesDoor) {

            if (currentLevel === 1) {

                finishLevelOne();

            } else {

                finishLevelTwo();

            }

            return;

        }

    }

    if (!gameOver && !gamePaused) {

        animationFrame = requestAnimationFrame(gameLoop);

    }

}

// =====================================================
// BUTTON EVENTS
// =====================================================

if (startBtn) {
    startBtn.addEventListener("click", openLevelPanel);
}

if (levelBtn) {
    levelBtn.addEventListener("click", openLevelPanel);
}

if (instructionsBtn) {
    instructionsBtn.addEventListener("click", openInstructions);
}

if (levelBackBtn) {
    levelBackBtn.addEventListener("click", showMainMenu);
}

if (instructionsBackBtn) {
    instructionsBackBtn.addEventListener("click", showMainMenu);
}

if (introBackBtn) {
    introBackBtn.addEventListener("click", openLevelPanel);
}

if (level1Btn) {
    level1Btn.addEventListener("click", () => startLevel(1));
}

if (level2Btn) {
    level2Btn.addEventListener("click", () => startLevel(2));
}

if (playLevel1Btn) {
    playLevel1Btn.addEventListener("click", () => startLevel(1));
}

if (pauseBtn) {
    pauseBtn.addEventListener("click", togglePause);
}

if (restartBtn) {
    restartBtn.addEventListener("click", restartGame);
}

if (exitBtn) {
    exitBtn.addEventListener("click", showMainMenu);
}

// =====================================================
// INITIALIZE
// =====================================================

updateLevelButtons();

showPanel(mainMenu);

console.log("Chameleon Thermopile - Phase 16 Loaded");
