
"use strict";

// ==========================================
// CHAMELEON THERMOPILE - G1617
// PHASE 20 - COMPLETE GAME
// ==========================================

// CANVAS
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// HTML ELEMENTS
const $ = id => document.getElementById(id);

const healthText = $("health");
const energyText = $("energy");
const scoreText = $("score");
const timerText = $("timer");
const pigmentText = $("pigment");
const targetProgress = $("targetProgress");
const healthBar = $("healthBar");
const energyBar = $("energyBar");

// GAME STATE
let currentLevel = 1;
let gameRunning = false;
let gamePaused = false;
let gameOver = false;
let levelCompleted = false;

let health = 100;
let energy = 0;
let score = 0;
let timer = 120;

let level2Unlocked =
    localStorage.getItem("chameleonLevel2Unlocked") === "true";

let lastTime = 0;
let animationFrame = null;
let damageCooldown = 0;

let statusMessage = "";
let statusTimer = 0;

let particles = [];

// SOUND
let soundEnabled = true;
let audioContext = null;

function playSound(frequency = 400) {
    if (!soundEnabled) return;

    try {
        const AudioClass =
            window.AudioContext || window.webkitAudioContext;

        if (!AudioClass) return;

        if (!audioContext) audioContext = new AudioClass();

        if (audioContext.state === "suspended") {
            audioContext.resume();
        }

        const oscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();

        oscillator.frequency.value = frequency;
        gain.gain.setValueAtTime(0.08, audioContext.currentTime);
        gain.gain.exponentialRampToValueAtTime(
            0.001,
            audioContext.currentTime + 0.2
        );

        oscillator.connect(gain);
        gain.connect(audioContext.destination);

        oscillator.start();
        oscillator.stop(audioContext.currentTime + 0.2);
    } catch (error) {
        console.warn("Audio unavailable:", error);
    }
}

// PIGMENTS
const pigments = [
    { name: "GREEN", color: "#65d64b" },
    { name: "RED", color: "#ed5353" },
    { name: "BLUE", color: "#4c9be8" },
    { name: "YELLOW", color: "#f5d44b" }
];

let currentPigment = 0;

// PLAYER
const player = {
    x: 50,
    y: 345,
    width: 42,
    height: 38,
    speed: 240,
    velocityY: 0,
    gravity: 1000,
    jumpPower: -460,
    onGround: false,
    facing: 1
};

// INPUT
const keys = {};

document.addEventListener("keydown", event => {
    const key = event.key.toLowerCase();

    if ([
        "arrowleft", "arrowright", "arrowup", " "
    ].includes(key)) {
        event.preventDefault();
    }

    if (event.repeat) return;

    keys[key] = true;

    if (key >= "1" && key <= "4") {
        changePigment(Number(key) - 1);
    }

    if (key === "q") {
        changePigment((currentPigment + 1) % 4);
    }

    if (key === "e") interact();

    if (key === "p" || key === "escape") {
        togglePause();
    }
});

document.addEventListener("keyup", event => {
    keys[event.key.toLowerCase()] = false;
});

window.addEventListener("blur", () => {
    Object.keys(keys).forEach(key => keys[key] = false);
});

// LEVEL DATA
const platforms = {
    1: [
        { x: 100, y: 330, w: 130, h: 18 },
        { x: 310, y: 285, w: 140, h: 18 },
        { x: 530, y: 325, w: 120, h: 18 },
        { x: 710, y: 275, w: 120, h: 18 }
    ],
    2: [
        { x: 170, y: 245, w: 120, h: 18 },
        { x: 360, y: 245, w: 120, h: 18 },
        { x: 550, y: 245, w: 120, h: 18 },
        { x: 700, y: 310, w: 140, h: 18 }
    ]
};

let embers = [];
let hazards = [];
let unstableTiles = [];
let predators = [];
let targets = [];

let door = {};

const inputTiles = [
    { x: 80, y: 390, width: 120 },
    { x: 250, y: 390, width: 110 },
    { x: 420, y: 390, width: 110 },
    { x: 590, y: 390, width: 100 },
    { x: 720, y: 390, width: 120 }
];

