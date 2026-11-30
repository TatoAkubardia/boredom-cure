const WIDTH = 960;
const HEIGHT = 680;
const STORAGE_KEY = "neon_arcade_best_v1";

const GAME_SPEED = 1;   // 1 = original speed, lower = slower
const TICK_MS = 1000 / 100;

const COLORS = {
    bg: "#0c0e18",
    grid: "#161a2a",
    white: "#f5f8ff",
    cyan: "#00f0ff",
    pink: "#ff2d91",
    green: "#32ff82",
    yellow: "#ffd728",
    purple: "#af55ff",
    orange: "#ff7828"
};

function rectsOverlap(a, b) {
    return (
        a.x < b.x + b.w &&
        a.x + a.w > b.x &&
        a.y < b.y + b.h &&
        a.y + a.h > b.y
    );
}

class ParticleSystem {
    constructor() {
        this.list = [];
    }

    emit(x, y, color, count = 15, minSpd = 2, maxSpd = 6) {
        for (let i = 0; i < count; i++) {
            const angle = Math.random() * Math.PI * 2;
            const spd = minSpd + Math.random() * (maxSpd - minSpd);
            this.list.push({
                x,
                y,
                vx: Math.cos(angle) * spd,
                vy: Math.sin(angle) * spd,
                color,
                size: 3 + Math.random() * 4,
                life: 25 + Math.floor(Math.random() * 15)
            });
        }
    }

    update() {
        for (let i = this.list.length - 1; i >= 0; i--) {
            const p = this.list[i];
            p.x += p.vx;
            p.y += p.vy;
            p.vx *= 0.95;
            p.vy *= 0.95;
            p.size *= 0.96;
            p.life--;
            if (p.life <= 0 || p.size < 0.5) {
                this.list.splice(i, 1);
            }
        }
    }

    draw(ctx) {
        for (const p of this.list) {
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
        }
    }
}

class BaseGame {
    constructor(app) {
        this.app = app;
        this.score = 0;
        this.gameOver = false;
        this.shake = 0;
        this.particles = new ParticleSystem();
    }

    addShake(frames = 10) {
        this.shake = Math.max(this.shake, frames);
    }

    onKeyDown(e) {}
    onMouseMove(x, y) {}
    onMouseDown(x, y, button) {}
    update(keys) {}
    draw(ctx) {}
}

// 1. Meteor Dodge
class MeteorDodgeGame extends BaseGame {
    constructor(app) {
        super(app);
        this.player = { x: WIDTH / 2 - 20, y: HEIGHT - 70, w: 40, h: 40 };
        this.blocks = [];
        this.spawnTimer = 0;
    }

    update(keys) {
        this.particles.update();
        const dashing = keys["ShiftLeft"] || keys["ShiftRight"];
        const speed = dashing ? 11 : 6.5;

        if (keys["ArrowLeft"] || keys["KeyA"]) this.player.x -= speed;
        if (keys["ArrowRight"] || keys["KeyD"]) this.player.x += speed;
        this.player.x = Math.max(0, Math.min(WIDTH - this.player.w, this.player.x));

        if (dashing && Math.random() < 0.45) {
            this.particles.emit(this.player.x + this.player.w / 2, this.player.y + this.player.h, COLORS.cyan, 1, 0.5, 2);
        }

        const difficulty = Math.min(12, Math.floor(this.score / 15));
        this.spawnTimer++;
        if (this.spawnTimer >= Math.max(6, 20 - difficulty)) {
            const size = 28 + Math.floor(Math.random() * 25);
            this.blocks.push({
                x: Math.random() * (WIDTH - size),
                y: -size,
                w: size,
                h: size,
                speed: 4.5 + Math.random() * 3 + difficulty * 0.4
            });
            this.spawnTimer = 0;
        }

        for (let i = this.blocks.length - 1; i >= 0; i--) {
            const b = this.blocks[i];
            b.y += b.speed;
            if (b.y > HEIGHT) {
                this.blocks.splice(i, 1);
                this.score += 2;
            } else if (rectsOverlap(this.player, b)) {
                this.addShake(15);
                this.particles.emit(this.player.x + 20, this.player.y + 20, COLORS.pink, 25);
                this.gameOver = true;
                return;
            }
        }
    }

    draw(ctx) {
        ctx.fillStyle = COLORS.green;
        ctx.fillRect(this.player.x, this.player.y, this.player.w, this.player.h);
        ctx.fillStyle = COLORS.white;
        ctx.fillRect(this.player.x + 8, this.player.y + 8, this.player.w - 16, this.player.h - 16);

        ctx.fillStyle = COLORS.pink;
        for (const b of this.blocks) {
            ctx.fillRect(b.x, b.y, b.w, b.h);
        }

        this.particles.draw(ctx);
    }
}

