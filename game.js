
/* =====================================================
   CHAMELEON THERMOPILE
   G1617 - PHASE 19 COMPLETE GAME
   HTML5 CANVAS + JAVASCRIPT
===================================================== */

// ================= CANVAS =================

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

canvas.width = 900;
canvas.height = 500;

// ================= HTML ELEMENTS =================

const healthText = document.getElementById("health");
const energyText = document.getElementById("energy");
const pigmentText = document.getElementById("pigment");
const timerText = document.getElementById("timer");
const levelName = document.getElementById("levelName");

const healthBar = document.getElementById("healthBar");
const energyBar = document.getElementById("energyBar");
const scoreText = document.getElementById("score");
const targetProgress = document.getElementById("targetProgress");

const soundBtn = document.getElementById("soundBtn");

// ================= GAME STATE =================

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

let lastTime = 0;
let animationFrame = null;

let damageCooldown = 0;
let gameOverReason = "";

let particles = [];

// ================= SOUND SYSTEM =================

let soundEnabled = true;
let audioContext = null;

function getAudioContext() {

    if (!audioContext) {

        const AudioContextClass =
            window.AudioContext ||
            window.webkitAudioContext;

        if (!AudioContextClass) return null;

        audioContext = new AudioContextClass();
    }

    if (audioContext.state === "suspended") {
        audioContext.resume();
    }

    return audioContext;
}

function playSound(
    frequency,
    duration,
    type = "sine",
    volume = 0.08
) {

    if (!soundEnabled) return;

    const audio = getAudioContext();

    if (!audio) return;

    const oscillator = audio.createOscillator();
    const gain = audio.createGain();

    oscillator.type = type;

    oscillator.frequency.setValueAtTime(
        frequency,
        audio.currentTime
    );

    gain.gain.setValueAtTime(
        volume,
        audio.currentTime
    );

    gain.gain.exponentialRampToValueAtTime(
        0.001,
        audio.currentTime + duration
    );

    oscillator.connect(gain);
    gain.connect(audio.destination);

    oscillator.start();
    oscillator.stop(audio.currentTime + duration);
}

function playGameSound(name) {

    if (!soundEnabled) return;

    switch (name) {

        case "jump":
            playSound(350, 0.15);
            break;

        case "collect":
            playSound(750, 0.2);
            setTimeout(() => playSound(950, 0.15), 100);
            break;

        case "target":
            playSound(500, 0.2, "triangle");
            setTimeout(() => playSound(800, 0.2, "triangle"), 150);
            break;

        case "damage":
            playSound(120, 0.3, "sawtooth");
            break;

        case "door":
            playSound(400, 0.5, "triangle");
            break;

        case "win":
            playSound(600, 0.2);
            setTimeout(() => playSound(800, 0.2), 200);
            setTimeout(() => playSound(1000, 0.3), 400);
            break;

        case "gameover":
            playSound(180, 0.5, "sawtooth");
            break;
    }
}

// ================= PLAYER =================

const player = {

    x: 50,
    y: 345,

    width: 55,
    height: 45,

    speed: 220,

    color: "#65d64b",

    facing: 1,

    velocityY: 0,

    gravity: 900,

    jumpPower: -420,

    onGround: false,

    animationTime: 0
};

// ================= PIGMENTS =================

const pigments = [

    { name: "GREEN", color: "#65d64b" },
    { name: "RED", color: "#ed5353" },
    { name: "BLUE", color: "#4c9be8" },
    { name: "YELLOW", color: "#f5d44b" }

];

let currentPigment = 0;

// ================= INPUT =================

const keys = {};

document.addEventListener("keydown", event => {

    keys[event.key.toLowerCase()] = true;

    if (
        [" ", "arrowup", "arrowleft", "arrowright"].includes(
            event.key.toLowerCase()
        )
    ) {
        event.preventDefault();
    }

    if (event.repeat) return;

    if (event.key === "1") changePigment(0);
    if (event.key === "2") changePigment(1);
    if (event.key === "3") changePigment(2);
    if (event.key === "4") changePigment(3);

    if (event.key.toLowerCase() === "q") {
        changePigment((currentPigment + 1) % 4);
    }

    if (
        event.key.toLowerCase() === "p" ||
        event.key === "Escape"
    ) {
        togglePause();
    }

    if (event.key.toLowerCase() === "e") {
        interact();
    }
});

