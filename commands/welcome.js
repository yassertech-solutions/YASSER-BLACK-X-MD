
module.exports = {
  name: "welcome",
  aliases: ["goodbye"],

  async execute({ sock, message, chatId, reply, commandName }) {
    if (!chatId.endsWith("@g.us")) {
      return reply("❌ This command works in groups only.");
    }

    const metadata = await sock.groupMetadata(chatId);
    const participants = metadata.participants || [];

    if (commandName === "goodbye") {
      return reply(
        "👋 GOODBYE SYSTEM\n\nThe goodbye feature will be configured by the group administrator."
      );
    }

    return reply(
`╭━━━━━━━━━━━━━━━━━━╮
       👋 WELCOME SYSTEM
╰━━━━━━━━━━━━━━━━━━╯

👥 Group: ${metadata.subject}
🟢 Members: ${participants.length}

WELCOME FEATURE
Use this command to check the group welcome settings.

⚡ POWERED BY YASSER TECH`
    );
  }
};
