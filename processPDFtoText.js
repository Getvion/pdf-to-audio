import { PDFParse } from 'pdf-parse';

async function processPDFtoText(url) {
  const data = new PDFParse({ url: url });
  const resultTextGen = await data.getText();
  const fullText = resultTextGen.text;

  // Фильтр строк нумерации страниц
  const isPageNumberLine = (line) => {
    // типичное: -- 1 of 1 --
    if (/--\s*\d+\s+of\s+\d+\s*--/i.test(line)) return true;
    // типичное: Page 3
    if (/^page\s+\d+$/i.test(line)) return true;
    // типичное: Стр. 5
    if (/^(стр\.?|страница)\s*\d+$/i.test(line)) return true;
    // одиночные номера страниц на строке: "1", "12", "5"
    if (/^\d{1,4}$/.test(line)) return true;
    // форма вида 3/5
    if (/^\d+\s*\/\s*\d+$/.test(line)) return true;

    return false;
  };

  let lines = fullText
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .filter((line) => !isPageNumberLine(line));

  const isSentenceEnd = (line) => /[.!?…:»”'")—-]$/.test(line);

  const startsLowercase = (line) => /^[a-zа-яё]/.test(line);

  const looksLikeTitle = (line, prev, next) => {
    if (!line) return false;
    if (line.length > 80) return false;
    if (/[.!?…]$/.test(line)) return false;
    if (!/^[A-ZА-ЯЁ]/.test(line)) return false;

    const shorterThanPrev = prev && line.length < prev.length * 0.7;
    const shorterThanNext = next && line.length < next.length * 0.7;

    return shorterThanPrev && shorterThanNext;
  };

  const merged = [];
  let current = '';

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const next = lines[i + 1];

    if (!current) {
      current = line;
      continue;
    }

    const mergeBecauseContinuation = !isSentenceEnd(current) && next && startsLowercase(next);

    const mergeBecauseDash = /[-—]$/.test(current);

    const mergeBecauseQuote = /[«“"]$/.test(current) && next && startsLowercase(next);

    const mergeBecauseShortLine = current.length < 40 && next && next.length > current.length;

    const shouldMerge =
      mergeBecauseContinuation || mergeBecauseDash || mergeBecauseQuote || mergeBecauseShortLine;

    if (shouldMerge) {
      current += ' ' + line;
      continue;
    }

    current += ' ' + line;
    merged.push(current.trim());
    current = '';
  }

  if (current) merged.push(current);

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
