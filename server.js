const express = require("express");
const TelegramBot = require("node-telegram-bot-api");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

const TOKEN = process.env.BOT_TOKEN;
const MANAGER_USERNAME = "shedl777";

if (!TOKEN) throw new Error("Не задан BOT_TOKEN");

const bot = new TelegramBot(TOKEN, { polling: true });
let managerChatId = null;

bot.onText(/\/start/, (msg) => {
  const username = (msg.from.username || "").toLowerCase();

  if (username === MANAGER_USERNAME.toLowerCase()) {
    managerChatId = msg.chat.id;
    bot.sendMessage(
      managerChatId,
      "SHEDL SHOP подключён! Заказы будут приходить сюда."
    );
  } else {
    bot.sendMessage(msg.chat.id, "Добро пожаловать в SHEDL SHOP!");
  }
});

// Обработка нажатий на кнопки статуса
bot.on("callback_query", async (query) => {
  try {
    const data = query.data || "";
    const parts = data.split("|");

    if (parts[0] !== "status" || parts.length !== 3) {
      return bot.answerCallbackQuery(query.id);
    }

    const statuses = {
      processing: "🟡 Статус: В обработке",
      sent: "📦 Статус: Отправлен",
      cancelled: "❌ Статус: Отменён"
    };

    const status = statuses[parts[2]];

    if (!status || query.message.chat.id !== managerChatId) {
      return bot.answerCallbackQuery(query.id, {
        text: "Действие недоступно"
      });
    }

    const oldText = query.message.text || "";
    const newText = oldText.replace(/\n\n📌 Статус: .*/, "");

    await bot.editMessageText(
      newText + "\n\n📌 " + status,
      {
        chat_id: query.message.chat.id,
        message_id: query.message.message_id
      }
    );

    await bot.answerCallbackQuery(query.id, {
      text: "Статус заказа обновлён"
    });
  } catch (error) {
    console.error("Ошибка кнопки:", error.message);
    bot.answerCallbackQuery(query.id, {
      text: "Не удалось обновить статус"
    }).catch(() => {});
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

    const o = req.body;

    if (
      !o ||
      !Array.isArray(o.items) ||
      !o.items.length ||
      !o.customerName ||
      !o.phone ||
      !o.city ||
      !o.delivery ||
      !o.branch ||
      !o.payment
    ) {
      return res.status(400).json({
        error: "Заполните все обязательные поля"
      });
    }

    const items = o.items.map((item, i) =>
      `${i + 1}. ${item.name} (${item.size}) — ${item.price} грн`
    ).join("\n");

    const message =
      "🛍 НОВЫЙ ЗАКАЗ SHEDL SHOP\n\n" +
      "👤 Имя: " + o.customerName + "\n" +
      "📞 Телефон: " + o.phone + "\n" +
      "🏙 Город: " + o.city + "\n" +
      "📦 Доставка: " + o.delivery + "\n" +
      "🏤 Отделение/индекс: " + o.branch + "\n" +
      "💳 Оплата: " + o.payment + "\n\n" +
      "🛒 ТОВАРЫ:\n" + items + "\n\n" +
      "💰 Итого: " + o.total + " грн\n" +
      "💬 Комментарий: " + (o.comment || "Нет") +
      "\n\n📌 Статус: Новый";

    await bot.sendMessage(managerChatId, message, {
      reply_markup: {
        inline_keyboard: [
          [
            {
              text: "🟡 В обработке",
              callback_data: "status|" + Date.now() + "|processing"
            }
          ],
          [
            {
              text: "📦 Отправлен",
              callback_data: "status|" + Date.now() + "|sent"
            },
            {
              text: "❌ Отменить",
              callback_data: "status|" + Date.now() + "|cancelled"
            }
          ]
        ]
      }
    });

    res.json({ success: true });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      error: "Не удалось отправить заказ"
    });
  }
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log("SHEDL SHOP server started on port " + PORT);
});
