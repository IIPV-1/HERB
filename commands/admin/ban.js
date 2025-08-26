const permissions = require('../../utils/permissions');
const config = require('../../config');

module.exports = {
    name: 'ban',
    adminOnly: true,
    execute: async (sock, m) => {
        try {
            const userToBan = permissions.extractUser(m);
            if (!userToBan) return sock.sendMessage(m.chat, {
                text: '❌ Responde a un mensaje del usuario',
                replyTo: m.key.id
            });

            permissions.banUser(userToBan);
            await sock.sendMessage(m.chat, {
                text: `🚷 @${userToBan.split('@')[0]} baneado`,
                mentions: [userToBan]
            });
        } catch (error) {
            console.error('Error en ban:', error);
        }
    }
};