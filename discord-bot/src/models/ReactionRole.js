const mongoose = require('mongoose');

const reactionRoleSchema = new mongoose.Schema({
    guildId: { type: String, required: true },
    channelId: { type: String, required: true },
    messageId: { type: String, required: true },
    type: { type: String, enum: ['normal', 'unique', 'verify', 'drop', 'reversed', 'limit'], default: 'normal' },
    roles: [{
        emoji: { type: String, required: true },
        roleId: { type: String, required: true },
        description: { type: String, default: null }
    }],
    maxRoles: { type: Number, default: 0 }, // 0 means unlimited
    requiredRole: { type: String, default: null },
    ignoredRoles: [{ type: String }],
    enabled: { type: Boolean, default: true },
    createdBy: { type: String },
    createdAt: { type: Date, default: Date.now }
});

reactionRoleSchema.index({ guildId: 1, messageId: 1 }, { unique: true });

module.exports = mongoose.model('ReactionRole', reactionRoleSchema);
