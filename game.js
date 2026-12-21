
/* ============================================
   CHAMELEON THERMOPILE
   PHASE 18 - DUAL TARGET CHALLENGE
   COMPLETE INTEGRATED GAME CODE
============================================ */

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// ============================================
// HTML ELEMENTS
// ============================================

const mainMenu = document.getElementById("mainMenu");
const levelPanel = document.getElementById("levelPanel");
const instructionsPanel = document.getElementById("instructionsPanel");
const introPanel = document.getElementById("introPanel");
const gameScreen = document.getElementById("gameScreen");

const levelName = document.getElementById("levelName");
const healthText = document.getElementById("health");
const energyText = document.getElementById("energy");
const pigmentText = document.getElementById("pigment");
const timerText = document.getElementById("timer");
const energyBar = document.getElementById("energyBar");
const thermopileStatus = document.getElementById("thermopileStatus");

// ============================================
// GAME STATE
// ============================================

let gameRunning = false;
let gamePaused = false;
let gameOver = false;

let currentLevel = 1;
let level1Completed = false;
let level2Completed = false;

let level2Unlocked =
    localStorage.getItem("chameleonLevel2Unlocked") === "true";

let health = 100;
let energy = 0;
let score = 0;
let timer = 120;

let jungleTime = 0;
let lastTime = 0;
let animationFrame = null;
let damageCooldown = 0;
let gameOverReason = "";

let particles = [];

// ============================================
// PLAYER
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
    onGround: false
};

// ============================================
// PIGMENT SYSTEM
// ============================================

const pigments = [
    { name: "GREEN", color: "#65d64b" },
    { name: "RED", color: "#ed5353" },
    { name: "BLUE", color: "#4c9be8" },
    { name: "YELLOW", color: "#f5d44b" }
];

let currentPigment = 0;

// ============================================
// PLATFORM SYSTEM
// ============================================

const level1Platforms = [
    { x: 100, y: 330, w: 130, h: 20 },
    { x: 310, y: 290, w: 140, h: 20 },
    { x: 530, y: 325, w: 120, h: 20 },
    { x: 720, y: 280, w: 120, h: 20 }
];

const level2Platforms = [
    { x: 170, y: 245, w: 120, h: 20 },
    { x: 360, y: 245, w: 120, h: 20 },
    { x: 550, y: 245, w: 120, h: 20 },
    { x: 700, y: 320, w: 140, h: 20 }
];

function getPlatforms() {
    return currentLevel === 1
        ? level1Platforms
        : level2Platforms;
}

// ============================================
// UNSTABLE FLOOR SYSTEM - PHASE 16
// ============================================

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
        { x: 80, y: 390, width: 120, height: 18, timer: 0, triggered: false, collapsed: false },
        { x: 250, y: 390, width: 110, height: 18, timer: 0, triggered: false, collapsed: false },
        { x: 420, y: 390, width: 110, height: 18, timer: 0, triggered: false, collapsed: false },
        { x: 590, y: 390, width: 100, height: 18, timer: 0, triggered: false, collapsed: false },
        { x: 720, y: 390, width: 120, height: 18, timer: 0, triggered: false, collapsed: false }
    ];
}

function updateUnstableTiles(deltaTime) {

    if (currentLevel !== 2) return;

    unstableTiles.forEach(tile => {

        if (tile.collapsed) return;

        const standingOnTile =
            player.x + player.width > tile.x &&
            player.x < tile.x + tile.width &&
            Math.abs(player.y + player.height - tile.y) < 4 &&
            player.velocityY === 0;

        if (standingOnTile && !tile.triggered) {
            tile.triggered = true;
            tile.timer = unstableTileSettings.crumbleTime;
        }

        if (tile.triggered) {

            tile.timer -= deltaTime;

            if (tile.timer <= 0) {

                tile.timer = 0;
                tile.collapsed = true;

                createParticles(
                    tile.x + tile.width / 2,
                    tile.y,
                    "#a87943",
                    12
                );
            }
        }
    });
}

function drawUnstableTiles() {

    if (currentLevel !== 2) return;

    unstableTiles.forEach(tile => {

        if (tile.collapsed) return;

        ctx.fillStyle = tile.triggered ? "#95643b" : "#75452c";

        ctx.fillRect(
            tile.x,
            tile.y,
            tile.width,
            tile.height
        );

        ctx.fillStyle = "#55a83e";

        ctx.fillRect(
            tile.x,
            tile.y,
            tile.width,
            5
        );

        ctx.strokeStyle = "#d4a06a";
        ctx.lineWidth = 2;

        ctx.beginPath();
        ctx.moveTo(tile.x + 10, tile.y + 8);
        ctx.lineTo(tile.x + 25, tile.y + 14);
        ctx.lineTo(tile.x + 38, tile.y + 7);
        ctx.stroke();

        if (tile.triggered) {

            ctx.fillStyle =
                tile.timer < unstableTileSettings.warningTime
                    ? "#ff3333"
                    : "#ffcf52";

            ctx.font = "bold 13px Arial";
            ctx.textAlign = "center";

            ctx.fillText(
                tile.timer.toFixed(1),
                tile.x + tile.width / 2,
                tile.y - 9
            );
        }
    });

    ctx.textAlign = "left";
}

