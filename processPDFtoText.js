import { PDFParse } from 'pdf-parse';

// Детектор списков
const isListItem = (line) => {
  // Примеры: "1.", "2)", "3 —", "4 -", "5 –"
  if (/^\d{1,3}\s*[\.\)\-–—]\s+/.test(line)) return true;

  // Пример: "1.Что-то" (без пробела)
  if (/^\d{1,3}\./.test(line)) return true;

  // Пример: "• пункт" или "– пункт"
  if (/^[•\-–—]\s+/.test(line)) return true;

  return false;
};

// Детектор нумерации страниц
const isPageNumberLine = (line) => {
  if (isListItem(line)) return false; // важно!

  if (/--\s*\d+\s+of\s+\d+\s*--/i.test(line)) return true;
  if (/^page\s+\d+$/i.test(line)) return true;
  if (/^(стр\.?|страница)\s*\d+$/i.test(line)) return true;
  if (/^\d{1,4}$/.test(line)) return true;
  if (/^\d+\s*\/\s*\d+$/.test(line)) return true;

  return false;
};

// Детектор окончания мыслей
const isSentenceEnd = (line) => /[.!?…:»”'")—-]$/.test(line);

const startsLowercase = (line) => /^[a-zа-яё]/.test(line);

// Детектор заголовков
const looksLikeTitle = (line, prev, next) => {
  if (!line) return false;
  if (line.length > 80) return false;
  if (/[.!?…]$/.test(line)) return false;
  if (!/^[A-ZА-ЯЁ]/.test(line)) return false;

  const shorterThanPrev = prev && line.length < prev.length * 0.7;
  const shorterThanNext = next && line.length < next.length * 0.7;

  return shorterThanPrev && shorterThanNext;
};

async function processPDFtoText(url) {
  const data = new PDFParse({ url });
  const resultTextGen = await data.getText();
  const fullText = resultTextGen.text;

  let lines = fullText
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .filter((l) => !isPageNumberLine(l)); // удаляем номера страниц

  // Склейка строк
  const merged = [];
  let current = '';

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const next = lines[i + 1];

    if (!current) {
      current = line;
      continue;
    }

    // НЕЛЬЗЯ клеить перед «
    const nextStartsWithAngleQuote = next && /^«/.test(next);
    const lineStartsWithAngleQuote = /^«/.test(line);

    // Разрешение/запрет переносов
    const mergeBecauseContinuation = !isSentenceEnd(current) && next && startsLowercase(next);

    const mergeBecauseDash = /[-—]$/.test(current);

    const mergeBecauseQuote = /[«“"]$/.test(current) && next && startsLowercase(next);

    const mergeBecauseShortLine = current.length < 40 && next && next.length > current.length;

    const mergeAllowed =
      !nextStartsWithAngleQuote && // если следующая строка начинается с « — не клеить
      !lineStartsWithAngleQuote; // если текущая начинается с « — тоже не клеить

    const shouldMerge =
      mergeAllowed &&
      (mergeBecauseContinuation || mergeBecauseDash || mergeBecauseQuote || mergeBecauseShortLine);

    if (shouldMerge) {
      current += ' ' + line;
      continue;
    }

    current += ' ' + line;
    merged.push(current.trim());
    current = '';
  }

  if (current) merged.push(current);

  // Финальные абзацы + заголовки
  const finalParagraphs = [];

  for (let i = 0; i < merged.length; i++) {
    const para = merged[i];
    const prev = merged[i - 1];
    const next = merged[i + 1];

    if (looksLikeTitle(para, prev, next)) {
      finalParagraphs.push('# ' + para);
    } else {
      finalParagraphs.push(para);
    }
  }

  console.log('Текст отформатирован');
  return finalParagraphs.join('\n\n');
}

export { processPDFtoText };
