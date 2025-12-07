

import birdUrl from './assets/bird_no_bg.png';

export class GameEngine {
    constructor(canvas, onScore) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.width = canvas.width;
        this.height = canvas.height;
        this.onScore = onScore || (() => { });

        // Physics Settings
        // Goal: 10s fall from top to bottom (approx 600px).
        // 60fps * 10s = 600 frames.
        // d = 1/2 * a * t^2 => 600 = 0.5 * g * 600^2
        // g = 1200 / 360000 = 0.00333... very low.
        // Let's bump it slightly for feel, maybe 5s fall is better, but user asked for 10s.
        // We will use 0.005 for a drift feel.
        this.gravity = 0.005;

        // Lift: Needs to overcome gravity immediately + accelerate up.
        // If concentration is 0.1 (low), we want slight upward drift?
        // "Any amount of concentration makes it go up"
        // So Lift must be > Gravity when Conc > Threshold.
        this.liftMultiplier = 0.05;
        this.concentrationThreshold = 0.05; // Very low threshold to "activate"

        this.reset();
    }

    reset() {
        if (!this.birdImg) {
            this.birdImg = new Image();
            this.birdImg.src = birdUrl;
        }

        this.bird = {
            x: this.width / 2, // Center horizontally
            y: this.height - 12, // Start on ground
            velocity: 0,
            radius: 36,

            // Animation props
            frame: 0,
            accumulatedTime: 0,
            animationSpeed: 100, // ms per frame
            rotation: 0
        };
        // Remove pipes
        this.flightTime = 0; // Time in seconds
        this.frames = 0;
        this.gameOver = false;
        this.running = false;

        // Clouds
        this.clouds = [];
        this.cloudTimer = 0;

        // Stars (for Night Mode)
        this.stars = [];
        for (let i = 0; i < 50; i++) {
            this.stars.push({
                x: Math.random() * this.width,
                y: Math.random() * (this.height - 100), // Keep above ground area mostly
                size: Math.random() * 2 + 0.5,
                alpha: Math.random()
            });
        }

        // Mode
        this.mode = this.mode || 'concentration'; // Preserve mode on reset if set

        // Spawn initial clouds
        for (let i = 0; i < 20; i++) {
            this.forceSpawnCloud(true); // true = random x
        }
    }

    setMode(mode) {
        this.mode = mode;
    }

    start() {
        this.reset();
        this.running = true;
        this.loop();
    }

    stop() {
        this.running = false;
    }

    // Called every frame
    update(concentration) {
        if (!this.running || this.gameOver) return;

        this.frames++;

        // Cloud Spawning
        this.cloudTimer++;
        if (this.cloudTimer > 100) { // Spawn every ~1.6s
            this.cloudTimer = 0;
            this.forceSpawnCloud();
        }

        // Cloud Update
        for (let i = this.clouds.length - 1; i >= 0; i--) {
            let cloud = this.clouds[i];
            cloud.x -= cloud.speed;
            if (cloud.x + cloud.width < 0) {
                this.clouds.splice(i, 1);
            }
        }

        // 1. Apply Gravity
        this.bird.velocity += this.gravity;

        // 2. Apply Lift based on Concentration
        // Logarithmic scale: move up a little with 1%, a lot with 10%
        // Formula: Lift = Multiplier * ln(1 + Concentration * Sensitivity)
        const sensitivity = 100;

        // At 1% (0.01): ln(1 + 1) = 0.693. We want > Gravity (0.005). 
        // Let's set Multiplier such that 1% gives slightly more than gravity.
        // If Lift = 0.006 at 1%. M * 0.693 = 0.006 => M ~= 0.009
        // At 10% (0.1): ln(1 + 10) = 2.39. Lift = 0.009 * 2.39 = 0.021.
        // Net up = 0.021 - 0.005 = 0.016. (vs 0.001 at 1%, this is 16x stronger pull).

        const liftMultiplier = 0.01;
        const lift = liftMultiplier * Math.log(1 + concentration * sensitivity);

        if (lift > 0) {
            this.bird.velocity -= lift;
        }

        // Terminal velocity limits (drift style)
        // Downward max speed (slow fall)
        if (this.bird.velocity > 2) this.bird.velocity = 2;
        // Upward max speed
        if (this.bird.velocity < -2) this.bird.velocity = -2;

        // 3. Move
        this.bird.y += this.bird.velocity;

        // 4. Scoring (Flight Time)
        // If bird is above the ground (allow small margin), add time
        // 60 FPS assumed
        if (this.bird.y < this.height - this.bird.radius - 1) {
            this.flightTime += 1 / 60;
        }

        this.onScore(`Flight Time: ${this.flightTime.toFixed(1)}s`);

        // 5. Boundaries & Game Over
        // Top Boundary
        if (this.bird.y - this.bird.radius <= 0) {
            this.bird.y = this.bird.radius;
            this.bird.velocity = 0;
        }

        // Bottom Boundary (Endless: Just stop on ground)
        if (this.bird.y + this.bird.radius >= this.height) {
            this.bird.y = this.height - this.bird.radius;
            this.bird.velocity = 0;
            // No reset, no game over, just sit there.
        }
    }

    draw() {
        // Clear & Background
        if (this.mode === 'calm') {
            // Night Sky
            this.ctx.fillStyle = '#1a1a2e'; // Dark Blue/Black
            this.ctx.fillRect(0, 0, this.width, this.height);

            // Draw Stars
            this.ctx.fillStyle = 'white';
            this.stars.forEach(star => {
                this.ctx.globalAlpha = star.alpha;
                this.ctx.beginPath();
                this.ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
                this.ctx.fill();
            });
            this.ctx.globalAlpha = 1.0;
        } else {
            // Day Sky
            this.ctx.fillStyle = '#70c5ce';
            this.ctx.fillRect(0, 0, this.width, this.height);
        }

        // Visual indicator of height (optional, maybe grid or clouds later)
        // For now just empty sky.

        // Draw Clouds
        this.clouds.sort((a, b) => a.depth - b.depth);
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
        this.clouds.forEach(cloud => {
            this.ctx.beginPath();
            // Simple cloud shape: 3 overlapping circles
            this.ctx.arc(cloud.x, cloud.y, cloud.size, 0, Math.PI * 2);
            this.ctx.arc(cloud.x + cloud.size * 1.2, cloud.y - cloud.size * 0.5, cloud.size * 1.3, 0, Math.PI * 2);
            this.ctx.arc(cloud.x + cloud.size * 2.4, cloud.y, cloud.size, 0, Math.PI * 2);
            this.ctx.fill();
        });

        // Bird
        // Animation Logic
        // Update frame based on time (approx 60fps -> 16ms/frame)
        this.bird.accumulatedTime += 16;
        if (this.bird.accumulatedTime > this.bird.animationSpeed) {
            this.bird.accumulatedTime = 0;
            this.bird.frame = (this.bird.frame + 1) % 3; // 3 frames
        }

        // Rotation Logic
        // Tilt up if velocity < 0 (rising), down if velocity > 0 (falling)
        // Max tilt approx 45 degrees (0.78 rad)
        // velocity range roughly -2 to 2
        let targetRotation = this.bird.velocity * 0.3;

        // Smooth rotation? Or just set it. Just set for now.
        // Clamp rotation
        if (targetRotation > 0.8) targetRotation = 0.8;
        if (targetRotation < -0.8) targetRotation = -0.8;

        this.bird.rotation = targetRotation;

        this.ctx.save();
        this.ctx.translate(this.bird.x, this.bird.y);
        this.ctx.rotate(this.bird.rotation);

        if (this.birdImg && this.birdImg.complete) {
            // Draw Sprite
            // Assuming 3 frames horizontal
            const frameWidth = this.birdImg.width / 3;
            const frameHeight = this.birdImg.height;

            // Draw offset to center
            const drawWidth = 34; // logical size
            const drawHeight = 24; // logical size (maintaining aspect ratio roughly?)
            // We'll calculate aspect ratio from frame if loaded, but hardcode for fail-safe

            const aspect = frameWidth / frameHeight;
            const h = this.bird.radius * 2; // 24
            const w = h * aspect;

            this.ctx.drawImage(
                this.birdImg,
                this.bird.frame * frameWidth, 0, frameWidth, frameHeight,
                -w / 2, -h / 2, w, h
            );
        } else {
            // Fallback Circle
            this.ctx.beginPath();
            this.ctx.arc(0, 0, this.bird.radius, 0, Math.PI * 2);
            this.ctx.fillStyle = '#f1c40f';
            this.ctx.fill();
            this.ctx.strokeStyle = 'white';
            this.ctx.lineWidth = 2;
            this.ctx.stroke();
        }

        this.ctx.restore();

        // Eye (Remove old eye code, new bird has eye)
        /*
        this.ctx.beginPath();
        this.ctx.arc(this.bird.x + 4, this.bird.y - 4, 3, 0, Math.PI * 2);
        */

        // Ground
        this.ctx.fillStyle = '#ded895';
        this.ctx.fillRect(0, this.height - 10, this.width, 10);

        if (this.gameOver) {
            this.ctx.fillStyle = 'rgba(0,0,0,0.5)';
            this.ctx.fillRect(0, 0, this.width, this.height);
            this.ctx.fillStyle = 'white';
            this.ctx.font = '30px Arial';
            this.ctx.textAlign = 'center';
            this.ctx.fillText('Game Over', this.width / 2, this.height / 2);
            // this.ctx.font = '20px Arial';
            // this.ctx.fillText(`Max Height: ${this.maxHeight}`, this.width / 2, this.height / 2 + 40);
            this.ctx.fillText('Click to Restart', this.width / 2, this.height / 2 + 80);
        }
    }

    loop() {
        if (!this.running) return;
        this.draw();

        // Note: Main loop in main.js calls update(), 
        // but this loop calls draw() via rAF. 
        // We actually need to ensure update() is called.
        // In main.js: loop() calls game.update() AND game.draw().
        // So we don't need a loop here?
        // Checking main.js...
        // Main.js: loop() -> requestAnimationFrame(loop) -> game.update(), game.draw().
        // So GameEngine.loop() seems redundant or conflicting if called.
        // The original code had `this.loop()` in start().
        // Let's remove the internal loop to avoid double draw/update or confusion, 
        // relying on main.js to drive the loop. 
        // BUT main.js calls game.start() which called this.loop(). 
        // Let's just remove the internal rAF loop and let main.js drive it.
    }

    setGameOver() {
        this.gameOver = true;
    }

    forceSpawnCloud(randomX = false) {
        // Depth: 0 (far) to 1 (near)
        const depth = Math.random();

        // Size: Far clouds are smaller. Near clouds are larger.
        const size = 20 + depth * 40; // 20 to 60 radius

        // Speed: Far clouds move slower.
        const speed = 0.5 + depth * 1.5; // 0.5 to 2.0 speed

        // Random Height
        const y = Math.random() * (this.height - size * 2) + size;

        let x = this.width + 100;
        if (randomX) {
            x = Math.random() * this.width;
        }

        this.clouds.push({
            x: x,
            y: y,
            size: size,
            speed: speed,
            width: size * 4, // Approx total width
            depth: depth
        });
    }
}
