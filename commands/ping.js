module.exports = {
    name: 'ping',
    description: 'Comprobar latencia y estado del bot',
    execute: async (sock, m) => {
        try {
            // Verificar si el socket está conectado
            if (!sock.user?.id) {
                return sock.sendMessage(m.chat, { 
                    text: '⚠️ Bot no está completamente conectado',
                    replyTo: m.key.id 
                });
            }

            const start = Date.now();
            const sentMsg = await sock.sendMessage(m.chat, { 
                text: '🏓 Pong!', 
                replyTo: m.key.id 
            });

            // Verificar si el mensaje se envió correctamente
            if (!sentMsg?.key?.id) {
                throw new Error('No se recibió confirmación de envío');
            }

            const latency = Date.now() - start;
            await sock.sendMessage(m.chat, {
                text: `📊 Estado del Bot:\n` +
                      `• Latencia: ${latency}ms\n` +
                      `• Usuario: ${sock.user.id.split(':')[0]}\n` +
                      `• Estado: ${sock.connection ? 'Conectado' : 'Desconectado'}`
            });

        } catch (error) {
            console.error('Error en ping:', error.message);
            // No intentar responder si hay error para evitar bucles
        }
    }
};