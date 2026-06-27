const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Dynamic Sizing Config Matrix
const WIDTH = 400;
const HEIGHT = 650;
canvas.width = WIDTH;
canvas.height = HEIGHT;

// --- Core Application State Engine ---
const GAME_STATES = { COUNTDOWN: 0, ENTRANCE: 1, MENU: 2, PLAYING: 3, GAMEOVER: 4, WIN_TRANSITION: 5, END_LETTER: 6 };
let currentState = GAME_STATES.COUNTDOWN;

let score = 0;
let lastCrashObstacle = "Responsibility";
let jetpackFlameParticles = [];

// Game Configuration Rules
const habitsPool = ["Answering Texts", "Waking Up Early", "Leaving On Time", "Healthy Sleep", "Saving Money", "Making Decisions"];
let currentObstacles = [];
let obstacleTimer = 0;

// Stickman Physics Configuration Struct
const stickman = {
    x: -50,
    y: HEIGHT - 120,
    targetX: WIDTH / 2,
    radius: 12,
    vy: 0,
    gravity: 0.4,
    jumpStrength: -6.5,
    width: 30,
    height: 70,
    hasJetpack: false,
    isSitting: false
};

// DOM Element Caching
const DOM = {
    countdown: document.getElementById('countdown-screen'),
    speechBubble: document.getElementById('speech-bubble'),
    liveHeader: document.getElementById('live-header'),
    scoreDisplay: document.getElementById('score-display'),
    ticker: document.getElementById('live-roast-ticker'),
    menuModal: document.getElementById('menu-modal'),
    menuTitle: document.getElementById('menu-title'),
    menuDesc: document.getElementById('menu-desc'),
    menuBtn: document.getElementById('menu-btn'),
    letterScreen: document.getElementById('letter-screen')
};

// --- Phase 1: Cinematic Opening Sequence ---
const initSequence = () => {
    let count = 3;
    const timer = setInterval(() => {
        count--;
        if (count > 0) {
            DOM.countdown.innerText = count;
        } else {
            clearInterval(timer);
            DOM.countdown.style.opacity = '0';
            setTimeout(() => {
                DOM.countdown.classList.add('hidden');
                currentState = GAME_STATES.ENTRANCE;
            }, 500);
        }
    }, 1000);
};

// --- Interactive Speech Manager ---
const showDialogue = (text, delay = 0) => {
    DOM.speechBubble.classList.remove('visible');
    setTimeout(() => {
        DOM.speechBubble.innerText = text;
        DOM.speechBubble.classList.add('visible');
    }, delay);
};

const hideDialogue = () => DOM.speechBubble.classList.remove('visible');

// --- Core UI Modals Controller ---
const triggerMenuModal = (title, desc, btnText, callback) => {
    DOM.menuTitle.innerText = title;
    DOM.menuDesc.innerText = desc;
    DOM.menuBtn.innerText = btnText;
    DOM.menuModal.classList.remove('hidden');
    
    const clickHandler = () => {
        DOM.menuModal.classList.add('hidden');
        DOM.menuBtn.removeEventListener('click', clickHandler);
        callback();
    };
    DOM.menuBtn.addEventListener('click', clickHandler);
};

// --- Obstacle / Obstruction Management Class ---
class Obstacle {
    constructor(x) {
        this.x = x;
        this.width = 75;
        this.gap = 165; 
        this.topHeight = Math.floor(Math.random() * (HEIGHT - this.gap - 160)) + 60;
        this.bottomHeight = HEIGHT - this.topHeight - this.gap;
        this.passed = false;
        this.label = habitsPool[Math.floor(Math.random() * habitsPool.length)];
    }

    update() {
        this.x -= 2.5; 
    }

    draw() {
        ctx.fillStyle = '#141414';
        ctx.strokeStyle = '#2a2a2a';
        ctx.lineWidth = 2;

        // Render Top Column
        ctx.fillRect(this.x, 0, this.width, this.topHeight);
        ctx.strokeRect(this.x, -2, this.width, this.topHeight + 2);

        // Render Bottom Column
        ctx.fillRect(this.x, HEIGHT - this.bottomHeight, this.width, this.bottomHeight);
        ctx.strokeRect(this.x, HEIGHT - this.bottomHeight, this.width, this.bottomHeight + 2);

        // Render Content Label Text inside column gap space
        ctx.save();
        ctx.fillStyle = '#666666';
        ctx.font = '11px monospace';
        ctx.textAlign = 'center';
        ctx.translate(this.x + this.width / 2, this.topHeight + this.gap / 2);
        ctx.rotate(-Math.PI / 2);
        ctx.fillText(this.label.toUpperCase(), 0, 4);
        ctx.restore();
    }

    collidesWith(obj) {
        const left = obj.x - 10;
        const right = obj.x + 10;
        const top = obj.y - 24;
        const bottom = obj.y + 40;

        if (right > this.x && left < this.x + this.width) {
            if (top < this.topHeight || bottom > HEIGHT - this.bottomHeight) {
                lastCrashObstacle = this.label;
                return true;
            }
        }
        return false;
    }
}

