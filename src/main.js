
import './style.css'
import BrainBitController from './brainbit.js';
import { GameEngine } from './game.js';
import Chart from 'chart.js/auto';

const brainBit = new BrainBitController();
const canvas = document.getElementById('gameCanvas');
const scoreEl = document.getElementById('score');
const statusEl = document.getElementById('status');
const btnConnect = document.getElementById('btn-connect');
const btnSimulate = document.getElementById('btn-simulate');
const concentrationBar = document.getElementById('concentration-bar');
const concentrationDisplay = document.getElementById('concentration-display');
const connectionPanel = document.getElementById('connection-panel');
const gameControls = document.getElementById('game-controls');
const debugPanel = document.getElementById('debug-panel');

// Chart setup for debugging
let chart;
function initChart() {
    const ctx = document.getElementById('signalChart').getContext('2d');
    chart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: Array(50).fill(''),
            datasets: [{
                label: 'Signal',
                data: Array(50).fill(0),
                borderColor: '#2ecc71',
                borderWidth: 2,
                tension: 0.1,
                pointRadius: 0
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            animation: false,
            scales: {
                y: { min: -1, max: 1 },
                x: { display: false }
            },
            plugins: {
                legend: { display: false }
            }
        }
    });
}

const game = new GameEngine(canvas, (scoreText) => {
    scoreEl.innerText = scoreText;
});

const btnToggleMode = document.getElementById('btn-toggle-mode');
const modeInstruction = document.getElementById('mode-instruction');

let isPaused = false;

// Main Loop
// Game State
// Game State
let simulationMode = false;
let simulatedConcentration = 0;
let spacePressed = false;
let currentMode = 'concentration'; // 'concentration' or 'calm'

// Main Loop
function startApp() {
    initChart();

    // Simulation Button
    btnSimulate.addEventListener('click', () => {
        simulationMode = true;
        // Hide Connect, Show Game
        btnConnect.style.display = 'none';
        btnSimulate.style.display = 'none';
        connectionPanel.style.display = 'none';
        gameControls.style.display = 'block';
        debugPanel.style.display = 'block';

        game.start();
        loop();
    });

    // Keyboard Input
    window.addEventListener('keydown', (e) => {
        if (e.code === 'Space') {
            spacePressed = true;
            // Prevent scrolling
            e.preventDefault();
        }
    });

    window.addEventListener('keyup', (e) => {
        if (e.code === 'Space') {
            spacePressed = false;
        }
    });

    // Hook up connect button
    btnConnect.addEventListener('click', async () => {
        btnConnect.disabled = true;
        statusEl.innerText = 'Status: Connecting...';

        try {
            const success = await brainBit.connect();

            if (success) {
                statusEl.innerText = 'Status: Connected';
                btnConnect.style.display = 'none';
                connectionPanel.style.display = 'none';
                gameControls.style.display = 'block';
                debugPanel.style.display = 'block';

                // Start Game
                game.start();
                loop();
            }
        } catch (e) {
            console.error(e);
            statusEl.innerText = 'Status: Connection Failed. Retry?';
            btnConnect.disabled = false;
        }
    });



    // Mode Toggle
    btnToggleMode.addEventListener('click', () => {
        try {
            console.log('Mode Toggle Clicked', currentMode);
            if (currentMode === 'concentration') {
                currentMode = 'calm';
                btnToggleMode.innerText = 'Mode: Calm';
                btnToggleMode.style.background = '#2c3e50';
                modeInstruction.innerText = 'Relax to Fly!';
            } else {
                currentMode = 'concentration';
                btnToggleMode.innerText = 'Mode: Focus';
                btnToggleMode.style.background = '#9b59b6';
                modeInstruction.innerText = 'Focus to Fly!';
            }

            if (game) {
                game.setMode(currentMode);
            }

            // Update chart label or color if needed
            if (chart && chart.data && chart.data.datasets.length > 0) {
                // chart.data.datasets[0].label = currentMode === 'concentration' ? 'Concentration' : 'Relaxation';
            }
        } catch (err) {
            console.error('Error toggling mode:', err);
        }
    });

    // Restart click handler (only when game over)
    canvas.addEventListener('click', () => {
        if (game.gameOver && !isPaused) {
            game.start();
            // Score update handled by game engine
        }
    });
}

// Main Loop
let lastTime = 0;
function loop(timestamp) {
    if (!lastTime) lastTime = timestamp;
    const deltaTime = (timestamp - lastTime) / 1000; // in seconds
    lastTime = timestamp;

    requestAnimationFrame(loop);

    let concentration = 0;

    if (simulationMode) {
        // Simulation Logic
        if (currentMode === 'concentration') {
            // Focus Mode: Space = Focus (Increase)
            if (spacePressed) {
                simulatedConcentration += 0.5 * deltaTime; // 0.5 per second
            } else {
                simulatedConcentration -= 0.5 * deltaTime;
            }
        } else {
            // Calm Mode: Space = Stress (Decrease Calm), No Space = Relax (Increase Calm)
            if (spacePressed) {
                simulatedConcentration -= 0.5 * deltaTime;
            } else {
                simulatedConcentration += 0.5 * deltaTime;
            }
        }

        // Clamp
        if (simulatedConcentration > 1) simulatedConcentration = 1;
        if (simulatedConcentration < 0) simulatedConcentration = 0;

        concentration = simulatedConcentration;
    } else {
        // Get metric from BrainBit
        if (currentMode === 'concentration') {
            concentration = brainBit.getConcentration();
        } else {
            concentration = brainBit.getCalm();
        }
    }

    // Update UI
    const percent = Math.round(concentration * 100);
    const label = currentMode === 'concentration' ? 'Focus' : 'Calm';
    concentrationDisplay.innerText = `${label}: ${percent}%`;
    concentrationBar.style.width = `${percent}%`;

    // Debug Chart (Always update, even when paused)
    if (chart) {
        let chartValue = concentration;
        if (currentMode === 'calm') {
            chartValue = -concentration;
        }

        chart.data.datasets[0].data.push(chartValue);
        chart.data.datasets[0].data.shift();

        // Update color
        if (currentMode === 'concentration') {
            chart.data.datasets[0].borderColor = '#2ecc71'; // Green for focus
        } else {
            chart.data.datasets[0].borderColor = '#3498db'; // Blue for calm
        }

        chart.update('none'); // 'none' for perf
    }

    // Update Game (Only if not paused)
    if (!isPaused) {
        game.update(deltaTime, concentration);
        game.draw(); // Wait, game.draw is not expecting args, good.
    }
}

startApp();