// ============================================
// CAMOUFLAGE PREDATORS - PHASE 17
// ============================================

const predatorSettings = {
    detectionRange: 150,
    attackRange: 48,
    attackDamage: 15,
    attackCooldown: 1.5
};

let predators = [];

function resetPredators() {

    if (currentLevel !== 2) {
        predators = [];
        return;
    }

    predators = [
        {
            x: 310, y: 345,
            width: 45, height: 45,
            revealed: false,
            attacking: false,
            cooldown: 0,
            pulse: 0
        },
        {
            x: 610, y: 345,
            width: 45, height: 45,
            revealed: false,
            attacking: false,
            cooldown: 0,
            pulse: 1
        },
        {
            x: 760, y: 275,
            width: 45, height: 45,
            revealed: false,
            attacking: false,
            cooldown: 0,
            pulse: 2
        }
    ];
}

function updatePredators(deltaTime) {

    if (currentLevel !== 2 || gameOver) return;

    predators.forEach(predator => {

        predator.pulse += deltaTime * 4;

        if (predator.cooldown > 0) {
            predator.cooldown -= deltaTime;
        }

        const playerCenterX = player.x + player.width / 2;
        const playerCenterY = player.y + player.height / 2;

        const predatorCenterX = predator.x + predator.width / 2;
        const predatorCenterY = predator.y + predator.height / 2;

        const dx = playerCenterX - predatorCenterX;
        const dy = playerCenterY - predatorCenterY;

        const distance = Math.sqrt(dx * dx + dy * dy);

        predator.revealed =
            distance < predatorSettings.detectionRange;

        predator.attacking =
            distance < predatorSettings.attackRange;

        if (
            predator.attacking &&
            predator.cooldown <= 0 &&
            !gameOver
        ) {

            health -= predatorSettings.attackDamage;
            predator.cooldown = predatorSettings.attackCooldown;

            createParticles(
                playerCenterX,
                playerCenterY,
                "#ff3030",
                12
            );

            if (health <= 0) {
                health = 0;
                triggerGameOver("A camouflage predator caught you!");
            }
        }
    });
}

function drawPredators() {

    if (currentLevel !== 2) return;

    predators.forEach(predator => {

        const eyePulse = Math.sin(predator.pulse) * 2;

        if (predator.revealed) {

            ctx.save();
            ctx.globalAlpha = 0.85;
            ctx.fillStyle = "#183b20";

            ctx.beginPath();

            ctx.ellipse(
                predator.x + 22,
                predator.y + 28,
                23,
                17,
                0,
                0,
                Math.PI * 2
            );

            ctx.fill();

            ctx.fillStyle = "#26552a";

            ctx.beginPath();

            ctx.arc(
                predator.x + 22,
                predator.y + 12,
                16,
                0,
                Math.PI * 2
            );

            ctx.fill();

            ctx.restore();
        }

        ctx.save();

        ctx.shadowColor = "#ff1010";
        ctx.shadowBlur = 12 + eyePulse;
        ctx.fillStyle = "#ff2020";

        ctx.beginPath();

        ctx.arc(
            predator.x + 13,
            predator.y + 13,
            5 + eyePulse * 0.3,
            0,
            Math.PI * 2
        );

        ctx.arc(
            predator.x + 31,
            predator.y + 13,
            5 + eyePulse * 0.3,
            0,
            Math.PI * 2
        );

        ctx.fill();
        ctx.restore();

        if (predator.attacking) {

            ctx.fillStyle = "#ff4040";
            ctx.font = "bold 13px Arial";
            ctx.textAlign = "center";

            ctx.fillText(
                "ATTACK!",
                predator.x + 22,
                predator.y - 10
            );
        }
    });

    ctx.textAlign = "left";
}

// ============================================
// DUAL TARGET SYSTEM - PHASE 18
// ============================================

const dualTargetSettings = {
    interactionRange: 85,
    requiredTargets: 2
};

let dualTargets = [];

function resetDualTargets() {

    if (currentLevel !== 2) {
        dualTargets = [];
        return;
    }

    dualTargets = [
        {
            x: 300,
            y: 190,
            width: 45,
            height: 45,
            requiredPigment: "BLUE",
            requiredIndex: 2,
            activated: false,
            pulse: 0
        },
        {
            x: 610,
            y: 190,
            width: 45,
            height: 45,
            requiredPigment: "YELLOW",
            requiredIndex: 3,
            activated: false,
            pulse: 1
        }
    ];
}

