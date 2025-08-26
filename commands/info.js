const config = require('../config');

module.exports = {
    name: 'info',
    description: 'Muestra información del bot',
    async execute({ sock, from, sender }) {
        const infoMsg = `
🤖 *${config.BOT_NAME}* 🤖
👤 Creado por: @${config.OWNER.split('@')[0]}
🕒 Hora: ${new Date().toLocaleTimeString()}
🔧 Prefijo: ${config.PREFIX}
        `.trim();
        
        await sock.sendMessage(from, { 
            text: infoMsg,
            mentions: [sender, config.OWNER]
        });
    }
};