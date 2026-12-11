import { GoogleGenAI, ThinkingLevel, type Content } from '@google/genai';
import { resolveActiveModel } from '../lib/zyqoraLogic.ts';

export interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

export interface StreamOptions {
  modelId?: string;
  systemInstruction?: string;
  history?: ChatTurn[];
  message: string;
  inlineAttachment?: {
    mimeType: string;
    dataBase64: string;
  };
  fastMode?: boolean;
  onChunk: (text: string) => void;
  signal?: AbortSignal;
}

function getGenAIClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY is not configured in server environment secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export function isProviderConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY;
  return Boolean(key && key !== 'MY_GEMINI_API_KEY');
}

export async function streamGeminiResponse(opts: StreamOptions): Promise<{
  fullText: string;
  modelUsed: string;
}> {
  const ai = getGenAIClient();
  const modelDef = resolveActiveModel(opts.modelId);
  const modelUsed = modelDef.id;

  const contents: Content[] = [];
  if (opts.history && opts.history.length > 0) {
    for (const turn of opts.history.slice(-16)) {
      if (!turn.content.trim()) continue;
      contents.push({
        role: turn.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: turn.content }],
      });
    }
  }

  const userParts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];
  if (opts.inlineAttachment) {
    userParts.push({
      inlineData: {
        mimeType: opts.inlineAttachment.mimeType,
        data: opts.inlineAttachment.dataBase64,
      },
    });
  }
  userParts.push({ text: opts.message });

  contents.push({
    role: 'user',
    parts: userParts,
  });

  const config: Record<string, unknown> = {
    systemInstruction:
      opts.systemInstruction ||
      'You are ZYQORA AI, a world-class, clear, structured, and helpful artificial intelligence platform. Respond accurately in clean Markdown.',
  };

  if (modelUsed === 'gemini-4-hydrogen') {
    config.thinkingConfig = {
      thinkingLevel: opts.fastMode ? ThinkingLevel.LOW : ThinkingLevel.MEDIUM,
    };
  }

  const timeoutMs = 45000;
  const timeoutPromise = new Promise<never>((_, reject) => {
    const id = setTimeout(() => reject(new Error('AI provider request timed out.')), timeoutMs);
    opts.signal?.addEventListener('abort', () => clearTimeout(id), { once: true });
  });

  const streamPromise = ai.models.generateContentStream({
    model: modelUsed,
    contents,
    config,
  });

  const responseStream = await Promise.race([streamPromise, timeoutPromise]);
  let fullText = '';

  for await (const chunk of responseStream) {
    if (opts.signal?.aborted) {
      break;
    }
    const piece = chunk.text;
    if (piece) {
      fullText += piece;
      opts.onChunk(piece);
    }
  }

  return { fullText, modelUsed };
}

export async function generateSingleResponse(params: {
  modelId?: string;
  systemInstruction: string;
  prompt: string;
  inlineAttachment?: { mimeType: string; dataBase64: string };
}): Promise<{ text: string; modelUsed: string }> {
  const ai = getGenAIClient();
  const modelDef = resolveActiveModel(params.modelId);
  const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];
  if (params.inlineAttachment) {
    parts.push({
      inlineData: {
        mimeType: params.inlineAttachment.mimeType,
        data: params.inlineAttachment.dataBase64,
      },
    });
  }
  parts.push({ text: params.prompt });

  const response = await ai.models.generateContent({
    model: modelDef.id,
    contents: { parts },
    config: {
      systemInstruction: params.systemInstruction,
    },
  });

  return {
    text: response.text || '',
    modelUsed: modelDef.id,
  };
}
