import { EdgeTTS } from 'edge-tts-universal';
import { promises as fs } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { processPDFtoText } from './processPDFtoText.js';

// todo подключить телеграм
// todo сделать считывание файла из телеграма (пересланного сообщения или отправленного напрямую)
// todo сделать считывание любого назвнаиия и возвращать соответвтенно с тем же названием
// todo захостить и сделать так, чтобы скрипт висел автоматически в фоне и сервер работал бы когда включен пк

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const inputPdf = path.resolve(__dirname, 'input.pdf');

const VOICE = 'ru-RU-DmitryNeural';
const OUTPUT_FILE = path.join(__dirname, 'simple-test.mp3');

async function main() {
  const formattedText = await processPDFtoText(inputPdf);

  // Create TTS instance with prosody options
  const tts = new EdgeTTS(formattedText.slice(0, 1000), VOICE, {
    rate: '+0%',
    volume: '+0%',
    pitch: '+0Hz',
  });

  try {
    // Synthesize speech (one-shot)
    const result = await tts.synthesize();
    console.log(result);

    // Save audio file
    const audioBuffer = Buffer.from(await result.audio.arrayBuffer());
    await fs.writeFile(OUTPUT_FILE, audioBuffer);

    console.log(`Audio saved to ${OUTPUT_FILE}`);
    console.log(`Generated ${result.subtitle.length} word boundaries`);
  } catch (error) {
    console.error('Synthesis failed:', error);
  }
}

main().catch(console.error);

// import { VoicesManager } from 'edge-tts-universal';

// async function mainGetVoice() {
//   const voicesManager = await VoicesManager.create();

//   const voices = voicesManager.find({ Language: 'ru' });
//   console.log(voices.map((v) => v));
// }

// mainGetVoice().catch(console.error);
