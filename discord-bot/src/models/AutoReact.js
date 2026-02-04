const mongoose = require('mongoose');

const autoReactSchema = new mongoose.Schema({
    guildId: { type: String, required: true },
    trigger: { type: String, default: null }, // null means react to all messages
    channelId: { type: String, default: null }, // null means all channels
    emojis: [{ type: String }],
    matchType: { type: String, enum: ['exact', 'contains', 'startsWith', 'endsWith', 'regex', 'all'], default: 'contains' },
    enabled: { type: Boolean, default: true },
    ignoreBots: { type: Boolean, default: true },
    createdBy: { type: String },
    createdAt: { type: Date, default: Date.now }
});

autoReactSchema.index({ guildId: 1, channelId: 1, trigger: 1 });

module.exports = mongoose.model('AutoReact', autoReactSchema);
