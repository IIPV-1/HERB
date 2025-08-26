require('dotenv').config();

module.exports = {
    BOT_NAME: process.env.BOT_NAME || "HERB_MD",
    OWNER: process.env.OWNER_NUMBER + '@s.whatsapp.net',
    PREFIX: process.env.PREFIX || "!",
    ADMINS: [process.env.OWNER_NUMBER + '@s.whatsapp.net']
};