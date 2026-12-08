
/**
 * ==========================================
 *       YASSER BLACK X MD
 *       POWERED BY YASSER TECH
 * ==========================================
 */

require("dotenv").config();

const fs = require("fs");
const path = require("path");
const pino = require("pino");
const qrcode = require("qrcode-terminal");

const PREFIX = ".";
const BOT_NAME = "YASSER BLACK X MD";
const DEVELOPER = "YASSER TECH SOLUTIONS";
const CHANNEL = "https://whatsapp.com/channel/0029VbD1QcaGk1FkH9XpvD3X";
const OWNER_NUMBER = (process.env.OWNER_NUMBER || "").replace(/\D/g, "");

let botMode = "public";
let reconnecting = false;
const externalCommands = new Map();

const logger = pino({ level: "silent" });

// ==========================================
// LOAD EXTERNAL COMMANDS
// ==========================================

function loadCommands() {
  const commandDir = path.join(__dirname, "commands");

  if (!fs.existsSync(commandDir)) {
    fs.mkdirSync(commandDir, { recursive: true });
  }

  const files = fs.readdirSync(commandDir)
    .filter(file => file.endsWith(".js"));

  for (const file of files) {
    try {
      const command = require(path.join(commandDir, file));

      if (!command.name || typeof command.execute !== "function") {
        console.log("Invalid command:", file);
        continue;
      }

      externalCommands.set(command.name.toLowerCase(), command);

      if (Array.isArray(command.aliases)) {
        command.aliases.forEach(alias => {
          externalCommands.set(alias.toLowerCase(), command);
        });
      }

      console.log("[COMMAND LOADED]", command.name);

    } catch (error) {
      console.error("[COMMAND ERROR]", file, error.message);
    }
  }
}

// ==========================================
// MESSAGE TEXT EXTRACTOR
// ==========================================

function extractText(message) {
  let msg = message.message;

  if (!msg) return "";

  while (
    msg.ephemeralMessage ||
    msg.viewOnceMessage ||
    msg.viewOnceMessageV2
  ) {
    msg =
      msg.ephemeralMessage?.message ||
      msg.viewOnceMessage?.message ||
      msg.viewOnceMessageV2?.message;
  }

  return (
    msg.conversation ||
    msg.extendedTextMessage?.text ||
    msg.imageMessage?.caption ||
    msg.videoMessage?.caption ||
    msg.documentMessage?.caption ||
    msg.buttonsResponseMessage?.selectedButtonId ||
    msg.listResponseMessage?.singleSelectReply?.selectedRowId ||
    msg.templateButtonReplyMessage?.selectedId ||
    ""
  );
}

// ==========================================
// OWNER CHECK
// ==========================================

function isBotOwner(message, senderJid) {
  const senderNumber = senderJid
    .split("@")[0]
    .split(":")[0]
    .replace(/\D/g, "");

  return (
    message.key.fromMe === true ||
    (OWNER_NUMBER !== "" && senderNumber === OWNER_NUMBER)
  );
}

// ==========================================
// MAIN COMMAND HANDLER
// ==========================================

async function handleMessage(sock, message) {
  try {
    const chatId = message.key.remoteJid;

    if (!chatId || chatId === "status@broadcast") return;

    const text = extractText(message).trim();

    if (!text.startsWith(PREFIX)) return;

    const parts = text.slice(PREFIX.length).trim().split(/\s+/);

    const commandName = (parts.shift() || "").toLowerCase();
    const args = parts;

    if (!commandName) return;

    const senderJid =
      message.key.participant || message.key.remoteJid;

    const isOwner = isBotOwner(message, senderJid);

    if (botMode === "private" && !isOwner) return;

    const reply = async (response) => {
      return sock.sendMessage(
        chatId,
        { text: response },
        { quoted: message }
      );
    };

    // ======================================
    // BUILT-IN COMMANDS
    // ======================================

    switch (commandName) {

      case "menu":
      case "help": {
        return reply(
`╭━━━━━━━━━━━━━━━━━━╮
       🖤 ${BOT_NAME}
╰━━━━━━━━━━━━━━━━━━╯

👑 DEVELOPER: ${DEVELOPER}
⚡ PREFIX: ${PREFIX}
🌐 MODE: ${botMode.toUpperCase()}

╭━━━ GENERAL ━━━╮
│ .menu
│ .ping
│ .alive
│ .owner
│ .info
╰━━━━━━━━━━━━━━╯

╭━━━ OWNER ━━━━━╮
│ .mode
│ .public
│ .private
╰━━━━━━━━━━━━━━╯

╭━━━ CHANNEL ━━━╮
│ ${CHANNEL}
╰━━━━━━━━━━━━━━╯

⚡ BUILT WITH JAVASCRIPT
🖤 POWERED BY YASSER TECH`
        );
      }

      case "ping": {
        const start = Date.now();

        await reply("🏓 PONG! YASSER BLACK X MD IS ACTIVE.");

        const latency = Date.now() - start;

        return reply(`⚡ RESPONSE TIME: ${latency} ms`);
      }

      case "alive": {
        return reply(
`🟢 ${BOT_NAME} IS ONLINE!

⚡ Status: ACTIVE
🤖 Engine: Baileys MD
💻 Runtime: Node.js
🔧 Language: JavaScript
🔤 Prefix: .
👑 Developer: ${DEVELOPER}
📢 Channel: ${CHANNEL}`
        );
      }

      case "owner": {
        return reply(
`👑 BOT DEVELOPER

${DEVELOPER}

${OWNER_NUMBER
  ? "WhatsApp: https://wa.me/" + OWNER_NUMBER
  : "Owner contact: Not configured yet."}

📢 Official Channel:
${CHANNEL}`
        );
      }

      case "info": {
        return reply(
`╭━━━━━━━━━━━━━━━━━━╮
       BOT INFORMATION
╰━━━━━━━━━━━━━━━━━━╯

Name: ${BOT_NAME}
Version: 1.0.0
Library: Baileys MD
Language: JavaScript
Runtime: Node.js
Prefix: .
Mode: ${botMode.toUpperCase()}

Developer: ${DEVELOPER}

⚡ BUILT DIFFERENT.`
        );
      }

      case "mode": {
        if (!isOwner) {
          return reply("⛔ OWNER ONLY COMMAND.");
        }

        return reply(
          `⚙️ CURRENT BOT MODE: ${botMode.toUpperCase()}`
        );
      }

      case "public": {
        if (!isOwner) {
          return reply("⛔ OWNER ONLY COMMAND.");
        }

        botMode = "public";

        return reply("🌍 BOT MODE CHANGED TO PUBLIC.");
      }

      case "private": {
        if (!isOwner) {
          return reply("⛔ OWNER ONLY COMMAND.");
        }

        botMode = "private";

        return reply("🔒 BOT MODE CHANGED TO PRIVATE.");
      }

    }

    // ======================================
    // EXTERNAL COMMAND HANDLER
    // ======================================

    const command = externalCommands.get(commandName);

    if (command) {
      if (command.ownerOnly && !isOwner) {
        return reply("⛔ THIS COMMAND IS FOR THE OWNER ONLY.");
      }

      return await command.execute({
        sock,
        message,
        chatId,
        senderJid,
        args,
        text,
        commandName,
        isOwner,
        reply
      });
    }

    return reply(
      `❌ UNKNOWN COMMAND: ${PREFIX}${commandName}\n\nType .menu to see available commands.`
    );

  } catch (error) {
    console.error("[MESSAGE ERROR]", error);

    try {
      await sock.sendMessage(
        message.key.remoteJid,
        { text: "⚠️ An error occurred while processing your command." }
      );
    } catch (sendError) {
      console.error("[REPLY ERROR]", sendError.message);
    }
  }
}