// 2. Neon Breakout
class NeonBreakoutGame extends BaseGame {
    constructor(app) {
        super(app);
        this.paddle = { x: WIDTH / 2 - 75, y: HEIGHT - 45, w: 150, h: 16 };
        this.lives = 3;
        this.blocks = [];
        const colors = [COLORS.pink, COLORS.orange, COLORS.yellow, COLORS.green, COLORS.cyan];
        let row = 0;
        for (let y = 60; y < 235; y += 35) {
            const color = colors[row % colors.length];
            const pts = (5 - row) * 10;
            for (let x = 32; x < WIDTH - 90; x += 90) {
                this.blocks.push({ x, y, w: 82, h: 26, color, pts });
            }
            row++;
        }
        this.resetBall();
    }

    resetBall() {
        this.ball = { x: WIDTH / 2 - 9, y: HEIGHT - 70, w: 18, h: 18 };
        this.vx = (Math.random() < 0.5 ? -1 : 1) * 5;
        this.vy = -5.5;
    }

    update(keys) {
        this.particles.update();
        if (keys["ArrowLeft"] || keys["KeyA"]) this.paddle.x -= 9;
        if (keys["ArrowRight"] || keys["KeyD"]) this.paddle.x += 9;
        this.paddle.x = Math.max(0, Math.min(WIDTH - this.paddle.w, this.paddle.x));

        this.ball.x += this.vx;
        this.ball.y += this.vy;

        if (this.ball.x <= 0 || this.ball.x + this.ball.w >= WIDTH) {
            this.vx *= -1;
        }
        if (this.ball.y <= 0) {
            this.vy *= -1;
        }

        if (this.vy > 0 && rectsOverlap(this.ball, this.paddle)) {
            const ballCenter = this.ball.x + this.ball.w / 2;
            const paddleCenter = this.paddle.x + this.paddle.w / 2;
            const offset = (ballCenter - paddleCenter) / (this.paddle.w / 2);
            this.vx = offset * 7.5;
            this.vy = -Math.abs(this.vy);
        }

        for (let i = this.blocks.length - 1; i >= 0; i--) {
            const b = this.blocks[i];
            if (rectsOverlap(this.ball, b)) {
                this.blocks.splice(i, 1);
                this.vy *= -1;
                this.score += b.pts;
                this.particles.emit(b.x + b.w / 2, b.y + b.h / 2, b.color, 15);
                this.addShake(3);
                break;
            }
        }

        if (this.ball.y > HEIGHT) {
            this.lives--;
            this.addShake(12);
            if (this.lives <= 0) {
                this.gameOver = true;
            } else {
                this.resetBall();
            }
        }

        if (this.blocks.length === 0) {
            this.score += 500;
            this.gameOver = true;
        }
    }

    draw(ctx) {
        for (const b of this.blocks) {
            ctx.fillStyle = b.color;
            ctx.fillRect(b.x, b.y, b.w, b.h);
        }

        ctx.fillStyle = COLORS.cyan;
        ctx.fillRect(this.paddle.x, this.paddle.y, this.paddle.w, this.paddle.h);

        ctx.fillStyle = COLORS.white;
        ctx.beginPath();
        ctx.arc(this.ball.x + this.ball.w / 2, this.ball.y + this.ball.h / 2, this.ball.w / 2, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = COLORS.white;
        ctx.font = "16px Consolas, monospace";
        ctx.fillText(`Lives: ${this.lives}`, 16, HEIGHT - 14);

        this.particles.draw(ctx);
    }
}

// 3. Aim Trainer
class AimTrainerGame extends BaseGame {
    constructor(app) {
        super(app);
        this.combo = 0;
        this.timeLeft = 30;
        this.startTime = performance.now();
        this.mouse = { x: WIDTH / 2, y: HEIGHT / 2 };
        this.spawnTarget();
    }

    spawnTarget() {
        const r = 22 + Math.floor(Math.random() * 13);
        this.target = {
            x: 80 + Math.random() * (WIDTH - 160),
            y: 90 + Math.random() * (HEIGHT - 170),
            r,
            vx: (Math.random() < 0.5 ? -1 : 1) * (2 + Math.random() * 2),
            vy: (Math.random() < 0.5 ? -1 : 1) * 2.2
        };
    }

    onMouseMove(x, y) {
        this.mouse.x = x;
        this.mouse.y = y;
    }

    onMouseDown(x, y, button) {
        if (button !== 0 || this.gameOver) return;
        const dist = Math.hypot(x - this.target.x, y - this.target.y);
        if (dist <= this.target.r) {
            this.combo++;
            this.score += 10 + Math.min(50, this.combo * 5);
            this.particles.emit(this.target.x, this.target.y, COLORS.yellow, 20);
            this.addShake(3);
            this.spawnTarget();
        } else {
            this.combo = 0;
        }
    }

    update() {
        this.particles.update();
        this.target.x += this.target.vx;
        this.target.y += this.target.vy;

        if (this.target.x - this.target.r < 20 || this.target.x + this.target.r > WIDTH - 20) {
            this.target.vx *= -1;
        }
        if (this.target.y - this.target.r < 20 || this.target.y + this.target.r > HEIGHT - 20) {
            this.target.vy *= -1;
        }

        const elapsed = Math.floor((performance.now() - this.startTime) / 1000);
        this.timeLeft = Math.max(0, 30 - elapsed);
        if (this.timeLeft <= 0) {
            this.gameOver = true;
        }
    }

