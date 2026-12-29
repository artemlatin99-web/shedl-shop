
const express = require("express");
const TelegramBot = require("node-telegram-bot-api");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json());

const TOKEN = process.env.BOT_TOKEN;
const MANAGER_USERNAME = "shedl777";

if (!TOKEN) {
  throw new Error("Не задан BOT_TOKEN");
}

const bot = new TelegramBot(TOKEN, { polling: true });

let managerChatId = null;

bot.onText(/\/start/, (msg) => {
  const username = (msg.from.username || "").toLowerCase();

  if (username === MANAGER_USERNAME.toLowerCase()) {
    managerChatId = msg.chat.id;
    bot.sendMessage(managerChatId, "SHEDL SHOP подключён! Заказы будут приходить сюда.");
  } else {
    bot.sendMessage(msg.chat.id, "Добро пожаловать в SHEDL SHOP!");
  }
});

app.get("/", (req, res) => {
  res.send("SHEDL SHOP server is running");
});

app.post("/api/order", async (req, res) => {
  try {
    if (!managerChatId) {
      return res.status(503).json({
        error: "Менеджер ещё не запустил бота"
      });
    }

    const order = req.body;

    if (!order || !Array.isArray(order.items) || order.items.length === 0) {
      return res.status(400).json({ error: "Пустой заказ" });
    }

    const items = order.items.map(item =>
      `${item.name} — ${item.price} грн`
    ).join("\n");

    const message =
      "🛍 НОВЫЙ ЗАКАЗ SHEDL SHOP\n\n" +
      items +
      "\n\n💰 Итого: " + order.total + " грн" +
      "\n\n📦 Новый заказ";

    await bot.sendMessage(managerChatId, message);

    res.json({ success: true });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Не удалось отправить заказ" });
  }
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log("SHEDL SHOP server started on port " + PORT);
});
