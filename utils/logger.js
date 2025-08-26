// utils/logger.js
const fs = require('fs');
const path = require('path');
const chalk = require('chalk');
const moment = require('moment');
const config = require('../config');

// Configuración de logs
const logDir = path.join(__dirname, '../logs');
if (!fs.existsSync(logDir)) fs.mkdirSync(logDir, { recursive: true });

// Colores para la consola
const logColors = {
    debug: chalk.magenta,
    info: chalk.blue,
    success: chalk.green,
    warn: chalk.yellow,
    error: chalk.red,
    critical: chalk.bgRed
};

// Niveles de log
const LOG_LEVELS = {
    debug: 0,
    info: 1,
    success: 1,
    warn: 2,
    error: 3,
    critical: 4
};

class Logger {
    constructor() {
        this.logLevel = LOG_LEVELS[config.LOG_LEVEL?.toLowerCase() || 'info'];
        this.logFile = path.join(logDir, `${moment().format('YYYY-MM-DD')}.log`);
        this.maxLogFiles = config.LOG_MAX_FILES || 7;
        
        // Limpieza de logs antiguos
        this.#cleanOldLogs();
    }

    #cleanOldLogs() {
        try {
            const files = fs.readdirSync(logDir)
                .filter(file => file.endsWith('.log'))
                .sort();
            
            while (files.length > this.maxLogFiles) {
                const fileToDelete = files.shift();
                fs.unlinkSync(path.join(logDir, fileToDelete));
            }
        } catch (error) {
            console.error('Error limpiando logs antiguos:', error);
        }
    }

    #writeToFile(level, message) {
        try {
            const timestamp = moment().format('YYYY-MM-DD HH:mm:ss');
            const logEntry = `[${timestamp}] [${level.toUpperCase()}] ${message}\n`;
            fs.appendFileSync(this.logFile, logEntry, { encoding: 'utf-8' });
        } catch (error) {
            console.error('Error escribiendo en log file:', error);
        }
    }

    log(level, message) {
        if (LOG_LEVELS[level] === undefined || LOG_LEVELS[level] < this.logLevel) return;

        const color = logColors[level] || chalk.white;
        const timestamp = chalk.gray(`[${moment().format('HH:mm:ss')}]`);
        const levelTag = color.bold(`[${level.toUpperCase()}]`);

        // Manejar mensajes que son objetos o errores
        const formattedMessage = typeof message === 'object' 
            ? (message instanceof Error 
                ? `${message.message}\n${message.stack}` 
                : JSON.stringify(message, null, 2))
            : message;

        console.log(`${timestamp} ${levelTag} ${formattedMessage}`);
        this.#writeToFile(level, formattedMessage);
    }

    debug(message) {
        this.log('debug', message);
    }

    info(message) {
        this.log('info', message);
    }

    success(message) {
        this.log('success', message);
    }

    warn(message) {
        this.log('warn', message);
    }

    error(message) {
        // Asegurar que se maneje cualquier tipo de error
        const errorMessage = message instanceof Error 
            ? `${message.message}\n${message.stack}` 
            : typeof message === 'object' 
                ? JSON.stringify(message, null, 2) 
                : message;
        this.log('error', errorMessage);
    }

    critical(message) {
        this.log('critical', message);
    }
}

module.exports = new Logger();