    draw(ctx) {
        ctx.fillStyle = COLORS.pink;
        ctx.beginPath();
        ctx.arc(this.target.x, this.target.y, this.target.r, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = COLORS.white;
        ctx.beginPath();
        ctx.arc(this.target.x, this.target.y, this.target.r * 0.65, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = COLORS.pink;
        ctx.beginPath();
        ctx.arc(this.target.x, this.target.y, this.target.r * 0.3, 0, Math.PI * 2);
        ctx.fill();

        const { x: mx, y: my } = this.mouse;
        ctx.strokeStyle = COLORS.cyan;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(mx, my, 14, 0, Math.PI * 2);
        ctx.moveTo(mx - 20, my);
        ctx.lineTo(mx + 20, my);
        ctx.moveTo(mx, my - 20);
        ctx.lineTo(mx, my + 20);
        ctx.stroke();

        ctx.fillStyle = COLORS.cyan;
        ctx.font = "18px Consolas, monospace";
        ctx.fillText(`Time: ${this.timeLeft}s  |  Combo: x${this.combo}`, 18, 28);

        this.particles.draw(ctx);
    }
}

// 4. Neon Snake
class NeonSnakeGame extends BaseGame {
    constructor(app) {
        super(app);
        this.grid = 24;
        this.cols = Math.floor(WIDTH / this.grid);
        this.rows = Math.floor(HEIGHT / this.grid);
        this.body = [
            { x: 10, y: 10 },
            { x: 9, y: 10 },
            { x: 8, y: 10 }
        ];
        this.dir = { x: 1, y: 0 };
        this.nextDir = { x: 1, y: 0 };
        this.food = this.spawnFood();
        this.moveTimer = 0;
        this.moveDelay = 7;
    }

    spawnFood() {
        while (true) {
            const pos = {
                x: 1 + Math.floor(Math.random() * (this.cols - 2)),
                y: 1 + Math.floor(Math.random() * (this.rows - 2))
            };
            if (!this.body.some((seg) => seg.x === pos.x && seg.y === pos.y)) {
                return pos;
            }
        }
    }

    onKeyDown(e) {
        const candidates = {
            ArrowUp: { x: 0, y: -1 },
            KeyW: { x: 0, y: -1 },
            ArrowDown: { x: 0, y: 1 },
            KeyS: { x: 0, y: 1 },
            ArrowLeft: { x: -1, y: 0 },
            KeyA: { x: -1, y: 0 },
            ArrowRight: { x: 1, y: 0 },
            KeyD: { x: 1, y: 0 }
        };
        const next = candidates[e.code];
        if (!next) return;
        if (next.x !== -this.dir.x || next.y !== -this.dir.y) {
            this.nextDir = next;
        }
    }

    update() {
        this.particles.update();
        this.moveTimer++;
        if (this.moveTimer < this.moveDelay) return;
        this.moveTimer = 0;

        this.dir = this.nextDir;
        const head = this.body[0];
        const nx = head.x + this.dir.x;
        const ny = head.y + this.dir.y;

        const hitWall = nx < 0 || nx >= this.cols || ny < 0 || ny >= this.rows;
        const hitSelf = this.body.some((seg) => seg.x === nx && seg.y === ny);
        if (hitWall || hitSelf) {
            this.addShake(14);
            this.particles.emit(head.x * this.grid + 12, head.y * this.grid + 12, COLORS.pink, 22);
            this.gameOver = true;
            return;
        }

        this.body.unshift({ x: nx, y: ny });
        if (nx === this.food.x && ny === this.food.y) {
            this.score += 10;
            this.particles.emit(
                nx * this.grid + this.grid / 2,
                ny * this.grid + this.grid / 2,
                COLORS.pink,
                18
            );
            this.food = this.spawnFood();
            this.moveDelay = Math.max(3, 7 - Math.floor(this.score / 50));
        } else {
            this.body.pop();
        }
    }

    draw(ctx) {
        const fx = this.food.x * this.grid + this.grid / 2;
        const fy = this.food.y * this.grid + this.grid / 2;
        ctx.fillStyle = "rgba(255, 45, 145, 0.25)";
        ctx.beginPath();
        ctx.arc(fx, fy, 16, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = COLORS.pink;
        ctx.beginPath();
        ctx.arc(fx, fy, 9, 0, Math.PI * 2);
        ctx.fill();

        this.body.forEach((seg, idx) => {
            ctx.fillStyle = idx === 0 ? COLORS.cyan : COLORS.green;
            ctx.fillRect(seg.x * this.grid + 2, seg.y * this.grid + 2, this.grid - 4, this.grid - 4);
        });

        this.particles.draw(ctx);
    }
}

// 5. Star Defender
class StarDefenderGame extends BaseGame {
    constructor(app) {
        super(app);
        this.player = { x: WIDTH / 2 - 24, y: HEIGHT - 65, w: 48, h: 38 };
        this.bullets = [];
        this.enemies = [];
        this.stars = Array.from({ length: 55 }, () => ({
            x: Math.random() * WIDTH,
            y: Math.random() * HEIGHT,
            r: 1 + Math.floor(Math.random() * 3)
        }));
        this.spawnTimer = 0;
        this.cooldown = 0;
    }

    update(keys) {
        this.particles.update();
        if (this.cooldown > 0) this.cooldown--;

        for (const s of this.stars) {
            s.y += s.r;
            if (s.y > HEIGHT) {
                s.x = Math.random() * WIDTH;
                s.y = 0;
            }
        }

        if (keys["ArrowLeft"] || keys["KeyA"]) this.player.x -= 7;
        if (keys["ArrowRight"] || keys["KeyD"]) this.player.x += 7;
        this.player.x = Math.max(0, Math.min(WIDTH - this.player.w, this.player.x));

        if (keys["Space"] && this.cooldown === 0) {
            this.bullets.push({ x: this.player.x + this.player.w / 2 - 3, y: this.player.y - 12, w: 6, h: 16 });
            this.cooldown = 12;
        }

        const spawnRate = Math.max(16, 40 - Math.floor(this.score / 30));
        const enemySpeed = 2.8 + this.score / 150;
        this.spawnTimer++;
        if (this.spawnTimer >= spawnRate) {
            this.enemies.push({ x: 20 + Math.random() * (WIDTH - 62), y: -34, w: 42, h: 34 });
            this.spawnTimer = 0;
        }

        for (let i = this.bullets.length - 1; i >= 0; i--) {
            this.bullets[i].y -= 11;
            if (this.bullets[i].y + this.bullets[i].h < 0) {
                this.bullets.splice(i, 1);
            }
        }

        for (let i = this.enemies.length - 1; i >= 0; i--) {
            const e = this.enemies[i];
            e.y += enemySpeed;

            if (rectsOverlap(e, this.player) || e.y + e.h >= HEIGHT) {
                this.addShake(15);
                this.particles.emit(this.player.x + 24, this.player.y + 19, COLORS.pink, 25);
                this.gameOver = true;
                return;
            }

            let destroyed = false;
            for (let j = this.bullets.length - 1; j >= 0; j--) {
                if (rectsOverlap(e, this.bullets[j])) {
                    this.particles.emit(e.x + e.w / 2, e.y + e.h / 2, COLORS.orange, 20);
                    this.addShake(4);
                    this.enemies.splice(i, 1);
                    this.bullets.splice(j, 1);
                    this.score += 10;
                    destroyed = true;
                    break;
                }
            }
            if (destroyed) continue;
        }
    }

    draw(ctx) {
        ctx.fillStyle = "#828ca5";
        for (const s of this.stars) {
            ctx.beginPath();
            ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
            ctx.fill();
        }

        const cx = this.player.x + this.player.w / 2;
        ctx.fillStyle = COLORS.orange;
        ctx.beginPath();
        ctx.moveTo(cx - 8, this.player.y + this.player.h);
        ctx.lineTo(cx + 8, this.player.y + this.player.h);
        ctx.lineTo(cx, this.player.y + this.player.h + 10 + Math.random() * 8);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = COLORS.cyan;
        ctx.beginPath();
        ctx.moveTo(cx, this.player.y);
        ctx.lineTo(this.player.x, this.player.y + this.player.h);
        ctx.lineTo(cx, this.player.y + this.player.h - 8);
        ctx.lineTo(this.player.x + this.player.w, this.player.y + this.player.h);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = COLORS.yellow;
        for (const b of this.bullets) {
            ctx.fillRect(b.x, b.y, b.w, b.h);
        }

        for (const e of this.enemies) {
            ctx.fillStyle = COLORS.pink;
            ctx.fillRect(e.x, e.y, e.w, e.h);
            ctx.fillStyle = COLORS.white;
            ctx.fillRect(e.x + 8, e.y + 10, 8, 6);
            ctx.fillRect(e.x + e.w - 16, e.y + 10, 8, 6);
        }

        this.particles.draw(ctx);
    }
}

// 6. Cyber Pong
class CyberPongGame extends BaseGame {
    constructor(app) {
        super(app);
        this.p1 = { x: 30, y: HEIGHT / 2 - 52, w: 16, h: 105 };
        this.p2 = { x: WIDTH - 46, y: HEIGHT / 2 - 52, w: 16, h: 105 };
        this.p1Goals = 0;
        this.p2Goals = 0;
        this.resetBall(1);
    }

    resetBall(direction) {
        this.ball = { x: WIDTH / 2 - 10, y: HEIGHT / 2 - 10, w: 20, h: 20 };
        const angle = (Math.random() - 0.5) * 1.0;
        const speed = 6.5;
        this.vx = Math.cos(angle) * speed * direction;
        this.vy = Math.sin(angle) * speed;
    }

    update(keys) {
        this.particles.update();
        if (keys["KeyW"] || keys["ArrowUp"]) this.p1.y -= 8;
        if (keys["KeyS"] || keys["ArrowDown"]) this.p1.y += 8;
        this.p1.y = Math.max(0, Math.min(HEIGHT - this.p1.h, this.p1.y));

        const aiSpeed = 5.6;
        const ballCenterY = this.ball.y + this.ball.h / 2;
        const p2CenterY = this.p2.y + this.p2.h / 2;
        if (p2CenterY < ballCenterY - 10) this.p2.y += aiSpeed;
        else if (p2CenterY > ballCenterY + 10) this.p2.y -= aiSpeed;
        this.p2.y = Math.max(0, Math.min(HEIGHT - this.p2.h, this.p2.y));

        this.ball.x += this.vx;
        this.ball.y += this.vy;

        if (this.ball.y <= 0 || this.ball.y + this.ball.h >= HEIGHT) {
            this.vy *= -1;
            this.particles.emit(this.ball.x + 10, this.ball.y + 10, COLORS.cyan, 8);
        }

        for (const [paddle, dir] of [[this.p1, 1], [this.p2, -1]]) {
            if (rectsOverlap(this.ball, paddle)) {
                const offset = ((this.ball.y + this.ball.h / 2) - (paddle.y + paddle.h / 2)) / (paddle.h / 2);
                const bounceAngle = offset * 0.9;
                const speed = Math.min(13, Math.hypot(this.vx, this.vy) * 1.05);
                this.vx = Math.cos(bounceAngle) * speed * dir;
                this.vy = Math.sin(bounceAngle) * speed;
                this.particles.emit(this.ball.x + 10, this.ball.y + 10, COLORS.yellow, 12);
            }
        }

        if (this.ball.x + this.ball.w < 0) {
            this.p2Goals++;
            this.addShake(10);
            this.resetBall(1);
        } else if (this.ball.x > WIDTH) {
            this.p1Goals++;
            this.score += 100;
            this.addShake(10);
            this.resetBall(-1);
        }

        if (this.p1Goals >= 5 || this.p2Goals >= 5) {
            this.gameOver = true;
        }
    }

    draw(ctx) {
        ctx.fillStyle = "#1d2338";
        for (let y = 12; y < HEIGHT; y += 28) {
            ctx.fillRect(WIDTH / 2 - 2, y, 4, 16);
        }

        ctx.font = "bold 44px Consolas, monospace";
        ctx.fillStyle = COLORS.green;
        ctx.fillText(String(this.p1Goals), WIDTH / 2 - 90, 72);
        ctx.fillStyle = COLORS.pink;
        ctx.fillText(String(this.p2Goals), WIDTH / 2 + 55, 72);

        ctx.fillStyle = COLORS.green;
        ctx.fillRect(this.p1.x, this.p1.y, this.p1.w, this.p1.h);
        ctx.fillStyle = COLORS.pink;
        ctx.fillRect(this.p2.x, this.p2.y, this.p2.w, this.p2.h);

        ctx.fillStyle = COLORS.white;
        ctx.beginPath();
        ctx.arc(this.ball.x + 10, this.ball.y + 10, 10, 0, Math.PI * 2);
        ctx.fill();

        this.particles.draw(ctx);
    }
}

// 7. Cyber Flap
class CyberFlapGame extends BaseGame {
    constructor(app) {
        super(app);
        this.bird = { x: 180, y: HEIGHT / 2, w: 34, h: 26 };
        this.vy = 0;
        this.pipes = [];
        this.pipeTimer = 0;
    }

    flap() {
        this.vy = -8.5;
        this.particles.emit(this.bird.x, this.bird.y + this.bird.h / 2, COLORS.cyan, 8);
    }

    onKeyDown(e) {
        if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") {
            this.flap();
        }
    }

    onMouseDown(x, y, button) {
        if (button === 0 && !this.gameOver) {
            this.flap();
        }
    }

    update() {
        this.particles.update();
        this.vy += 0.45;
        this.bird.y += this.vy;

        if (this.bird.y < 0 || this.bird.y + this.bird.h > HEIGHT) {
            this.addShake(15);
            this.gameOver = true;
            return;
        }

        this.pipeTimer++;
        if (this.pipeTimer >= 85) {
            const gapY = 120 + Math.random() * (HEIGHT - 280);
            const gapH = 155;
            this.pipes.push({
                top: { x: WIDTH, y: 0, w: 64, h: gapY },
                bot: { x: WIDTH, y: gapY + gapH, w: 64, h: HEIGHT - (gapY + gapH) },
                scored: false
            });
            this.pipeTimer = 0;
        }

        for (let i = this.pipes.length - 1; i >= 0; i--) {
            const p = this.pipes[i];
            p.top.x -= 4.5;
            p.bot.x -= 4.5;

            if (rectsOverlap(this.bird, p.top) || rectsOverlap(this.bird, p.bot)) {
                this.addShake(15);
                this.particles.emit(this.bird.x + 17, this.bird.y + 13, COLORS.yellow, 20);
                this.gameOver = true;
                return;
            }

            if (!p.scored && p.top.x + p.top.w < this.bird.x) {
                p.scored = true;
                this.score += 10;
            }

            if (p.top.x + p.top.w < 0) {
                this.pipes.splice(i, 1);
            }
        }
    }

    draw(ctx) {
        ctx.fillStyle = COLORS.purple;
        for (const p of this.pipes) {
            ctx.fillRect(p.top.x, p.top.y, p.top.w, p.top.h);
            ctx.fillRect(p.bot.x, p.bot.y, p.bot.w, p.bot.h);
        }

        ctx.fillStyle = COLORS.yellow;
        ctx.fillRect(this.bird.x, this.bird.y, this.bird.w, this.bird.h);
        ctx.fillStyle = COLORS.bg;
        ctx.beginPath();
        ctx.arc(this.bird.x + this.bird.w - 8, this.bird.y + 8, 4, 0, Math.PI * 2);
        ctx.fill();

        this.particles.draw(ctx);
    }
}

// 8. Asteroid Miner
class AsteroidMinerGame extends BaseGame {
    constructor(app) {
        super(app);
        this.pos = { x: WIDTH / 2, y: HEIGHT / 2 };
        this.vel = { x: 0, y: 0 };
        this.angle = -90;
        this.bullets = [];
        this.asteroids = [];
        this.cooldown = 0;
        for (let i = 0; i < 5; i++) {
            this.spawnAsteroid(42);
        }
    }

    spawnAsteroid(r, customPos = null) {
        const pos = customPos
            ? { x: customPos.x, y: customPos.y }
            : { x: Math.random() < 0.5 ? 40 : WIDTH - 40, y: 60 + Math.random() * (HEIGHT - 100) };
        const ang = Math.random() * Math.PI * 2;
        const spd = 1.5 + Math.random() * 1.7;
        this.asteroids.push({
            x: pos.x,
            y: pos.y,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            r
        });
    }

    wrap(pt) {
        pt.x = (pt.x + WIDTH) % WIDTH;
        pt.y = (pt.y + HEIGHT) % HEIGHT;
    }

    update(keys) {
        this.particles.update();
        if (this.cooldown > 0) this.cooldown--;

        if (keys["ArrowLeft"] || keys["KeyA"]) this.angle -= 5;
        if (keys["ArrowRight"] || keys["KeyD"]) this.angle += 5;
        if (keys["ArrowUp"] || keys["KeyW"]) {
            const rad = (this.angle * Math.PI) / 180;
            this.vel.x += Math.cos(rad) * 0.22;
            this.vel.y += Math.sin(rad) * 0.22;
            this.particles.emit(this.pos.x, this.pos.y, COLORS.orange, 1, 1, 3);
        }

        if (keys["Space"] && this.cooldown === 0) {
            const rad = (this.angle * Math.PI) / 180;
            this.bullets.push({
                x: this.pos.x + Math.cos(rad) * 18,
                y: this.pos.y + Math.sin(rad) * 18,
                vx: Math.cos(rad) * 10,
                vy: Math.sin(rad) * 10,
                life: 50
            });
            this.cooldown = 14;
        }

        this.vel.x *= 0.985;
        this.vel.y *= 0.985;
        this.pos.x += this.vel.x;
        this.pos.y += this.vel.y;
        this.wrap(this.pos);

        for (let i = this.bullets.length - 1; i >= 0; i--) {
            const b = this.bullets[i];
            b.x += b.vx;
            b.y += b.vy;
            this.wrap(b);
            b.life--;
            if (b.life <= 0) this.bullets.splice(i, 1);
        }

        for (let i = this.asteroids.length - 1; i >= 0; i--) {
            const a = this.asteroids[i];
            a.x += a.vx;
            a.y += a.vy;
            this.wrap(a);

            if (Math.hypot(this.pos.x - a.x, this.pos.y - a.y) < a.r + 12) {
                this.addShake(15);
                this.particles.emit(this.pos.x, this.pos.y, COLORS.pink, 25);
                this.gameOver = true;
                return;
            }

            let split = false;
            for (let j = this.bullets.length - 1; j >= 0; j--) {
                const b = this.bullets[j];
                if (Math.hypot(b.x - a.x, b.y - a.y) < a.r) {
                    this.bullets.splice(j, 1);
                    this.asteroids.splice(i, 1);
                    this.particles.emit(a.x, a.y, COLORS.cyan, 18);
                    this.score += 20;
                    if (a.r > 22) {
                        this.spawnAsteroid(Math.floor(a.r / 2), a);
                        this.spawnAsteroid(Math.floor(a.r / 2), a);
                    }
                    split = true;
                    break;
                }
            }
            if (split) continue;
        }

        if (this.asteroids.length < 4) {
            this.spawnAsteroid(42);
        }
    }

    draw(ctx) {
        const rad = (this.angle * Math.PI) / 180;
        const p1 = { x: this.pos.x + Math.cos(rad) * 18, y: this.pos.y + Math.sin(rad) * 18 };
        const p2 = { x: this.pos.x + Math.cos(rad + 2.4) * 15, y: this.pos.y + Math.sin(rad + 2.4) * 15 };
        const p3 = { x: this.pos.x + Math.cos(rad - 2.4) * 15, y: this.pos.y + Math.sin(rad - 2.4) * 15 };

        ctx.strokeStyle = COLORS.green;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.lineTo(p3.x, p3.y);
        ctx.closePath();
        ctx.stroke();

        ctx.fillStyle = COLORS.yellow;
        for (const b of this.bullets) {
            ctx.beginPath();
            ctx.arc(b.x, b.y, 4, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.strokeStyle = COLORS.pink;
        ctx.lineWidth = 3;
        for (const a of this.asteroids) {
            ctx.beginPath();
            ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2);
            ctx.stroke();
        }

        this.particles.draw(ctx);
    }
}

class ArcadeHub {
    constructor() {
        this.catalog = [
            {
                id: "meteor-dodge",
                title: "Meteor Dodge",
                desc: "Dodge falling blocks with Shift dash as speed scales up.",
                controls: "Arrows/A-D: Move | Shift: Dash",
                accent: COLORS.pink,
                GameClass: MeteorDodgeGame
            },
            {
                id: "neon-breakout",
                title: "Neon Breakout",
                desc: "Clear colored brick rows with angle control and 3 lives.",
                controls: "Arrows/A-D: Paddle",
                accent: COLORS.orange,
                GameClass: NeonBreakoutGame
            },
            {
                id: "aim-trainer",
                title: "Aim Trainer",
                desc: "Hit moving targets in 30 seconds and stack combos.",
                controls: "Mouse: Click Targets",
                accent: COLORS.purple,
                GameClass: AimTrainerGame
            },
            {
                id: "neon-snake",
                title: "Neon Snake",
                desc: "Classic grid eating with buffered input and speed scaling.",
                controls: "Arrows/W-A-S-D: Move",
                accent: COLORS.green,
                GameClass: NeonSnakeGame
            },
            {
                id: "star-defender",
                title: "Star Defender",
                desc: "Wave shooter with parallax starfield and escalating spawns.",
                controls: "Arrows/A-D: Move | Space: Fire",
                accent: COLORS.cyan,
                GameClass: StarDefenderGame
            },
            {
                id: "cyber-pong",
                title: "Cyber Pong",
                desc: "First to 5 goals against an AI paddle with spin angles.",
                controls: "W/S or Up/Down: Paddle",
                accent: COLORS.yellow,
                GameClass: CyberPongGame
            },
            {
                id: "cyber-flap",
                title: "Cyber Flap",
                desc: "Precision pipe flying through neon gaps.",
                controls: "Space / Up / Click: Flap",
                accent: COLORS.purple,
                GameClass: CyberFlapGame
            },
            {
                id: "asteroid-miner",
                title: "Asteroid Miner",
                desc: "360-degree thruster physics, screen wrap, and splitting rocks.",
                controls: "Left/Right: Rotate | Up: Thrust | Space: Fire",
                accent: COLORS.cyan,
                GameClass: AsteroidMinerGame
            }
        ];

        this.bestScores = this.loadBest();
        this.keys = {};
        this.activeGameMeta = null;
        this.activeGame = null;

        this.hubView = document.getElementById("hub-view");
        this.stageView = document.getElementById("stage-view");
        this.gridEl = document.getElementById("game-grid");
        this.hubBtn = document.getElementById("hub-btn");
        this.stageTitle = document.getElementById("stage-title");
        this.stageControls = document.getElementById("stage-controls");
        this.stageScore = document.getElementById("stage-score");
        this.stageBest = document.getElementById("stage-best");
        this.canvas = document.getElementById("game-canvas");
        this.ctx = this.canvas.getContext("2d");
        this.overlay = document.getElementById("overlay");
        this.overlayScore = document.getElementById("overlay-score");
        this.overlayBest = document.getElementById("overlay-best");

        this.bindEvents();
        this.renderGrid();

        this.lastTime = performance.now();
        this.accumulator = 0;
        requestAnimationFrame((t) => this.loop(t));
    }

    loadBest() {
        try {
            return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
        } catch {
            return {};
        }
    }

    saveBest() {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.bestScores));
    }

    renderGrid() {
        this.gridEl.innerHTML = "";
        for (const item of this.catalog) {
            const tile = document.createElement("div");
            tile.className = "game-tile";
            tile.style.setProperty("--accent", item.accent);

            const h2 = document.createElement("h2");
            h2.textContent = item.title;

            const p = document.createElement("p");
            p.textContent = item.desc;

            const footer = document.createElement("div");
            footer.className = "tile-footer";
            const best = document.createElement("span");
            best.textContent = `BEST: ${this.bestScores[item.id] || 0}`;
            const play = document.createElement("span");
            play.textContent = "PLAY →";

            footer.appendChild(best);
            footer.appendChild(play);
            tile.appendChild(h2);
            tile.appendChild(p);
            tile.appendChild(footer);

            tile.onclick = () => this.openGame(item);
            this.gridEl.appendChild(tile);
        }
    }

    openGame(item) {
        this.activeGameMeta = item;
        this.activeGame = new item.GameClass(this);
        this.stageTitle.textContent = item.title.toUpperCase();
        this.stageTitle.style.color = item.accent;
        this.stageControls.textContent = item.controls;
        this.overlay.classList.add("hidden");
        this.hubView.classList.add("hidden");
        this.stageView.classList.remove("hidden");
        this.hubBtn.classList.remove("hidden");
        this.updateHud();
    }

    returnToHub() {
        this.activeGame = null;
        this.activeGameMeta = null;
        this.overlay.classList.add("hidden");
        this.stageView.classList.add("hidden");
        this.hubBtn.classList.add("hidden");
        this.hubView.classList.remove("hidden");
        this.renderGrid();
    }

    restartCurrent() {
        if (this.activeGameMeta) {
            this.openGame(this.activeGameMeta);
        }
    }

    getCanvasCoords(e) {
        const rect = this.canvas.getBoundingClientRect();
        const scaleX = WIDTH / rect.width;
        const scaleY = HEIGHT / rect.height;
        return {
            x: (e.clientX - rect.left) * scaleX,
            y: (e.clientY - rect.top) * scaleY
        };
    }

    bindEvents() {
        this.hubBtn.onclick = () => this.returnToHub();
        document.getElementById("back-hub-btn").onclick = () => this.returnToHub();
        document.getElementById("restart-btn").onclick = () => this.restartCurrent();
        document.getElementById("play-again-btn").onclick = () => this.restartCurrent();

        window.addEventListener("keydown", (e) => {
            if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code) && this.activeGame) {
                e.preventDefault();
            }
            this.keys[e.code] = true;
            if (this.activeGame && !this.activeGame.gameOver) {
                this.activeGame.onKeyDown(e);
            } else if (this.activeGame && this.activeGame.gameOver && e.code === "Enter") {
                this.restartCurrent();
            }
        });

