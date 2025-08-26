const fs = require('fs');
const path = require('path');
const logger = require('./logger');

const BAN_FILE = path.join(__dirname, '../data/bans.json');

class BanStorage {
    constructor() {
        this.bans = new Map();
        this.#ensureDataDir();
        this.#loadBans();
        this.#startCleanupInterval();
    }

    #ensureDataDir() {
        try {
            fs.mkdirSync(path.dirname(BAN_FILE), { recursive: true });
        } catch (error) {
            logger.error('Error creando directorio data:', error);
        }
    }

    #loadBans() {
        try {
            if (fs.existsSync(BAN_FILE)) {
                const data = JSON.parse(fs.readFileSync(BAN_FILE, 'utf8'));
                for (const [user, banData] of Object.entries(data)) {
                    this.bans.set(user, banData);
                }
                logger.info(`Bans cargados: ${this.bans.size}`);
            }
        } catch (error) {
            logger.error('Error cargando bans:', error);
        }
    }

    #saveBans() {
        try {
            const data = Object.fromEntries(this.bans);
            fs.writeFileSync(BAN_FILE, JSON.stringify(data, null, 2));
        } catch (error) {
            logger.error('Error guardando bans:', error);
        }
    }

    #startCleanupInterval() {
        setInterval(() => {
            const now = Date.now();
            let changed = false;
            
            for (const [user, banData] of this.bans.entries()) {
                if (banData.duration > 0 && now > banData.timestamp + banData.duration) {
                    this.bans.delete(user);
                    changed = true;
                    logger.info(`Ban expirado: ${user}`);
                }
            }
            
            if (changed) this.#saveBans();
        }, 3600000); // Cada hora
    }

    async addBan(userJid, { bannedBy, reason = '', duration = 0 }) {
        this.bans.set(userJid, {
            timestamp: Date.now(),
            bannedBy,
            reason,
            duration: duration * 1000 // Convertir a ms
        });
        this.#saveBans();
    }

    async removeBan(userJid) {
        this.bans.delete(userJid);
        this.#saveBans();
    }

    isBanned(userJid) {
        if (!this.bans.has(userJid)) return false;
        
        const banData = this.bans.get(userJid);
        if (banData.duration > 0 && 
            Date.now() > banData.timestamp + banData.duration) {
            this.removeBan(userJid);
            return false;
        }
        
        return true;
    }

    getBanInfo(userJid) {
        return this.bans.get(userJid) || null;
    }

    async getAllBans() {
        return Array.from(this.bans.entries()).map(([user, data]) => ({
            user,
            ...data,
            expires: data.duration > 0 
                ? new Date(data.timestamp + data.duration).toISOString() 
                : 'Permanente'
        }));
    }
}

module.exports = BanStorage;