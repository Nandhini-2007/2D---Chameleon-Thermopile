
 // =====================================================
 // G1617 - CHAMELEON THERMOPILE
 // PHASE 14 - COMPLETE GAME + LEVEL 2 UNLOCK SYSTEM
 // =====================================================

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

canvas.width = 900;
canvas.height = 500;

// ---------------- HUD ELEMENTS ----------------

const levelNameText = document.getElementById("levelName");
const healthText = document.getElementById("health");
const energyText = document.getElementById("energy");
const pigmentText = document.getElementById("pigment");
const timerText = document.getElementById("timer");
const energyBar = document.getElementById("energyBar");
const thermopileStatus = document.getElementById("thermopileStatus");

// ---------------- GAME STATE ----------------

let gameRunning = false;
let gamePaused = false;
let gameOver = false;
let gameOverReason = "";
let level1Completed = false;
let level2Completed = false;

let currentLevel = 1;
let health = 100;
let energy = 0;
let score = 0;
let timer = 120;

let jungleTime = 0;
let lastTime = 0;
let animationFrame = null;
let damageCooldown = 0;

// ---------------- LEVEL UNLOCK SYSTEM ----------------

let level2Unlocked = false;

function loadLevelProgress() {
    try {
        level2Unlocked =
            localStorage.getItem("chameleonLevel2Unlocked") === "true";
    } catch (error) {
        level2Unlocked = false;
    }

    updateLevelButtons();
}

function saveLevelProgress() {
    try {
        localStorage.setItem(
            "chameleonLevel2Unlocked",
            "true"
        );
    } catch (error) {
        console.warn("Could not save level progress.");
    }
}

// ---------------- PLAYER ----------------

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

// ---------------- PIGMENTS ----------------

const pigments = {
    GREEN: "#65d64b",
    RED: "#ed5353",
    BLUE: "#4c9be8",
    YELLOW: "#f5d44b"
};

const pigmentNames = Object.keys(pigments);
let currentPigment = "GREEN";

// ---------------- INPUT ----------------

const keys = {};

document.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();

    keys[key] = true;

    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) {
        event.preventDefault();
    }

    if (key === "1") changePigment("GREEN");
    if (key === "2") changePigment("RED");
    if (key === "3") changePigment("BLUE");
    if (key === "4") changePigment("YELLOW");

    if (key === "q") cyclePigment();

    if (key === "e") activateDoor();

    if (key === " ") jump();
});

document.addEventListener("keyup", (event) => {
    keys[event.key.toLowerCase()] = false;
});

// ---------------- PLATFORMS ----------------

const platforms = [
    { x: 100, y: 330, w: 130, h: 20 },
    { x: 310, y: 290, w: 140, h: 20 },
    { x: 530, y: 325, w: 120, h: 20 },
    { x: 720, y: 280, w: 120, h: 20 }
];

// ---------------- HAZARDS ----------------

const hazards = [
    { x: 255, y: 365, width: 35, height: 25 },
    { x: 465, y: 365, width: 35, height: 25 },
    { x: 675, y: 365, width: 35, height: 25 }
];

// ---------------- COOLING EMBERS ----------------

let embers = [];

function resetEmbers() {
    embers = [
        { x: 180, y: 350, collected: false, pulse: 0 },
        { x: 360, y: 250, collected: false, pulse: 0 },
        { x: 575, y: 285, collected: false, pulse: 0 },
        { x: 770, y: 240, collected: false, pulse: 0 }
    ];
}

// ---------------- AUXILIARY DOOR ----------------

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

// ---------------- PARTICLES ----------------

let particles = [];

