const mongoose = require('mongoose');

const modLogSchema = new mongoose.Schema({
    guildId: { type: String, required: true },
    caseId: { type: Number, required: true },
    action: { type: String, required: true, enum: ['warn', 'mute', 'unmute', 'kick', 'ban', 'unban', 'timeout', 'softban'] },
    targetId: { type: String, required: true },
    targetTag: { type: String },
    moderatorId: { type: String, required: true },
    moderatorTag: { type: String },
    reason: { type: String, default: 'No reason provided' },
    duration: { type: Number, default: null },
    timestamp: { type: Date, default: Date.now }
});

modLogSchema.index({ guildId: 1, caseId: 1 }, { unique: true });
modLogSchema.index({ guildId: 1, targetId: 1 });

module.exports = mongoose.model('ModLog', modLogSchema);
