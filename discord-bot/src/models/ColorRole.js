const mongoose = require('mongoose');

const colorRoleSchema = new mongoose.Schema({
    guildId: { type: String, required: true },
    roles: [{
        name: { type: String, required: true },
        roleId: { type: String, required: true },
        color: { type: String, required: true },
        emoji: { type: String, default: null }
    }],
    enabled: { type: Boolean, default: true },
    maxPerUser: { type: Number, default: 1 },
    createdAt: { type: Date, default: Date.now }
});

colorRoleSchema.index({ guildId: 1 }, { unique: true });

module.exports = mongoose.model('ColorRole', colorRoleSchema);
