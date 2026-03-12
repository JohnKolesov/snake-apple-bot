// Инициализация Telegram Web App
const tg = window.Telegram.WebApp;
tg.ready();
tg.expand();

// Константы игры
const GRID_SIZE = 20;
const TARGET_SCORE = 1000;
let CELL_SIZE = 20;

// Элементы DOM
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');
const finalScoreEl = document.getElementById('finalScore');
const pauseBtn = document.getElementById('pauseBtn');
const restartBtn = document.getElementById('restartBtn');
const startBtn = document.getElementById('startBtn');
const tryAgainBtn = document.getElementById('tryAgainBtn');
const playAgainBtn = document.getElementById('playAgainBtn');
const gameOverModal = document.getElementById('gameOver');
const victoryModal = document.getElementById('victory');
const startScreen = document.getElementById('startScreen');

// Состояние игры
let snake = [];
let direction = { x: 1, y: 0 };
let nextDirection = { x: 1, y: 0 };
let apple = { x: 0, y: 0 };
let score = 0;
let gameLoop = null;
let isPaused = false;
let gameSpeed = 150;
let canChangeDirection = true;

// Настройка размера канваса
function resizeCanvas() {
    const maxWidth = Math.min(400, window.innerWidth - 40);
    const maxHeight = Math.min(400, window.innerHeight - 250);
    const size = Math.min(maxWidth, maxHeight);
    
    CELL_SIZE = Math.floor(size / GRID_SIZE);
    canvas.width = CELL_SIZE * GRID_SIZE;
    canvas.height = CELL_SIZE * GRID_SIZE;
}

// Инициализация игры
function initGame() {
    snake = [
        { x: 10, y: 10 },
        { x: 9, y: 10 },
        { x: 8, y: 10 }
    ];
    direction = { x: 1, y: 0 };
    nextDirection = { x: 1, y: 0 };
    score = 0;
    isPaused = false;
    gameSpeed = 150;
    canChangeDirection = true;
    scoreEl.textContent = score;
    pauseBtn.textContent = '⏸️';
    spawnApple();
}

// Генерация яблока в случайном месте
function spawnApple() {
    let validPosition = false;
    
    while (!validPosition) {
        apple.x = Math.floor(Math.random() * GRID_SIZE);
        apple.y = Math.floor(Math.random() * GRID_SIZE);
        
        validPosition = !snake.some(segment => 
            segment.x === apple.x && segment.y === apple.y
        );
    }
}

