
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// GAME VARIABLES
let currentLevel = 1;
let level2Unlocked = false;
let gameRunning = false;
let gamePaused = false;

// GAME DATA
let health = 100;
let energy = 0;
let timer = 120;
let pigment = "GREEN";

// PANELS
const mainMenu = document.getElementById("mainMenu");
const levelPanel = document.getElementById("levelPanel");
const instructionsPanel =
    document.getElementById("instructionsPanel");
const introPanel = document.getElementById("introPanel");
const gameScreen = document.getElementById("gameScreen");

// BUTTONS
const startBtn = document.getElementById("startBtn");
const levelBtn = document.getElementById("levelBtn");
const instructionsBtn =
    document.getElementById("instructionsBtn");

// HIDE ALL SCREENS
function hideAllScreens() {
    mainMenu.classList.add("hidden");
    levelPanel.classList.add("hidden");
    instructionsPanel.classList.add("hidden");
    introPanel.classList.add("hidden");
    gameScreen.classList.add("hidden");
}

// SHOW MAIN MENU
function showMainMenu() {
    hideAllScreens();
    mainMenu.classList.remove("hidden");
}

// SHOW LEVEL SELECTION
levelBtn.addEventListener("click", () => {
    hideAllScreens();
    levelPanel.classList.remove("hidden");
});

// SHOW INSTRUCTIONS
instructionsBtn.addEventListener("click", () => {
    hideAllScreens();
    instructionsPanel.classList.remove("hidden");
});

// START BUTTON
startBtn.addEventListener("click", () => {
    hideAllScreens();
    introPanel.classList.remove("hidden");
});

// BACK BUTTONS
document.getElementById("levelBackBtn")
    .addEventListener("click", showMainMenu);

document.getElementById("instructionsBackBtn")
    .addEventListener("click", showMainMenu);

document.getElementById("introBackBtn")
    .addEventListener("click", showMainMenu);

// LEVEL 1
document.getElementById("level1Btn")
    .addEventListener("click", () => {
        startLevel(1);
    });

// LEVEL 2 LOCK
document.getElementById("level2Btn")
    .addEventListener("click", () => {

        if (!level2Unlocked) {
            alert("Complete Level 1 to unlock Level 2!");
            return;
        }

        startLevel(2);
    });

// INTRO PLAY
document.getElementById("playLevel1Btn")
    .addEventListener("click", () => {
        startLevel(1);
    });

// START LEVEL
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

    hideAllScreens();
    gameScreen.classList.remove("hidden");

    updateHUD();
    drawPlaceholder();

    console.log("Level " + level + " started");
}

// PLACEHOLDER GAME SCREEN
function drawPlaceholder() {

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "#263d2d";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "#8edb66";
    ctx.font = "30px Arial";
    ctx.textAlign = "center";

    ctx.fillText(
        "CHROMATIC JUNGLE",
        canvas.width / 2,
        220
    );

    ctx.fillStyle = "white";
    ctx.font = "18px Arial";

    ctx.fillText(
        "Gameplay environment coming in Phase 05",
        canvas.width / 2,
        270
    );
}

// UPDATE HUD
function updateHUD() {

    document.getElementById("levelName").textContent =
        currentLevel === 1
        ? "LEVEL 1 - STARTER JUNGLE"
        : "LEVEL 2 - DANGEROUS JUNGLE";

    document.getElementById("health").textContent =
        health;

    document.getElementById("energy").textContent =
        energy + " / " + (currentLevel === 1 ? 3 : 6);

    document.getElementById("pigment").textContent =
        pigment;

    document.getElementById("timer").textContent =
        timer;

    document.getElementById("energyBar").style.width =
        (energy / (currentLevel === 1 ? 3 : 6) * 100) + "%";

    document.getElementById("thermopileStatus").textContent =
        "Waiting for cooling ember energy...";
}

// PAUSE
document.getElementById("pauseBtn")
    .addEventListener("click", () => {

        if (!gameRunning) return;

        gamePaused = !gamePaused;

        document.getElementById("pauseBtn").textContent =
            gamePaused ? "▶ RESUME" : "⏸ PAUSE";
    });

// RESTART
document.getElementById("restartBtn")
    .addEventListener("click", () => {

        if (gameRunning) {
            startLevel(currentLevel);
        }
    });

// EXIT
document.getElementById("exitBtn")
    .addEventListener("click", () => {

        gameRunning = false;
        gamePaused = false;

        showMainMenu();
    });

// INITIALIZE
showMainMenu();

console.log("Phase 03 - Game Screen Ready");
