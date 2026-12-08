
module.exports = {
  name: "group",
  aliases: ["groupinfo", "admins", "groupmembers"],

  async execute({ sock, message, chatId, reply, commandName }) {
    if (!chatId.endsWith("@g.us")) {
      return reply("❌ This command works in groups only.");
    }

    const metadata = await sock.groupMetadata(chatId);
    const participants = metadata.participants || [];

    const admins = participants.filter(
      member => member.admin === "admin" ||
                member.admin === "superadmin"
    );

    if (commandName === "admins") {
      const mentions = admins.map(member => member.id);

      return sock.sendMessage(chatId, {
        text:
          `👑 GROUP ADMINS\n\n` +
          mentions.map((id, i) => `${i + 1}. @${id.split("@")[0]}`).join("\n"),
        mentions
      }, { quoted: message });
    }

    if (commandName === "groupmembers") {
      return reply(
        `👥 GROUP MEMBERS\n\nTotal members: ${participants.length}`
      );
    }

    return reply(
`╭━━━━━━━━━━━━━━━━━━╮
       🖤 GROUP INFO
╰━━━━━━━━━━━━━━━━━━╯

📌 Name: ${metadata.subject}
🆔 Group ID: ${chatId}
👥 Members: ${participants.length}
👑 Admins: ${admins.length}

⚡ POWERED BY YASSER TECH`
    );
  }
};