// RESET LEVEL
function resetLevelData() {
    const emberPositions = currentLevel === 1
        ? [[180, 350], [360, 250], [575, 285], [770, 235]]
        : [[130, 300], [230, 210], [420, 210], [750, 280]];

    embers = emberPositions.map(([x, y]) => ({
        x, y, collected: false, phase: Math.random() * 6
    }));

    hazards = (currentLevel === 1
        ? [255, 465, 675]
        : [210, 385, 560, 665]
    ).map(x => ({
        x, y: 385, width: 35, height: 20
    }));

    unstableTiles = currentLevel === 2
        ? inputTiles.map(tile => ({
            ...tile,
            triggered: false,
            collapsed: false,
            timer: 0,
            height: 18
        }))
        : [];

    predators = currentLevel === 2
        ? [
            { x: 310, y: 350, cooldown: 0 },
            { x: 610, y: 350, cooldown: 0 },
            { x: 760, y: 270, cooldown: 0 }
        ]
        : [];

    targets = currentLevel === 2
        ? [
            { x: 300, y: 190, pigment: 2, name: "BLUE", active: false },
            { x: 610, y: 190, pigment: 3, name: "YELLOW", active: false }
        ]
        : [];

    door = {
        x: 820,
        y: 320,
        width: 55,
        height: 90,
        active: false,
        opened: false,
        progress: 0
    };
}

// CHANGE PIGMENT
function changePigment(index) {
    currentPigment = index;
    updateHUD();
}

// COLLISION
function overlap(a, b) {
    return (
        a.x < b.x + b.width &&
        a.x + a.width > b.x &&
        a.y < b.y + b.height &&
        a.y + a.height > b.y
    );
}

// PARTICLES
function createParticles(x, y, color, amount = 10) {
    for (let i = 0; i < amount; i++) {
        particles.push({
            x, y,
            vx: (Math.random() - 0.5) * 180,
            vy: (Math.random() - 0.5) * 180,
            life: 0.7,
            color
        });
    }
}

function updateParticles(dt) {
    particles.forEach(p => {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;
    });

    particles = particles.filter(p => p.life > 0);
}

function drawParticles() {
    particles.forEach(p => {
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x, p.y, 5, 5);
    });
    ctx.globalAlpha = 1;
}

// STATUS
function showStatus(message) {
    statusMessage = message;
    statusTimer = 2.2;
}

// PLAYER MOVEMENT
function updatePlayer(dt) {
    let movement = 0;

    if (keys.a || keys.arrowleft) movement = -1;
    if (keys.d || keys.arrowright) movement = 1;

    player.x += movement * player.speed * dt;

    if (movement) player.facing = movement;

    if (
        (keys[" "] || keys.w || keys.arrowup) &&
        player.onGround
    ) {
        player.velocityY = player.jumpPower;
        player.onGround = false;
        playSound(350);
    }

    const previousBottom = player.y + player.height;

    player.velocityY += player.gravity * dt;
    player.y += player.velocityY * dt;

    player.onGround = false;

    // Normal floor
    if (player.y + player.height >= 410) {
        player.y = 410 - player.height;
        player.velocityY = 0;
        player.onGround = true;
    }

    // Platforms
    platforms[currentLevel].forEach(platform => {
        const horizontal =
            player.x + player.width > platform.x &&
            player.x < platform.x + platform.w;

        const bottom = player.y + player.height;

        if (
            horizontal &&
            player.velocityY >= 0 &&
            previousBottom <= platform.y + 5 &&
            bottom >= platform.y
        ) {
            player.y = platform.y - player.height;
            player.velocityY = 0;
            player.onGround = true;
        }
    });

    // Unstable tiles
    unstableTiles.forEach(tile => {
        if (tile.collapsed) return;

        const horizontal =
            player.x + player.width > tile.x &&
            player.x < tile.x + tile.width;

        const bottom = player.y + player.height;

        if (
            horizontal &&
            player.velocityY >= 0 &&
            previousBottom <= tile.y + 5 &&
            bottom >= tile.y
        ) {
            player.y = tile.y - player.height;
            player.velocityY = 0;
            player.onGround = true;
        }
    });

    player.x = Math.max(
        0,
        Math.min(canvas.width - player.width, player.x)
    );

    if (player.y > canvas.height) {
        endGame("You fell into the jungle!");
    }
}

// EMBERS
function updateEmbers(dt) {
    embers.forEach(ember => {
        if (ember.collected) return;

        const distance = Math.hypot(
            player.x + player.width / 2 - ember.x,
            player.y + player.height / 2 - ember.y
        );

        if (distance < 32) {
            ember.collected = true;
            energy = Math.min(100, energy + 25);
            score += 100;
            playSound(750);
            createParticles(ember.x, ember.y, "#ffcf45");
        }

        ember.phase += dt;
    });
}