// ==========================================
// WHATSAPP CONNECTION
// ==========================================

async function startBot() {
  if (reconnecting) return;

  reconnecting = true;

  try {
    console.log("\n==================================");
    console.log("     YASSER BLACK X MD");
    console.log("==================================");
    console.log("[SYSTEM] Starting WhatsApp...");

    const {
      default: makeWASocket,
      useMultiFileAuthState,
      DisconnectReason
    } = await import("@whiskeysockets/baileys");

    const { state, saveCreds } =
      await useMultiFileAuthState("./auth_info_baileys");

    const sock = makeWASocket({
      auth: state,
      logger,
      printQRInTerminal: false,
      markOnlineOnConnect: false,
      syncFullHistory: false,
      generateHighQualityLinkPreview: false
    });

    sock.ev.on("creds.update", saveCreds);

    sock.ev.on("connection.update", (update) => {
      const { connection, lastDisconnect, qr } = update;

      if (qr) {
        console.log("\n[QR CODE] Scan using WhatsApp Linked Devices:\n");
        qrcode.generate(qr, { small: true });
      }

      if (connection === "connecting") {
        console.log("[SYSTEM] Connecting...");
      }

      if (connection === "open") {
        console.log("\n==================================");
        console.log("  🟢 WHATSAPP CONNECTED!");
        console.log("  " + BOT_NAME);
        console.log("==================================\n");

        reconnecting = false;
        loadCommands();
      }

      if (connection === "close") {
        reconnecting = false;

        const statusCode =
          lastDisconnect?.error?.output?.statusCode;

        const shouldReconnect =
          statusCode !== DisconnectReason.loggedOut;

        console.log("[CONNECTION CLOSED]", statusCode);

        if (shouldReconnect) {
          console.log("[SYSTEM] Reconnecting in 5 seconds...");

          reconnecting = true;

          setTimeout(() => {
            reconnecting = false;
            startBot();
          }, 5000);

        } else {
          console.log(
            "[SYSTEM] Logged out. A fresh QR login is required."
          );
        }
      }
    });

    sock.ev.on("messages.upsert", async ({ messages, type }) => {
      if (type !== "notify" && type !== "append") return;

      for (const message of messages) {
        await handleMessage(sock, message);
      }
    });

    console.log("[SYSTEM] Bot engine initialized.");

  } catch (error) {
    reconnecting = false;

    console.error("[STARTUP ERROR]", error);

    console.log("[SYSTEM] Retrying in 10 seconds...");

    setTimeout(startBot, 10000);
  }
}

// ==========================================
// PROCESS HANDLERS
// ==========================================

process.on("unhandledRejection", (error) => {
  console.error("[UNHANDLED REJECTION]", error);
});

process.on("uncaughtException", (error) => {
  console.error("[UNCAUGHT EXCEPTION]", error);
});

process.on("SIGINT", () => {
  console.log("\n[SYSTEM] Shutting down YASSER BLACK X MD.");
  process.exit(0);
});

// ==========================================
// START APPLICATION
// ==========================================

console.clear();

console.log(`
██╗   ██╗ █████╗ ███████╗███████╗██████╗
╚██╗ ██╔╝██╔══██╗██╔════╝██╔════╝██╔══██╗
 ╚████╔╝ ███████║███████╗███████╗██████╔╝
  ╚██╔╝  ██╔══██║╚════██║╚════██║██╔══██╗
   ██║   ██║  ██║███████║███████║██║  ██║
   ╚═╝   ╚═╝  ╚═╝╚══════╝╚══════╝╚═╝  ╚═╝

       BLACK X MD
    POWERED BY YASSER TECH
`);

startBot();