function createParticles(x, y, color, amount = 12) {
    for (let i = 0; i < amount; i++) {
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

function updatePigmentParticles(deltaTime) {
    particles = particles.filter(particle => {
        particle.x += particle.vx * deltaTime;
        particle.y += particle.vy * deltaTime;
        particle.life -= deltaTime;
        return particle.life > 0;
    });
}

function drawParticles() {
    particles.forEach(particle => {
        ctx.globalAlpha = Math.max(0, particle.life / 0.7);
        ctx.fillStyle = particle.color;

        ctx.beginPath();
        ctx.arc(particle.x, particle.y, 4, 0, Math.PI * 2);
        ctx.fill();
    });

    ctx.globalAlpha = 1;
}

// ---------------- MENU NAVIGATION ----------------

function showPanel(panelId) {
    const panels = [
        "mainMenu",
        "levelPanel",
        "instructionsPanel",
        "introPanel",
        "gameScreen"
    ];

    panels.forEach(id => {
        const element = document.getElementById(id);
        if (element) element.style.display = "none";
    });

    const panel = document.getElementById(panelId);
    if (panel) panel.style.display = "block";
}

function showMainMenu() {
    gameRunning = false;
    gamePaused = false;

    if (animationFrame) {
        cancelAnimationFrame(animationFrame);
        animationFrame = null;
    }

    showPanel("mainMenu");
}

function openLevelPanel() {
    updateLevelButtons();
    showPanel("levelPanel");
}

function openInstructions() {
    showPanel("instructionsPanel");
}

// ---------------- LEVEL BUTTONS ----------------

function updateLevelButtons() {
    const level1Button = document.getElementById("level1Btn");
    const level2Button = document.getElementById("level2Btn");

    if (level1Button) {
        level1Button.disabled = false;
        level1Button.textContent = "Level 1 - Unlocked";
    }

    if (level2Button) {
        level2Button.disabled = !level2Unlocked;

        if (level2Unlocked) {
            level2Button.textContent = "Level 2 - Unlocked";
            level2Button.style.opacity = "1";
            level2Button.style.cursor = "pointer";
        } else {
            level2Button.textContent = "Level 2 - Locked";
            level2Button.style.opacity = "0.5";
            level2Button.style.cursor = "not-allowed";
        }
    }
}

// ---------------- BUTTON EVENTS ----------------

document.getElementById("startBtn")?.addEventListener("click", () => {
    startLevel(1);
});

document.getElementById("levelBtn")?.addEventListener("click", openLevelPanel);
document.getElementById("instructionsBtn")?.addEventListener("click", openInstructions);

document.getElementById("levelBackBtn")?.addEventListener("click", showMainMenu);
document.getElementById("instructionsBackBtn")?.addEventListener("click", showMainMenu);
document.getElementById("introBackBtn")?.addEventListener("click", showMainMenu);

document.getElementById("level1Btn")?.addEventListener("click", () => {
    startLevel(1);
});

document.getElementById("level2Btn")?.addEventListener("click", () => {
    if (level2Unlocked) {
        startLevel(2);
    } else {
        alert("Complete Level 1 to unlock Level 2!");
    }
});

document.getElementById("playLevel1Btn")?.addEventListener("click", () => {
    startLevel(1);
});

document.getElementById("pauseBtn")?.addEventListener("click", togglePause);
document.getElementById("restartBtn")?.addEventListener("click", restartGame);
document.getElementById("exitBtn")?.addEventListener("click", showMainMenu);

// ---------------- START LEVEL ----------------

function startLevel(level) {

    // Prevent unauthorized Level 2 access
    if (level === 2 && !level2Unlocked) {
        alert("Level 2 is locked! Complete Level 1 first.");
        return;
    }

    if (level !== 1 && level !== 2) {
        return;
    }

    currentLevel = level;

    health = 100;
    energy = 0;
    score = 0;
    timer = level === 1 ? 120 : 90;

    gameOver = false;
    gameOverReason = "";

    level1Completed = false;
    level2Completed = false;

    damageCooldown = 0;
    jungleTime = 0;

    player.x = 50;
    player.y = 345;
    player.velocityY = 0;
    player.onGround = false;
    player.facing = 1;

    currentPigment = "GREEN";
    player.color = pigments.GREEN;

    door.active = false;
    door.opened = false;
    door.openingProgress = 0;

    resetEmbers();
    particles = [];

    Object.keys(keys).forEach(key => {
        keys[key] = false;
    });

    gamePaused = false;
    gameRunning = true;

    const pauseButton = document.getElementById("pauseBtn");
    if (pauseButton) {
        pauseButton.textContent = "Pause";
    }

    if (levelNameText) {
        levelNameText.textContent = "Level " + currentLevel;
    }

    showPanel("gameScreen");
    updateHUD();

    lastTime = performance.now();

    if (animationFrame) {
        cancelAnimationFrame(animationFrame);
    }

    animationFrame = requestAnimationFrame(gameLoop);
}

// ---------------- RESTART ----------------

function restartGame() {
    startLevel(currentLevel);
}

// ---------------- PAUSE ----------------

function togglePause() {
    if (!gameRunning || gameOver || level1Completed || level2Completed) {
        return;
    }

    gamePaused = !gamePaused;

    const pauseButton = document.getElementById("pauseBtn");

    if (pauseButton) {
        pauseButton.textContent = gamePaused ? "Resume" : "Pause";
    }
}

// ---------------- PLAYER MOVEMENT ----------------

function updatePlayer(deltaTime) {
    if (gameOver || level1Completed || level2Completed) return;

    let moving = false;

    if (keys["arrowleft"] || keys["a"]) {
        player.x -= player.speed * deltaTime;
        player.facing = -1;
        moving = true;
    }

    if (keys["arrowright"] || keys["d"]) {
        player.x += player.speed * deltaTime;
        player.facing = 1;
        moving = true;
    }

    player.x = Math.max(
        0,
        Math.min(canvas.width - player.width, player.x)
    );

    if (moving) {
        player.animationTime += deltaTime * 10;
    }

    player.velocityY += player.gravity * deltaTime;

    const previousBottom = player.y + player.height;

    player.y += player.velocityY * deltaTime;
    player.onGround = false;

    // Platform collision
    for (const platform of platforms) {
        const currentBottom = player.y + player.height;

        const overlapsHorizontally =
            player.x + player.width > platform.x &&
            player.x < platform.x + platform.w;

        if (
            overlapsHorizontally &&
            player.velocityY >= 0 &&
            previousBottom <= platform.y &&
            currentBottom >= platform.y
        ) {
            player.y = platform.y - player.height;
            player.velocityY = 0;
            player.onGround = true;
        }
    }

    // Ground collision
    if (player.y + player.height >= 390) {
        player.y = 390 - player.height;
        player.velocityY = 0;
        player.onGround = true;
    }

    // Falling protection
    if (player.y > canvas.height + 100) {
        player.y = 345;
        player.velocityY = 0;

        health = Math.max(0, health - 20);

        if (health <= 0) {
            triggerGameOver("Your health reached zero!");
        }
    }
}

// ---------------- JUMP ----------------

function jump() {
    if (
        !gameRunning ||
        gamePaused ||
        gameOver ||
        level1Completed ||
        level2Completed ||
        !player.onGround
    ) {
        return;
    }

    player.velocityY = player.jumpPower;
    player.onGround = false;
}

// ---------------- PIGMENT SHIFT ----------------

function changePigment(name) {
    if (!pigments[name]) return;

    currentPigment = name;
    player.color = pigments[name];

    createParticles(
        player.x + player.width / 2,
        player.y + player.height / 2,
        player.color,
        10
    );

    updateHUD();
}

function cyclePigment() {
    const index = pigmentNames.indexOf(currentPigment);
    const next = (index + 1) % pigmentNames.length;

    changePigment(pigmentNames[next]);
}

// ---------------- EMBER COLLECTION ----------------

function updateEmbers(deltaTime) {
    embers.forEach(ember => {
        ember.pulse += deltaTime * 4;

        if (ember.collected) return;

        const dx =
            player.x + player.width / 2 - ember.x;

        const dy =
            player.y + player.height / 2 - ember.y;

        const distance = Math.sqrt(dx * dx + dy * dy);

        if (distance < 35) {
            ember.collected = true;

            energy = Math.min(100, energy + 25);
            score += 100;

            createParticles(ember.x, ember.y, "#ffdc55", 20);

            updateHUD();
        }
    });
}

// ---------------- HAZARD SYSTEM ----------------

function updateHazards(deltaTime) {
    if (damageCooldown > 0) {
        damageCooldown = Math.max(0, damageCooldown - deltaTime);
    }

    for (const hazard of hazards) {
        const collision =
            player.x + player.width > hazard.x &&
            player.x < hazard.x + hazard.width &&
            player.y + player.height > hazard.y &&
            player.y < hazard.y + hazard.height;

        if (collision && damageCooldown <= 0) {
            health = Math.max(0, health - 20);
            damageCooldown = 1;

            createParticles(
                player.x + player.width / 2,
                player.y + player.height,
                "#ed5353",
                12
            );

            updateHUD();

            if (health <= 0) {
                triggerGameOver("Your health reached zero!");
            }

            break;
        }
    }
}

function drawHazards() {
    hazards.forEach(hazard => {
        ctx.fillStyle = "#57342a";

        for (let i = 0; i < 3; i++) {
            const x = hazard.x + i * 12;

            ctx.beginPath();
            ctx.moveTo(x, 390);
            ctx.lineTo(x + 7, hazard.y);
            ctx.lineTo(x + 14, 390);
            ctx.closePath();
            ctx.fill();
        }
    });
}

// ---------------- DOOR SYSTEM ----------------

function activateDoor() {
    if (
        !gameRunning ||
        gamePaused ||
        gameOver ||
        level1Completed ||
        level2Completed
    ) {
        return;
    }

    const playerCenter = player.x + player.width / 2;
    const doorCenter = door.x + door.width / 2;

    const distance = Math.abs(playerCenter - doorCenter);

    if (distance > door.interactionRange) return;

    if (energy < door.requiredEnergy) {
        thermopileStatus.textContent = "Collect all cooling embers!";
        return;
    }

    door.active = true;
}

function updateDoor(deltaTime) {
    if (!door.active || door.opened) return;

    door.openingProgress += deltaTime * 0.7;

    if (door.openingProgress >= 1) {
        door.openingProgress = 1;
        door.opened = true;

        thermopileStatus.textContent = "Door opened! Enter the door!";
    }

    const collision =
        player.x + player.width > door.x &&
        player.x < door.x + door.width &&
        player.y + player.height > door.y &&
        player.y < door.y + door.height;

    if (door.opened && collision) {
        if (currentLevel === 1) {
            finishLevelOne();
        } else {
            finishLevelTwo();
        }
    }
}

function drawDoor() {
    ctx.save();

    ctx.fillStyle = "#422b1d";
    ctx.fillRect(door.x, door.y, door.width, door.height);

    ctx.fillStyle = door.active ? "#f5d44b" : "#8b6545";

    ctx.fillRect(
        door.x + 8,
        door.y + 8,
        door.width - 16,
        door.height - 8
    );

    if (door.openingProgress > 0) {
        ctx.fillStyle = "#fff1a1";
        ctx.globalAlpha = door.openingProgress;

        ctx.fillRect(
            door.x + 10,
            door.y + 10,
            door.width - 20,
            door.height - 20
        );
    }

    ctx.globalAlpha = 1;

    ctx.fillStyle = "#fff";
    ctx.font = "bold 13px Arial";
    ctx.fillText("EXIT", door.x + 17, door.y + 55);

    ctx.restore();
}

// ---------------- LEVEL COMPLETION ----------------

function finishLevelOne() {
    if (level1Completed || gameOver) return;

    level1Completed = true;
    gamePaused = true;

    level2Unlocked = true;
    saveLevelProgress();

    updateLevelButtons();
    updateHUD();
}

function finishLevelTwo() {
    if (level2Completed || gameOver) return;

    level2Completed = true;
    gamePaused = true;

    updateHUD();
}

// ---------------- TIMER ----------------

function updateGameTimer(deltaTime) {
    if (gameOver || level1Completed || level2Completed) return;

    timer -= deltaTime;

    if (timer <= 0) {
        timer = 0;
        updateHUD();

        triggerGameOver("Time is over!");
        return;
    }

    updateHUD();
}

// ---------------- GAME OVER ----------------

function triggerGameOver(reason) {
    if (gameOver || level1Completed || level2Completed) return;

    gameOver = true;
    gamePaused = true;
    gameOverReason = reason;

    Object.keys(keys).forEach(key => {
        keys[key] = false;
    });

    const pauseButton = document.getElementById("pauseBtn");

    if (pauseButton) {
        pauseButton.textContent = "Game Over";
    }

    updateHUD();
}

function drawGameOverScreen() {
    ctx.fillStyle = "rgba(0,0,0,0.82)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.textAlign = "center";

    ctx.fillStyle = "#ff5555";
    ctx.font = "bold 52px Arial";
    ctx.fillText("GAME OVER", 450, 190);

    ctx.fillStyle = "#ffffff";
    ctx.font = "22px Arial";
    ctx.fillText(gameOverReason, 450, 240);

    ctx.font = "20px Arial";
    ctx.fillText("Final Score: " + score, 450, 285);

    ctx.font = "17px Arial";
    ctx.fillText("Click Restart to try again", 450, 330);

    ctx.textAlign = "left";
}

// ---------------- LEVEL COMPLETE SCREEN ----------------

function drawLevelCompleteScreen() {
    ctx.fillStyle = "rgba(0,0,0,0.82)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.textAlign = "center";

    ctx.fillStyle = "#f5d44b";
    ctx.font = "bold 46px Arial";

    ctx.fillText(
        "LEVEL " + currentLevel + " COMPLETE!",
        450,
        170
    );

    ctx.fillStyle = "#ffffff";
    ctx.font = "21px Arial";

    ctx.fillText(
        "You successfully powered the auxiliary door!",
        450,
        220
    );

    ctx.font = "20px Arial";
    ctx.fillText("Final Score: " + score, 450, 265);

    if (currentLevel === 1) {
        ctx.fillStyle = "#65e66b";
        ctx.font = "bold 23px Arial";

        ctx.fillText("LEVEL 2 UNLOCKED!", 450, 320);

        ctx.fillStyle = "#ffffff";
        ctx.font = "17px Arial";

        ctx.fillText(
            "Return to the level menu to play Level 2.",
            450,
            355
        );
    } else {
        ctx.fillStyle = "#65e66b";
        ctx.font = "bold 23px Arial";

        ctx.fillText("ALL LEVELS COMPLETED!", 450, 320);
    }

    ctx.textAlign = "left";
}

// ---------------- JUNGLE BACKGROUND ----------------

function drawJungleEnvironment() {
    drawSky();
    drawMountains();
    drawBackgroundTrees();
    drawVines();
    drawGround();
    drawPlatforms();
    drawGlowingPlants();
    drawDecorations();
}

function drawSky() {
    const gradient = ctx.createLinearGradient(0, 0, 0, 500);

    gradient.addColorStop(0, "#102e38");
    gradient.addColorStop(1, "#38734b");

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 900, 500);
}

function drawMountains() {
    ctx.fillStyle = "#1b493b";

    ctx.beginPath();
    ctx.moveTo(0, 300);
    ctx.lineTo(160, 100);
    ctx.lineTo(320, 300);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(250, 300);
    ctx.lineTo(470, 90);
    ctx.lineTo(680, 300);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(580, 300);
    ctx.lineTo(760, 130);
    ctx.lineTo(950, 300);
    ctx.closePath();
    ctx.fill();
}

function drawBackgroundTrees() {
    for (let x = 20; x < 900; x += 130) {
        ctx.fillStyle = "#173e2c";
        ctx.fillRect(x, 160, 25, 230);

        ctx.fillStyle = "#276b3c";

        ctx.beginPath();
        ctx.arc(x + 12, 160, 55, 0, Math.PI * 2);
        ctx.fill();

        ctx.beginPath();
        ctx.arc(x - 15, 190, 40, 0, Math.PI * 2);
        ctx.fill();

        ctx.beginPath();
        ctx.arc(x + 40, 190, 40, 0, Math.PI * 2);
        ctx.fill();
    }
}

function drawVines() {
    ctx.strokeStyle = "#1a663b";
    ctx.lineWidth = 6;

    for (let x = 70; x < 900; x += 170) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.quadraticCurveTo(x + 40, 90, x, 190);
        ctx.stroke();

        ctx.fillStyle = "#65d64b";

        ctx.beginPath();
        ctx.ellipse(x + 10, 100, 14, 6, 0.5, 0, Math.PI * 2);
        ctx.fill();
    }
}