function getTargetDistance(target) {

    const playerCenterX = player.x + player.width / 2;
    const playerCenterY = player.y + player.height / 2;

    const targetCenterX = target.x + target.width / 2;
    const targetCenterY = target.y + target.height / 2;

    const dx = playerCenterX - targetCenterX;
    const dy = playerCenterY - targetCenterY;

    return Math.sqrt(dx * dx + dy * dy);
}

function activateDualTarget() {

    if (currentLevel !== 2) return;
    if (gamePaused || gameOver) return;

    for (const target of dualTargets) {

        if (target.activated) continue;

        const distance = getTargetDistance(target);

        if (distance <= dualTargetSettings.interactionRange) {

            if (currentPigment === target.requiredIndex) {

                target.activated = true;

                score += 250;
                energy = Math.min(100, energy + 10);

                createParticles(
                    target.x + target.width / 2,
                    target.y + target.height / 2,
                    "#65eaff",
                    20
                );

                if (thermopileStatus) {
                    thermopileStatus.textContent =
                        target.requiredPigment +
                        " TARGET ACTIVATED!";
                }

            } else {

                if (thermopileStatus) {
                    thermopileStatus.textContent =
                        "Wrong pigment! Select " +
                        target.requiredPigment;
                }
            }

            return;
        }
    }

    if (thermopileStatus) {
        thermopileStatus.textContent =
            "Move closer to a thermopile target.";
    }
}

function updateDualTargets(deltaTime) {

    if (currentLevel !== 2) return;

    dualTargets.forEach(target => {
        target.pulse += deltaTime * 4;
    });
}

function drawDualTargets() {

    if (currentLevel !== 2) return;

    dualTargets.forEach(target => {

        const pulse = Math.sin(target.pulse) * 3;

        const targetColor = target.activated
            ? "#55ff9b"
            : target.requiredPigment === "BLUE"
                ? "#4c9be8"
                : "#f5d44b";

        ctx.save();

        ctx.shadowColor = targetColor;
        ctx.shadowBlur = target.activated ? 25 : 12 + pulse;

        ctx.strokeStyle = targetColor;
        ctx.lineWidth = 5;

        ctx.beginPath();

        ctx.arc(
            target.x + target.width / 2,
            target.y + target.height / 2,
            22 + pulse,
            0,
            Math.PI * 2
        );

        ctx.stroke();

        ctx.fillStyle = targetColor;

        ctx.beginPath();

        ctx.arc(
            target.x + target.width / 2,
            target.y + target.height / 2,
            target.activated ? 12 : 8,
            0,
            Math.PI * 2
        );

        ctx.fill();

        ctx.restore();

        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 12px Arial";
        ctx.textAlign = "center";

        ctx.fillText(
            target.activated ? "ACTIVE" : target.requiredPigment,
            target.x + target.width / 2,
            target.y - 12
        );
    });

    ctx.textAlign = "left";
}

function getActivatedTargetCount() {

    return dualTargets.filter(
        target => target.activated
    ).length;
}

function areAllDualTargetsActivated() {

    return (
        currentLevel === 2 &&
        dualTargets.length === dualTargetSettings.requiredTargets &&
        getActivatedTargetCount() === dualTargetSettings.requiredTargets
    );
}

// ============================================
// COOLING EMBERS
// ============================================

let embers = [];

function resetEmbers() {

    if (currentLevel === 1) {

        embers = [
            { x: 180, y: 350, collected: false },
            { x: 360, y: 250, collected: false },
            { x: 575, y: 285, collected: false },
            { x: 770, y: 240, collected: false }
        ];

    } else {

        embers = [
            { x: 130, y: 300, collected: false },
            { x: 230, y: 210, collected: false },
            { x: 420, y: 210, collected: false },
            { x: 750, y: 285, collected: false }
        ];
    }
}

function updateEmbers() {

    embers.forEach(ember => {

        if (ember.collected) return;

        if (
            player.x < ember.x + 18 &&
            player.x + player.width > ember.x - 18 &&
            player.y < ember.y + 18 &&
            player.y + player.height > ember.y - 18
        ) {

            ember.collected = true;

            energy = Math.min(100, energy + 25);
            score += 100;

            createParticles(
                ember.x,
                ember.y,
                "#ffb52e",
                15
            );
        }
    });
}

