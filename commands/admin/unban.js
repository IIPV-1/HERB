const permissions = require('../../utils/permissions');

module.exports = {
    name: 'unban',
    adminOnly: true,
    description: 'Desbanear usuario (responder o mencionar)',
    usage: `${config.PREFIX}unban @usuario\n` +
           `o responder mensaje con ${config.PREFIX}unban`,
    async execute(sock, m, args) {
        try {
            // Obtener usuario (dual)
            const userToUnban = permissions.extractUser(m) || 
                               args[0]?.replace('@', '') + '@s.whatsapp.net';

            if (!userToUnban) {
                return sock.sendMessage(m.chat, {
                    text: '❌ Debes mencionar o responder al usuario',
                    replyTo: m.key.id
                });
            }

            if (!permissions.isBanned(userToUnban)) {
                return sock.sendMessage(m.chat, {
                    text: '⚠️ Este usuario no está baneado',
                    replyTo: m.key.id
                });
            }

            // Ejecutar unban
            permissions.unbanUser(userToUnban);

            // Notificación
            await sock.sendMessage(m.chat, {
                text: `✅ @${userToUnban.split('@')[0]} ha sido desbaneado\n` +
                      `Por: @${m.sender.split('@')[0]}`,
                mentions: [userToUnban, m.sender]
            });

        } catch (error) {
            console.error('Error en comando unban:', error);
            sock.sendMessage(m.chat, {
                text: '❌ Error al desbanear usuario',
                replyTo: m.key.id
            });
        }
    }
};