function drawGround() {
    ctx.fillStyle = "#563c26";
    ctx.fillRect(0, 390, 900, 110);

    ctx.fillStyle = "#347c3b";
    ctx.fillRect(0, 390, 900, 12);

    ctx.fillStyle = "#20552f";

    for (let x = 0; x < 900; x += 35) {
        ctx.fillRect(x, 410, 20, 8);
    }
}

function drawPlatforms() {
    platforms.forEach(platform => {
        ctx.fillStyle = "#553b27";
        ctx.fillRect(platform.x, platform.y, platform.w, platform.h);

        ctx.fillStyle = "#4caa4d";
        ctx.fillRect(platform.x, platform.y, platform.w, 6);

        ctx.fillStyle = "#2b6a36";

        for (
            let x = platform.x + 10;
            x < platform.x + platform.w;
            x += 25
        ) {
            ctx.fillRect(x, platform.y + 10, 12, 5);
        }
    });
}

function drawGlowingPlants() {
    for (let x = 40; x < 900; x += 110) {
        const glow = 0.5 + Math.sin(jungleTime * 2 + x) * 0.2;

        ctx.save();
        ctx.globalAlpha = glow;
        ctx.fillStyle = "#b5f75d";

        ctx.beginPath();
        ctx.arc(x, 380, 9, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }
}

function drawDecorations() {
    ctx.fillStyle = "#8ed45b";

    for (let x = 25; x < 900; x += 75) {
        ctx.beginPath();
        ctx.ellipse(x, 370, 12, 5, -0.5, 0, Math.PI * 2);
        ctx.fill();
    }
}

// ---------------- PLAYER DRAWING ----------------

function drawPlayerShadow() {
    ctx.fillStyle = "rgba(0,0,0,0.25)";

    ctx.beginPath();
    ctx.ellipse(
        player.x + player.width / 2,
        390,
        25,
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
        player.y + 25,
        25,
        17,
        0,
        0,
        Math.PI * 2
    );
    ctx.fill();

    ctx.fillStyle = "#1d3e25";

    ctx.beginPath();
    ctx.arc(
        player.x + 25,
        player.y + 25,
        6,
        0,
        Math.PI * 2
    );
    ctx.fill();
}

function drawPlayerHead() {
    const headX = player.facing === 1
        ? player.x + 46
        : player.x + 9;

    ctx.fillStyle = player.color;

    ctx.beginPath();
    ctx.arc(headX, player.y + 13, 15, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#ffffff";

    ctx.beginPath();
    ctx.arc(
        headX + player.facing * 4,
        player.y + 9,
        6,
        0,
        Math.PI * 2
    );
    ctx.fill();

    ctx.fillStyle = "#111";

    ctx.beginPath();
    ctx.arc(
        headX + player.facing * 6,
        player.y + 9,
        3,
        0,
        Math.PI * 2
    );
    ctx.fill();
}

function drawPlayerTail() {
    ctx.strokeStyle = player.color;
    ctx.lineWidth = 7;

    ctx.beginPath();

    if (player.facing === 1) {
        ctx.moveTo(player.x + 8, player.y + 27);

        ctx.quadraticCurveTo(
            player.x - 20,
            player.y + 10,
            player.x - 5,
            player.y + 3
        );
    } else {
        ctx.moveTo(player.x + 47, player.y + 27);

        ctx.quadraticCurveTo(
            player.x + 75,
            player.y + 10,
            player.x + 60,
            player.y + 3
        );
    }

    ctx.stroke();
}

function drawPlayerLegs() {
    ctx.strokeStyle = "#254b2c";
    ctx.lineWidth = 5;

    for (let i = 0; i < 3; i++) {
        const x = player.x + 12 + i * 12;

        ctx.beginPath();
        ctx.moveTo(x, player.y + 35);
        ctx.lineTo(x - 3, player.y + 43);
        ctx.stroke();
    }
}

function drawPlayer() {
    drawPlayerShadow();
    drawPlayerTail();
    drawPlayerBody();
    drawPlayerHead();
    drawPlayerLegs();
}

// ---------------- EMBER DRAWING ----------------

function drawEmbers() {
    embers.forEach(ember => {
        if (ember.collected) return;

        const glow = 0.7 + Math.sin(ember.pulse) * 0.25;

        ctx.save();

        ctx.globalAlpha = glow;
        ctx.shadowColor = "#ffdb4d";
        ctx.shadowBlur = 20;

        ctx.fillStyle = "#ffcf4b";

        ctx.beginPath();
        ctx.arc(ember.x, ember.y, 10, 0, Math.PI * 2);
        ctx.fill();

        ctx.shadowBlur = 0;
        ctx.fillStyle = "#fff6b0";

        ctx.beginPath();
        ctx.arc(ember.x, ember.y, 4, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    });
}

// ---------------- GAME DRAW ----------------

function drawGame() {
    drawJungleEnvironment();
    drawHazards();
    drawEmbers();
    drawDoor();
    drawPlayer();
    drawParticles();

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 16px Arial";

    ctx.fillText(
        "Pigment: " + currentPigment,
        20,
        30
    );

    ctx.font = "15px Arial";

    ctx.fillText(
        "Collect 4 cooling embers and activate the exit door.",
        20,
        55
    );

    const distance = Math.abs(
        player.x + player.width / 2 -
        (door.x + door.width / 2)
    );

    if (distance < door.interactionRange && !door.opened) {
        ctx.fillStyle = "#fff";
        ctx.font = "bold 15px Arial";

        ctx.fillText(
            energy >= 100
                ? "Press E to activate door"
                : "Collect all 4 embers first",
            door.x - 100,
            door.y - 15
        );
    }

    if (gamePaused && !gameOver && !level1Completed && !level2Completed) {
        ctx.fillStyle = "rgba(0,0,0,0.6)";
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 42px Arial";
        ctx.textAlign = "center";
        ctx.fillText("PAUSED", 450, 250);
        ctx.textAlign = "left";
    }

    if (level1Completed || level2Completed) {
        drawLevelCompleteScreen();
    }

    if (gameOver) {
        drawGameOverScreen();
    }
}

// ---------------- HUD UPDATE ----------------

function updateHUD() {
    if (levelNameText) {
        levelNameText.textContent = "Level " + currentLevel;
    }

    if (healthText) {
        healthText.textContent = health;
    }

    if (energyText) {
        energyText.textContent = energy + "%";
    }

    if (pigmentText) {
        pigmentText.textContent = currentPigment;
    }

    if (timerText) {
        timerText.textContent = Math.ceil(timer);
    }

    if (energyBar) {
        energyBar.style.width = energy + "%";
    }

    if (thermopileStatus) {
        if (gameOver) {
            thermopileStatus.textContent = "Game Over";
        } else if (level1Completed) {
            thermopileStatus.textContent = "Level 1 Completed!";
        } else if (level2Completed) {
            thermopileStatus.textContent = "All Levels Completed!";
        } else if (door.opened) {
            thermopileStatus.textContent = "Door opened!";
        } else if (door.active) {
            thermopileStatus.textContent = "Opening auxiliary door...";
        } else if (energy >= 100) {
            thermopileStatus.textContent = "Press E near the door!";
        } else {
            thermopileStatus.textContent = "Collect cooling embers";
        }
    }
}

// ---------------- MAIN GAME LOOP ----------------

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
        updateHazards(deltaTime);
        updateGameTimer(deltaTime);
    }

    drawGame();

    animationFrame = requestAnimationFrame(gameLoop);
}

// ---------------- INITIALIZATION ----------------

resetEmbers();

// Restore saved Level 2 unlock status
loadLevelProgress();

updateHUD();
showMainMenu();
drawGame();