function drawEmbers() {

    embers.forEach(ember => {

        if (ember.collected) return;

        const glow = 12 + Math.sin(jungleTime * 5) * 4;

        ctx.save();

        ctx.shadowColor = "#ff9d24";
        ctx.shadowBlur = glow;
        ctx.fillStyle = "#ffb52e";

        ctx.beginPath();

        ctx.arc(
            ember.x,
            ember.y,
            9,
            0,
            Math.PI * 2
        );

        ctx.fill();
        ctx.restore();
    });
}

// ============================================
// DOOR SYSTEM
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

function resetDoor() {

    door.active = false;
    door.opened = false;
    door.openingProgress = 0;
}

function activateDoor() {

    const dx =
        player.x + player.width / 2 -
        (door.x + door.width / 2);

    const dy =
        player.y + player.height / 2 -
        (door.y + door.height / 2);

    const distance = Math.sqrt(dx * dx + dy * dy);

    if (distance > door.interactionRange) return;

    if (
        currentLevel === 2 &&
        !areAllDualTargetsActivated()
    ) {

        if (thermopileStatus) {
            thermopileStatus.textContent =
                "Activate both thermopile targets first!";
        }

        return;
    }

    if (energy >= door.requiredEnergy) {

        door.active = true;

        if (thermopileStatus) {
            thermopileStatus.textContent =
                "THERMOPILE ACTIVATED!";
        }

    } else {

        if (thermopileStatus) {
            thermopileStatus.textContent =
                "Collect more cooling embers!";
        }
    }
}

function updateDoor(deltaTime) {

    if (!door.active || door.opened) return;

    door.openingProgress += deltaTime;

    if (door.openingProgress >= 1.4) {

        door.opened = true;

        if (thermopileStatus) {
            thermopileStatus.textContent =
                "DOOR OPEN! Enter the door.";
        }
    }

    if (
        door.opened &&
        player.x + player.width > door.x &&
        player.x < door.x + door.width &&
        player.y + player.height > door.y &&
        player.y < door.y + door.height
    ) {

        if (currentLevel === 1) {
            finishLevelOne();
        } else {
            finishLevelTwo();
        }
    }
}

function drawDoor() {

    ctx.fillStyle = door.opened ? "#f5d65c" : "#593b24";

    ctx.fillRect(
        door.x,
        door.y,
        door.width,
        door.height
    );

    ctx.strokeStyle = "#d8b35b";
    ctx.lineWidth = 5;

    ctx.strokeRect(
        door.x,
        door.y,
        door.width,
        door.height
    );

    ctx.fillStyle = "#f5c842";

    ctx.beginPath();

    ctx.arc(
        door.x + 50,
        door.y + 45,
        4,
        0,
        Math.PI * 2
    );

    ctx.fill();

    if (!door.opened) {

        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 12px Arial";

        ctx.fillText(
            door.active ? "OPENING..." : "PRESS E",
            door.x - 5,
            door.y - 12
        );
    }
}

// ============================================
// HAZARDS
// ============================================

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

function updateHazards(deltaTime) {

    if (damageCooldown > 0) {
        damageCooldown -= deltaTime;
    }

    if (damageCooldown > 0) return;

    hazards.forEach(hazard => {

        if (
            player.x < hazard.x + hazard.width &&
            player.x + player.width > hazard.x &&
            player.y < hazard.y + hazard.height &&
            player.y + player.height > hazard.y
        ) {

            health -= 20;
            damageCooldown = 1;

            createParticles(
                player.x + player.width / 2,
                player.y + player.height / 2,
                "#ff4444",
                10
            );

            if (health <= 0) {

                health = 0;
                triggerGameOver(
                    "You were defeated by a jungle hazard!"
                );
            }
        }
    });
}

function drawHazards() {

    hazards.forEach(hazard => {

        ctx.fillStyle = "#4b2720";

        ctx.fillRect(
            hazard.x,
            hazard.y,
            hazard.width,
            hazard.height
        );

        ctx.fillStyle = "#ed573b";

        ctx.beginPath();

        ctx.moveTo(hazard.x, hazard.y + 5);
        ctx.lineTo(hazard.x + 17, hazard.y - 8);
        ctx.lineTo(hazard.x + 35, hazard.y + 5);

        ctx.fill();
    });
}

// ============================================
// PARTICLES
// ============================================

