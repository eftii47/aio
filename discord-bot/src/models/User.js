const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    odId: { type: String, required: true, unique: true },
    username: { type: String },
    discriminator: { type: String },
    
    // Global Settings
    premium: {
        enabled: { type: Boolean, default: false },
        expiresAt: { type: Date, default: null },
        tier: { type: String, enum: ['basic', 'pro', 'lifetime'], default: null }
    },
    
    // Bot Owner Settings
    botOwner: { type: Boolean, default: false },
    botAdmin: { type: Boolean, default: false },
    noPrefix: { type: Boolean, default: false },
    
    // Blacklist Status
    blacklisted: {
        status: { type: Boolean, default: false },
        reason: { type: String, default: null },
        by: { type: String, default: null },
        at: { type: Date, default: null }
    },
    
    // AFK Status
    afk: {
        status: { type: Boolean, default: false },
        reason: { type: String, default: null },
        since: { type: Date, default: null }
    },
    
    // Economy (Global)
    economy: {
        balance: { type: Number, default: 0 },
        bank: { type: Number, default: 0 },
        dailyStreak: { type: Number, default: 0 },
        lastDaily: { type: Date, default: null }
    },
    
    // Statistics
    stats: {
        commandsUsed: { type: Number, default: 0 },
        messagesCount: { type: Number, default: 0 }
    },
    
    // Reminders
    reminders: [{
        id: { type: String },
        message: { type: String },
        channel: { type: String },
        time: { type: Date },
        createdAt: { type: Date, default: Date.now }
    }]
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);
