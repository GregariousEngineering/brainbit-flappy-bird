
// Simple FFT implementation and Signal Processing logic

class SignalProcessor {
    constructor(sampleRate = 250, windowSize = 256) {
        this.sampleRate = sampleRate;
        this.windowSize = windowSize;
        this.buffer = [];
        // Smoothing factor for concentration metric
        this.concentration = 0.5;
        this.calm = 0.5;
        this.alpha = 0.1; // smoothing
    }

    // Add a new sample (value)
    push(value) {
        this.buffer.push(value);
        if (this.buffer.length > this.windowSize) {
            this.buffer.shift();
        }
    }

    getConcentration() {
        if (this.buffer.length < this.windowSize) {
            return 0.5; // calibrated baseline
        }

        const spectrum = this.computeSpectrum(this.buffer);
        const theta = this.getBandPower(spectrum, 4, 8);
        const beta = this.getBandPower(spectrum, 14, 30);

        // Avoid division by zero
        const thetaPower = Math.max(theta, 0.1);
        const ratio = beta / thetaPower;

        // Normalize ratio to expected range (roughly 0.2 to 2.0 often)
        // We want a 0-1 score.
        // Let's assume ratio 0.5 is low focus, 1.5 is high focus.
        let score = (ratio - 0.2) / (1.5 - 0.2);
        score = Math.max(0, Math.min(1, score));

        // Smooth
        this.concentration = this.concentration * (1 - this.alpha) + score * this.alpha;
        return this.concentration;
    }

    getCalm() {
        if (this.buffer.length < this.windowSize) {
            return 0.5;
        }

        const spectrum = this.computeSpectrum(this.buffer);
        // Alpha: 9-13Hz (Relaxation) - Adjusted to avoid overlap with Theta (4-8)
        // Beta: 14-30Hz (Active thinking/Stress) - Adjusted to avoid overlap with Alpha
        const alpha = this.getBandPower(spectrum, 9, 13);
        const beta = this.getBandPower(spectrum, 14, 30);

        // Ratio: Alpha / Beta (Higher alpha = more calm)
        const betaPower = Math.max(beta, 0.1);
        const ratio = alpha / betaPower;

        // Normalize
        // Typical ratio range might be 0.5 to 2.0?
        // Let's assume < 0.5 is low calm, > 2.0 is high calm.
        let score = (ratio - 0.5) / (2.0 - 0.5);
        score = Math.max(0, Math.min(1, score));

        this.calm = this.calm * (1 - this.alpha) + score * this.alpha;
        return this.calm;
    }

    getBandPower(spectrum, startHz, endHz) {
        const freqResolution = this.sampleRate / this.windowSize;
        const startIndex = Math.floor(startHz / freqResolution);
        const endIndex = Math.floor(endHz / freqResolution);

        let sum = 0;
        for (let i = startIndex; i <= endIndex; i++) {
            if (i < spectrum.length) {
                sum += spectrum[i];
            }
        }
        return sum / (endIndex - startIndex + 1);
    }

    // Simple Cooley-Tukey FFT (Radix-2)
    // Input: Real array
    // Output: Magnitude spectrum
    computeSpectrum(inputSignal) {
        const n = inputSignal.length;
        // We need power of 2
        if ((n & (n - 1)) !== 0) {
            console.warn("Buffer size not power of 2");
            return [];
        }

        const real = new Float32Array(inputSignal);
        const imag = new Float32Array(n).fill(0);

        this.fft(real, imag, n);

        // Compute magnitude
        const magnitudes = [];
        // Only need first n/2
        for (let i = 0; i < n / 2; i++) {
            magnitudes.push(Math.sqrt(real[i] * real[i] + imag[i] * imag[i]));
        }
        return magnitudes;
    }

    fft(real, imag, n) {
        if (n <= 1) return;

        const half = n / 2;
        const rEven = new Float32Array(half);
        const iEven = new Float32Array(half);
        const rOdd = new Float32Array(half);
        const iOdd = new Float32Array(half);

        for (let i = 0; i < half; i++) {
            rEven[i] = real[2 * i];
            iEven[i] = imag[2 * i];
            rOdd[i] = real[2 * i + 1];
            iOdd[i] = imag[2 * i + 1];
        }

        this.fft(rEven, iEven, half);
        this.fft(rOdd, iOdd, half);

        for (let k = 0; k < half; k++) {
            const t = -2 * Math.PI * k / n;
            const cosT = Math.cos(t);
            const sinT = Math.sin(t);

            const tReal = cosT * rOdd[k] - sinT * iOdd[k];
            const tImag = sinT * rOdd[k] + cosT * iOdd[k];

            real[k] = rEven[k] + tReal;
            imag[k] = iEven[k] + tImag;
            real[k + half] = rEven[k] - tReal;
            imag[k + half] = iEven[k] - tImag;
        }
    }
}

export default SignalProcessor;