// HAZARDS
function updateHazards(dt) {
    damageCooldown = Math.max(0, damageCooldown - dt);

    if (damageCooldown > 0) return;

    hazards.forEach(hazard => {
        if (overlap(player, hazard)) {
            damagePlayer(20);
        }
    });
}

function damagePlayer(amount) {
    if (damageCooldown > 0 || gameOver) return;

    health = Math.max(0, health - amount);
    damageCooldown = 1;
    playSound(120);
    createParticles(player.x, player.y, "#ff4444");

    if (health <= 0) {
        endGame("Your chameleon lost all health!");
    }
}

// UNSTABLE FLOOR
function updateUnstableTiles(dt) {
    unstableTiles.forEach(tile => {
        if (tile.collapsed) return;

        const standing =
            player.x + player.width > tile.x &&
            player.x < tile.x + tile.width &&
            Math.abs(player.y + player.height - tile.y) < 4 &&
            player.velocityY === 0;

        if (standing) tile.triggered = true;

        if (tile.triggered) {
            tile.timer += dt;

            if (tile.timer >= 2) {
                tile.collapsed = true;
                createParticles(
                    tile.x + tile.width / 2,
                    tile.y,
                    "#ad8753",
                    15
                );
            }
        }
    });
}

// PREDATORS
function updatePredators(dt) {
    predators.forEach(predator => {
        predator.cooldown = Math.max(0, predator.cooldown - dt);

        const distance = Math.hypot(
            player.x + player.width / 2 - predator.x,
            player.y + player.height / 2 - predator.y
        );

        if (distance < 48 && predator.cooldown <= 0) {
            damagePlayer(15);
            predator.cooldown = 1.5;
        }
    });
}

// TARGETS
function updateTargets() {
    if (currentLevel !== 2) return;

    targets.forEach(target => {
        if (target.active) return;

        const distance = Math.hypot(
            player.x + player.width / 2 - target.x,
            player.y + player.height / 2 - target.y
        );

        if (distance < 80) {
            showStatus(
                "Press E with " + target.name + " pigment"
            );
        }
    });
}

function activateTarget() {
    const target = targets.find(t => {
        const distance = Math.hypot(
            player.x + player.width / 2 - t.x,
            player.y + player.height / 2 - t.y
        );

        return !t.active && distance < 85;
    });

    if (!target) return false;

    if (currentPigment !== target.pigment) {
        showStatus("Use " + target.name + " pigment!");
        return true;
    }

    target.active = true;
    score += 250;
    energy = Math.min(100, energy + 10);
    playSound(800);
    createParticles(
        target.x,
        target.y,
        pigments[target.pigment].color,
        20
    );

    showStatus(target.name + " target activated!");
    return true;
}

// INTERACTION
function interact() {
    if (!gameRunning || gamePaused || gameOver || levelCompleted) {
        return;
    }

    if (currentLevel === 2) {
        const nearby = targets.some(t =>
            !t.active &&
            Math.hypot(
                player.x + player.width / 2 - t.x,
                player.y + player.height / 2 - t.y
            ) < 85
        );

        if (nearby) {
            activateTarget();
            return;
        }

        if (!targets.every(t => t.active)) {
            showStatus("Activate both targets first!");
            return;
        }
    }

    const distance = Math.hypot(
        player.x + player.width / 2 - (door.x + door.width / 2),
        player.y + player.height / 2 - (door.y + door.height / 2)
    );

    if (distance > 110) {
        showStatus("Move closer to the door!");
        return;
    }

    if (energy < 100) {
        showStatus("Collect all four embers first!");
        return;
    }

    if (!door.active) {
        door.active = true;
        playSound(500);
        showStatus("Auxiliary door powered!");
    }
}

// DOOR
function updateDoor(dt) {
    if (!door.active || door.opened) return;

    door.progress += dt;

    if (door.progress >= 1.4) {
        door.opened = true;
        showStatus("Door open! Enter the exit!");
    }

    if (door.opened && overlap(player, door)) {
        completeLevel();
    }
}

// GAME COMPLETION
function completeLevel() {
    if (levelCompleted) return;

    levelCompleted = true;
    gameRunning = false;
    playSound(900);

    if (currentLevel === 1) {
        level2Unlocked = true;

        localStorage.setItem(
            "chameleonLevel2Unlocked",
            "true"
        );

        showEndScreen(
            "LEVEL 1 COMPLETED!",
            "Level 2 has been unlocked!"
        );
    } else {
        showEndScreen(
            "GAME COMPLETED!",
            "You mastered the Chameleon Thermopile!"
        );
    }
}