// Отрисовка игры
function draw() {
    // Очистка
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Сетка
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= GRID_SIZE; i++) {
        ctx.beginPath();
        ctx.moveTo(i * CELL_SIZE, 0);
        ctx.lineTo(i * CELL_SIZE, canvas.height);
        ctx.stroke();
        
        ctx.beginPath();
        ctx.moveTo(0, i * CELL_SIZE);
        ctx.lineTo(canvas.width, i * CELL_SIZE);
        ctx.stroke();
    }
    
    // Яблоко
    const appleGradient = ctx.createRadialGradient(
        apple.x * CELL_SIZE + CELL_SIZE / 2,
        apple.y * CELL_SIZE + CELL_SIZE / 2,
        0,
        apple.x * CELL_SIZE + CELL_SIZE / 2,
        apple.y * CELL_SIZE + CELL_SIZE / 2,
        CELL_SIZE / 2
    );
    appleGradient.addColorStop(0, '#fca5a5');
    appleGradient.addColorStop(1, '#ef4444');
    
    ctx.fillStyle = appleGradient;
    ctx.beginPath();
    ctx.arc(
        apple.x * CELL_SIZE + CELL_SIZE / 2,
        apple.y * CELL_SIZE + CELL_SIZE / 2,
        CELL_SIZE / 2 - 2,
        0,
        Math.PI * 2
    );
    ctx.fill();
    
    // Блик на яблоке
    ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.beginPath();
    ctx.arc(
        apple.x * CELL_SIZE + CELL_SIZE / 3,
        apple.y * CELL_SIZE + CELL_SIZE / 3,
        CELL_SIZE / 6,
        0,
        Math.PI * 2
    );
    ctx.fill();
    
    // Змейка
    snake.forEach((segment, index) => {
        const gradient = ctx.createLinearGradient(
            segment.x * CELL_SIZE,
            segment.y * CELL_SIZE,
            segment.x * CELL_SIZE + CELL_SIZE,
            segment.y * CELL_SIZE + CELL_SIZE
        );
        
        if (index === 0) {
            // Голова
            gradient.addColorStop(0, '#4ade80');
            gradient.addColorStop(1, '#22c55e');
        } else {
            // Тело с градиентом
            const alpha = 1 - (index / snake.length) * 0.4;
            gradient.addColorStop(0, `rgba(74, 222, 128, ${alpha})`);
            gradient.addColorStop(1, `rgba(34, 197, 94, ${alpha})`);
        }
        
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.roundRect(
            segment.x * CELL_SIZE + 1,
            segment.y * CELL_SIZE + 1,
            CELL_SIZE - 2,
            CELL_SIZE - 2,
            index === 0 ? 8 : 5
        );
        ctx.fill();
        
        // Глаза у головы
        if (index === 0) {
            ctx.fillStyle = '#000';
            const eyeOffset = CELL_SIZE / 4;
            const eyeSize = CELL_SIZE / 6;
            
            if (direction.x === 1) {
                ctx.beginPath();
                ctx.arc(
                    segment.x * CELL_SIZE + CELL_SIZE - eyeOffset,
                    segment.y * CELL_SIZE + eyeOffset,
                    eyeSize,
                    0,
                    Math.PI * 2
                );
                ctx.arc(
                    segment.x * CELL_SIZE + CELL_SIZE - eyeOffset,
                    segment.y * CELL_SIZE + CELL_SIZE - eyeOffset,
                    eyeSize,
                    0,
                    Math.PI * 2
                );
                ctx.fill();
            } else if (direction.x === -1) {
                ctx.beginPath();
                ctx.arc(
                    segment.x * CELL_SIZE + eyeOffset,
                    segment.y * CELL_SIZE + eyeOffset,
                    eyeSize,
                    0,
                    Math.PI * 2
                );
                ctx.arc(
                    segment.x * CELL_SIZE + eyeOffset,
                    segment.y * CELL_SIZE + CELL_SIZE - eyeOffset,
                    eyeSize,
                    0,
                    Math.PI * 2
                );
                ctx.fill();
            } else if (direction.y === -1) {
                ctx.beginPath();
                ctx.arc(
                    segment.x * CELL_SIZE + eyeOffset,
                    segment.y * CELL_SIZE + eyeOffset,
                    eyeSize,
                    0,
                    Math.PI * 2
                );
                ctx.arc(
                    segment.x * CELL_SIZE + CELL_SIZE - eyeOffset,
                    segment.y * CELL_SIZE + eyeOffset,
                    eyeSize,
                    0,
                    Math.PI * 2
                );
                ctx.fill();
            } else {
                ctx.beginPath();
                ctx.arc(
                    segment.x * CELL_SIZE + eyeOffset,
                    segment.y * CELL_SIZE + CELL_SIZE - eyeOffset,
                    eyeSize,
                    0,
                    Math.PI * 2
                );
                ctx.arc(
                    segment.x * CELL_SIZE + CELL_SIZE - eyeOffset,
                    segment.y * CELL_SIZE + CELL_SIZE - eyeOffset,
                    eyeSize,
                    0,
                    Math.PI * 2
                );
                ctx.fill();
            }
        }
    });
}

// Обновление состояния игры
function update() {
    if (isPaused) return;

    direction = { ...nextDirection };
    canChangeDirection = true;

    const head = {
        x: snake[0].x + direction.x,
        y: snake[0].y + direction.y
    };

    // Проверка столкновений со стенами
    if (head.x < 0 || head.x >= GRID_SIZE || head.y < 0 || head.y >= GRID_SIZE) {
        gameOver();
        return;
    }

    // Проверка столкновений с хвостом
    if (snake.some(segment => segment.x === head.x && segment.y === head.y)) {
        gameOver();
        return;
    }

    snake.unshift(head);

    // Проверка: съели ли яблоко
    if (head.x === apple.x && head.y === apple.y) {
        score++;
        scoreEl.textContent = score;

        // Проверка победы
        if (score >= TARGET_SCORE) {
            victory();
            return;
        }

        spawnApple();

        // Ускорение игры каждые 100 яблок
        if (score % 100 === 0 && gameSpeed > 80) {
            gameSpeed -= 10;
            clearInterval(gameLoop);
            gameLoop = setInterval(gameStep, gameSpeed);
        }
    } else {
        snake.pop();
    }
}

// Шаг игры
function gameStep() {
    update();
    draw();
}

