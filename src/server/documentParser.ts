import JSZip from 'jszip';
import { generateSingleResponse } from './aiProvider.ts';
import { validateAttachment } from '../lib/zyqoraLogic.ts';

function decodeXmlEntities(xml: string): string {
  return xml
    .replace(/<w:p[^>]*>/g, '\n')
    .replace(/<w:tab\/>/g, '\t')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export async function extractDocumentContent(params: {
  fileName: string;
  mimeType: string;
  buffer: Buffer;
}): Promise<{ extractedText: string; summary: string }> {
  const check = validateAttachment(params.fileName, params.mimeType, params.buffer.length);
  if (!check.valid) {
    throw new Error(check.error || 'Invalid file attachment.');
  }

  let extractedText = '';

  if (['.txt', '.csv', '.md', '.json'].includes(check.extension)) {
    extractedText = params.buffer.toString('utf8').slice(0, 75000);
  } else if (check.extension === '.docx') {
    const zip = await JSZip.loadAsync(params.buffer);
    const docFile = zip.file('word/document.xml');
    if (!docFile) {
      throw new Error('Could not locate word/document.xml inside DOCX archive.');
    }
    const xml = await docFile.async('string');
    extractedText = decodeXmlEntities(xml).slice(0, 75000);
  } else if (check.extension === '.pdf' || ['.png', '.jpg', '.jpeg', '.webp'].includes(check.extension)) {
    const effectiveMime =
      check.extension === '.pdf'
        ? 'application/pdf'
        : check.extension === '.png'
          ? 'image/png'
          : check.extension === '.webp'
            ? 'image/webp'
            : 'image/jpeg';

    const result = await generateSingleResponse({
      modelId: 'gemini-4-hydrogen',
      systemInstruction:
        'Extract all readable text, tables, and visual structure verbatim from this document or image. Return clean Markdown.',
      prompt: `Extract the full text and key data from "${params.fileName}".`,
      inlineAttachment: {
        mimeType: effectiveMime,
        dataBase64: params.buffer.toString('base64'),
      },
    });
    extractedText = result.text.slice(0, 75000);
  }

  if (!extractedText.trim()) {
    throw new Error('No readable text could be extracted from the uploaded file.');
  }

  const summaryRes = await generateSingleResponse({
    modelId: 'gemini-4-hydrogen',
    systemInstruction:
      'Summarize the document concisely in 4-6 bullet points covering main purpose, key facts/metrics, and takeaways.',
    prompt: `File: ${params.fileName}\n\nContent:\n${extractedText.slice(0, 18000)}`,
  });

  return {
    extractedText,
    summary: summaryRes.text.slice(0, 7500),
  };
}
