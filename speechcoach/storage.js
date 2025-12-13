export class Storage {
    constructor() {
        this.DB_NAME = 'speechcoach_db';
        this.DB_VERSION = 1;
        this.STORE_NAME = 'sessions';
        this.MAX_SESSIONS = 10;
        this.db = null;
    }

    async init() {
        return new Promise((resolve, reject) => {
            const request = indexedDB.open(this.DB_NAME, this.DB_VERSION);

            request.onerror = (event) => {
                console.error("IndexedDB error:", event.target.error);
                reject(event.target.error);
            };

            request.onsuccess = (event) => {
                this.db = event.target.result;
                resolve(this.db);
            };

            request.onupgradeneeded = (event) => {
                const db = event.target.result;
                if (!db.objectStoreNames.contains(this.STORE_NAME)) {
                    const store = db.createObjectStore(this.STORE_NAME, { keyPath: 'id' });
                    store.createIndex('timestamp', 'timestamp', { unique: false });
                }
            };
        });
    }

    async saveSession(session) {
        if (!this.db) await this.init();

        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction([this.STORE_NAME], 'readwrite');
            const store = transaction.objectStore(this.STORE_NAME);
            const request = store.put(session);

            request.onsuccess = async () => {
                await this.enforceQuota();
                resolve();
            };

            request.onerror = (event) => {
                reject(event.target.error);
            };
        });
    }

    async getSessions() {
        if (!this.db) await this.init();

        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction([this.STORE_NAME], 'readonly');
            const store = transaction.objectStore(this.STORE_NAME);
            const index = store.index('timestamp');
            // Get all, sorted by timestamp desc (requires manual reverse or cursor)
            // Cursor is better for large data, but for 10 items, getAll is fine.
            // We'll use openCursor to control direction.
            const request = index.openCursor(null, 'prev');
            const sessions = [];

            request.onsuccess = (event) => {
                const cursor = event.target.result;
                if (cursor) {
                    sessions.push(cursor.value);
                    cursor.continue();
                } else {
                    resolve(sessions);
                }
            };

            request.onerror = (event) => {
                reject(event.target.error);
            };
        });
    }

    async getSession(id) {
        if (!this.db) await this.init();

        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction([this.STORE_NAME], 'readonly');
            const store = transaction.objectStore(this.STORE_NAME);
            const request = store.get(id);

            request.onsuccess = (event) => {
                resolve(event.target.result);
            };

            request.onerror = (event) => {
                reject(event.target.error);
            };
        });
    }

    async deleteSession(id) {
        if (!this.db) await this.init();

        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction([this.STORE_NAME], 'readwrite');
            const store = transaction.objectStore(this.STORE_NAME);
            const request = store.delete(id);

            request.onsuccess = () => {
                resolve();
            };

            request.onerror = (event) => {
                reject(event.target.error);
            };
        });
    }

    // T007a: Enforce storage quota
    async enforceQuota() {
        // We need to find sessions that exceed MAX_SESSIONS.
        // Since we want to keep the NEWEST, we should find the OLDEST and delete them.
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction([this.STORE_NAME], 'readwrite');
            const store = transaction.objectStore(this.STORE_NAME);
            const index = store.index('timestamp');

            const countRequest = store.count();

            countRequest.onsuccess = () => {
                const count = countRequest.result;
                if (count <= this.MAX_SESSIONS) {
                    resolve();
                    return;
                }

                const deleteCount = count - this.MAX_SESSIONS;
                let deleted = 0;

                // Open cursor in 'next' direction (ascending timestamp = oldest first)
                const cursorRequest = index.openCursor(null, 'next');

                cursorRequest.onsuccess = (event) => {
                    const cursor = event.target.result;
                    if (cursor && deleted < deleteCount) {
                        cursor.delete();
                        deleted++;
                        cursor.continue();
                    } else {
                        resolve();
                    }
                };
                 cursorRequest.onerror = (e) => reject(e.target.error);
            };
            
            countRequest.onerror = (e) => reject(e.target.error);
        });
    }
}
