
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const W = 800;
const H = 600;

let state = "menu";
let difficulty = "Середня";
let character = "Крокодил";
let skin = "Звичайний";

let keys = {};
let joystick = { x: 0, y: 0 };

let player;
let coins = [];
let rocks = [];
let enemies = [];
let items = [];

let score = 0;
let health = 3;
let level = 1;
let timer = 0;
let attackTimer = 0;
let speedTimer = 0;
let messageTimer = 0;

let lastTime = 0;
let record = Number(localStorage.getItem("gameRecord") || 0);

const difficultySettings = {
    "Легка": { enemySpeed: 1.1 },
    "Середня": { enemySpeed: 1.7 },
    "Важка": { enemySpeed: 2.4 }
};

const characterColors = {
    "Крокодил": "#39b54a",
    "Жабка": "#66d94a",
    "Лис": "#e78b35"
};

const skinColors = {
    "Звичайний": null,
    "Темний": "#333344",
    "Золотий": "#e8bd32"
};

function random(min, max) {
    return Math.random() * (max - min) + min;
}

function distance(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y);
}

function createPlayer() {
    player = {
        x: 400,
        y: 300,
        radius: 19,
        speed: 3,
        color: characterColors[character]
    };
}

function randomPosition() {
    return {
        x: random(55, 745),
        y: random(85, 545)
    };
}

function createLevel() {
    coins = [];
    rocks = [];
    enemies = [];
    items = [];

    for (let i = 0; i < 12; i++) {
        const p = randomPosition();
        coins.push({
            x: p.x,
            y: p.y,
            type: i % 5 === 0 ? "diamond" :
                  i % 3 === 0 ? "silver" : "gold",
            collected: false
        });
    }

    for (let i = 0; i < 9; i++) {
        const p = randomPosition();
        rocks.push({
            x: p.x,
            y: p.y,
            radius: random(17, 27),
            moving: i === 0,
            dx: random(-1, 1),
            dy: random(-1, 1)
        });
    }

    const enemyPosition = randomPosition();

    enemies.push({
        x: enemyPosition.x,
        y: enemyPosition.y,
        radius: 20,
        alive: true,
        hitCooldown: 0
    });

    const medkitPosition = randomPosition();

    items.push({
        x: medkitPosition.x,
        y: medkitPosition.y,
        type: "medkit",
        active: true
    });

    const speedPosition = randomPosition();

    items.push({
        x: speedPosition.x,
        y: speedPosition.y,
        type: "speed",
        active: true
    });

    createPlayer();
}

function startGame() {
    score = 0;
    health = 3;
    level = 1;
    timer = 0;
    speedTimer = 0;
    attackTimer = 0;

    createLevel();
    state = "playing";
}

function drawText(text, x, y, size = 24, color = "white") {
    ctx.fillStyle = color;
    ctx.font = `bold ${size}px Arial`;
    ctx.textAlign = "center";
    ctx.fillText(text, x, y);
}

function drawBackground() {
    ctx.fillStyle = "#49834a";
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = "#5b9655";
    ctx.lineWidth = 2;

    for (let x = 0; x < W; x += 40) {
        for (let y = 0; y < H; y += 40) {
            ctx.beginPath();
            ctx.arc(x + 15, y + 15, 2, 0, Math.PI * 2);
            ctx.stroke();
        }
    }

    ctx.fillStyle = "#376d3b";
    ctx.fillRect(0, 0, W, 55);
}