// Начало игры
function startGame() {
    initGame();
    startScreen.classList.add('hidden');
    gameOverModal.classList.add('hidden');
    victoryModal.classList.add('hidden');
    
    if (gameLoop) clearInterval(gameLoop);
    gameLoop = setInterval(gameStep, gameSpeed);
}

// Конец игры
function gameOver() {
    clearInterval(gameLoop);
    gameLoop = null;
    finalScoreEl.textContent = score;
    gameOverModal.classList.remove('hidden');
    HapticFeedback.notificationOccurred('error');
}

// Победа
function victory() {
    clearInterval(gameLoop);
    gameLoop = null;
    victoryModal.classList.remove('hidden');
    HapticFeedback.notificationOccurred('success');
    
    // Сохранение результата в Telegram
    if (tg && tg.sendData) {
        tg.sendData(JSON.stringify({ type: 'victory', score: score }));
    }
}

// Пауза
function togglePause() {
    if (!gameLoop && !isPaused) return;
    
    isPaused = !isPaused;
    pauseBtn.textContent = isPaused ? '▶️' : '⏸️';
    
    if (isPaused) {
        clearInterval(gameLoop);
        gameLoop = null;
    } else {
        gameLoop = setInterval(gameStep, gameSpeed);
    }
}

// Управление с клавиатуры
function handleKeyPress(e) {
    if (!canChangeDirection) return;
    
    switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
            if (direction.y !== 1) {
                nextDirection = { x: 0, y: -1 };
                canChangeDirection = false;
            }
            break;
        case 'ArrowDown':
        case 's':
        case 'S':
            if (direction.y !== -1) {
                nextDirection = { x: 0, y: 1 };
                canChangeDirection = false;
            }
            break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
            if (direction.x !== 1) {
                nextDirection = { x: -1, y: 0 };
                canChangeDirection = false;
            }
            break;
        case 'ArrowRight':
        case 'd':
        case 'D':
            if (direction.x !== -1) {
                nextDirection = { x: 1, y: 0 };
                canChangeDirection = false;
            }
            break;
        case ' ':
        case 'Escape':
            togglePause();
            break;
    }
}

// Haptic Feedback для мобильных
const HapticFeedback = {
    impactOccurred: (style) => {
        if (tg && tg.HapticFeedback) {
            tg.HapticFeedback.impactOccurred(style || 'light');
        }
    },
    notificationOccurred: (type) => {
        if (tg && tg.HapticFeedback) {
            tg.HapticFeedback.notificationOccurred(type);
        }
    }
};

// Обработчики событий
document.addEventListener('keydown', handleKeyPress);

pauseBtn.addEventListener('click', () => {
    togglePause();
    HapticFeedback.impactOccurred('light');
});

restartBtn.addEventListener('click', () => {
    startGame();
    HapticFeedback.impactOccurred('medium');
});

startBtn.addEventListener('click', () => {
    startGame();
    HapticFeedback.impactOccurred('medium');
});

tryAgainBtn.addEventListener('click', () => {
    startGame();
    HapticFeedback.impactOccurred('medium');
});

playAgainBtn.addEventListener('click', () => {
    startGame();
    HapticFeedback.impactOccurred('medium');
});

// D-Pad управление для мобильных
document.querySelectorAll('.dpad-btn').forEach(btn => {
    btn.addEventListener('touchstart', (e) => {
        e.preventDefault();
        
        if (!canChangeDirection) return;
        
        const dir = btn.dataset.direction;

        switch (dir) {
            case 'up':
                if (direction.y !== 1) {
                    nextDirection = { x: 0, y: -1 };
                    canChangeDirection = false;
                }
                break;
            case 'down':
                if (direction.y !== -1) {
                    nextDirection = { x: 0, y: 1 };
                    canChangeDirection = false;
                }
                break;
            case 'left':
                if (direction.x !== 1) {
                    nextDirection = { x: -1, y: 0 };
                    canChangeDirection = false;
                }
                break;
            case 'right':
                if (direction.x !== -1) {
                    nextDirection = { x: 1, y: 0 };
                    canChangeDirection = false;
                }
                break;
        }

        HapticFeedback.impactOccurred('light');
    });

    btn.addEventListener('click', (e) => {
        e.preventDefault();
    });
});

// Инициализация
resizeCanvas();
draw();

// Сообщаем Telegram что приложение готово
if (tg && tg.ready) {
    tg.ready();
}