document.addEventListener("keyup", event => {
    keys[event.key.toLowerCase()] = false;
});

function changePigment(index) {

    currentPigment = index;
    player.color = pigments[index].color;

    updateHUD();
}

// ================= LEVEL PLATFORMS =================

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

// ================= EMBERS =================

let embers = [];

function resetEmbers() {

    const positions = currentLevel === 1

        ? [
            [180, 350],
            [360, 250],
            [575, 285],
            [770, 240]
        ]

        : [
            [130, 300],
            [230, 210],
            [420, 210],
            [750, 285]
        ];

    embers = positions.map(position => ({

        x: position[0],
        y: position[1],

        radius: 11,

        collected: false,

        animation: Math.random() * 5

    }));
}

function updateEmbers(deltaTime) {

    embers.forEach(ember => {

        if (ember.collected) return;

        const distance = Math.hypot(
            player.x + player.width / 2 - ember.x,
            player.y + player.height / 2 - ember.y
        );

        if (distance < 35) {

            ember.collected = true;

            energy = Math.min(100, energy + 25);

            score += 100;

            playGameSound("collect");

            createParticles(
                ember.x,
                ember.y,
                "#ffcc45",
                12
            );
        }

        ember.animation += deltaTime;
    });
}

function drawEmbers() {

    embers.forEach(ember => {

        if (ember.collected) return;

        const floatY =
            Math.sin(ember.animation * 3) * 5;

        ctx.save();

        ctx.shadowColor = "#ffc83d";
        ctx.shadowBlur = 20;

        ctx.fillStyle = "#ffbd35";

        ctx.beginPath();

        ctx.arc(
            ember.x,
            ember.y + floatY,
            ember.radius,
            0,
            Math.PI * 2
        );

        ctx.fill();

        ctx.restore();
    });
}

// ================= HAZARDS =================

let hazards = [];

function resetHazards() {

    hazards = currentLevel === 1

        ? [
            { x: 255, y: 365, width: 35, height: 25 },
            { x: 465, y: 365, width: 35, height: 25 },
            { x: 675, y: 365, width: 35, height: 25 }
        ]

        : [
            { x: 210, y: 365, width: 35, height: 25 },
            { x: 385, y: 365, width: 35, height: 25 },
            { x: 560, y: 365, width: 35, height: 25 },
            { x: 665, y: 365, width: 35, height: 25 }
        ];
}

function updateHazards(deltaTime) {

    if (damageCooldown > 0) {
        damageCooldown -= deltaTime;
    }

    hazards.forEach(hazard => {

        if (damageCooldown > 0) return;

        if (rectCollision(player, hazard)) {

            health -= 20;

            damageCooldown = 1;

            playGameSound("damage");

            createParticles(
                player.x,
                player.y,
                "#ff5555",
                8
            );

            if (health <= 0) {
                triggerGameOver("Your chameleon lost all health!");
            }
        }
    });
}

function drawHazards() {

    hazards.forEach(hazard => {

        ctx.fillStyle = "#6b2737";

        ctx.fillRect(
            hazard.x,
            hazard.y,
            hazard.width,
            hazard.height
        );

        ctx.fillStyle = "#ff5555";

        for (let i = 0; i < 3; i++) {

            ctx.beginPath();

            ctx.moveTo(
                hazard.x + i * 12,
                hazard.y
            );

            ctx.lineTo(
                hazard.x + 6 + i * 12,
                hazard.y - 12
            );

            ctx.lineTo(
                hazard.x + 12 + i * 12,
                hazard.y
            );

            ctx.fill();
        }
    });
}

// ================= UNSTABLE FLOOR TILES =================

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

        { x: 80, y: 390, width: 120, height: 18 },
        { x: 250, y: 390, width: 110, height: 18 },
        { x: 420, y: 390, width: 110, height: 18 },
        { x: 590, y: 390, width: 100, height: 18 },
        { x: 720, y: 390, width: 120, height: 18 }

    ].map(tile => ({

        ...tile,

        timer: 0,

        triggered: false,

        collapsed: false

    }));
}

