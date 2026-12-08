
const { downloadContentFromMessage } = require("@whiskeysockets/baileys");
const { execFile } = require("child_process");
const fs = require("fs");
const path = require("path");
const os = require("os");
const crypto = require("crypto");
const { promisify } = require("util");

const execFileAsync = promisify(execFile);

module.exports = {
  name: "sticker",
  aliases: ["s"],

  async execute({ sock, message, chatId, reply }) {
    const quoted = message.message?.extendedTextMessage?.contextInfo?.quotedMessage;

    const source = quoted || message.message;

    if (!source) {
      return reply("📸 Reply to an image or short video with .sticker");
    }

    let mediaType = null;
    let mediaMessage = null;

    if (source.imageMessage) {
      mediaType = "image";
      mediaMessage = source.imageMessage;
    } else if (source.videoMessage) {
      mediaType = "video";
      mediaMessage = source.videoMessage;
    } else {
      return reply("❌ Please reply to an image or short video.");
    }

    if (mediaType === "video" && mediaMessage.seconds > 10) {
      return reply("❌ Video must be 10 seconds or shorter.");
    }

    const tempDir = fs.mkdtempSync(
      path.join(os.tmpdir(), "yasser-sticker-")
    );

    const input = path.join(tempDir, "input");
    const output = path.join(tempDir, "sticker.webp");

    try {
      const stream = await downloadContentFromMessage(
        mediaMessage,
        mediaType
      );

      const chunks = [];

      for await (const chunk of stream) {
        chunks.push(chunk);
      }

      fs.writeFileSync(input, Buffer.concat(chunks));

      await execFileAsync("ffmpeg", [
        "-y",
        "-i", input,
        "-t", "10",
        "-vf", "scale=512:512:force_original_aspect_ratio=decrease,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=0x00000000",
        "-vcodec", "libwebp",
        "-lossless", "0",
        "-q:v", "75",
        "-loop", "0",
        output
      ]);

      const sticker = fs.readFileSync(output);

      await sock.sendMessage(chatId, {
        sticker
      }, { quoted: message });

    } catch (error) {
      console.error("[STICKER ERROR]", error);
      await reply("⚠️ Sticker creation failed. Make sure FFmpeg is installed.");
    } finally {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  }
};
