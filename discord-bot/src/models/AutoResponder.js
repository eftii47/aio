const mongoose = require('mongoose');

const autoResponderSchema = new mongoose.Schema({
    guildId: { type: String, required: true },
    trigger: { type: String, required: true },
    response: { type: String, required: true },
    matchType: { type: String, enum: ['exact', 'contains', 'startsWith', 'endsWith', 'regex'], default: 'contains' },
    enabled: { type: Boolean, default: true },
    ignoreBots: { type: Boolean, default: true },
    deleteOriginal: { type: Boolean, default: false },
    dmResponse: { type: Boolean, default: false },
    embedResponse: { type: Boolean, default: false },
    embedColor: { type: String, default: '#5865F2' },
    embedTitle: { type: String, default: null },
    embedDescription: { type: String, default: null },
    embedImage: { type: String, default: null },
    embedThumbnail: { type: String, default: null },
    allowedChannels: [{ type: String }],
    allowedRoles: [{ type: String }],
    createdBy: { type: String },
    createdAt: { type: Date, default: Date.now }
});

autoResponderSchema.index({ guildId: 1, trigger: 1 }, { unique: true });

module.exports = mongoose.model('AutoResponder', autoResponderSchema);
