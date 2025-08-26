const config = require('../config');

module.exports = {
    name: 'id',
    description: 'Obtener ID del chat/usuario',
    usage: `${config.PREFIX}id`,
    async execute(sock, m) {
        try {
            const isGroup = m.key.remoteJid.endsWith('@g.us');
            const sender = m.key.participant || m.key.remoteJid;
            
            let message = '';
            
            if (isGroup) {
                // Info para grupos
                const metadata = await sock.groupMetadata(m.chat);
                message = `📌 *Información del Grupo*:\n`
                        + `▸ *Nombre*: ${metadata.subject}\n`
                        + `▸ *ID*: ${metadata.id}\n`
                        + `▸ *Participantes*: ${metadata.participants.length}\n`
                        + `▸ *Creador*: @${metadata.owner.split('@')[0]}\n\n`
                        + `👤 *Tu ID*: ${sender.split('@')[0]}`;
            } else {
                // Info para chats privados
                message = `👤 *Tu ID*: ${sender.split('@')[0]}`;
            }

            await sock.sendMessage(m.chat, { 
                text: message,
                mentions: isGroup ? [metadata.owner] : []
            });

        } catch (error) {
            console.error('Error en comando id:', error);
            sock.sendMessage(m.chat, {
                text: '⚠️ Error al obtener información',
                replyTo: m.key.id
            });
        }
    }
};