        window.addEventListener("keyup", (e) => {
            this.keys[e.code] = false;
        });

        this.canvas.addEventListener("mousemove", (e) => {
            if (!this.activeGame) return;
            const pos = this.getCanvasCoords(e);
            this.activeGame.onMouseMove(pos.x, pos.y);
        });

        this.canvas.addEventListener("mousedown", (e) => {
            if (!this.activeGame) return;
            const pos = this.getCanvasCoords(e);
            this.activeGame.onMouseDown(pos.x, pos.y, e.button);
        });
    }

    drawGridBg() {
        this.ctx.fillStyle = COLORS.bg;
        this.ctx.fillRect(0, 0, WIDTH, HEIGHT);
        this.ctx.strokeStyle = COLORS.grid;
        this.ctx.lineWidth = 1;
        for (let x = 0; x <= WIDTH; x += 40) {
            this.ctx.beginPath();
            this.ctx.moveTo(x, 0);
            this.ctx.lineTo(x, HEIGHT);
            this.ctx.stroke();
        }
        for (let y = 0; y <= HEIGHT; y += 40) {
            this.ctx.beginPath();
            this.ctx.moveTo(0, y);
            this.ctx.lineTo(WIDTH, y);
            this.ctx.stroke();
        }
    }

    updateHud() {
        if (!this.activeGame || !this.activeGameMeta) return;
        const id = this.activeGameMeta.id;
        const prevBest = this.bestScores[id] || 0;
        if (this.activeGame.score > prevBest) {
            this.bestScores[id] = this.activeGame.score;
            this.saveBest();
        }
        this.stageScore.textContent = `SCORE: ${this.activeGame.score}`;
        this.stageBest.textContent = `BEST: ${this.bestScores[id] || 0}`;
    }

    loop(now = performance.now()) {
        const dt = Math.min(100, now - this.lastTime);
        this.lastTime = now;

        if (this.activeGame) {
            this.accumulator += dt * GAME_SPEED;

            while (this.accumulator >= TICK_MS) {
                this.accumulator -= TICK_MS;
                const game = this.activeGame;
                if (!game) break;
                if (!game.gameOver) {
                    game.update(this.keys);
                    this.updateHud();
                    if (game.gameOver) {
                        this.overlayScore.textContent = `Final Score: ${game.score}`;
                        this.overlayBest.textContent = `Best Score: ${this.bestScores[this.activeGameMeta.id] || 0}`;
                        this.overlay.classList.remove("hidden");
                    }
                }
                if (game.shake > 0) game.shake--;
            }

            this.ctx.save();
            if (this.activeGame.shake > 0) {
                this.ctx.translate((Math.random() - 0.5) * 12, (Math.random() - 0.5) * 12);
            }
            this.drawGridBg();
            this.activeGame.draw(this.ctx);
            this.ctx.restore();
        } else {
            this.accumulator = 0;
        }

        requestAnimationFrame((t) => this.loop(t));
    }
}

new ArcadeHub();