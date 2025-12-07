<img src="src/assets/brainbit_flappy_focus.png" alt="BrainBit Flappy Banner" width="75%" />

# 🧠 BrainBit Flappy: The Mind-Controlled Arcade Game

**Stop tapping. Start thinking.**

Welcome to **BrainBit Flappy**, the revolutionary web game where your *mental state* controls the action. Strap on your BrainBit headband and prepare to flap.

## 🚀 How to Play

Connect your BrainBit EEG headset via Bluetooth (or use the **Simulation Mode** to test with your keyboard) and choose your flight path:

### 🧘 Mode 1: FOCUS
**Concentrate to ascend.**
Channel your inner laser-focus. The harder you concentrate, the higher your bird flies.
*   **High Focus**: Rocket into the sky!
*   **Distraction**: You drop like a stone.
*   *Perfect for: Training attention and crushing high scores.*

<img src="src/assets/brainbit_flappy_calm.png" alt="BrainBit Flappy Calm" width="50%" />

### 🍃 Mode 2: CALM
**Relax to float.**
Clear your mind. Enter a Zen state to lift your bird effortlessly through the clouds.
*   **Deep Relaxation**: Soar gracefully.
*   **Stress/Anxiety**: Gravity takes over.
*   *Perfect for: Meditation practice and mindfulness.*

---

## ⚡ Game Features

*   **Real-time Neurofeedback**: Watch your brainwaves in action! The bottom-right monitor vividly displays your mental state in real-time.
    *   **Focus Metric** (Green): 0 to +1
    *   **Calm Metric** (Blue): -1 to 0
*   **Dual-Axis Gaming**: We map your brain's relaxation and concentration to a unique -1 to +1 control axis.
*   **Web Bluetooth**: Runs directly in your Chrome/Edge browser. No heavy installs required.
*   **Simulation Mode**: Don't have a headset handy? Press `Spacebar` to simulate brain activity and test the mechanics.

## 🛠️ Tech Stack using BrainBit SDK
This project powers its magic using:
*   **BrainBit Web SDK**: For direct Bluetooth LE connection to EEG hardware.
*   **Signal Processing**: Custom FFT implementation to extract Alpha (relax) and Beta (focus) waves.
*   **Chart.js**: For that sweet real-time signal visualization.
*   **Vite**: For lightning-fast development serving.

## 🏃‍♂️ Quick Start

1.  **Install Dependencies**
    ```bash
    npm install
    ```

2.  **Run the Game**
    ```bash
    npm run dev
    ```

3.  **Connect & Fly**
    *   Open `http://localhost:5173` (or your local URL).
    *   Turn on your BrainBit headband.
    *   Click **Connect BrainBit**.
    *   *...or click "Play with Keyboard" to simulate!*

---

*"It's not just a game. It's a gym for your brain."*
