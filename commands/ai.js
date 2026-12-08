
const axios = require("axios");

module.exports = {
  name: "ai",
  aliases: ["gpt"],

  async execute({ args, reply }) {
    const question = args.join(" ").trim();

    if (!question) {
      return reply(
        "🤖 YASSER AI\n\nUsage: .ai What is JavaScript?"
      );
    }

    const apiKey = process.env.OPENAI_API_KEY;

    if (!apiKey) {
      return reply(
        "⚠️ AI is not configured yet. The owner must add OPENAI_API_KEY to the hosting environment."
      );
    }

    try {
      await reply("🤖 YASSER AI is thinking...");

      const response = await axios.post(
        "https://api.openai.com/v1/responses",
        {
          model: "gpt-4.1-mini",
          input: question
        },
        {
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json"
          },
          timeout: 60000
        }
      );

      const answer =
        response.data.output
          ?.flatMap(item => item.content || [])
          .filter(item => item.type === "output_text")
          .map(item => item.text)
          .join("\n") || "No response received.";

      return reply(
        `🤖 YASSER AI\n\n${answer}`
      );

    } catch (error) {
      console.error("[AI ERROR]", error.response?.data || error.message);

      return reply(
        "⚠️ AI service is temporarily unavailable. Please try again later."
      );
    }
  }
};
