const fs = require('fs');
const path = require('path');
const config = require('../config');
const logger = require('./logger');

class PermissionManager {
    constructor() {
        this.bannedUsers = new Set();
        this.loadBans();
    }

    // Método ultra-simple para extraer usuario
    extractUser(m) {
        return m.quoted?.sender || 
               m.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0];
    }

    // Sistema básico de bans (sin grupos)
    banUser(jid) {
        this.bannedUsers.add(jid);
        this.saveBans();
        logger.info(`Usuario baneado: ${jid}`);
    }

    unbanUser(jid) {
        this.bannedUsers.delete(jid);
        this.saveBans();
        logger.info(`Usuario desbaneado: ${jid}`);
    }

    isBanned(jid) {
        return this.bannedUsers.has(jid);
    }

    getBannedUsers() {
        return Array.from(this.bannedUsers);
    }

    // Persistencia simple
    loadBans() {
        const banFile = path.join(__dirname, '../data/bans.json');
        if (fs.existsSync(banFile)) {
            try {
                const data = JSON.parse(fs.readFileSync(banFile));
                this.bannedUsers = new Set(data);
            } catch (e) {
                logger.error('Error cargando bans:', e);
            }
        }
    }

    saveBans() {
        const banFile = path.join(__dirname, '../data/bans.json');
        fs.mkdirSync(path.dirname(banFile), { recursive: true });
        fs.writeFileSync(banFile, JSON.stringify(this.getBannedUsers()));
    }
}

module.exports = new PermissionManager();