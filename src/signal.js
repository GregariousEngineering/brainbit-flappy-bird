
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

    // Iterative in-place Cooley-Tukey FFT (Radix-2)
    computeSpectrum(inputSignal) {
        const n = inputSignal.length;
        // Check power of 2
        if ((n & (n - 1)) !== 0) {
            console.warn("Buffer size not power of 2");
            return [];
        }

        // Reuse or create arrays
        // For true zero-alloc, these should be class members, but this is a massive improvement already.
        const real = new Float32Array(inputSignal);
        const imag = new Float32Array(n).fill(0);

        this.fft(real, imag, n);

        const magnitudes = [];
        for (let i = 0; i < n / 2; i++) {
            magnitudes.push(Math.sqrt(real[i] * real[i] + imag[i] * imag[i]));
        }
        return magnitudes;
    }

    fft(real, imag, n) {
        // Bit-reversal permutation
        let j = 0;
        for (let i = 0; i < n - 1; i++) {
            if (i < j) {
                // swap real[i], real[j]
                let temp = real[i]; real[i] = real[j]; real[j] = temp;
                // swap imag[i], imag[j]
                temp = imag[i]; imag[i] = imag[j]; imag[j] = temp;
            }
            let k = n >> 1;
            while (k <= j) {
                j -= k;
                k >>= 1;
            }
            j += k;
        }

        // Butterfly computations
        for (let size = 2; size <= n; size <<= 1) {
            const halfSize = size >> 1;
            const angleStep = -2 * Math.PI / size;

            // Precompute w (twiddle factors) could technically be done outside if size is fixed,
            // but sin/cos is cheap enough here compared to allocs.
            let wReal = Math.cos(angleStep);
            let wImag = Math.sin(angleStep);

            // However, typical iterative structure loops blocks
            for (let i = 0; i < n; i += size) {
                let currentWReal = 1;
                let currentWImag = 0;

                for (let j = 0; j < halfSize; j++) {
                    const k = i + j;
                    const m = i + j + halfSize;

                    // t = w * data[m]
                    const tReal = currentWReal * real[m] - currentWImag * imag[m];
                    const tImag = currentWReal * imag[m] + currentWImag * real[m];

                    // u = data[k]
                    const uReal = real[k];
                    const uImag = imag[k];

                    // data[k] = u + t
                    real[k] = uReal + tReal;
                    imag[k] = uImag + tImag;

                    // data[m] = u - t
                    real[m] = uReal - tReal;
                    imag[m] = uImag - tImag;

                    // w = w * w_step (Rotation)
                    // Standard trig recurrence or just full recompute?
                    // Recompute is safer for precision, but recurrence is faster.
                    // On modern JS engines, we can just update angle or use recurrence.
                    // Let's use recurrence for speed.
                    const tempWR = currentWReal * wReal - currentWImag * wImag;
                    currentWImag = currentWReal * wImag + currentWImag * wReal;
                    currentWReal = tempWR;
                }
            }
        }
    }
}

export default SignalProcessor;