function drawPlayer() {
    let color = skinColors[skin] || player.color;

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(player.x, player.y, player.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#17351b";
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = "white";
    ctx.beginPath();
    ctx.arc(player.x + 6, player.y - 5, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "black";
    ctx.beginPath();
    ctx.arc(player.x + 7, player.y - 5, 2, 0, Math.PI * 2);
    ctx.fill();

    if (attackTimer > 0) {
        ctx.strokeStyle = "#fff27a";
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(player.x, player.y, player.radius + 16, 0, Math.PI * 2);
        ctx.stroke();
    }
}

function drawCoins() {
    for (const coin of coins) {
        if (coin.collected) continue;

        let color = "#ffd700";
        let radius = 9;

        if (coin.type === "silver") {
            color = "#d9e1e8";
            radius = 11;
        }

        if (coin.type === "diamond") {
            color = "#45eaff";
            radius = 13;
        }

        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(coin.x, coin.y, radius, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = "#654d13";
        ctx.lineWidth = 2;
        ctx.stroke();
    }
}

function drawRocks() {
    for (const rock of rocks) {
        ctx.fillStyle = "#777777";
        ctx.beginPath();
        ctx.arc(rock.x, rock.y, rock.radius, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = "#454545";
        ctx.lineWidth = 3;
        ctx.stroke();
    }
}

function drawEnemies() {
    for (const enemy of enemies) {
        if (!enemy.alive) continue;

        ctx.fillStyle = "#b52e2e";
        ctx.beginPath();
        ctx.arc(enemy.x, enemy.y, enemy.radius, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "white";
        ctx.beginPath();
        ctx.arc(enemy.x + 6, enemy.y - 5, 5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "black";
        ctx.beginPath();
        ctx.arc(enemy.x + 7, enemy.y - 5, 2, 0, Math.PI * 2);
        ctx.fill();
    }
}

function drawItems() {
    for (const item of items) {
        if (!item.active) continue;

        if (item.type === "medkit") {
            ctx.fillStyle = "white";
            ctx.fillRect(item.x - 12, item.y - 12, 24, 24);

            ctx.fillStyle = "red";
            ctx.fillRect(item.x - 3, item.y - 9, 6, 18);
            ctx.fillRect(item.x - 9, item.y - 3, 18, 6);
        } else {
            ctx.fillStyle = "#ffeb3b";
            ctx.beginPath();
            ctx.arc(item.x, item.y, 12, 0, Math.PI * 2);
            ctx.fill();

            drawText("S", item.x, item.y + 6, 15, "#333");
        }
    }
}

function drawHUD() {
    ctx.fillStyle = "#17351b";
    ctx.fillRect(0, 0, W, 55);

    ctx.textAlign = "left";
    ctx.fillStyle = "white";
    ctx.font = "bold 19px Arial";

    ctx.fillText("Монети: " + score, 15, 34);
    ctx.fillText("Здоров'я: " + "❤".repeat(health), 190, 34);
    ctx.fillText("Рівень: " + level, 390, 34);

    ctx.textAlign = "right";
    ctx.fillText("Час: " + Math.floor(timer) + "с", 780, 34);
}

function drawPlayButton(x, y) {
    ctx.fillStyle = "#e8bd32";
    ctx.fillRect(x, y, 230, 55);

    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y, 230, 55);

    drawText("ГРАТИ", x + 115, y + 36, 25, "#183d25");
}

function drawMenu() {
    drawBackground();

    ctx.fillStyle = "#183d25cc";
    ctx.fillRect(100, 55, 600, 500);

    drawText("МОЯ 2D ГРА", 400, 125, 45, "#ffe66d");
    drawText("Обери налаштування", 400, 170, 23);

    drawText("Складність: " + difficulty, 400, 225, 23);
    drawText("Персонаж: " + character, 400, 275, 23);
    drawText("Скін: " + skin, 400, 325, 23);

    drawPlayButton(285, 370);

    drawText("1 — Легка | 2 — Середня | 3 — Важка", 400, 455, 18);
    drawText("C — Персонаж | S — Скін", 400, 485, 18);
    drawText("Рекорд: " + record, 400, 520, 20);
}

function drawGame() {
    drawBackground();
    drawCoins();
    drawRocks();
    drawItems();
    drawEnemies();
    drawPlayer();
    drawHUD();
}

function drawPause() {
    drawGame();

    ctx.fillStyle = "#000000aa";
    ctx.fillRect(0, 0, W, H);

    drawText("ПАУЗА", 400, 260, 50, "#ffe66d");
    drawText("Натисни P, щоб продовжити", 400, 320, 23);
}

function drawEnd() {
    drawBackground();

    ctx.fillStyle = "#183d25dd";
    ctx.fillRect(100, 150, 600, 300);

    if (state === "won") {
        drawText("ТИ ПЕРЕМІГ!", 400, 240, 45, "#ffe66d");
    } else {
        drawText("ГРУ ЗАВЕРШЕНО", 400, 240, 38, "#ff7777");
    }

    drawText("Монети: " + score, 400, 300, 28);
    drawText("Рекорд: " + record, 400, 345, 23);

    drawPlayButton(285, 375);
}

function collidesWithRock(x, y, radius) {
    for (const rock of rocks) {
        if (Math.hypot(x - rock.x, y - rock.y) < radius + rock.radius) {
            return true;
        }
    }

    return false;
}

function movePlayer(dx, dy) {
    let length = Math.hypot(dx, dy);

    if (length > 1) {
        dx /= length;
        dy /= length;
    }

    const speed = speedTimer > 0 ? 5 : player.speed;

    let newX = player.x + dx * speed;
    let newY = player.y + dy * speed;

    newX = Math.max(player.radius, Math.min(W - player.radius, newX));
    newY = Math.max(65, Math.min(H - player.radius, newY));

    if (!collidesWithRock(newX, player.y, player.radius)) {
        player.x = newX;
    }

    if (!collidesWithRock(player.x, newY, player.radius)) {
        player.y = newY;
    }
}

function updateRocks() {
    for (const rock of rocks) {
        if (!rock.moving) continue;

        rock.x += rock.dx * 1.5;
        rock.y += rock.dy * 1.5;

        if (rock.x < 30 || rock.x > W - 30) rock.dx *= -1;
        if (rock.y < 75 || rock.y > H - 30) rock.dy *= -1;
    }
}

function updateEnemy() {
    const setting = difficultySettings[difficulty];

    for (const enemy of enemies) {
        if (!enemy.alive) continue;

        const dx = player.x - enemy.x;
        const dy = player.y - enemy.y;
        const length = Math.hypot(dx, dy);

        if (length > 1) {
            const nx = enemy.x + dx / length * setting.enemySpeed;
            const ny = enemy.y + dy / length * setting.enemySpeed;

            if (!collidesWithRock(nx, ny, enemy.radius)) {
                enemy.x = nx;
                enemy.y = ny;
            }
        }

        if (distance(player, enemy) < player.radius + enemy.radius) {
            if (attackTimer <= 0 && !enemy.hitCooldown) {
                health--;
                enemy.hitCooldown = 70;

                if (health <= 0) {
                    state = "lost";
                }
            }
        }

        if (enemy.hitCooldown > 0) {
            enemy.hitCooldown--;
        }
    }
}

function attack() {
    if (attackTimer > 0) return;

    attackTimer = 18;

    for (const enemy of enemies) {
        if (enemy.alive && distance(player, enemy) < 85) {
            enemy.alive = false;
            score += 2;
        }
    }
}

function updateCoins() {
    for (const coin of coins) {
        if (coin.collected) continue;

        if (distance(player, coin) < player.radius + 15) {
            coin.collected = true;

            if (coin.type === "gold") score += 1;
            if (coin.type === "silver") score += 3;
            if (coin.type === "diamond") score += 5;
        }
    }

    if (score >= 10) {
        if (level === 1) {
            level = 2;
            score = 0;
            createLevel();
            messageTimer = 120;
        } else {
            state = "won";
        }
    }
}

function updateItems() {
    for (const item of items) {
        if (!item.active) continue;

        if (distance(player, item) < player.radius + 15) {
            item.active = false;

            if (item.type === "medkit") {
                health = Math.min(3, health + 1);
            }

            if (item.type === "speed") {
                speedTimer = 300;
            }
        }
    }
}

function update() {
    if (state !== "playing") return;

    timer += 1 / 60;

    let dx = 0;
    let dy = 0;

    if (keys["ArrowLeft"] || keys["a"]) dx--;
    if (keys["ArrowRight"] || keys["d"]) dx++;
    if (keys["ArrowUp"] || keys["w"]) dy--;
    if (keys["ArrowDown"] || keys["s"]) dy++;

    dx += joystick.x;
    dy += joystick.y;

    movePlayer(dx, dy);

    if (attackTimer > 0) attackTimer--;
    if (speedTimer > 0) speedTimer--;
    if (messageTimer > 0) messageTimer--;

    updateRocks();
    updateEnemy();
    updateCoins();
    updateItems();

    if (score > record) {
        record = score;
        localStorage.setItem("gameRecord", record);
    }
}

function draw() {
    if (state === "menu") {
        drawMenu();
    } else if (state === "playing") {
        drawGame();

        if (messageTimer > 0) {
            drawText("РІВЕНЬ 2!", 400, 280, 42, "#ffe66d");
        }
    } else if (state === "paused") {
        drawPause();
    } else {
        drawEnd();
    }
}

function loop(timestamp) {
    const delta = timestamp - lastTime;
    lastTime = timestamp;

    if (delta < 100) {
        update();
    }

    draw();
    requestAnimationFrame(loop);
}

// Управление клавиатурой
document.addEventListener("keydown", (event) => {
    keys[event.key] = true;
    keys[event.key.toLowerCase()] = true;

    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(event.key)) {
        event.preventDefault();
    }

    if (event.key === "Enter") {
        if (state === "menu" || state === "won" || state === "lost") {
            startGame();
        }
    }

    if (event.key.toLowerCase() === "p") {
        if (state === "playing") state = "paused";
        else if (state === "paused") state = "playing";
    }

    if (state === "menu") {
        if (event.key === "1") difficulty = "Легка";
        if (event.key === "2") difficulty = "Середня";
        if (event.key === "3") difficulty = "Важка";

        if (event.key.toLowerCase() === "c") {
            const characters = ["Крокодил", "Жабка", "Лис"];
            character = characters[
                (characters.indexOf(character) + 1) % characters.length
            ];
        }

        if (event.key.toLowerCase() === "s") {
            const skins = ["Звичайний", "Темний", "Золотий"];
            skin = skins[(skins.indexOf(skin) + 1) % skins.length];
        }
    }

    if (event.code === "Space" && state === "playing") {
        attack();
    }
});

document.addEventListener("keyup", (event) => {
    keys[event.key] = false;
    keys[event.key.toLowerCase()] = false;
});

// Нажатие на кнопку на экране — мышкой или пальцем
canvas.addEventListener("pointerdown", (event) => {
    const rect = canvas.getBoundingClientRect();

    const x = (event.clientX - rect.left) * W / rect.width;
    const y = (event.clientY - rect.top) * H / rect.height;

    const buttonX = 285;
    const buttonY = state === "menu" ? 370 : 375;

    if (
        (state === "menu" || state === "won" || state === "lost") &&
        x >= buttonX &&
        x <= buttonX + 230 &&
        y >= buttonY &&
        y <= buttonY + 55
    ) {
        startGame();
    }
});

// Мобильное управление
const joystickElement = document.getElementById("joystick");
const stickElement = document.getElementById("stick");
const attackButton = document.getElementById("attack-button");

let joystickPointer = null;

function resetJoystick() {
    joystick.x = 0;
    joystick.y = 0;
    stickElement.style.transform = "translate(0px, 0px)";
}

joystickElement.addEventListener("pointerdown", (event) => {
    joystickPointer = event.pointerId;
    joystickElement.setPointerCapture(event.pointerId);
    moveJoystick(event);
});

joystickElement.addEventListener("pointermove", (event) => {
    if (event.pointerId !== joystickPointer) return;
    moveJoystick(event);
});

function moveJoystick(event) {
    const rect = joystickElement.getBoundingClientRect();

    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    let dx = event.clientX - centerX;
    let dy = event.clientY - centerY;

    const maxDistance = rect.width * 0.32;
    const length = Math.hypot(dx, dy);

    if (length > maxDistance) {
        dx = dx / length * maxDistance;
        dy = dy / length * maxDistance;
    }

    joystick.x = dx / maxDistance;
    joystick.y = dy / maxDistance;

    stickElement.style.transform = `translate(${dx}px, ${dy}px)`;
}

function releaseJoystick(event) {
    if (event.pointerId !== joystickPointer) return;
    joystickPointer = null;
    resetJoystick();
}

joystickElement.addEventListener("pointerup", releaseJoystick);
joystickElement.addEventListener("pointercancel", releaseJoystick);

attackButton.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    if (state === "playing") attack();
});

createPlayer();
requestAnimationFrame(loop);
