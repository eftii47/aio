const mongoose = require('mongoose');

const memberSchema = new mongoose.Schema({
    odId: { type: String, required: true },
    guildId: { type: String, required: true },
    
    // Moderation
    warnings: [{
        id: { type: String },
        reason: { type: String },
        moderator: { type: String },
        timestamp: { type: Date, default: Date.now }
    }],
    
    kicks: [{
        reason: { type: String },
        moderator: { type: String },
        timestamp: { type: Date, default: Date.now }
    }],
    
    bans: [{
        reason: { type: String },
        moderator: { type: String },
        timestamp: { type: Date, default: Date.now }
    }],
    
    mutes: [{
        reason: { type: String },
        moderator: { type: String },
        duration: { type: Number },
        expiresAt: { type: Date },
        timestamp: { type: Date, default: Date.now }
    }],
    
    // Current mute status
    currentMute: {
        active: { type: Boolean, default: false },
        reason: { type: String, default: null },
        moderator: { type: String, default: null },
        expiresAt: { type: Date, default: null }
    },
    
    // Level System
    xp: { type: Number, default: 0 },
    level: { type: Number, default: 0 },
    totalXp: { type: Number, default: 0 },
    
    // Economy (per server)
    economy: {
        balance: { type: Number, default: 0 },
        bank: { type: Number, default: 0 }
    },
    
    // Invite Tracking
    invites: {
        regular: { type: Number, default: 0 },
        bonus: { type: Number, default: 0 },
        fake: { type: Number, default: 0 },
        left: { type: Number, default: 0 }
    },
    
    // Who invited this member
    invitedBy: { type: String, default: null },
    inviteCode: { type: String, default: null },
    
    // Sticky Roles (roles to restore on rejoin)
    savedRoles: [{ type: String }],
    
    // Notes
    notes: [{
        content: { type: String },
        addedBy: { type: String },
        timestamp: { type: Date, default: Date.now }
    }]
}, { timestamps: true });

// Compound index for efficient queries
memberSchema.index({ odId: 1, guildId: 1 }, { unique: true });

module.exports = mongoose.model('Member', memberSchema);
