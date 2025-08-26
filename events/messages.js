const path = require('path');
const fs = require('fs');
const config = require('../config');
const logger = require('../utils/logger');

// Command storage
const commands = new Map();

/**
 * Recursive command loader with validation
 */
function loadCommands(directory) {
    try {
        const items = fs.readdirSync(directory, { withFileTypes: true });

        for (const item of items) {
            const fullPath = path.join(directory, item.name);
            
            if (item.isDirectory()) {
                loadCommands(fullPath); // Recursive loading
                continue;
            }

            if (!item.name.endsWith('.js')) continue;

            try {
                const command = require(fullPath);
                
                // Command validation
                if (!command.name || typeof command.execute !== 'function') {
                    logger.warn(`Invalid command in ${item.name} - Missing name or execute`);
                    continue;
                }

                // Check duplicates
                if (commands.has(command.name)) {
                    logger.warn(`Duplicate command: ${command.name} in ${item.name}`);
                    continue;
                }

                commands.set(command.name, command);
                logger.debug(`✅ Loaded command: ${command.name}`, { file: item.name });

            } catch (error) {
                logger.error(`❌ Error loading ${item.name}:`, {
                    error: error.message,
                    stack: error.stack
                });
            }
        }
    } catch (error) {
        logger.error('Command loading error:', {
            directory,
            error: error.message
        });
        throw error;
    }
}

// Command system initialization
(function initializeCommands() {
    try {
        const startTime = Date.now();
        loadCommands(path.join(__dirname, '../handlers/commands'));
        
        logger.success(`Command system ready (${commands.size} commands)`);
        logger.debug(`Available commands: ${Array.from(commands.keys()).join(', ')}`);
        logger.info(`Loading time: ${Date.now() - startTime}ms`);

    } catch (error) {
        logger.critical('Fatal command initialization error', error);
        process.exit(1);
    }
})();

// Enhanced message handler
module.exports = {
    handleMessages: async (sock, m) => {
        // Basic message validation
        if (!m.message || !sock.user?.id) return;

        // Connection state verification
        if (sock.connection !== 'open') {
            logger.warn('Command attempt without active connection', {
                chat: m.key.remoteJid,
                connectionState: sock.connection || 'unknown'
            });
            
            try {
                await sock.sendMessage(m.chat, {
                    text: '⌛ Bot is reconnecting... Please try again in 10 seconds.',
                    replyTo: m.key.id
                });
            } catch (e) {
                logger.debug('Failed to notify user', e);
            }
            return;
        }

        try {
            // Extract message content
            const body = m.message.conversation || 
                        m.message.extendedTextMessage?.text || 
                        m.message.buttonsResponseMessage?.selectedButtonId || 
                        '';
            
            // Ignore non-commands
            if (!body.startsWith(config.PREFIX)) return;

            // Process command
            const args = body.slice(config.PREFIX.length).trim().split(/ +/);
            const commandName = args.shift().toLowerCase();
            const command = commands.get(commandName);

            if (!command) return;

            // Secure command execution
            try {
                logger.info(`Executing command: ${commandName}`, {
                    user: m.sender,
                    chat: m.key.remoteJid,
                    args: args
                });

                await command.execute(sock, m, args);

            } catch (executeError) {
                logger.error(`Command execution error (${commandName}):`, {
                    error: executeError.message,
                    stack: executeError.stack,
                    chat: m.key.remoteJid
                });

                await sock.sendMessage(m.chat, {
                    text: '⚠️ Command processing error',
                    replyTo: m.key.id
                }).catch(e => logger.error('Error notification failed:', e));
            }

        } catch (handlerError) {
            logger.critical('Message handler error:', {
                error: handlerError.message,
                stack: handlerError.stack,
                rawMessage: m
            });
        }
    },

    /**
     * Hot-reload commands
     */
    reloadCommands: () => {
        commands.clear();
        loadCommands(path.join(__dirname, '../handlers/commands'));
        logger.info('Commands reloaded');
    }
};