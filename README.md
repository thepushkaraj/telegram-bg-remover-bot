# Telegram Background Removal Bot 🤖✨

A powerful Telegram bot that automatically removes backgrounds from images using the `@imgly/background-removal-node` library. Simply send an image and get it back with the background removed!

## Features

- 🎨 **Automated background removal** - Uses the `@imgly/background-removal-node` library
- 📱 **Easy to use** - Just send an image to the bot
- 📄 **Multiple formats** - Supports photos and document uploads
- 🔒 **Secure** - Temporary files are automatically cleaned up
- ⏳ **Queue system** - Handles multiple requests efficiently
- 📏 **File size limits** - Prevents server overload (20MB max)

## Prerequisites

Before setting up the bot, make sure you have:

- **Node.js** (v16 or higher) - [Download here](https://nodejs.org/)
- **npm** (comes with Node.js)
- A **Telegram Bot Token** (see setup instructions below)

## Setup Instructions

### 1. Clone the Repository

```bash
git clone https://github.com/thepushkaraj/telegram-bg-remover-bot.git
cd telegram-bg-remover-bot
```

### 2. Install Dependencies

```bash
npm install
```

This will install the required packages:
- `@imgly/background-removal-node` - Background removal library
- `node-telegram-bot-api` - Telegram Bot API wrapper
- `dotenv` - Environment variable management

### 3. Create a Telegram Bot

1. **Start a chat with BotFather** on Telegram: [@BotFather](https://t.me/BotFather)

2. **Create a new bot**:
   ```
   /newbot
   ```

3. **Choose a name** for your bot (e.g., "My Background Remover")

4. **Choose a username** for your bot (must end with "bot", e.g., "my_bg_remover_bot")

5. **Copy the bot token** - BotFather will provide you with a token

### 4. Configure Environment Variables

1. **Create a `.env` file** in the project root:

2. **Add your bot token** to the `.env` file:
   ```env
   TELEGRAM_BOT_TOKEN=your_bot_token_here
   ```

   Replace `your_bot_token_here` with the actual token from BotFather.

### 5. Run the Bot

```bash
npm start
```

Or alternatively:
```bash
node index.js
```

You should see:
```
Bot commands set successfully!
Telegram bot started! Send me an image to remove its background.
```

## Usage

### Bot Commands

- `/start` - Start the bot and get a welcome message
- `/help` - Show help information and instructions

### Sending Images

1. **Find your bot** on Telegram using the username you created
2. **Start a conversation** with `/start`
3. **Send any image** (as photo or document)
4. **Wait for processing** - The bot will show progress updates
5. **Receive the result** - Get your image with background removed!

### Supported Formats

- **Photos**: Direct photo uploads
- **Documents**: Image files sent as documents (JPG, PNG, GIF, etc.)
- **File size limit**: Maximum 20MB per image

## Configuration

### File Size Limits

You can modify the maximum file size in `index.js`:

```javascript
const MAX_FILE_SIZE = 20 * 1024 * 1024; // 20MB in bytes
```

### Timeout Settings

Background removal timeout can be adjusted:

```javascript
new Promise((_, reject) => 
    setTimeout(() => reject(new Error('Background removal timeout')), 60000) // 60 seconds
)
```

### Polling Configuration

Bot polling settings can be modified:

```javascript
const bot = new TelegramBot(token, { 
    polling: {
        timeout: 30,    // Request timeout in seconds
        interval: 500   // Polling interval in milliseconds
    }
});
```

## Troubleshooting

### Common Issues

**Bot doesn't respond:**
- Check if the bot token is correct in `.env`
- Ensure the bot is running (`npm start`)
- Verify internet connection

**"Background removal timeout" errors:**
- Large images may take longer to process
- Increase timeout value in the code
- Try with smaller images

**File size errors:**
- Images must be under 20MB
- Compress large images before sending

**Dependencies issues:**
- Run `npm install` to ensure all packages are installed
- Check Node.js version (requires v16+)

### Logs

The bot provides detailed console logs for debugging:
```
Received image from chat 12345, file ID: ABC123, size: 2048000 bytes
Processing image: ./temp_input_1234567890_abc123.jpg
Background removed successfully: ./temp_output_1234567890_abc123.png
Successfully processed image for chat 12345
```
### Project Structure

```
telegram-bg-remover-bot/
├── index.js           # Main bot logic
├── package.json       # Dependencies and scripts
├── .env              # Environment variables (create this)
├── .gitignore        # Git ignore file
└── README.md         # This file
```

## Disclaimer
This project is not affiliated with or endorsed by Telegram. It’s an open-source bot built using the Telegram Bot API

## License

This project is licensed under the MIT License.

---

**Happy background removing! 🎉📸**
