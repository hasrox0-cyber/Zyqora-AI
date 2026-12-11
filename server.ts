import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import multer from 'multer';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { requireAuth, requireAdmin, type AuthRequest } from './src/server/authMiddleware.ts';
import {
  generateSingleResponse,
  isProviderConfigured,
  streamGeminiResponse,
} from './src/server/aiProvider.ts';
import { extractDocumentContent } from './src/server/documentParser.ts';
import {
  SYSTEM_MODELS,
  buildToolSystemPrompt,
  chunkDocumentText,
  estimateTokens,
  type ToolKey,
} from './src/lib/zyqoraLogic.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '2mb' }));

// Simple sliding-window rate limiter per UID or IP
const rateMap = new Map<string, { count: number; windowStart: number }>();
const WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_MIN = 40;

function checkRateLimit(key: string): boolean {
  const now = Date.now();
  const entry = rateMap.get(key);
  if (!entry || now - entry.windowStart > WINDOW_MS) {
    rateMap.set(key, { count: 1, windowStart: now });
    return true;
  }
  if (entry.count >= MAX_REQUESTS_PER_MIN) {
    return false;
  }
  entry.count += 1;
  return true;
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
});

// Public status & catalog routes
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    ok: true,
    providerConfigured: isProviderConfigured(),
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/models', (_req: Request, res: Response) => {
  res.json({ models: SYSTEM_MODELS });
});

function resolveSiteOrigin(req: Request): string {
  const configured = process.env.APP_URL?.trim();
  if (configured && /^https?:\/\//i.test(configured)) {
    return configured.replace(/\/+$/, '');
  }
  const forwardedProto = req.headers['x-forwarded-proto'];
  const proto =
    typeof forwardedProto === 'string' && /^(https?|http)$/i.test(forwardedProto.split(',')[0].trim())
      ? forwardedProto.split(',')[0].trim()
      : req.protocol;
  const rawHost = req.get('host') || `localhost:${PORT}`;
  const safeHost = /^[a-zA-Z0-9.-]+(:\d+)?$/.test(rawHost) ? rawHost : `localhost:${PORT}`;
  return `${proto}://${safeHost}`;
}

app.get('/robots.txt', (req: Request, res: Response) => {
  const origin = resolveSiteOrigin(req);
  res.type('text/plain').send(
    [
      'User-agent: *',
      'Allow: /',
      'Disallow: /api/',
      'Disallow: /dashboard',
      'Disallow: /chat',
      'Disallow: /files',
      'Disallow: /profile',
      'Disallow: /settings',
      'Disallow: /subscription',
      'Disallow: /billing',
      'Disallow: /admin',
      `Sitemap: ${origin}/sitemap.xml`,
    ].join('\n')
  );
});

