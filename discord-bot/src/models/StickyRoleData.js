const mongoose = require('mongoose');

const stickyRoleDataSchema = new mongoose.Schema({
    guildId: {
        type: String,
        required: true,
        index: true
    },
    oduserId: {
        type: String,
        required: true,
        index: true
    },
    roles: [{
        type: String
    }],
    savedAt: {
        type: Date,
        default: Date.now
    }
});

// Compound index for efficient lookups
stickyRoleDataSchema.index({ guildId: 1, userId: 1 }, { unique: true });

module.exports = mongoose.model('StickyRoleData', stickyRoleDataSchema);
