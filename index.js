require('dotenv').config();
const TelegramBot = require('node-telegram-bot-api');
const { removeBackground } = require('@imgly/background-removal-node');
const fs = require('fs');
const path = require('path');

const token = process.env.TELEGRAM_BOT_TOKEN;
if (!token) {
    console.error('ERROR: TELEGRAM_BOT_TOKEN is not set. Set the environment variable and restart the process.');
    process.exit(1);
}

const bot = new TelegramBot(token, { 
    polling: {
        timeout: 30,
        interval: 500
    }
});


let isProcessing = false;
const messageQueue = [];

const commands = [
    { command: 'start', description: 'Start the bot and get welcome message' },
    { command: 'help', description: 'Show help information and instructions' }
];

bot.setMyCommands(commands).then(() => {
    console.log('Bot commands set successfully!');
}).catch((error) => {
    console.error('Error setting bot commands:', error);
});

console.log('Telegram bot started! Send me an image to remove its background.');

// /start command
bot.onText(/\/start/, (msg) => {
    const chatId = msg.chat.id;
    bot.sendMessage(chatId, 'Welcome! Send me an image and I\'ll remove its background for you! 📸✨');
});

// /help command
bot.onText(/\/help/, (msg) => {
    const chatId = msg.chat.id;
    const helpText = `
🤖 Background Removal Bot

Simply send me any image and I'll remove its background automatically!

Commands:
/start - Start the bot
/help - Show this help message

Just send me a photo and I'll process it for you! ✨
    `;
    bot.sendMessage(chatId, helpText);
});

async function downloadImageSecure(fileId, fileName) {
    try {
        const downloadPath = await bot.downloadFile(fileId, './');

        const finalPath = path.join(__dirname, fileName);
        fs.renameSync(downloadPath, finalPath);
        
        return finalPath;
    } catch (error) {
        console.error('Error downloading image:', error);
        throw error;
    }
}

// Remove background from image
async function processImage(inputPath, outputPath) {
    try {
        console.log(`Processing image: ${inputPath}`);
        
        const fileUrl = `file:///${inputPath.replace(/\\/g, '/')}`;
        
        const removeBackgroundWithTimeout = () => {
            return Promise.race([
                removeBackground(fileUrl),
                new Promise((_, reject) => 
                    setTimeout(() => reject(new Error('Background removal timeout')), 60000)
                )
            ]);
        };
        
        const blob = await removeBackgroundWithTimeout();
        
        const arrayBuffer = await blob.arrayBuffer();
        const outputBuffer = Buffer.from(arrayBuffer);
        
        fs.writeFileSync(outputPath, outputBuffer);
        
        console.log(`Background removed successfully: ${outputPath}`);
        return outputPath;
    } catch (error) {
        console.error('Error removing background:', error.message);
        throw error;
    }
}

// Handle photo messages
bot.on('photo', async (msg) => {
    const chatId = msg.chat.id;
    
    if (isProcessing) {
        messageQueue.push(msg);
        return bot.sendMessage(chatId, '⏳ I\'m processing another image. Your request is queued and will be processed shortly!');
    }
    
    isProcessing = true;
    
    try {
        await processPhotoMessage(msg);

        if (messageQueue.length > 0) {
            const nextMsg = messageQueue.shift();
            bot.emit('photo', nextMsg);
        }
    } finally {
        isProcessing = false;
    }
});