app.get('/sitemap.xml', (req: Request, res: Response) => {
  const origin = resolveSiteOrigin(req);
  const publicRoutes = [
    { path: '/', priority: '1.0', changefreq: 'weekly' },
    { path: '/pricing', priority: '0.8', changefreq: 'weekly' },
    { path: '/about', priority: '0.7', changefreq: 'monthly' },
    { path: '/contact', priority: '0.6', changefreq: 'monthly' },
    { path: '/support', priority: '0.6', changefreq: 'monthly' },
    { path: '/privacy', priority: '0.4', changefreq: 'yearly' },
    { path: '/terms', priority: '0.4', changefreq: 'yearly' },
  ];

  const urls = publicRoutes
    .map(
      (r) =>
        `  <url>\n    <loc>${origin}${r.path}</loc>\n    <changefreq>${r.changefreq}</changefreq>\n    <priority>${r.priority}</priority>\n  </url>`
    )
    .join('\n');

  res
    .type('application/xml')
    .send(
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>`
    );
});

// SSE helper
function initSSE(res: Response) {
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();
}

// Streaming AI Chat
app.post('/api/ai/chat/stream', requireAuth, async (req: AuthRequest, res: Response) => {
  const uid = req.user!.uid;
  if (!checkRateLimit(uid)) {
    return res.status(429).json({ error: 'Rate limit exceeded. Please pause briefly.' });
  }

  const { message, history, modelId, systemInstruction, documentContext, fastMode } = req.body || {};
  if (typeof message !== 'string' || !message.trim() || message.length > 24000) {
    return res.status(400).json({ error: 'Please provide a valid prompt (1 to 24,000 characters).' });
  }

  initSSE(res);
  const controller = new AbortController();
  req.on('close', () => controller.abort());

  try {
    let effectiveSystem =
      typeof systemInstruction === 'string' && systemInstruction.trim()
        ? systemInstruction.trim()
        : 'You are ZYQORA AI, an advanced artificial intelligence assistant. Provide clear, accurate, well-formatted Markdown answers.';

    if (typeof documentContext === 'string' && documentContext.trim()) {
      const relevantChunks = chunkDocumentText(documentContext, message, 3);
      effectiveSystem += `\n\nAttached Context Excerpts:\n${relevantChunks.join('\n---\n')}`;
    }

    const { fullText, modelUsed } = await streamGeminiResponse({
      modelId: typeof modelId === 'string' ? modelId : undefined,
      systemInstruction: effectiveSystem,
      history: Array.isArray(history) ? history : [],
      message: message.trim(),
      fastMode: Boolean(fastMode),
      signal: controller.signal,
      onChunk: (chunk) => {
        if (!res.writableEnded) {
          res.write(`data: ${JSON.stringify({ text: chunk })}\n\n`);
        }
      },
    });

    if (!res.writableEnded) {
      res.write(
        `data: ${JSON.stringify({
          done: true,
          modelUsed,
          tokensUsed: estimateTokens(message) + estimateTokens(fullText),
        })}\n\n`
      );
      res.end();
    }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'AI generation failed.';
    if (!res.writableEnded) {
      res.write(`data: ${JSON.stringify({ error: msg })}\n\n`);
      res.end();
    }
  }
});

// Streaming AI Specialized Tools
app.post('/api/ai/tool/stream', requireAuth, async (req: AuthRequest, res: Response) => {
  const uid = req.user!.uid;
  if (!checkRateLimit(uid)) {
    return res.status(429).json({ error: 'Rate limit exceeded. Please pause briefly.' });
  }

  const { tool, input, options, modelId } = req.body || {};
  const validTools = new Set<ToolKey>([
    'writer',
    'coding',
    'translator',
    'summarizer',
    'research',
    'study',
    'email',
    'ideas',
    'image-prompt',
  ]);

  if (!validTools.has(tool)) {
    return res.status(400).json({ error: 'Invalid AI tool requested.' });
  }
  if (typeof input !== 'string' || !input.trim() || input.length > 32000) {
    return res.status(400).json({ error: 'Input must be between 1 and 32,000 characters.' });
  }

  initSSE(res);
  const controller = new AbortController();
  req.on('close', () => controller.abort());

  try {
    const systemInstruction = buildToolSystemPrompt(tool, options || {});
    const { fullText, modelUsed } = await streamGeminiResponse({
      modelId: typeof modelId === 'string' ? modelId : 'gemini-4-hydrogen',
      systemInstruction,
      message: input.trim(),
      signal: controller.signal,
      onChunk: (chunk) => {
        if (!res.writableEnded) {
          res.write(`data: ${JSON.stringify({ text: chunk })}\n\n`);
        }
      },
    });

    if (!res.writableEnded) {
      res.write(
        `data: ${JSON.stringify({
          done: true,
          modelUsed,
          tokensUsed: estimateTokens(input) + estimateTokens(fullText),
        })}\n\n`
      );
      res.end();
    }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Tool execution failed.';
    if (!res.writableEnded) {
      res.write(`data: ${JSON.stringify({ error: msg })}\n\n`);
      res.end();
    }
  }
});

// Image Generation Studio Endpoint (honest distinction when paid image model unavailable)
app.post('/api/ai/image', requireAuth, async (req: AuthRequest, res: Response) => {
  const uid = req.user!.uid;
  if (!checkRateLimit(uid)) {
    return res.status(429).json({ error: 'Rate limit exceeded.' });
  }

  const { prompt, style, aspectRatio, mode } = req.body || {};
  if (typeof prompt !== 'string' || !prompt.trim() || prompt.length > 2000) {
    return res.status(400).json({ error: 'Please provide a valid visual prompt.' });
  }

  if (mode === 'enhance-prompt') {
    try {
      const result = await generateSingleResponse({
        modelId: 'gemini-4-hydrogen',
        systemInstruction: buildToolSystemPrompt('image-prompt', {
          style: typeof style === 'string' ? style : 'Cinematic',
          aspectRatio: typeof aspectRatio === 'string' ? aspectRatio : '16:9',
        }),
        prompt: prompt.trim(),
      });
      return res.json({
        available: true,
        enhancedPrompt: result.text,
        modelUsed: result.modelUsed,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Prompt enhancement failed.';
      return res.status(500).json({ error: msg });
    }
  }

  return res.status(402).json({
    available: false,
    code: 'PAID_KEY_REQUIRED',
    message:
      'Direct raster image generation (gemini-3.1-flash-lite-image / gemini-nano-banana-2.1) requires a paid API key. You can continue crafting and saving AI-enhanced visual prompts.',
  });
});

// Document Intelligence: Extract text + initial summary
app.post(
  '/api/documents/extract',
  requireAuth,
  upload.single('file'),
  async (req: AuthRequest, res: Response) => {
    const uid = req.user!.uid;
    if (!checkRateLimit(uid)) {
      return res.status(429).json({ error: 'Rate limit exceeded.' });
    }

    const file = req.file;
    if (!file) {
      return res.status(400).json({ error: 'No file uploaded.' });
    }

    try {
      const result = await extractDocumentContent({
        fileName: file.originalname,
        mimeType: file.mimetype,
        buffer: file.buffer,
      });

      return res.json({
        fileName: file.originalname,
        mimeType: file.mimetype,
        sizeBytes: file.size,
        extractedText: result.extractedText,
        summary: result.summary,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Document processing failed.';
      return res.status(400).json({ error: msg });
    }
  }
);

// Document Intelligence: Streaming RAG Q&A
app.post('/api/documents/ask/stream', requireAuth, async (req: AuthRequest, res: Response) => {
  const uid = req.user!.uid;
  if (!checkRateLimit(uid)) {
    return res.status(429).json({ error: 'Rate limit exceeded.' });
  }

  const { fileName, extractedText, question, modelId } = req.body || {};
  if (typeof extractedText !== 'string' || !extractedText.trim()) {
    return res.status(400).json({ error: 'Document content is empty.' });
  }
  if (typeof question !== 'string' || !question.trim()) {
    return res.status(400).json({ error: 'Please enter a question about the document.' });
  }

  initSSE(res);
  const controller = new AbortController();
  req.on('close', () => controller.abort());

  try {
    const chunks = chunkDocumentText(extractedText, question, 4);
    const systemInstruction = `You are ZYQORA Document Intelligence. Answer the user's question strictly using the provided document excerpts from "${typeof fileName === 'string' ? fileName : 'document'}". Quote or reference exact figures and sections when present, and clearly state if a detail is absent from the document.`;

    const { fullText, modelUsed } = await streamGeminiResponse({
      modelId: typeof modelId === 'string' ? modelId : 'gemini-4-hydrogen',
      systemInstruction,
      message: `Document Excerpts:\n${chunks.join('\n\n---\n\n')}\n\nQuestion: ${question.trim()}`,
      signal: controller.signal,
      onChunk: (chunk) => {
        if (!res.writableEnded) {
          res.write(`data: ${JSON.stringify({ text: chunk })}\n\n`);
        }
      },
    });

    if (!res.writableEnded) {
      res.write(
        `data: ${JSON.stringify({
          done: true,
          modelUsed,
          tokensUsed: estimateTokens(question) + estimateTokens(fullText),
        })}\n\n`
      );
      res.end();
    }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Document Q&A failed.';
    if (!res.writableEnded) {
      res.write(`data: ${JSON.stringify({ error: msg })}\n\n`);
      res.end();
    }
  }
});

// Admin runtime status endpoint
app.get('/api/admin/status', requireAuth, requireAdmin, (_req: AuthRequest, res: Response) => {
  res.json({
    providerConfigured: isProviderConfigured(),
    activeRateBuckets: rateMap.size,
    models: SYSTEM_MODELS,
    uptimeSeconds: Math.floor(process.uptime()),
  });
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ZYQORA AI server running on http://localhost:${PORT}`);
  });
}

startServer();