function updateUnstableTiles(deltaTime) {

    unstableTiles.forEach(tile => {

        if (tile.collapsed) return;

        const standingOnTile =

            player.x + player.width > tile.x &&
            player.x < tile.x + tile.width &&
            player.y + player.height >= tile.y &&
            player.y + player.height <= tile.y + 12 &&
            player.velocityY >= 0;

        if (standingOnTile && !tile.triggered) {

            tile.triggered = true;
        }

        if (tile.triggered) {

            tile.timer += deltaTime;

            if (
                tile.timer >=
                unstableTileSettings.crumbleTime
            ) {

                tile.collapsed = true;

                createParticles(
                    tile.x + tile.width / 2,
                    tile.y,
                    "#a58b58",
                    15
                );
            }
        }
    });
}

function drawUnstableTiles() {

    unstableTiles.forEach(tile => {

        if (tile.collapsed) return;

        const remaining =
            unstableTileSettings.crumbleTime - tile.timer;

        ctx.fillStyle =
            tile.triggered && remaining <= 0.8
                ? "#b94d38"
                : "#8a7547";

        ctx.fillRect(
            tile.x,
            tile.y,
            tile.width,
            tile.height
        );

        ctx.fillStyle = "#4f813e";

        ctx.fillRect(
            tile.x,
            tile.y - 5,
            tile.width,
            5
        );

        if (tile.triggered) {

            ctx.strokeStyle = "#402d23";
            ctx.lineWidth = 2;

            ctx.beginPath();

            ctx.moveTo(tile.x + 20, tile.y);
            ctx.lineTo(tile.x + 35, tile.y + 10);

            ctx.lineTo(tile.x + 55, tile.y);

            ctx.stroke();

            ctx.fillStyle = "#ffffff";
            ctx.font = "12px Arial";

            ctx.fillText(
                Math.max(0, remaining).toFixed(1),
                tile.x + tile.width / 2 - 8,
                tile.y - 10
            );
        }
    });
}

// ================= CAMOUFLAGE PREDATORS =================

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

        { x: 310, y: 345 },
        { x: 610, y: 345 },
        { x: 760, y: 275 }

    ].map(predator => ({

        ...predator,

        cooldown: 0

    }));
}

function updatePredators(deltaTime) {

    predators.forEach(predator => {

        if (predator.cooldown > 0) {

            predator.cooldown -= deltaTime;
        }

        const distance = Math.hypot(

            player.x + player.width / 2 - predator.x,

            player.y + player.height / 2 - predator.y

        );

        if (
            distance < predatorSettings.attackRange &&
            predator.cooldown <= 0
        ) {

            health -= predatorSettings.attackDamage;

            predator.cooldown =
                predatorSettings.attackCooldown;

            playGameSound("damage");

            if (health <= 0) {

                triggerGameOver(
                    "A jungle predator caught your chameleon!"
                );
            }
        }
    });
}

function drawPredators() {

    predators.forEach(predator => {

        const distance = Math.hypot(

            player.x + player.width / 2 - predator.x,

            player.y + player.height / 2 - predator.y

        );

        // Camouflage body

        if (distance < predatorSettings.detectionRange) {

            ctx.fillStyle = "#35533b";

            ctx.beginPath();

            ctx.ellipse(
                predator.x,
                predator.y,
                28,
                17,
                0,
                0,
                Math.PI * 2
            );

            ctx.fill();
        }

        // Predator eyes

        ctx.fillStyle = "#ff3030";

        ctx.beginPath();

        ctx.arc(
            predator.x - 8,
            predator.y - 5,
            4,
            0,
            Math.PI * 2
        );

        ctx.arc(
            predator.x + 8,
            predator.y - 5,
            4,
            0,
            Math.PI * 2
        );

        ctx.fill();
    });
}

// ================= DUAL TARGET SYSTEM =================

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
            requiredIndex: 2,
            name: "BLUE",
            activated: false
        },

        {
            x: 610,
            y: 190,
            requiredIndex: 3,
            name: "YELLOW",
            activated: false
        }

    ];
}

function getTargetDistance(target) {

    return Math.hypot(

        player.x + player.width / 2 - target.x,

        player.y + player.height / 2 - target.y

    );
}