function endGame(message) {
    if (gameOver) return;

    gameOver = true;
    gameRunning = false;
    playSound(120);
    showEndScreen("GAME OVER", message);
}

function showEndScreen(title, message) {
    drawGame();

    ctx.fillStyle = "rgba(0,0,0,0.85)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.textAlign = "center";

    ctx.fillStyle = "#f5d44b";
    ctx.font = "bold 38px Arial";
    ctx.fillText(title, 450, 205);

    ctx.fillStyle = "white";
    ctx.font = "20px Arial";
    ctx.fillText(message, 450, 250);

    ctx.font = "17px Arial";
    ctx.fillText("Score: " + score, 450, 290);

    ctx.fillText(
        currentLevel === 1
            ? "Use LEVEL SELECT to play the next level."
            : "Congratulations!",
        450,
        330
    );

    ctx.textAlign = "left";
}

// DRAW ENVIRONMENT
function drawEnvironment() {
    const gradient = ctx.createLinearGradient(0, 0, 0, 500);
    gradient.addColorStop(0, "#194b3b");
    gradient.addColorStop(1, "#10271d");

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 900, 500);

    // Jungle foliage
    for (let i = 0; i < 14; i++) {
        ctx.fillStyle = "#23543a";
        ctx.beginPath();
        ctx.ellipse(i * 75 + 25, 110, 50, 85, 0, 0, Math.PI * 2);
        ctx.fill();
    }

    // Floor
    ctx.fillStyle = "#385c32";
    ctx.fillRect(0, 410, 900, 90);

    ctx.fillStyle = "#6c963f";
    ctx.fillRect(0, 410, 900, 8);

    // Platforms
    platforms[currentLevel].forEach(p => {
        ctx.fillStyle = "#805535";
        ctx.fillRect(p.x, p.y, p.w, p.h);

        ctx.fillStyle = "#64a34a";
        ctx.fillRect(p.x, p.y, p.w, 6);
    });

    if (currentLevel === 2) {
        ctx.fillStyle = "#14261c";
        ctx.fillRect(0, 418, 900, 82);
    }
}

