const permissions = require('../../utils/permissions');

module.exports = {
    name: 'listbans',
    execute: async (sock, m) => {
        const bans = permissions.getBannedUsers();
        await sock.sendMessage(m.chat, {
            text: bans.length > 0 
                ? `📝 Usuarios baneados:\n${bans.map(u => `• ${u}`).join('\n')}`
                : '✅ No hay usuarios baneados'
        });
    }
};