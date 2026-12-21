
const canvas = document.getElementById("gameCanvas");

// GAME STATE
let currentLevel = 1;
let level2Unlocked = false;
let gameRunning = false;

// MENU ELEMENTS
const startBtn = document.getElementById("startBtn");
const levelBtn = document.getElementById("levelBtn");
const instructionsBtn = document.getElementById("instructionsBtn");

const levelPanel = document.getElementById("levelPanel");
const instructionsPanel =
    document.getElementById("instructionsPanel");

const introPanel = document.getElementById("introPanel");

// SHOW MENU PANEL
function hidePanels() {
    levelPanel.classList.add("hidden");
    instructionsPanel.classList.add("hidden");
    introPanel.classList.add("hidden");
}

function showMainMenu() {
    hidePanels();

    document.querySelector(".game-logo").classList.remove("hidden");
    document.querySelector(".menu-buttons").classList.remove("hidden");
}

function showPanel(panel) {
    document.querySelector(".game-logo").classList.add("hidden");
    document.querySelector(".menu-buttons").classList.add("hidden");

    hidePanels();

    panel.classList.remove("hidden");
}

// START GAME BUTTON
startBtn.addEventListener("click", () => {
    showPanel(introPanel);
});

// LEVEL SELECTION
levelBtn.addEventListener("click", () => {
    showPanel(levelPanel);
});

// INSTRUCTIONS
instructionsBtn.addEventListener("click", () => {
    showPanel(instructionsPanel);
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

        currentLevel = 1;
        startLevel(1);

    });

// LEVEL 2 - LOCK PROTECTION
document.getElementById("level2Btn")
    .addEventListener("click", () => {

        if (!level2Unlocked) {
            alert("Complete Level 1 to unlock Level 2!");
            return;
        }

        currentLevel = 2;
        startLevel(2);

    });

// ENTER LEVEL 1
document.getElementById("playLevel1Btn")
    .addEventListener("click", () => {

        currentLevel = 1;
        startLevel(1);

    });

// START LEVEL FUNCTION
function startLevel(level) {

    if (level === 2 && !level2Unlocked) {
        alert("Level 2 is locked! Complete Level 1 first.");
        return;
    }

    currentLevel = level;
    gameRunning = true;

    console.log("Starting Level:", currentLevel);

    alert("Level " + currentLevel + " will begin in the next phase!");

}

// INITIAL MENU
showMainMenu();

console.log("Chameleon Thermopile - Phase 02 Loaded");