function getActivatedTargetCount() {

    return dualTargets.filter(
        target => target.activated
    ).length;
}

function areAllDualTargetsActivated() {

    return (
        dualTargets.length === 2 &&
        dualTargets.every(target => target.activated)
    );
}

function activateDualTarget() {

    if (currentLevel !== 2) return false;

    const target = dualTargets.find(target => {

        return (
            !target.activated &&
            getTargetDistance(target) <= 85
        );

    });

    if (!target) return false;

    if (currentPigment !== target.requiredIndex) {

        showStatus(
            "Wrong pigment! Use " + target.name
        );

        return true;
    }

    target.activated = true;

    score += 250;

    energy = Math.min(100, energy + 10);

    playGameSound("target");

    createParticles(
        target.x,
        target.y,
        pigments[target.requiredIndex].color,
        20
    );

    showStatus(target.name + " TARGET ACTIVATED!");

    return true;
}

function drawDualTargets() {

    dualTargets.forEach(target => {

        const color =
            pigments[target.requiredIndex].color;

        ctx.save();

        ctx.shadowColor = color;
        ctx.shadowBlur = 20;

        ctx.fillStyle =
            target.activated ? "#ffffff" : color;

        ctx.beginPath();

        ctx.arc(
            target.x,
            target.y,
            18,
            0,
            Math.PI * 2
        );

        ctx.fill();

        ctx.restore();

        ctx.fillStyle = "#ffffff";

        ctx.font = "bold 12px Arial";

        ctx.textAlign = "center";

        ctx.fillText(
            target.activated
                ? "ACTIVE"
                : target.name,
            target.x,
            target.y - 30
        );

        ctx.textAlign = "left";
    });
}

// ================= AUXILIARY DOOR =================

