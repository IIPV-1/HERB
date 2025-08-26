const { makeWASocket, useMultiFileAuthState, DisconnectReason, delay } = require('@whiskeysockets/baileys');
const fs = require('fs');
const qrcode = require('qrcode-terminal');

// Configuración mejorada
const SESSION_DIR = './auth_info';
const RECONNECT_DELAY = 5000; // 5 segundos
const HEARTBEAT_INTERVAL = 25000; // 25 segundos
const MAX_RETRIES = 10;

// Estado global del bot
let botState = {
    isConnected: false,
    isReconnecting: false,
    reconnectCount: 0,
    lastConnection: 0
};

// Función mejorada para verificar conexión
function checkConnection(sock) {
    return botState.isConnected && 
           sock.user?.id && 
           sock.connection === 'open';
}

// Sistema de reconexión mejorado
async function startBot() {
    try {
        botState.reconnectCount++;
        botState.isReconnecting = true;
        
        console.log(`[${new Date().toISOString()}] Intento ${botState.reconnectCount}/${MAX_RETRIES}`);

        // 1. Verificar/Crear directorio de sesión
        if (!fs.existsSync(SESSION_DIR)) {
            fs.mkdirSync(SESSION_DIR, { recursive: true });
            console.log('[INFO] Directorio de sesión creado');
        }

        // 2. Cargar estado de autenticación
        console.log('[INFO] Cargando estado de autenticación...');
        const { state, saveCreds } = await useMultiFileAuthState(SESSION_DIR);
        console.log('[INFO] Estado de autenticación cargado');

        // 3. Configuración optimizada del socket
        console.log('[INFO] Inicializando socket...');
        const sock = makeWASocket({
            auth: state,
            printQRInTerminal: false,
            logger: require('pino')({ level: 'silent' }), // Menos logs
            browser: ['HERB-MD', 'Firefox', '120.0'],
            connectTimeoutMs: 30000,
            keepAliveIntervalMs: 20000,
            markOnlineOnConnect: true,
            syncFullHistory: false,
            getMessage: async () => undefined // Optimización de memoria
        });

        // 4. Manejadores de eventos mejorados
        sock.ev.on('connection.update', (update) => {
            const { connection, lastDisconnect, qr } = update;

            if (qr) {
                botState.reconnectCount = 0;
                botState.isConnected = false;
                console.log('\n[QR] Escanea este código con tu WhatsApp:');
                qrcode.generate(qr, { small: true });
            }

            if (connection === 'open') {
                botState.isConnected = true;
                botState.isReconnecting = false;
                botState.lastConnection = Date.now();
                console.log(`\n[CONEXIÓN] Autenticado como: ${sock.user?.id.split(':')[0]}`);
            }

            if (connection === 'close') {
                botState.isConnected = false;
                const statusCode = lastDisconnect?.error?.output?.statusCode;
                const shouldReconnect = statusCode !== DisconnectReason.loggedOut;

                console.log(`\n[CONEXIÓN] ${shouldReconnect ? 'Desconectado' : 'Sesión cerrada'}`);
                console.log(`[DEBUG] Código: ${statusCode || 'Desconocido'}`);

                if (shouldReconnect && botState.reconnectCount < MAX_RETRIES) {
                    console.log(`[RECONEXIÓN] Intentando en ${RECONNECT_DELAY/1000}s...`);
                    setTimeout(startBot, RECONNECT_DELAY);
                } else {
                    process.exit(shouldReconnect ? 1 : 0);
                }
            }
        });

        // 5. Manejador de mensajes con protección
        sock.ev.on('messages.upsert', async ({ messages }) => {
            if (!checkConnection(sock)) {
                const firstMessage = messages[0];
                if (firstMessage?.message) {
                    try {
                        await sock.sendMessage(
                            firstMessage.key.remoteJid, 
                            { text: '⌛ Bot reconectándose...' },
                            { quoted: firstMessage }
                        );
                    } catch (e) {
                        console.log('[AVISO] No se pudo notificar al usuario');
                    }
                }
                return;
            }

            try {
                const messageHandler = require('./events/messages');
                await Promise.all(
                    messages.map(msg => messageHandler.handleMessages(sock, msg))
                );
            } catch (error) {
                console.error('[ERROR CRÍTICO] En manejador:', error);
            }
        });

        // 6. Heartbeat inteligente
        const heartbeat = () => {
            if (!checkConnection(sock)) return;
            
            sock.sendPresenceUpdate('available')
                .then(() => {
                    setTimeout(heartbeat, HEARTBEAT_INTERVAL);
                })
                .catch(error => {
                    console.log('[HEARTBEAT] Error, reiniciando...');
                    setTimeout(startBot, RECONNECT_DELAY);
                });
        };

        // Iniciar heartbeat después de conexión
        sock.ev.once('connection.update', (update) => {
            if (update.connection === 'open') {
                setTimeout(heartbeat, HEARTBEAT_INTERVAL);
            }
        });

        // Manejo de credenciales
        sock.ev.on('creds.update', saveCreds);

        // Manejo de cierre limpio
        process.on('SIGINT', () => {
            console.log('\n[SHUTDOWN] Deteniendo bot...');
            sock.end(undefined);
            process.exit(0);
        });

    } catch (error) {
        console.error(`[ERROR] Inicio fallido: ${error.message}`);
        if (botState.reconnectCount < MAX_RETRIES) {
            console.log(`[RECONEXIÓN] Intentando en ${RECONNECT_DELAY/1000}s...`);
            setTimeout(startBot, RECONNECT_DELAY);
        } else {
            process.exit(1);
        }
    }
}

// Inicio seguro
console.log('=== INICIANDO BOT HERB-MD ===');
process.on('uncaughtException', (err) => {
    console.error('[FATAL] Error no capturado:', err);
});
process.on('unhandledRejection', (reason) => {
    console.error('[FATAL] Promesa rechazada:', reason);
});

startBot();