function createParticles(x, y, color, count) {

    for (let i = 0; i < count; i++) {

        particles.push({
            x,
            y,
            vx: (Math.random() - 0.5) * 180,
            vy: (Math.random() - 0.5) * 180,
            life: 0.7 + Math.random() * 0.5,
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

    particles = particles.filter(
        particle => particle.life > 0
    );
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

// ============================================
// PLAYER MOVEMENT AND CONTROLS
// ============================================

const keys = {};

window.addEventListener("keydown", event => {

    keys[event.key.toLowerCase()] = true;

    if (
        [" ", "arrowup", "arrowleft", "arrowright"].includes(
            event.key.toLowerCase()
        )
    ) {
        event.preventDefault();
    }

    if (event.repeat) return;

    if (
        event.key.toLowerCase() === " " ||
        event.key.toLowerCase() === "w" ||
        event.key.toLowerCase() === "arrowup"
    ) {
        jump();
    }

    if (event.key.toLowerCase() === "e") {

        if (currentLevel === 2) {

            const nearbyTarget = dualTargets.some(target =>
                !target.activated &&
                getTargetDistance(target) <=
                    dualTargetSettings.interactionRange
            );

            if (nearbyTarget) {
                activateDualTarget();
            } else {
                activateDoor();
            }

        } else {
            activateDoor();
        }
    }

    if (event.key.toLowerCase() === "q") {
        cyclePigment();
    }

    if (["1", "2", "3", "4"].includes(event.key)) {
        changePigment(Number(event.key) - 1);
    }

    if (event.key.toLowerCase() === "p") {
        togglePause();
    }
});

window.addEventListener("keyup", event => {
    keys[event.key.toLowerCase()] = false;
});

function jump() {

    if (!gameRunning || gamePaused || gameOver) return;

    if (player.onGround) {

        player.velocityY = player.jumpPower;
        player.onGround = false;
    }
}

function updatePlayer(deltaTime) {

    if (gamePaused || gameOver) return;

    let movement = 0;

    if (keys["a"] || keys["arrowleft"]) movement -= 1;
    if (keys["d"] || keys["arrowright"]) movement += 1;

    player.x += movement * player.speed * deltaTime;

    if (movement !== 0) {
        player.facing = movement;
        player.animationTime += deltaTime;
    }

    player.x = Math.max(
        0,
        Math.min(canvas.width - player.width, player.x)
    );

    const previousBottom = player.y + player.height;

    player.velocityY += player.gravity * deltaTime;
    player.y += player.velocityY * deltaTime;

    player.onGround = false;

    // Solid platforms.
    getPlatforms().forEach(platform => {

        const currentBottom = player.y + player.height;

        if (
            player.x + player.width > platform.x &&
            player.x < platform.x + platform.w &&
            previousBottom <= platform.y + 8 &&
            currentBottom >= platform.y &&
            player.velocityY >= 0
        ) {

            player.y = platform.y - player.height;
            player.velocityY = 0;
            player.onGround = true;
        }
    });

    // Level 1 ground.
    if (
        currentLevel === 1 &&
        player.y + player.height >= 390
    ) {

        player.y = 390 - player.height;
        player.velocityY = 0;
        player.onGround = true;
    }

    // Level 2 unstable floor collision.
    if (currentLevel === 2) {

        unstableTiles.forEach(tile => {

            if (tile.collapsed) return;

            if (
                player.x + player.width > tile.x &&
                player.x < tile.x + tile.width &&
                previousBottom <= tile.y + 8 &&
                player.y + player.height >= tile.y &&
                player.velocityY >= 0
            ) {

                player.y = tile.y - player.height;
                player.velocityY = 0;
                player.onGround = true;
            }
        });
    }

    if (player.y > canvas.height + 60) {
        triggerGameOver("You fell into the jungle abyss!");
    }
}

// ============================================
// PIGMENT CONTROLS
// ============================================

function changePigment(index) {

    currentPigment = index;
    player.color = pigments[index].color;

    if (pigmentText) {
        pigmentText.textContent = pigments[index].name;
    }
}

function cyclePigment() {

    currentPigment =
        (currentPigment + 1) % pigments.length;

    changePigment(currentPigment);
}

// ============================================
// LEVEL PROGRESS
// ============================================

function saveLevelProgress() {

    level2Unlocked = true;

    localStorage.setItem(
        "chameleonLevel2Unlocked",
        "true"
    );

    updateLevelButtons();
}

function finishLevelOne() {

    if (gameOver) return;

    level1Completed = true;
    gamePaused = true;

    saveLevelProgress();

    drawLevelCompleteScreen(
        "LEVEL 1 COMPLETED!",
        "Level 2 is now unlocked."
    );
}

function finishLevelTwo() {

    if (gameOver) return;

    level2Completed = true;
    gamePaused = true;

    drawLevelCompleteScreen(
        "GAME COMPLETED!",
        "You mastered the Chameleon Thermopile!"
    );
}

// ============================================
// GAME OVER
// ============================================

function triggerGameOver(reason) {

    if (gameOver) return;

    gameOver = true;
    gameRunning = false;
    gameOverReason = reason;

    drawGameOverScreen();
}

function drawGameOverScreen() {

    ctx.fillStyle = "rgba(0,0,0,0.78)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.textAlign = "center";

    ctx.fillStyle = "#ff5555";
    ctx.font = "bold 38px Arial";

    ctx.fillText(
        "GAME OVER",
        canvas.width / 2,
        200
    );

    ctx.fillStyle = "#ffffff";
    ctx.font = "18px Arial";

    ctx.fillText(
        gameOverReason,
        canvas.width / 2,
        245
    );

    ctx.fillText(
        "Press RESTART to try again",
        canvas.width / 2,
        290
    );

    ctx.textAlign = "left";
}

function drawLevelCompleteScreen(title, message) {

    ctx.fillStyle = "rgba(0,0,0,0.75)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.textAlign = "center";

    ctx.fillStyle = "#ffe16b";
    ctx.font = "bold 36px Arial";

    ctx.fillText(
        title,
        canvas.width / 2,
        210
    );

    ctx.fillStyle = "#ffffff";
    ctx.font = "19px Arial";

    ctx.fillText(
        message,
        canvas.width / 2,
        255
    );

    ctx.fillText(
        "Use the menu to continue.",
        canvas.width / 2,
        300
    );

    ctx.textAlign = "left";
}

// ============================================
// TIMER
// ============================================

function updateGameTimer(deltaTime) {

    if (!gameRunning || gamePaused || gameOver) return;

    timer -= deltaTime;

    if (timer <= 0) {

        timer = 0;
        triggerGameOver("Time is over!");
    }
}

// ============================================
// JUNGLE ENVIRONMENT
// ============================================

function drawJungleEnvironment() {

    if (currentLevel === 1) {
        drawLevelOneEnvironment();
    } else {
        drawLevelTwoEnvironment();
    }

    drawPlatforms();
    drawGlowingPlants();
    drawDecorations();
}

function drawLevelOneEnvironment() {

    drawSky();

    ctx.fillStyle = "#285a32";
    ctx.fillRect(0, 280, 900, 220);

    ctx.fillStyle = "#356f35";
    ctx.fillRect(0, 390, 900, 110);

    drawMountains();
    drawBackgroundTrees();
    drawVines();
    drawGround();
}

function drawLevelTwoEnvironment() {

    drawSky();

    ctx.fillStyle = "#173c2a";
    ctx.fillRect(0, 250, 900, 250);

    drawMountains();
    drawBackgroundTrees();
    drawVines();

    ctx.fillStyle = "#10271d";
    ctx.fillRect(0, 408, 900, 92);

    ctx.fillStyle = "#285b32";
    ctx.fillRect(0, 485, 900, 15);
}

function drawSky() {

    const gradient = ctx.createLinearGradient(
        0, 0, 0, 500
    );

    gradient.addColorStop(0, "#173d58");
    gradient.addColorStop(0.6, "#4a9368");
    gradient.addColorStop(1, "#173b2b");

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 900, 500);
}

function drawMountains() {

    ctx.fillStyle = "#28543c";

    ctx.beginPath();

    ctx.moveTo(0, 300);
    ctx.lineTo(130, 110);
    ctx.lineTo(260, 300);
    ctx.lineTo(400, 130);
    ctx.lineTo(560, 300);
    ctx.lineTo(720, 120);
    ctx.lineTo(900, 300);

    ctx.closePath();
    ctx.fill();
}

function drawBackgroundTrees() {

    for (let x = 30; x < 900; x += 120) {

        ctx.fillStyle = "#173a28";
        ctx.fillRect(x, 180, 18, 220);

        ctx.fillStyle = "#276c38";

        ctx.beginPath();
        ctx.arc(x + 9, 180, 45, 0, Math.PI * 2);
        ctx.fill();
    }
}

function drawVines() {

    ctx.strokeStyle = "#1c6b35";
    ctx.lineWidth = 7;

    for (let x = 70; x < 900; x += 150) {

        ctx.beginPath();

        ctx.moveTo(x, 0);

        ctx.quadraticCurveTo(
            x + 45,
            110,
            x - 5,
            230
        );

        ctx.stroke();
    }
}

function drawGround() {

    ctx.fillStyle = "#3e7935";
    ctx.fillRect(0, 390, 900, 110);

    ctx.fillStyle = "#73b94a";
    ctx.fillRect(0, 390, 900, 9);
}

function drawPlatforms() {

    getPlatforms().forEach(platform => {

        ctx.fillStyle = "#71482b";

        ctx.fillRect(
            platform.x,
            platform.y,
            platform.w,
            platform.h
        );

        ctx.fillStyle = "#63a744";

        ctx.fillRect(
            platform.x,
            platform.y,
            platform.w,
            6
        );
    });
}

function drawGlowingPlants() {

    for (let x = 50; x < 900; x += 110) {

        ctx.fillStyle = "#50c95b";
        ctx.shadowColor = "#4eff80";
        ctx.shadowBlur = 12;

        ctx.beginPath();

        ctx.arc(
            x,
            375,
            4,
            0,
            Math.PI * 2
        );

        ctx.fill();

        ctx.shadowBlur = 0;
    }
}

function drawDecorations() {

    for (let i = 0; i < 12; i++) {

        const x = (i * 83 + 35) % 900;
        const y = 40 + (i * 37) % 170;

        ctx.fillStyle = "rgba(180,255,130,0.55)";

        ctx.beginPath();

        ctx.arc(
            x,
            y,
            2 + Math.sin(jungleTime + i) * 1.2,
            0,
            Math.PI * 2
        );

        ctx.fill();
    }
}

// ============================================
// PLAYER DRAWING
// ============================================

function drawPlayer() {

    ctx.save();

    if (damageCooldown > 0) {

        ctx.globalAlpha =
            Math.floor(damageCooldown * 10) % 2 === 0
                ? 0.45
                : 1;
    }

    // Tail.
    ctx.fillStyle = player.color;

    ctx.beginPath();

    ctx.ellipse(
        player.x + (player.facing === 1 ? 4 : 51),
        player.y + 32,
        15,
        8,
        player.facing,
        0,
        Math.PI * 2
    );

    ctx.fill();

    // Body.
    ctx.fillStyle = player.color;

    ctx.beginPath();

    ctx.ellipse(
        player.x + 27,
        player.y + 28,
        25,
        15,
        0,
        0,
        Math.PI * 2
    );

    ctx.fill();

    // Head.
    ctx.beginPath();

    ctx.arc(
        player.x + 40,
        player.y + 12,
        15,
        0,
        Math.PI * 2
    );

    ctx.fill();

    // Eye.
    ctx.fillStyle = "#ffffff";

    ctx.beginPath();

    ctx.arc(
        player.x + 44,
        player.y + 9,
        5,
        0,
        Math.PI * 2
    );

    ctx.fill();

    ctx.fillStyle = "#111111";

    ctx.beginPath();

    ctx.arc(
        player.x + 45,
        player.y + 9,
        2,
        0,
        Math.PI * 2
    );

    ctx.fill();

    // Legs.
    ctx.strokeStyle = player.color;
    ctx.lineWidth = 5;

    ctx.beginPath();

    ctx.moveTo(player.x + 15, player.y + 35);
    ctx.lineTo(player.x + 10, player.y + 43);

    ctx.moveTo(player.x + 35, player.y + 35);
    ctx.lineTo(player.x + 40, player.y + 43);

    ctx.stroke();

    ctx.restore();
}

// ============================================
// COMPLETE GAME DRAWING
// ============================================

function drawGame() {

    ctx.clearRect(
        0,
        0,
        canvas.width,
        canvas.height
    );

    drawJungleEnvironment();

    drawUnstableTiles();

    drawEmbers();

    drawHazards();

    drawPredators();

    drawDualTargets();

    drawDoor();

    drawPlayer();

    drawParticles();

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 16px Arial";

    if (currentLevel === 1) {

        ctx.fillText(
            "LEVEL 1 - CHROMATIC JUNGLE",
            20,
            28
        );

        ctx.font = "13px Arial";

        ctx.fillText(
            "Collect embers and activate the auxiliary door.",
            20,
            49
        );

    } else {

        ctx.fillText(
            "LEVEL 2 - SPLIT-LANE JUNGLE",
            20,
            28
        );

        ctx.font = "13px Arial";

        ctx.fillText(
            "Activate BLUE and YELLOW targets. Avoid predators and collapsing floors!",
            20,
            49
        );

        ctx.font = "bold 14px Arial";

        ctx.fillText(
            "TARGETS: " +
            getActivatedTargetCount() +
            "/2",
            20,
            75
        );
    }
}

// ============================================
// HUD
// ============================================

function updateHUD() {

    if (levelName) {
        levelName.textContent = "LEVEL " + currentLevel;
    }

    if (healthText) {
        healthText.textContent = Math.max(0, health) + "%";
    }

    if (energyText) {
        energyText.textContent = energy + "%";
    }

    if (pigmentText) {
        pigmentText.textContent = pigments[currentPigment].name;
    }

    if (timerText) {
        timerText.textContent = Math.ceil(timer) + "s";
    }

    if (energyBar) {
        energyBar.style.width = energy + "%";
    }
}

// ============================================
// GAME LOOP
// ============================================

function gameLoop(timestamp) {

    if (!gameRunning) return;

    if (!lastTime) {
        lastTime = timestamp;
    }

    const deltaTime = Math.min(
        (timestamp - lastTime) / 1000,
        0.05
    );

    lastTime = timestamp;

    jungleTime += deltaTime;

    if (!gamePaused && !gameOver) {

        updatePlayer(deltaTime);

        updateUnstableTiles(deltaTime);

        updateEmbers();

        updateHazards(deltaTime);

        updatePredators(deltaTime);

        updateDualTargets(deltaTime);

        updateDoor(deltaTime);

        updateParticles(deltaTime);

        updateGameTimer(deltaTime);
    }

    drawGame();

    updateHUD();

    if (gamePaused && !gameOver) {
        drawPauseScreen();
    }

    if (gameOver) {
        drawGameOverScreen();
    }

    animationFrame =
        requestAnimationFrame(gameLoop);
}

function drawPauseScreen() {

    ctx.fillStyle = "rgba(0,0,0,0.65)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.textAlign = "center";

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 38px Arial";

    ctx.fillText(
        "GAME PAUSED",
        canvas.width / 2,
        240
    );

    ctx.font = "18px Arial";

    ctx.fillText(
        "Press P or Resume to continue",
        canvas.width / 2,
        280
    );

    ctx.textAlign = "left";
}

// ============================================
// START LEVEL
// ============================================

function startLevel(level) {

    if (level === 2 && !level2Unlocked) {
        alert("Complete Level 1 first!");
        return;
    }

    currentLevel = level;

    gameRunning = true;
    gamePaused = false;
    gameOver = false;

    health = 100;
    energy = 0;
    score = 0;

    timer = level === 1 ? 120 : 90;

    damageCooldown = 0;

    player.x = 50;
    player.y = 345;
    player.velocityY = 0;
    player.onGround = false;
    player.color = pigments[currentPigment].color;

    particles = [];

    resetEmbers();
    resetHazards();
    resetDoor();
    resetUnstableTiles();
    resetPredators();
    resetDualTargets();

    lastTime = 0;

    if (levelName) {
        levelName.textContent = "LEVEL " + level;
    }

    showPanel(gameScreen);

    if (animationFrame) {
        cancelAnimationFrame(animationFrame);
    }

    animationFrame =
        requestAnimationFrame(gameLoop);

    updateHUD();
}

// ============================================
// RESTART
// ============================================

function restartGame() {
    startLevel(currentLevel);
}

// ============================================
// PAUSE
// ============================================

function togglePause() {

    if (!gameRunning || gameOver) return;

    gamePaused = !gamePaused;

    const pauseBtn = document.getElementById("pauseBtn");

    if (pauseBtn) {
        pauseBtn.textContent =
            gamePaused ? "RESUME" : "PAUSE";
    }
}

// ============================================
// PANEL MANAGEMENT
// ============================================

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
        panel.style.display = "block";
    }
}

function showMainMenu() {

    gameRunning = false;
    gamePaused = false;

    if (animationFrame) {
        cancelAnimationFrame(animationFrame);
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

// ============================================
// LEVEL BUTTONS
// ============================================

function updateLevelButtons() {

    const level1Btn = document.getElementById("level1Btn");
    const level2Btn = document.getElementById("level2Btn");

    if (level1Btn) {
        level1Btn.disabled = false;
        level1Btn.textContent = "LEVEL 1 - PLAY";
    }

    if (level2Btn) {

        level2Btn.disabled = !level2Unlocked;

        level2Btn.textContent = level2Unlocked
            ? "LEVEL 2 - PLAY"
            : "LEVEL 2 - LOCKED";
    }
}

// ============================================
// BUTTON EVENTS
// ============================================

document.getElementById("startBtn")
    ?.addEventListener("click", () => {
        showPanel(introPanel);
    });

document.getElementById("levelBtn")
    ?.addEventListener("click", openLevelPanel);

document.getElementById("instructionsBtn")
    ?.addEventListener("click", openInstructions);

document.getElementById("levelBackBtn")
    ?.addEventListener("click", showMainMenu);

document.getElementById("instructionsBackBtn")
    ?.addEventListener("click", showMainMenu);

document.getElementById("introBackBtn")
    ?.addEventListener("click", showMainMenu);

document.getElementById("level1Btn")
    ?.addEventListener("click", () => startLevel(1));

document.getElementById("level2Btn")
    ?.addEventListener("click", () => {

        if (level2Unlocked) {
            startLevel(2);
        } else {
            alert("Complete Level 1 to unlock Level 2!");
        }
    });

document.getElementById("playLevel1Btn")
    ?.addEventListener("click", () => startLevel(1));

document.getElementById("pauseBtn")
    ?.addEventListener("click", togglePause);

document.getElementById("restartBtn")
    ?.addEventListener("click", restartGame);

document.getElementById("exitBtn")
    ?.addEventListener("click", showMainMenu);

// ============================================
// INITIALIZATION
// ============================================

updateLevelButtons();

changePigment(0);

showMainMenu();

console.log(
    "Chameleon Thermopile - Phase 18 loaded successfully!"
);