async function processPhotoMessage(msg) {
    const chatId = msg.chat.id;
    const messageId = msg.message_id;
    let downloadedPath;
    
    try {
        const processingMsg = await bot.sendMessage(chatId, '🔄 Processing your image... This may take a few moments!');
        
        const photo = msg.photo[msg.photo.length - 1];
        const fileId = photo.file_id;
        const fileSize = photo.file_size;
        
        console.log(`Received image from chat ${chatId}, file ID: ${fileId}, size: ${fileSize} bytes`);
        
        const MAX_FILE_SIZE = 20 * 1024 * 1024;
        if (fileSize && fileSize > MAX_FILE_SIZE) {
            await bot.editMessageText(`❌ File too large! Maximum size is ${Math.round(MAX_FILE_SIZE / (1024 * 1024))}MB. Your file is ${Math.round(fileSize / (1024 * 1024))}MB.`, {
                chat_id: chatId,
                message_id: processingMsg.message_id
            });
            return;
        }
        
        const timestamp = Date.now();
        const randomSuffix = Math.random().toString(36).substring(7);
        const inputPath = path.join(__dirname, `temp_input_${timestamp}_${randomSuffix}.jpg`);
        const outputPath = path.join(__dirname, `temp_output_${timestamp}_${randomSuffix}.png`);
        
        try {
            downloadedPath = await downloadImageSecure(fileId, `temp_input_${timestamp}_${randomSuffix}.jpg`);
            console.log('Image downloaded successfully');

            await bot.editMessageText('🎨 Removing background...', {
                chat_id: chatId,
                message_id: processingMsg.message_id
            });
            
            await processImage(downloadedPath, outputPath);
            
            await bot.editMessageText('📤 Sending processed image...', {
                chat_id: chatId,
                message_id: processingMsg.message_id
            });

            await bot.sendDocument(chatId, outputPath, {
                caption: '✅ Background removed successfully! 🎉',
                reply_to_message_id: messageId
            }, {
                filename: `background_removed_${timestamp}.png`,
                contentType: 'image/png'
            });
            
            await bot.deleteMessage(chatId, processingMsg.message_id);
            
            console.log(`Successfully processed image for chat ${chatId}`);
            
        } catch (error) {
            console.error('Error processing image:', error);
            await bot.editMessageText('❌ Sorry, I couldn\'t process your image. Please try again with a different image.', {
                chat_id: chatId,
                message_id: processingMsg.message_id
            });
        } finally {
            if (fs.existsSync(downloadedPath || inputPath)) {
                fs.unlinkSync(downloadedPath || inputPath);
            }
            if (fs.existsSync(outputPath)) {
                fs.unlinkSync(outputPath);
            }
        }
        
    } catch (error) {
        console.error('Error handling photo message:', error);
        bot.sendMessage(chatId, '❌ An error occurred while processing your image. Please try again.');
    }
}

// Handle document messages
bot.on('document', async (msg) => {
    const chatId = msg.chat.id;
    const document = msg.document;
    
    if (document.mime_type && document.mime_type.startsWith('image/')) {
        const MAX_FILE_SIZE = 20 * 1024 * 1024;
        if (document.file_size && document.file_size > MAX_FILE_SIZE) {
            return bot.sendMessage(chatId, `❌ File too large! Maximum size is ${Math.round(MAX_FILE_SIZE / (1024 * 1024))}MB. Your file is ${Math.round(document.file_size / (1024 * 1024))}MB.`);
        }
        
        const fakePhotoMsg = {
            ...msg,
            photo: [{
                file_id: document.file_id,
                file_unique_id: document.file_unique_id,
                width: 0,
                height: 0,
                file_size: document.file_size
            }]
        };
        
        bot.emit('photo', fakePhotoMsg);
    } else {
        bot.sendMessage(chatId, '📷 Please send an image file (JPG, PNG, etc.) for background removal.');
    }
});

// Handle other messages
bot.on('message', (msg) => {
    const chatId = msg.chat.id;
    
    if (msg.photo || msg.document || msg.text?.startsWith('/')) {
        return;
    }
    
    bot.sendMessage(chatId, '📷 Please send me an image to remove its background!\n\nYou can send photos directly or as documents.');
});

// Handle polling errors
bot.on('polling_error', (error) => {
    console.error('Polling error:', error);
});

// Graceful shutdown
process.on('SIGINT', () => {
    console.log('\n🛑 Shutting down bot...');
    bot.stopPolling();
    process.exit(0);
});

process.on('SIGTERM', () => {
    console.log('\n🛑 Shutting down bot...');
    bot.stopPolling();
    process.exit(0);
});
