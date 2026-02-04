const mongoose = require('mongoose');

const giveawaySchema = new mongoose.Schema({
    guildId: { type: String, required: true },
    channelId: { type: String, required: true },
    messageId: { type: String, required: true },
    hostId: { type: String, required: true },
    prize: { type: String, required: true },
    winners: { type: Number, default: 1 },
    endsAt: { type: Date, required: true },
    ended: { type: Boolean, default: false },
    paused: { type: Boolean, default: false },
    requirements: {
        roles: [{ type: String }],
        messages: { type: Number, default: 0 },
        invites: { type: Number, default: 0 }
    },
    bonusEntries: [{
        roleId: { type: String },
        entries: { type: Number }
    }],
    participants: [{ type: String }],
    winnerIds: [{ type: String }],
    createdAt: { type: Date, default: Date.now }
});

giveawaySchema.index({ guildId: 1, messageId: 1 }, { unique: true });

module.exports = mongoose.model('Giveaway', giveawaySchema);
