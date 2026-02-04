const mongoose = require('mongoose');

const guildSchema = new mongoose.Schema({
    guildId: { type: String, required: true, unique: true },
    guildName: { type: String },
    
    // Prefix Settings
    prefix: { type: String, default: ',,' },
    
    // Premium Status
    premium: {
        enabled: { type: Boolean, default: false },
        expiresAt: { type: Date, default: null },
        activatedBy: { type: String, default: null }
    },
    
    // Moderation Settings
    moderation: {
        muteRole: { type: String, default: null },
        modLogChannel: { type: String, default: null },
        autoModEnabled: { type: Boolean, default: false },
        warnThreshold: { type: Number, default: 3 },
        warnAction: { type: String, enum: ['mute', 'kick', 'ban', 'none'], default: 'mute' }
    },
    
    // Auto-Mod Settings
    automod: {
        enabled: { type: Boolean, default: false },
        antiSpam: { type: Boolean, default: false },
        antiLink: { type: Boolean, default: false },
        antiInvite: { type: Boolean, default: false },
        antiCaps: { type: Boolean, default: false },
        antiMassMention: { type: Boolean, default: false },
        badWords: { type: Boolean, default: false },
        badWordsList: [{ type: String }],
        whitelistedChannels: [{ type: String }],
        whitelistedRoles: [{ type: String }],
        ignoredUsers: [{ type: String }]
    },
    
    // Security Settings
    security: {
        antiRaid: { type: Boolean, default: false },
        raidThreshold: { type: Number, default: 10 },
        raidAction: { type: String, enum: ['kick', 'ban', 'lockdown'], default: 'kick' },
        antiNuke: { type: Boolean, default: false },
        verificationEnabled: { type: Boolean, default: false },
        verificationRole: { type: String, default: null },
        verificationChannel: { type: String, default: null }
    },
    
    // Logging Settings
    logging: {
        enabled: { type: Boolean, default: false },
        messageLog: { type: String, default: null },
        memberLog: { type: String, default: null },
        serverLog: { type: String, default: null },
        voiceLog: { type: String, default: null },
        modLog: { type: String, default: null },
        roleLog: { type: String, default: null },
        channelLog: { type: String, default: null },
        joinLeaveLog: { type: String, default: null },
        allLogs: { type: String, default: null }
    },
    
    // Welcome Settings
    welcome: {
        enabled: { type: Boolean, default: false },
        channel: { type: String, default: null },
        message: { type: String, default: 'Welcome {user} to {server}!' },
        embedEnabled: { type: Boolean, default: true },
        embedColor: { type: String, default: '#5865F2' },
        embedTitle: { type: String, default: 'Welcome!' },
        embedDescription: { type: String, default: 'Welcome to the server, {user}!' },
        embedThumbnail: { type: Boolean, default: true },
        embedImage: { type: String, default: null },
        embedFooter: { type: String, default: '' },
        dmEnabled: { type: Boolean, default: false },
        dmMessage: { type: String, default: 'Welcome to {server}!' }
    },
    
    // Leave Settings
    leave: {
        enabled: { type: Boolean, default: false },
        channel: { type: String, default: null },
        message: { type: String, default: '{user} has left the server.' },
        embedEnabled: { type: Boolean, default: false }
    },
    
    // Auto Role Settings
    autoRole: {
        enabled: { type: Boolean, default: false },
        roles: [{ type: String }],
        botRoles: [{ type: String }]
    },
    
    // Auto VC Role
    autoVcRole: {
        enabled: { type: Boolean, default: false },
        roles: [{
            channelId: { type: String },
            roleId: { type: String }
        }]
    },
    
    // Sticky Roles
    stickyRoles: {
        enabled: { type: Boolean, default: false },
        roles: [{ type: String }]
    },
    
    // Ticket Settings
    tickets: {
        enabled: { type: Boolean, default: false },
        category: { type: String, default: null },
        supportRole: { type: String, default: null },
        transcriptChannel: { type: String, default: null },
        panelChannel: { type: String, default: null },
        panelMessage: { type: String, default: null }
    },
    
    // Music Settings
    music: {
        enabled: { type: Boolean, default: true },
        djRole: { type: String, default: null },
        djOnly: { type: Boolean, default: false },
        defaultVolume: { type: Number, default: 100 },
        maxQueueSize: { type: Number, default: 100 }
    },
    
    // Giveaway Settings
    giveaways: {
        managerRole: { type: String, default: null },
        pingRole: { type: String, default: null }
    },
    
    // Level System
    levels: {
        enabled: { type: Boolean, default: false },
        channel: { type: String, default: null },
        message: { type: String, default: 'Congratulations {user}! You reached level {level}!' },
        xpRate: { type: Number, default: 1 },
        ignoredChannels: [{ type: String }],
        ignoredRoles: [{ type: String }],
        roleRewards: [{
            level: { type: Number },
            roleId: { type: String }
        }]
    },
    
    // Starboard
    starboard: {
        enabled: { type: Boolean, default: false },
        channel: { type: String, default: null },
        threshold: { type: Number, default: 3 },
        emoji: { type: String, default: '⭐' }
    }
}, { timestamps: true });

module.exports = mongoose.model('Guild', guildSchema);
