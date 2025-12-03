import tts from 'google-tts-api';
import axios from 'axios';
import { PDFParse } from 'pdf-parse';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs/promises';

// todo сделать удаление файла после отправки его в телеграме
// todo подключить телеграм
// todo сделать считывание файла из телеграма (пересланного сообщения или отправленного напрямую)
// todo сделать считывание любого назвнаиия и возвращать соответвтенно с тем же названием
// todo захостить и сделать так, чтобы скрипт висел автоматически в фоне и сервер работал бы когда включен пк

async function googleTextToSpeech(text, outputFile) {
  try {
    const urls = await tts.getAllAudioUrls(text, {
      lang: 'ru',
      slow: false,
      host: 'https://translate.google.com',
    });
    console.log('Audio chunks:', urls.length);

    await fs.writeFile(outputFile, '');

    for (const { url } of urls) {
      const response = await axios.get(url, { responseType: 'arraybuffer' });
      await fs.appendFile(outputFile, Buffer.from(response.data));
      console.log(`Chunk appended to: ${outputFile}`);
    }

    console.log(`All audio chunks combined into: ${outputFile}`);
  } catch (error) {
    console.error('Error converting text to speech:', error);
  }
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const inputPdf = path.resolve(__dirname, 'input.pdf');

const parser = new PDFParse({ url: inputPdf });

const resultTextGen = await parser.getText();
const fullText = resultTextGen.text;

const outputFileName = 'output.mp3';

googleTextToSpeech(fullText, outputFileName);
