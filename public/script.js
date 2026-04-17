// ===== DATA =====
const topics = {
    greetings: [
        { en: "Hello", vi: "Xin chào" },
        { en: "How are you?", vi: "Bạn khỏe không?" },
        { en: "Good morning", vi: "Chào sáng" }
    ],
    food: [
        { en: "Rice", vi: "Cơm" },
        { en: "Chicken", vi: "Gà" },
        { en: "Milk", vi: "Sữa" }
    ],
    objects: [
        { en: "Phone", vi: "Điện thoại" },
        { en: "Book", vi: "Sách" },
        { en: "Chair", vi: "Ghế" }
    ],
    fruits: [
        { en: "Apple", vi: "Táo" },
        { en: "Banana", vi: "Chuối" },
        { en: "Mango", vi: "Xoài" }
    ]
};

// ===== STATE =====
let xp = load("xp", 0);
let level = load("level", 1);
let streak = load("streak", 0);
let hearts = load("hearts", 3);
let highScore = load("highScore", 0);

let currentTopic = "greetings";
let currentQuestion = {};

let isExamMode = false;
let timerInterval;
let timeLeft = 5;

// SRS
let usedWords = new Set();
let reviewQueue = [];
let reviewedWords = new Set();

// ===== AUDIO =====
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

function playSound(type) {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.connect(gain);
    gain.connect(audioCtx.destination);

    if (type === "click") {
        osc.frequency.value = 600;
        gain.gain.value = 0.1;
        osc.start();
        osc.stop(audioCtx.currentTime + 0.05);
    }

    if (type === "correct") {
        osc.frequency.value = 800;
        gain.gain.value = 0.15;
        osc.start();
        osc.frequency.exponentialRampToValueAtTime(1200, audioCtx.currentTime + 0.2);
        osc.stop(audioCtx.currentTime + 0.25);
    }

    if (type === "wrong") {
        osc.frequency.value = 200;
        gain.gain.value = 0.2;
        osc.start();
        osc.frequency.exponentialRampToValueAtTime(100, audioCtx.currentTime + 0.3);
        osc.stop(audioCtx.currentTime + 0.3);
    }

    if (type === "gameover") {
        osc.frequency.value = 200;
        gain.gain.value = 0.3;
        osc.start();
        osc.frequency.exponentialRampToValueAtTime(60, audioCtx.currentTime + 0.6);
        osc.stop(audioCtx.currentTime + 0.6);
    }
}

// ===== CORE =====
function getSmartQuestion() {
    let list;

    if (isExamMode) {
        list = Object.values(topics).flat();
        return list[Math.floor(Math.random() * list.length)];
    }

    list = currentTopic === "mixed"
        ? Object.values(topics).flat()
        : topics[currentTopic];

    if (reviewQueue.length > 0) return reviewQueue.shift();

    let candidates = list.filter(x => !usedWords.has(x.en));

    if (candidates.length === 0) {
        usedWords.clear();
        reviewedWords.clear();
        reviewQueue = [];
        candidates = list;
    }

    const q = candidates[Math.floor(Math.random() * candidates.length)];
    usedWords.add(q.en);
    return q;
}

function generateAnswers(correct) {
    let options = [correct.vi];
    const pool = Object.values(topics).flat();

    while (options.length < 4) {
        let r = pool[Math.floor(Math.random() * pool.length)].vi;
        if (!options.includes(r)) options.push(r);
    }

    return options.sort(() => Math.random() - 0.5);
}

// ===== TIMER =====
function startTimer() {
    if (!isExamMode) return;

    clearInterval(timerInterval);
    timeLeft = 5;
    updateTimer();

    timerInterval = setInterval(() => {
        timeLeft--;
        updateTimer();

        if (timeLeft <= 0) {
            clearInterval(timerInterval);
            hearts--;
            streak = 0;
            playSound("wrong");
            updateStats();
            loadQuestion();
        }
    }, 1000);
}

function updateTimer() {
    document.getElementById("timer").textContent = timeLeft;
}

// ===== GAME =====
function loadQuestion() {
    if (hearts <= 0) return showGameOver();

    currentQuestion = getSmartQuestion();
    document.getElementById("question").textContent = currentQuestion.en;

    const answersEl = document.getElementById("answers");
    answersEl.innerHTML = "";

    generateAnswers(currentQuestion).forEach(ans => {
        const btn = document.createElement("button");
        btn.textContent = ans;

        btn.onclick = () => {
            playSound("click");
            checkAnswer(btn, ans);
        };

        answersEl.appendChild(btn);
    });

    startTimer();
}

function checkAnswer(btn, answer) {
    clearInterval(timerInterval);

    if (answer === currentQuestion.vi) {
        playSound("correct");
        btn.classList.add("correct");

        xp += 10;
        streak++;

        if (xp > highScore) {
            highScore = xp;
            localStorage.setItem("highScore", highScore);
        }

        if (xp >= level * 50) level++;

    } else {
        playSound("wrong");
        btn.classList.add("wrong");

        hearts--;
        streak = 0;

        if (!isExamMode && !reviewedWords.has(currentQuestion.en)) {
            reviewQueue.push(currentQuestion);
            reviewedWords.add(currentQuestion.en);
        }
    }

    save();
    updateStats();
}

// ===== GAME OVER =====
function showGameOver() {
    const screen = document.getElementById("gameOverScreen");

    screen.classList.remove("hidden");
    screen.classList.add("show", "shake");

    playSound("gameover");

    document.getElementById("finalXP").textContent = xp;
    document.getElementById("highScore").textContent = highScore;
}

// ===== CONTROL =====
function restartGame() {
    clearInterval(timerInterval);

    xp = 0;
    level = 1;
    streak = 0;
    hearts = 3;
    isExamMode = false;

    usedWords.clear();
    reviewQueue = [];
    reviewedWords.clear();

    document.getElementById("gameOverScreen").classList.add("hidden");

    save();
    updateStats();
    loadQuestion();
}

function changeTopic(topic) {
    isExamMode = false;
    currentTopic = topic;

    usedWords.clear();
    reviewQueue = [];
    reviewedWords.clear();

    loadQuestion();
}

function startExamMode() {
    isExamMode = true;
    currentTopic = "mixed";

    xp = 0;
    level = 1;
    streak = 0;
    hearts = 3;

    loadQuestion();
}

// ===== UTILS =====
function speak() {
    speechSynthesis.speak(new SpeechSynthesisUtterance(currentQuestion.en));
}

function nextQuestion() {
    loadQuestion();
}

function updateStats() {
    document.getElementById("xp").textContent = xp;
    document.getElementById("level").textContent = level;
    document.getElementById("streak").textContent = streak;
    document.getElementById("hearts").textContent = hearts;
    document.getElementById("best").textContent = highScore;
}

function save() {
    localStorage.setItem("xp", xp);
    localStorage.setItem("level", level);
    localStorage.setItem("streak", streak);
    localStorage.setItem("hearts", hearts);
}

function load(key, def) {
    return JSON.parse(localStorage.getItem(key)) ?? def;
}

// INIT
updateStats();
loadQuestion();