let door = {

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

function getDoorDistance() {

    return Math.hypot(

        player.x + player.width / 2 -
        (door.x + door.width / 2),

        player.y + player.height / 2 -
        (door.y + door.height / 2)

    );
}

function activateDoor() {

    if (door.active) return;

    if (currentLevel === 2 && !areAllDualTargetsActivated()) {

        showStatus(
            "Activate both BLUE and YELLOW targets first!"
        );

        return;
    }

    if (energy < door.requiredEnergy) {

        showStatus("Collect more cooling embers!");

        return;
    }

    if (getDoorDistance() > door.interactionRange) {

        showStatus("Move closer to the door!");

        return;
    }

    door.active = true;

    playGameSound("door");

    showStatus("Auxiliary door powered!");
}

function updateDoor(deltaTime) {

    if (!door.active || door.opened) return;

    door.openingProgress += deltaTime;

    if (door.openingProgress >= 1.4) {

        door.opened = true;

        showStatus("DOOR OPEN! ENTER THE EXIT!");
    }

    if (
        door.opened &&
        rectCollision(player, door)
    ) {

        if (currentLevel === 1) {

            finishLevelOne();

        } else {

            finishLevelTwo();
        }
    }
}

function drawDoor() {

    ctx.fillStyle =
        door.opened ? "#44d77c" : "#70442b";

    ctx.fillRect(
        door.x,
        door.y,
        door.width,
        door.height
    );

    ctx.strokeStyle = "#e5c18b";
    ctx.lineWidth = 4;

    ctx.strokeRect(
        door.x,
        door.y,
        door.width,
        door.height
    );

    ctx.fillStyle = "#f5d44b";

    ctx.beginPath();

    ctx.arc(
        door.x + 50,
        door.y + 45,
        4,
        0,
        Math.PI * 2
    );

    ctx.fill();

    ctx.fillStyle = "#ffffff";

    ctx.font = "12px Arial";

    ctx.fillText(
        door.opened ? "EXIT" : "LOCKED",
        door.x - 2,
        door.y - 10
    );
}

// ================= PARTICLES =================

function createParticles(x, y, color, count) {

    for (let i = 0; i < count; i++) {

        particles.push({

            x,
            y,

            vx: (Math.random() - 0.5) * 180,

            vy: (Math.random() - 0.5) * 180,

            life: 0.6 + Math.random() * 0.5,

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

        ctx.globalAlpha = Math.max(
            0,
            particle.life
        );

        ctx.fillStyle = particle.color;

        ctx.fillRect(
            particle.x,
            particle.y,
            5,
            5
        );
    });

    ctx.globalAlpha = 1;
}

// ================= PLAYER MOVEMENT =================

function jump() {

    if (!player.onGround) return;

    player.velocityY = player.jumpPower;

    player.onGround = false;

    playGameSound("jump");
}

function updatePlayer(deltaTime) {

    let movement = 0;

    if (
        keys["a"] ||
        keys["arrowleft"]
    ) {
        movement = -1;
    }

    if (
        keys["d"] ||
        keys["arrowright"]
    ) {
        movement = 1;
    }

    player.x += movement * player.speed * deltaTime;

    if (movement !== 0) {

        player.facing = movement;
        player.animationTime += deltaTime;
    }

    if (
        keys[" "] ||
        keys["w"] ||
        keys["arrowup"]
    ) {
        jump();
    }

    player.velocityY +=
        player.gravity * deltaTime;

    const previousBottom =
        player.y + player.height;

    player.y +=
        player.velocityY * deltaTime;

    player.onGround = false;

    // Floor collision

    if (player.y + player.height >= 410) {

        player.y = 410 - player.height;

        player.velocityY = 0;

        player.onGround = true;
    }

    // Platform collision

    getPlatforms().forEach(platform => {

        const horizontalOverlap =

            player.x + player.width > platform.x &&
            player.x < platform.x + platform.w;

        const currentBottom =
            player.y + player.height;

        if (

            horizontalOverlap &&

            player.velocityY >= 0 &&

            previousBottom <= platform.y + 5 &&

            currentBottom >= platform.y

        ) {

            player.y = platform.y - player.height;

            player.velocityY = 0;

            player.onGround = true;
        }
    });

    // Unstable tile collision

    unstableTiles.forEach(tile => {

        if (tile.collapsed) return;

        const horizontalOverlap =

            player.x + player.width > tile.x &&
            player.x < tile.x + tile.width;

        const currentBottom =
            player.y + player.height;

        if (

            horizontalOverlap &&

            player.velocityY >= 0 &&

            previousBottom <= tile.y + 5 &&

            currentBottom >= tile.y

        ) {

            player.y = tile.y - player.height;

            player.velocityY = 0;

            player.onGround = true;
        }
    });

    // Screen boundaries

    player.x = Math.max(
        0,
        Math.min(
            canvas.width - player.width,
            player.x
        )
    );

    if (player.y > canvas.height) {

        triggerGameOver(
            "Your chameleon fell into the jungle!"
        );
    }
}

// ================= PLAYER DRAWING =================

function drawPlayer() {

    ctx.save();

    // Body

    ctx.fillStyle = player.color;

    ctx.beginPath();

    ctx.ellipse(

        player.x + 27,

        player.y + 24,

        24,

        17,

        0,

        0,

        Math.PI * 2

    );

    ctx.fill();

    // Head

    ctx.beginPath();

    ctx.arc(

        player.x + 45,

        player.y + 12,

        13,

        0,

        Math.PI * 2

    );

    ctx.fill();

    // Eye

    ctx.fillStyle = "#ffffff";

    ctx.beginPath();

    ctx.arc(

        player.x + 48,

        player.y + 8,

        5,

        0,

        Math.PI * 2

    );

    ctx.fill();

    ctx.fillStyle = "#111111";

    ctx.beginPath();

    ctx.arc(

        player.x + 49,

        player.y + 8,

        2,

        0,

        Math.PI * 2

    );

    ctx.fill();

    // Tail

    ctx.strokeStyle = player.color;

    ctx.lineWidth = 7;

    ctx.beginPath();

    ctx.moveTo(player.x + 8, player.y + 25);

    ctx.quadraticCurveTo(
        player.x - 20,
        player.y + 40,
        player.x + 2,
        player.y + 5
    );

    ctx.stroke();

    ctx.restore();
}

// ================= JUNGLE ENVIRONMENT =================

function drawEnvironment() {

    // Sky

    const gradient = ctx.createLinearGradient(
        0,
        0,
        0,
        canvas.height
    );

    gradient.addColorStop(0, "#183e35");

    gradient.addColorStop(1, "#10271e");

    ctx.fillStyle = gradient;

    ctx.fillRect(
        0,
        0,
        canvas.width,
        canvas.height
    );

    // Background jungle plants

    for (let i = 0; i < 14; i++) {

        const x = i * 75;

        ctx.fillStyle = "#23543a";

        ctx.beginPath();

        ctx.ellipse(
            x + 30,
            120,
            55,
            100,
            0,
            0,
            Math.PI * 2
        );

        ctx.fill();
    }

    // Jungle floor

    ctx.fillStyle = "#385c32";

    ctx.fillRect(
        0,
        410,
        canvas.width,
        90
    );

    ctx.fillStyle = "#6c963f";

    ctx.fillRect(
        0,
        410,
        canvas.width,
        8
    );

    // Platforms

    getPlatforms().forEach(platform => {

        ctx.fillStyle = "#805535";

        ctx.fillRect(
            platform.x,
            platform.y,
            platform.w,
            platform.h
        );

        ctx.fillStyle = "#64a34a";

        ctx.fillRect(
            platform.x,
            platform.y,
            platform.w,
            6
        );
    });

    if (currentLevel === 2) {

        ctx.fillStyle = "#14261c";

        ctx.fillRect(
            0,
            408,
            canvas.width,
            92
        );

        // Unstable floor tiles are drawn separately.
    }
}

// ================= COLLISION =================

function rectCollision(a, b) {

    return (

        a.x < b.x + b.width &&

        a.x + a.width > b.x &&

        a.y < b.y + b.height &&

        a.y + a.height > b.y

    );
}

// ================= INTERACTION =================

function interact() {

    if (!gameRunning || gamePaused || gameOver) {
        return;
    }

    if (currentLevel === 2) {

        const nearbyTarget = dualTargets.some(target => {

            return (
                !target.activated &&
                getTargetDistance(target) <= 85
            );

        });

        if (nearbyTarget) {

            activateDualTarget();

            return;
        }
    }

    activateDoor();
}

// ================= STATUS MESSAGE =================

let statusMessage = "";
let statusTimer = 0;

function showStatus(message) {

    statusMessage = message;

    statusTimer = 2.5;
}

function drawStatus() {

    if (statusTimer <= 0) return;

    ctx.save();

    ctx.fillStyle = "rgba(0,0,0,0.75)";

    ctx.fillRect(
        230,
        20,
        440,
        42
    );

    ctx.fillStyle = "#ffffff";

    ctx.font = "bold 17px Arial";

    ctx.textAlign = "center";

    ctx.fillText(
        statusMessage,
        450,
        47
    );

    ctx.textAlign = "left";

    ctx.restore();
}

// ================= HUD =================

function updateHUD() {

    if (healthText) {

        healthText.textContent =
            Math.max(0, health) + "%";
    }

    if (energyText) {

        energyText.textContent =
            energy + "%";
    }

    if (pigmentText) {

        pigmentText.textContent =
            pigments[currentPigment].name;
    }

    if (timerText) {

        timerText.textContent =
            Math.ceil(timer) + "s";

        timerText.style.color =
            timer <= 15 ? "#ff4444" : "#ffffff";
    }

    if (levelName) {

        levelName.textContent =
            "LEVEL " + currentLevel;
    }

    if (healthBar) {

        healthBar.style.width =
            Math.max(0, health) + "%";

        healthBar.style.background =
            health <= 30 ? "#ff3030" : "#45d66b";
    }

    if (energyBar) {

        energyBar.style.width =
            energy + "%";
    }

    if (scoreText) {

        scoreText.textContent = score;
    }

    if (targetProgress) {

        targetProgress.textContent =
            currentLevel === 2
                ? getActivatedTargetCount() + "/2"
                : "N/A";
    }
}

// ================= GAME DRAW =================

function drawGame() {

    drawEnvironment();

    drawUnstableTiles();

    drawEmbers();

    drawHazards();

    drawPredators();

    drawDualTargets();

    drawDoor();

    drawPlayer();

    drawParticles();

    drawStatus();

    if (gamePaused) {

        drawPauseScreen();
    }
}

// ================= PAUSE SCREEN =================

function drawPauseScreen() {

    ctx.fillStyle = "rgba(0,0,0,0.65)";

    ctx.fillRect(
        0,
        0,
        canvas.width,
        canvas.height
    );

    ctx.fillStyle = "#ffffff";

    ctx.font = "bold 40px Arial";

    ctx.textAlign = "center";

    ctx.fillText(
        "GAME PAUSED",
        450,
        240
    );

    ctx.font = "18px Arial";

    ctx.fillText(
        "Press P or Escape to resume",
        450,
        280
    );

    ctx.textAlign = "left";
}

// ================= GAME OVER =================

function triggerGameOver(reason) {

    if (gameOver) return;

    gameOver = true;

    gameRunning = false;

    gameOverReason = reason;

    playGameSound("gameover");

    drawGame();

    drawGameOverScreen();
}

function drawGameOverScreen() {

    ctx.fillStyle = "rgba(0,0,0,0.8)";

    ctx.fillRect(
        0,
        0,
        canvas.width,
        canvas.height
    );

    ctx.textAlign = "center";

    ctx.fillStyle = "#ff5555";

    ctx.font = "bold 42px Arial";

    ctx.fillText(
        "GAME OVER",
        450,
        200
    );

    ctx.fillStyle = "#ffffff";

    ctx.font = "18px Arial";

    ctx.fillText(
        gameOverReason,
        450,
        245
    );

    ctx.fillText(
        "Press RESTART to try again",
        450,
        290
    );

    ctx.textAlign = "left";
}

// ================= LEVEL COMPLETE =================

let levelCompletedScreen = false;

function finishLevelOne() {

    if (levelCompletedScreen) return;

    levelCompletedScreen = true;

    gamePaused = true;

    level1Completed = true;

    level2Unlocked = true;

    localStorage.setItem(
        "chameleonLevel2Unlocked",
        "true"
    );

    playGameSound("win");

    drawGame();

    drawLevelCompleteScreen(
        "LEVEL 1 COMPLETED!",
        "Level 2 is now unlocked!"
    );
}

function finishLevelTwo() {

    if (levelCompletedScreen) return;

    levelCompletedScreen = true;

    gamePaused = true;

    level2Completed = true;

    playGameSound("win");

    drawGame();

    drawLevelCompleteScreen(
        "GAME COMPLETED!",
        "You mastered the Chameleon Thermopile!"
    );
}

function drawLevelCompleteScreen(title, subtitle) {

    ctx.fillStyle = "rgba(0,0,0,0.82)";

    ctx.fillRect(
        0,
        0,
        canvas.width,
        canvas.height
    );

    ctx.textAlign = "center";

    ctx.fillStyle = "#f5d44b";

    ctx.font = "bold 38px Arial";

    ctx.fillText(
        title,
        450,
        205
    );

    ctx.fillStyle = "#ffffff";

    ctx.font = "20px Arial";

    ctx.fillText(
        subtitle,
        450,
        250
    );

    ctx.font = "16px Arial";

    ctx.fillText(
        "Final Score: " + score,
        450,
        300
    );

    ctx.textAlign = "left";
}

// ================= GAME LOOP =================

function gameLoop(timestamp) {

    if (!gameRunning) return;

    const deltaTime = Math.min(
        (timestamp - lastTime) / 1000,
        0.05
    );

    lastTime = timestamp;

    if (!gamePaused && !gameOver && !levelCompletedScreen) {

        timer -= deltaTime;

        statusTimer = Math.max(
            0,
            statusTimer - deltaTime
        );

        if (timer <= 0) {

            timer = 0;

            triggerGameOver(
                "Time is over! Try again."
            );

            return;
        }

        updatePlayer(deltaTime);

        updateUnstableTiles(deltaTime);

        updateEmbers(deltaTime);

        updateHazards(deltaTime);

        updatePredators(deltaTime);

        updateDoor(deltaTime);

        updateParticles(deltaTime);

        updateHUD();
    }

    if (levelCompletedScreen) {

        drawGame();

        drawLevelCompleteScreen(

            currentLevel === 1
                ? "LEVEL 1 COMPLETED!"
                : "GAME COMPLETED!",

            currentLevel === 1
                ? "Level 2 is now unlocked!"
                : "You mastered the Chameleon Thermopile!"

        );

        return;
    }

    drawGame();

    if (gameOver) return;

    animationFrame = requestAnimationFrame(gameLoop);
}

// ================= START LEVEL =================

function startLevel(level) {

    if (level === 2 && !level2Unlocked) {

        showStatus("Complete Level 1 first!");

        return;
    }

    if (animationFrame !== null) {

        cancelAnimationFrame(animationFrame);

        animationFrame = null;
    }

    currentLevel = level;

    health = 100;

    energy = 0;

    score = 0;

    timer = level === 1 ? 120 : 90;

    currentPigment = 0;

    player.x = 50;

    player.y = 345;

    player.velocityY = 0;

    player.onGround = false;

    player.color = pigments[0].color;

    damageCooldown = 0;

    gamePaused = false;

    gameOver = false;

    gameOverReason = "";

    levelCompletedScreen = false;

    particles = [];

    statusMessage = "";

    statusTimer = 0;

    resetEmbers();

    resetHazards();

    resetDoor();

    resetUnstableTiles();

    resetPredators();

    resetDualTargets();

    updateHUD();

    const gameScreen =
        document.getElementById("gameScreen");

    if (gameScreen) {

        showPanel(gameScreen);
    }

    gameRunning = true;

    lastTime = performance.now();

    animationFrame =
        requestAnimationFrame(gameLoop);
}

// ================= RESTART =================

function restartGame() {

    if (!gameRunning && !gameOver &&
        !levelCompletedScreen) {
        return;
    }

    startLevel(currentLevel);
}

// ================= PAUSE =================

function togglePause() {

    if (!gameRunning || gameOver || levelCompletedScreen) {
        return;
    }

    gamePaused = !gamePaused;

    const pauseBtn =
        document.getElementById("pauseBtn");

    if (pauseBtn) {

        pauseBtn.textContent =
            gamePaused ? "RESUME" : "PAUSE";
    }

    if (gamePaused) {

        showStatus("Game paused");

    } else {

        showStatus("Game resumed");
    }
}

// ================= MENU SYSTEM =================

function showPanel(panel) {

    document.querySelectorAll(
        ".panel, .screen"
    ).forEach(element => {

        element.style.display = "none";

    });

    if (panel) {

        panel.style.display = "block";
    }
}

function showMainMenu() {

    gameRunning = false;

    gamePaused = false;

    gameOver = false;

    levelCompletedScreen = false;

    if (animationFrame !== null) {

        cancelAnimationFrame(animationFrame);

        animationFrame = null;
    }

    showPanel(
        document.getElementById("mainMenu")
    );
}

function openLevelPanel() {

    updateLevelButtons();

    showPanel(
        document.getElementById("levelPanel")
    );
}

function openInstructions() {

    showPanel(
        document.getElementById("instructionsPanel")
    );
}

function updateLevelButtons() {

    const level1Btn =
        document.getElementById("level1Btn");

    const level2Btn =
        document.getElementById("level2Btn");

    if (level1Btn) {

        level1Btn.disabled = false;
    }

    if (level2Btn) {

        level2Btn.disabled = !level2Unlocked;

        level2Btn.textContent =
            level2Unlocked
                ? "LEVEL 2 - PLAY"
                : "LEVEL 2 - LOCKED";
    }
}

// ================= BUTTON EVENTS =================

document.getElementById("startBtn")
    ?.addEventListener("click", () => {

        showPanel(
            document.getElementById("introPanel")
        );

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
    ?.addEventListener("click", () => startLevel(2));

document.getElementById("playLevel1Btn")
    ?.addEventListener("click", () => startLevel(1));

document.getElementById("pauseBtn")
    ?.addEventListener("click", togglePause);

document.getElementById("restartBtn")
    ?.addEventListener("click", restartGame);

document.getElementById("exitBtn")
    ?.addEventListener("click", showMainMenu);

// ================= SOUND BUTTON =================

soundBtn?.addEventListener("click", () => {

    soundEnabled = !soundEnabled;

    soundBtn.textContent =
        soundEnabled ? "SOUND ON" : "SOUND OFF";

    if (soundEnabled) {

        playSound(650, 0.15);
    }
});

// ================= INITIALIZATION =================

updateLevelButtons();

updateHUD();

showMainMenu();