// --- Particle Effect Generator ---
const spawnFlameParticles = (x, y) => {
    for(let i=0; i<3; i++) {
        jetpackFlameParticles.push({
            x: x - 12,
            y: y + 10,
            vx: -Math.random() * 2 - 1,
            vy: Math.random() * 2 + 1,
            radius: Math.random() * 4 + 2,
            alpha: 1,
            color: Math.random() > 0.4 ? '#ef4444' : '#f59e0b'
        });
    }
};

const processParticles = () => {
    for (let i = jetpackFlameParticles.length - 1; i >= 0; i--) {
        let p = jetpackFlameParticles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.alpha -= 0.04;
        if (p.alpha <= 0) {
            jetpackFlameParticles.splice(i, 1);
        } else {
            ctx.save();
            ctx.globalAlpha = p.alpha;
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
    }
};

// --- Vector Stickman Rendering System ---
const drawStickman = (x, y, stateModifiers) => {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.fillStyle = '#050505';

    // 1. Head Unit
    ctx.beginPath();
    ctx.arc(x, y - 12, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 2. Torso Centerline
    ctx.beginPath();
    ctx.moveTo(x, y - 2);
    ctx.lineTo(x, y + 25);
    ctx.stroke();

    // 3. Dynamic Limb Management Systems
    if (stateModifiers.isSitting) {
        ctx.beginPath();
        ctx.moveTo(x, y + 25); ctx.lineTo(x + 12, y + 30); ctx.lineTo(x + 20, y + 42); 
        ctx.moveTo(x, y + 25); ctx.lineTo(x + 8, y + 30); ctx.lineTo(x + 14, y + 42); 
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(x, y + 5); ctx.lineTo(x + 12, y + 15); 
        ctx.stroke();
    } else if (stateModifiers.hasJetpack && currentState === GAME_STATES.PLAYING) {
        let flap = Math.sin(Date.now() * 0.15) * 5;
        ctx.beginPath();
        ctx.moveTo(x, y + 25); ctx.lineTo(x - 5, y + 45 + flap); 
        ctx.moveTo(x, y + 25); ctx.lineTo(x + 5, y + 43 - flap); 
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(x, y + 5); ctx.lineTo(x + 10, y + 8);
        ctx.stroke();
    } else {
        let walkCycle = Math.sin(Date.now() * 0.012) * 12;
        if (currentState !== GAME_STATES.ENTRANCE) walkCycle = 0;

        ctx.beginPath();
        ctx.moveTo(x, y + 25); ctx.lineTo(x - walkCycle, y + 50); 
        ctx.moveTo(x, y + 25); ctx.lineTo(x + walkCycle, y + 50); 
        ctx.stroke();

        ctx.beginPath();
        if (currentState === GAME_STATES.ENTRANCE) {
            ctx.moveTo(x, y + 5); ctx.lineTo(x - 8, y + 20);
            ctx.moveTo(x, y + 5); ctx.lineTo(x + 8, y + 20);
        } else {
            ctx.moveTo(x, y + 5); ctx.lineTo(x + 8, y + 12); ctx.lineTo(x - 6, y + 12);
        }
        ctx.stroke();
    }

    // 4. Jetpack Component Add-on Module
    if (stateModifiers.hasJetpack) {
        ctx.fillStyle = '#222222';
        ctx.strokeStyle = '#444444';
        ctx.lineWidth = 1.5;
        ctx.fillRect(x - 16, y, 8, 22);
        ctx.strokeRect(x - 16, y, 8, 22);
    }
};

// --- In-Game Live Dynamic Roast Matrix ---
const getLiveRoastMessage = (score) => {
    switch(score) {
        case 1: return "Wow, you managed to bypass basic entry logic.";
        case 3: return "Don't get cocky, it's a one-button setup.";
        case 5: return "Halfway there. Surprising focus span from you.";
        case 8: return "Careful, don't break under immediate minor pressure.";
        default: return "Target Score: 10";
    }
};

const resetGameData = () => {
    score = 0;
    DOM.scoreDisplay.innerText = score;
    DOM.ticker.innerText = "Target Score: 10";
    currentObstacles = [];
    obstacleTimer = 0;
    stickman.y = HEIGHT / 2;
    stickman.vy = 0;
    hideDialogue();
};

// --- Main Frame Update / Physics Vector Processing Loop ---
const masterLoop = () => {
    ctx.clearRect(0, 0, WIDTH, HEIGHT);

    switch(currentState) {
        case GAME_STATES.COUNTDOWN:
            drawStickman(stickman.x, stickman.y, { hasJetpack: false, isSitting: false });
            break;

        case GAME_STATES.ENTRANCE:
            if (stickman.x < stickman.targetX) {
                stickman.x += 2.5;
            } else {
                currentState = GAME_STATES.MENU;
                showDialogue("Ugh, great. You actually opened the link. Give me a second...", 100);
                setTimeout(() => {
                    stickman.hasJetpack = true;
                    showDialogue("Alright, let's see if you can manage basic navigation vectors. Try hitting score 10.", 1500);
                    setTimeout(() => {
                        triggerMenuModal("Sabotage Activated", "Control system tracking maps your real-life balance constraints.", "Launch Jetpack", () => {
                            resetGameData();
                            DOM.liveHeader.style.opacity = '1';
                            currentState = GAME_STATES.PLAYING;
                        });
                    }, 3500);
                }, 1200);
            }
            drawStickman(stickman.x, stickman.y, { hasJetpack: false, isSitting: false });
            break;

        case GAME_STATES.MENU:
            drawStickman(stickman.x, stickman.y, { hasJetpack: stickman.hasJetpack, isSitting: false });
            break;

        case GAME_STATES.PLAYING:
            stickman.vy += stickman.gravity;
            stickman.y += stickman.vy;

            if (stickman.y > HEIGHT - 40 || stickman.y < 0) {
                handleCrash("Absolute Gravitational Failure");
            }

            obstacleTimer++;
            if (obstacleTimer % 95 === 0) {
                currentObstacles.push(new Obstacle(WIDTH));
            }

            for (let i = currentObstacles.length - 1; i >= 0; i--) {
                let obs = currentObstacles[i];
                obs.update();
                obs.draw();

                if (obs.collidesWith(stickman)) {
                    handleCrash(`Crashing directly into '${obs.label}'`);
                    break;
                }

                if (!obs.passed && obs.x + obs.width < stickman.x) {
                    obs.passed = true;
                    score++;
                    DOM.scoreDisplay.innerText = score;
                    DOM.ticker.innerText = getLiveRoastMessage(score);

                    if (score >= 10) {
                        currentState = GAME_STATES.WIN_TRANSITION;
                        processWinState();
                    }
                }

                if (obs.x + obs.width < 0) currentObstacles.splice(i, 1);
            }

            processParticles();
            drawStickman(stickman.x, stickman.y, { hasJetpack: true, isSitting: false });
            break;

        case GAME_STATES.GAMEOVER:
            currentObstacles.forEach(obs => obs.draw());
            drawStickman(stickman.x, stickman.y, { hasJetpack: true, isSitting: false });
            break;

        case GAME_STATES.WIN_TRANSITION:
            if (stickman.y < HEIGHT - 60) {
                stickman.vy += 0.2;
                stickman.y += stickman.vy;
            } else {
                stickman.y = HEIGHT - 60;
                stickman.vy = 0;
                stickman.hasJetpack = false;
                stickman.isSitting = true;
                currentState = GAME_STATES.END_LETTER;
                
                setTimeout(() => {
                    DOM.letterScreen.classList.remove('hidden');
                    void DOM.letterScreen.offsetWidth; 
                    DOM.letterScreen.classList.add('visible');
                }, 1500);
            }
            drawStickman(stickman.x, stickman.y, { hasJetpack: stickman.hasJetpack, isSitting: stickman.isSitting });
            break;

        case GAME_STATES.END_LETTER:
            drawStickman(WIDTH - 40, HEIGHT - 60, { hasJetpack: false, isSitting: true });
            break;
    }

    requestAnimationFrame(masterLoop);
};

// --- Core Failure State Routine ---
const handleCrash = (reason) => {
    currentState = GAME_STATES.GAMEOVER;
    DOM.liveHeader.style.opacity = '0';
    
    const fatalRoasts = [
        `You crashed into '${lastCrashObstacle}'. Typical. You've always struggled with that one.`,
        `Failing to navigate '${lastCrashObstacle}'? Sounds exactly like your weekly routine.`,
        `Smashing face-first into '${lastCrashObstacle}'... honestly, it tracks.`,
        `System error: Collision with '${lastCrashObstacle}'. Overcome your habits to unlock your letter.`
    ];
    
    const textSelection = fatalRoasts[Math.floor(Math.random() * fatalRoasts.length)];
    
    setTimeout(() => {
        triggerMenuModal("Evaluation Terminated", textSelection, "Re-Calibrate System", () => {
            resetGameData();
            DOM.liveHeader.style.opacity = '1';
            currentState = GAME_STATES.PLAYING;
        });
    }, 600);
};

// --- Core Victory Mechanics Routine ---
const processWinState = () => {
    DOM.liveHeader.style.opacity = '0';
    showDialogue("Okay, wait, stop. You actually hit score 10. I honestly didn't think you possessed the coordination for this.", 200);
    
    setTimeout(() => {
        showDialogue("Fine. You survived the roast array initialization matrix. Here is your reward.", 100);
        setTimeout(() => {
            hideDialogue();
        }, 3000);
    }, 3500);
};

// --- Global Interaction Input Directives ---
const triggerJumpAction = (e) => {
    if (currentState === GAME_STATES.PLAYING) {
        if (e.cancelable) e.preventDefault();
        stickman.vy = stickman.jumpStrength;
        spawnFlameParticles(stickman.x, stickman.y);
    }
};

window.addEventListener('keydown', (e) => { if (e.code === 'Space') triggerJumpAction(e); });
canvas.addEventListener('touchstart', triggerJumpAction, { passive: false });
canvas.addEventListener('mousedown', triggerJumpAction);

// Run Lifecycle Core Initialization Loop
window.addEventListener('DOMContentLoaded', () => {
    initSequence();
    masterLoop();
});