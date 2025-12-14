export class Settings {
    constructor() {
        this.STORAGE_KEY = 'speechcoach_settings';
        this.defaults = {
            theme: 'system',
            microphoneId: 'default',
            websocketUrl: 'ws://localhost:9090/asr',
            language: 'en',
            engine: 'whisper' // 'whisper' or 'native'
        };
        this.state = this.load();
        this.listeners = [];
    }

    load() {
        const stored = localStorage.getItem(this.STORAGE_KEY);
        if (stored) {
            try {
                return { ...this.defaults, ...JSON.parse(stored) };
            } catch (e) {
                console.error("Failed to parse settings", e);
                return { ...this.defaults };
            }
        }
        return { ...this.defaults };
    }

    save() {
        localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.state));
        this.notifyListeners();
    }

    get(key) {
        return this.state[key];
    }

    set(key, value) {
        if (Object.prototype.hasOwnProperty.call(this.defaults, key)) {
            this.state[key] = value;
            this.save();
        } else {
            console.warn(`Invalid setting key: ${key}`);
        }
    }

    addListener(callback) {
        this.listeners.push(callback);
    }

    removeListener(callback) {
        this.listeners = this.listeners.filter(cb => cb !== callback);
    }

    notifyListeners() {
        this.listeners.forEach(cb => cb(this.state));
    }
}