// DRAW PLAYER
function drawPlayer() {
    ctx.save();

    ctx.fillStyle = pigments[currentPigment].color;

    // Body
    ctx.beginPath();
    ctx.ellipse(
        player.x + 21,
        player.y + 23,
        20,
        14,
        0,
        0,
        Math.PI * 2
    );
    ctx.fill();

    // Head
    ctx.beginPath();
    ctx.arc(
        player.x + 36,
        player.y + 10,
        11,
        0,
        Math.PI * 2
    );
    ctx.fill();

    // Eye
    ctx.fillStyle = "white";
    ctx.beginPath();
    ctx.arc(player.x + 39, player.y + 7, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "black";
    ctx.beginPath();
    ctx.arc(player.x + 40, player.y + 7, 2, 0, Math.PI * 2);
    ctx.fill();

    // Tail
    ctx.strokeStyle = pigments[currentPigment].color;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(player.x + 5, player.y + 25);
    ctx.quadraticCurveTo(
        player.x - 15,
        player.y + 38,
        player.x + 2,
        player.y + 5
    );
    ctx.stroke();

    ctx.restore();
}

// DRAW EMBERS
function drawEmbers() {
    embers.forEach(e => {
        if (e.collected) return;

        const y = e.y + Math.sin(e.phase * 3) * 5;

        ctx.save();
        ctx.shadowColor = "#ffbd35";
        ctx.shadowBlur = 18;
        ctx.fillStyle = "#ffbd35";

        ctx.beginPath();
        ctx.arc(e.x, y, 10, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    });
}

// DRAW HAZARDS
function drawHazards() {
    hazards.forEach(h => {
        ctx.fillStyle = "#6b2737";
        ctx.fillRect(h.x, h.y, h.width, h.height);

        ctx.fillStyle = "#ff5555";

        for (let i = 0; i < 3; i++) {
            ctx.beginPath();
            ctx.moveTo(h.x + i * 12, h.y);
            ctx.lineTo(h.x + 6 + i * 12, h.y - 12);
            ctx.lineTo(h.x + 12 + i * 12, h.y);
            ctx.fill();
        }
    });
}

// DRAW UNSTABLE TILES
function drawUnstableTiles() {
    unstableTiles.forEach(tile => {
        if (tile.collapsed) return;

        const remaining = Math.max(0, 2 - tile.timer);

        ctx.fillStyle =
            tile.triggered && remaining < 0.8
                ? "#b94d38"
                : "#8a7547";

        ctx.fillRect(
            tile.x,
            tile.y,
            tile.width,
            tile.height
        );

        ctx.fillStyle = "#4f813e";
        ctx.fillRect(tile.x, tile.y - 5, tile.width, 5);

        if (tile.triggered) {
            ctx.fillStyle = "white";
            ctx.font = "12px Arial";
            ctx.fillText(
                remaining.toFixed(1),
                tile.x + tile.width / 2 - 8,
                tile.y - 10
            );
        }
    });
}

// DRAW PREDATORS
function drawPredators() {
    predators.forEach(p => {
        const distance = Math.hypot(
            player.x + player.width / 2 - p.x,
            player.y + player.height / 2 - p.y
        );

        if (distance < 150) {
            ctx.fillStyle = "#35533b";
            ctx.beginPath();
            ctx.ellipse(p.x, p.y, 28, 17, 0, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.fillStyle = "#ff3030";

        ctx.beginPath();
        ctx.arc(p.x - 8, p.y - 5, 4, 0, Math.PI * 2);
        ctx.arc(p.x + 8, p.y - 5, 4, 0, Math.PI * 2);
        ctx.fill();
    });
}

// DRAW TARGETS
function drawTargets() {
    targets.forEach(t => {
        ctx.save();

        ctx.shadowColor = pigments[t.pigment].color;
        ctx.shadowBlur = 18;

        ctx.fillStyle = t.active
            ? "#ffffff"
            : pigments[t.pigment].color;

        ctx.beginPath();
        ctx.arc(t.x, t.y, 17, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();

        ctx.textAlign = "center";
        ctx.fillStyle = "white";
        ctx.font = "bold 12px Arial";
        ctx.fillText(
            t.active ? "ACTIVE" : t.name,
            t.x,
            t.y - 28
        );
    });

    ctx.textAlign = "left";
}

// DRAW DOOR
function drawDoor() {
    ctx.fillStyle = door.opened ? "#44d77c" : "#70442b";
    ctx.fillRect(door.x, door.y, door.width, door.height);

    ctx.strokeStyle = "#e5c18b";
    ctx.lineWidth = 4;
    ctx.strokeRect(door.x, door.y, door.width, door.height);

    ctx.fillStyle = "#f5d44b";
    ctx.beginPath();
    ctx.arc(door.x + 45, door.y + 45, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "white";
    ctx.font = "12px Arial";
    ctx.fillText(
        door.opened ? "EXIT" : "LOCKED",
        door.x - 2,
        door.y - 10
    );
}

// DRAW STATUS
function drawStatus() {
    if (statusTimer <= 0) return;

    ctx.fillStyle = "rgba(0,0,0,0.75)";
    ctx.fillRect(230, 20, 440, 42);

    ctx.fillStyle = "white";
    ctx.font = "bold 17px Arial";
    ctx.textAlign = "center";
    ctx.fillText(statusMessage, 450, 47);
    ctx.textAlign = "left";
}

// DRAW GAME
function drawGame() {
    drawEnvironment();
    drawUnstableTiles();
    drawEmbers();
    drawHazards();
    drawPredators();
    drawTargets();
    drawDoor();
    drawPlayer();
    drawParticles();
    drawStatus();

    if (gamePaused) {
        ctx.fillStyle = "rgba(0,0,0,0.7)";
        ctx.fillRect(0, 0, 900, 500);

        ctx.fillStyle = "white";
        ctx.textAlign = "center";
        ctx.font = "bold 40px Arial";
        ctx.fillText("GAME PAUSED", 450, 250);
        ctx.textAlign = "left";
    }
}

// HUD
function updateHUD() {
    healthText.textContent = health + "%";
    energyText.textContent = energy + "%";
    scoreText.textContent = score;
    timerText.textContent = Math.ceil(timer) + "s";
    pigmentText.textContent = pigments[currentPigment].name;

    healthBar.style.width = health + "%";
    energyBar.style.width = energy + "%";

    healthBar.style.background =
        health <= 30 ? "#ff3030" : "#45d66b";

    $("levelName").textContent = "LEVEL " + currentLevel;

    targetProgress.textContent =
        currentLevel === 2
            ? targets.filter(t => t.active).length + "/2"
            : "N/A";
}

// GAME LOOP
function gameLoop(timestamp) {
    if (!gameRunning) return;

    const dt = Math.min((timestamp - lastTime) / 1000, 0.05);
    lastTime = timestamp;

    if (!gamePaused && !gameOver && !levelCompleted) {
        timer -= dt;

        statusTimer = Math.max(0, statusTimer - dt);

        if (timer <= 0) {
            timer = 0;
            updateHUD();
            endGame("Time is over!");
            return;
        }

        updatePlayer(dt);

        if (gameOver) return;

        updateEmbers(dt);
        updateHazards(dt);

        if (gameOver) return;

        updateUnstableTiles(dt);
        updatePredators(dt);

        if (gameOver) return;

        updateTargets();
        updateDoor(dt);
        updateParticles(dt);
        updateHUD();
    }

    drawGame();

    if (gameRunning) {
        animationFrame = requestAnimationFrame(gameLoop);
    }
}

// START LEVEL
function startLevel(level) {
    if (level === 2 && !level2Unlocked) {
        alert("Complete Level 1 first!");
        return;
    }

    if (animationFrame !== null) {
        cancelAnimationFrame(animationFrame);
    }

    currentLevel = level;

    health = 100;
    energy = 0;
    score = 0;
    timer = level === 1 ? 120 : 90;

    currentPigment = 0;
    damageCooldown = 0;

    gamePaused = false;
    gameOver = false;
    levelCompleted = false;

    player.x = 50;
    player.y = 345;
    player.velocityY = 0;
    player.onGround = false;

    particles = [];
    statusMessage = "";
    statusTimer = 0;

    Object.keys(keys).forEach(key => keys[key] = false);

    resetLevelData();
    updateHUD();

    showPanel("gameScreen");

    gameRunning = true;
    lastTime = performance.now();

    animationFrame = requestAnimationFrame(gameLoop);
}

// RESTART
function restartGame() {
    if (!gameRunning && !gameOver && !levelCompleted) return;
    startLevel(currentLevel);
}

// PAUSE
function togglePause() {
    if (!gameRunning || gameOver || levelCompleted) return;

    gamePaused = !gamePaused;

    $("pauseBtn").textContent =
        gamePaused ? "RESUME" : "PAUSE";
}

// PANEL MANAGEMENT
function showPanel(id) {
    [
        "mainMenu",
        "introPanel",
        "levelPanel",
        "instructionsPanel",
        "gameScreen"
    ].forEach(panelId => {
        $(panelId).classList.add("hidden");
    });

    $(id).classList.remove("hidden");
}

function showMainMenu() {
    gameRunning = false;
    gamePaused = false;
    gameOver = false;
    levelCompleted = false;

    if (animationFrame !== null) {
        cancelAnimationFrame(animationFrame);
        animationFrame = null;
    }

    showPanel("mainMenu");
}

function openLevelPanel() {
    $("level2Btn").disabled = !level2Unlocked;

    $("level2Btn").textContent =
        level2Unlocked
            ? "LEVEL 2 - PLAY"
            : "LEVEL 2 - LOCKED";

    showPanel("levelPanel");
}

// BUTTON EVENTS
$("startBtn").addEventListener("click", () => {
    showPanel("introPanel");
});

$("playLevel1Btn").addEventListener("click", () => {
    startLevel(1);
});

$("levelBtn").addEventListener("click", openLevelPanel);

$("instructionsBtn").addEventListener("click", () => {
    showPanel("instructionsPanel");
});

$("levelBackBtn").addEventListener("click", showMainMenu);
$("instructionsBackBtn").addEventListener("click", showMainMenu);
$("introBackBtn").addEventListener("click", showMainMenu);

$("level1Btn").addEventListener("click", () => {
    startLevel(1);
});

$("level2Btn").addEventListener("click", () => {
    startLevel(2);
});

$("pauseBtn").addEventListener("click", togglePause);
$("restartBtn").addEventListener("click", restartGame);
$("exitBtn").addEventListener("click", showMainMenu);

$("soundBtn").addEventListener("click", () => {
    soundEnabled = !soundEnabled;

    $("soundBtn").textContent =
        soundEnabled ? "SOUND ON" : "SOUND OFF";

    if (soundEnabled) playSound(650);
});

// INITIALIZE
updateHUD();
showPanel("mainMenu");

console.log("Chameleon Thermopile loaded successfully!");
