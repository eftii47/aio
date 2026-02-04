const mongoose = require('mongoose');

const ticketSchema = new mongoose.Schema({
    guildId: { type: String, required: true },
    channelId: { type: String, required: true },
    odId: { type: String, required: true },
    ticketNumber: { type: Number, required: true },
    status: { type: String, enum: ['open', 'closed', 'claimed'], default: 'open' },
    claimedBy: { type: String, default: null },
    category: { type: String, default: 'General' },
    subject: { type: String, default: null },
    addedUsers: [{ type: String }],
    transcriptUrl: { type: String, default: null },
    closedBy: { type: String, default: null },
    closedAt: { type: Date, default: null },
    createdAt: { type: Date, default: Date.now }
});

ticketSchema.index({ guildId: 1, channelId: 1 }, { unique: true });
ticketSchema.index({ guildId: 1, odId: 1 });

module.exports = mongoose.model('Ticket', ticketSchema);
