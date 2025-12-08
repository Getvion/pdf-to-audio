import { Telegraf } from 'telegraf';
import { message } from 'telegraf/filters';
import process from 'process';
import axios from 'axios';
import fs from 'fs';
import path from 'path';

import * as dotenv from 'dotenv';
import { fileURLToPath } from 'url';

dotenv.config();

const bot = new Telegraf('8217626042:AAEKcH6Ih195PnJlW3SLr_BkMvn3cD30Ca8');

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

bot.on('message', async (ctx) => {
  try {
    const update = ctx.update;
    const msg = update.message || update.channel_post || ctx.message;

    if (!msg) return;

    // Логируем «кто переслал»
    // console.log('forward_from:', msg.forward_from);
    // console.log('forward_from_chat:', msg.forward_from_chat);
    // console.log('forward_sender_name:', msg.forward_sender_name);

    // Проверяем — это пересланное?
    const isForward = msg.forward_from || msg.forward_from_chat || msg.forward_sender_name;

    if (!isForward) {
      await ctx.reply('Это не пересланное сообщение.');
      return;
    }

    // ⚡️ Выводим общую информацию о пересылке
    let forwardInfo = '';

    if (msg.forward_from) {
      forwardInfo += `Переслано от пользователя: ${msg.forward_from.first_name} (@${msg.forward_from.username})\n`;
    }
    if (msg.forward_from_chat) {
      forwardInfo += `Переслано из чата/канала: ${msg.forward_from_chat.title}\n`;
    }
    if (msg.forward_sender_name) {
      forwardInfo += `Анонимный пересылатель: ${msg.forward_sender_name}\n`;
    }

    // ⚡️ Определяем — есть ли файл внутри сообщения
    const file =
      msg.document ||
      (msg.photo && msg.photo[msg.photo.length - 1]) ||
      msg.audio ||
      msg.video ||
      msg.voice;

    if (!file) {
      await ctx.reply(forwardInfo + '\nФайла в пересланном сообщении нет.');
      return;
    }

    // file_id всегда хранится в «корне» сообщения, а не внутри forward_*
    const fileId = file.file_id;
    const fileName = file.file_name || `media_${Date.now()}`;

    // Получаем прямую ссылку на файл
    const link = await ctx.telegram.getFileLink(fileId);

    // Скачиваем контент
    const dest = path.join(__dirname, fileName);
    const response = await axios({
      url: link.href,
      method: 'GET',
      responseType: 'stream',
    });

    const writer = fs.createWriteStream(dest);
    response.data.pipe(writer);

    writer.on('finish', async () => {
      await ctx.reply(
        forwardInfo +
          `Файл найден и скачан!\n\nНазвание: ${fileName}\nID: ${fileId}\nТип: ${
            msg.document ? 'document' : 'media'
          }\n\nФайл сохранён на сервер.`
      );
    });

    writer.on('error', async () => {
      await ctx.reply('Ошибка при скачивании файла.');
    });
  } catch (err) {
    console.error('Ошибка в обработчике message:', err);
  }
});

bot
  .launch()
  .then(() => console.log('Bot started'))
  .catch((err) => console.error('Launch error:', err));

// Enable graceful stop
process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));
