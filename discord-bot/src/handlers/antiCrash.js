const chalk = require('chalk');

module.exports = (client) => {
    // Handle uncaught exceptions
    process.on('uncaughtException', (error) => {
        console.error(chalk.red('[ANTICRASH] Uncaught Exception:'), error);
    });

    // Handle unhandled promise rejections
    process.on('unhandledRejection', (reason, promise) => {
        console.error(chalk.red('[ANTICRASH] Unhandled Rejection at:'), promise, 'reason:', reason);
    });

    // Handle warnings
    process.on('warning', (warning) => {
        console.warn(chalk.yellow('[ANTICRASH] Warning:'), warning);
    });

    // Handle Discord client errors
    client.on('error', (error) => {
        console.error(chalk.red('[ANTICRASH] Client Error:'), error);
    });

    // Handle Discord client warnings
    client.on('warn', (warning) => {
        console.warn(chalk.yellow('[ANTICRASH] Client Warning:'), warning);
    });

    // Handle shard errors
    client.on('shardError', (error, shardId) => {
        console.error(chalk.red(`[ANTICRASH] Shard ${shardId} Error:`), error);
    });

    // Handle shard disconnect
    client.on('shardDisconnect', (event, shardId) => {
        console.log(chalk.yellow(`[ANTICRASH] Shard ${shardId} Disconnected`));
    });

    // Handle shard reconnecting
    client.on('shardReconnecting', (shardId) => {
        console.log(chalk.cyan(`[ANTICRASH] Shard ${shardId} Reconnecting`));
    });

    // Handle shard resume
    client.on('shardResume', (shardId, replayedEvents) => {
        console.log(chalk.green(`[ANTICRASH] Shard ${shardId} Resumed. Replayed ${replayedEvents} events`));
    });

    console.log(chalk.green('[ANTICRASH] Anti-crash handler initialized'));
};
