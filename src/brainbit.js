
import BrainbitClient from 'web-neurosdk-brainbit';
import SignalProcessor from './signal.js';

class BrainBitController {
    constructor() {
        try {
            this.client = new BrainbitClient();
            console.log('BrainBitClient initialized');
        } catch (e) {
            console.error('Failed to initialize BrainBitClient:', e);
        }
        this.processor = new SignalProcessor();
        this.isConnected = false;
        this.onConcentrationUpdate = null; // Callback
    }

    async connect() {
        if (!navigator.bluetooth) {
            console.error('Web Bluetooth API is not available.');
            return Promise.reject(new Error('Web Bluetooth not supported. Use Chrome/Edge.'));
        }

        try {
            console.log('Searching for BrainBit...');
            if (!this.client) {
                console.error('BrainBitClient not initialized');
                return false;
            }

            // Client.connect() might return undefined or void on success.
            // We await it, and if it doesn't throw, we assume success.
            await this.client.connect();
            console.log('Connect promise resolved');

            this.isConnected = true;

            console.log('Starting EEG Stream...');
            await this.client.startEEGStream();
            console.log('EEG Stream started');

            this.client.eegStream.subscribe((sample) => {
                // Log first sample for debugging
                if (this.processor.buffer.length === 0) console.log('First sample:', sample);

                let sum = 0;
                let count = 0;

                // Explicitly look for channel values
                const keys = [
                    'val0_ch1', 'val1_ch1',
                    'val0_ch2', 'val1_ch2',
                    'val0_ch3', 'val1_ch3',
                    'val0_ch4', 'val1_ch4'
                ];

                for (const k of keys) {
                    if (typeof sample[k] === 'number') {
                        sum += sample[k];
                        count++;
                    }
                }

                if (count > 0) {
                    this.processor.push(sum / count);
                }
            });

            return true;

        } catch (err) {
            console.error('Connection failed hard:', err);
            throw err; // Re-throw to be caught by main.js
        }
    }

    getConcentration() {
        return this.processor.getConcentration();
    }

    getCalm() {
        return this.processor.getCalm();
    }

    disconnect() {
        if (this.isConnected) {
            this.client.disconnect();
            this.isConnected = false;
        }
    }
}

export default BrainBitController;
