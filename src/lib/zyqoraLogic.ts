export type ModelCategory =
  | 'Fast Intelligence'
  | 'Advanced Intelligence'
  | 'Reasoning'
  | 'Creative Writing'
  | 'Coding';

export interface AIModelDefinition {
  id: string;
  name: string;
  category: ModelCategory;
  description: string;
  available: boolean;
  requiresPaidKey: boolean;
  dailyLimitFree: number;
  dailyLimitPro: number;
  badge: string;
  unavailableReason?: string;
}

export const SYSTEM_MODELS: AIModelDefinition[] = [
  {
    id: 'gemini-4-hydrogen',
    name: 'ZYQORA Core (Hydrogen)',
    category: 'Fast Intelligence',
    description:
      'High-speed flagship intelligence for streaming chat, creative writing, code synthesis, and multimodal document analysis.',
    available: true,
    requiresPaidKey: false,
    dailyLimitFree: 100,
    dailyLimitPro: 2000,
    badge: 'Primary',
  },
  {
    id: 'gemini-3.1-flash-lite',
    name: 'ZYQORA Pulse (Flash Lite)',
    category: 'Creative Writing',
    description:
      'Ultra-low-latency model tuned for instant drafts, translations, summaries, and rapid brainstorming.',
    available: true,
    requiresPaidKey: false,
    dailyLimitFree: 250,
    dailyLimitPro: 5000,
    badge: 'Instant',
  },
  {
    id: 'gemini-4-neon',
    name: 'ZYQORA Apex (Neon)',
    category: 'Coding',
    description:
      'Deep STEM, software architecture, and multi-file engineering reasoning engine.',
    available: false,
    requiresPaidKey: true,
    dailyLimitFree: 0,
    dailyLimitPro: 500,
    badge: 'Paid Tier',
    unavailableReason: 'Requires a paid API key configuration.',
  },
  {
    id: 'gemini-4-carbon',
    name: 'ZYQORA DeepThink (Carbon)',
    category: 'Reasoning',
    description:
      'Extended root-cause analysis, security auditing, and formal mathematical proofs.',
    available: false,
    requiresPaidKey: true,
    dailyLimitFree: 0,
    dailyLimitPro: 250,
    badge: 'Paid Tier',
    unavailableReason: 'Requires a paid API key configuration.',
  },
  {
    id: 'gemini-3.1-flash-lite-image',
    name: 'ZYQORA Vision Studio',
    category: 'Advanced Intelligence',
    description: 'High-fidelity raster image synthesis and visual editing.',
    available: false,
    requiresPaidKey: true,
    dailyLimitFree: 0,
    dailyLimitPro: 100,
    badge: 'Paid Tier',
    unavailableReason: 'Raster image synthesis requires a paid API key.',
  },
];

export function getAvailableModels(): AIModelDefinition[] {
  return SYSTEM_MODELS.filter((m) => m.available);
}

export function resolveActiveModel(requestedId?: string): AIModelDefinition {
  const available = getAvailableModels();
  if (requestedId) {
    const found = available.find((m) => m.id === requestedId);
    if (found) return found;
  }
  return available[0];
}

export interface PasswordStrengthResult {
  score: number; // 0 to 4
  label: 'Weak' | 'Fair' | 'Good' | 'Strong';
  checks: {
    length: boolean;
    upper: boolean;
    lower: boolean;
    number: boolean;
    symbol: boolean;
  };
}

export function evaluatePasswordStrength(password: string): PasswordStrengthResult {
  const checks = {
    length: password.length >= 8,
    upper: /[A-Z]/.test(password),
    lower: /[a-z]/.test(password),
    number: /[0-9]/.test(password),
    symbol: /[^A-Za-z0-9]/.test(password),
  };

  let passed = 0;
  if (checks.length) passed++;
  if (checks.upper && checks.lower) passed++;
  if (checks.number) passed++;
  if (checks.symbol) passed++;

  if (password.length < 6) {
    passed = Math.min(passed, 1);
  }

  const labels: Array<'Weak' | 'Fair' | 'Good' | 'Strong'> = [
    'Weak',
    'Weak',
    'Fair',
    'Good',
    'Strong',
  ];

  return {
    score: passed,
    label: labels[passed],
    checks,
  };
}

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10MB

const ALLOWED_EXTENSIONS = new Set([
  '.txt',
  '.csv',
  '.md',
  '.json',
  '.pdf',
  '.docx',
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
]);

const ALLOWED_MIMES = new Set([
  'text/plain',
  'text/csv',
  'text/markdown',
  'application/json',
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'image/png',
  'image/jpeg',
  'image/webp',
]);

export function validateAttachment(
  fileName: string,
  mimeType: string,
  sizeBytes: number
): { valid: boolean; error?: string; extension: string } {
  const trimmed = fileName.trim();
  if (!trimmed || trimmed.length > 200) {
    return { valid: false, error: 'Invalid file name.', extension: '' };
  }
  if (trimmed.includes('..') || trimmed.includes('/') || trimmed.includes('\\')) {
    return { valid: false, error: 'Unsafe file path characters.', extension: '' };
  }
  const dotIdx = trimmed.lastIndexOf('.');
  const extension = dotIdx >= 0 ? trimmed.slice(dotIdx).toLowerCase() : '';
  if (!ALLOWED_EXTENSIONS.has(extension)) {
    return {
      valid: false,
      error: `Unsupported file type (${extension || 'unknown'}). Allowed: PDF, DOCX, TXT, CSV, MD, JSON, PNG, JPG, WEBP.`,
      extension,
    };
  }
  if (mimeType && !ALLOWED_MIMES.has(mimeType) && !mimeType.startsWith('text/')) {
    // Allow generic octet-stream only if extension matched .docx/.md/.csv
    if (mimeType !== 'application/octet-stream') {
      return {
        valid: false,
        error: `Unsupported MIME type (${mimeType}).`,
        extension,
      };
    }
  }
  if (sizeBytes <= 0) {
    return { valid: false, error: 'File appears to be empty.', extension };
  }
  if (sizeBytes > MAX_UPLOAD_BYTES) {
    return {
      valid: false,
      error: 'File exceeds the 10 MB maximum upload limit.',
      extension,
    };
  }
  return { valid: true, extension };
}

export function estimateTokens(text: string): number {
  if (!text) return 0;
  return Math.max(1, Math.ceil(text.trim().length / 4));
}

export function sanitizeConversationTitle(raw: string): string {
  const clean = raw.replace(/\s+/g, ' ').trim();
  if (!clean) return 'New Conversation';
  return clean.length > 72 ? `${clean.slice(0, 69)}...` : clean;
}

export function chunkDocumentText(
  text: string,
  query: string,
  maxChunks = 4,
  chunkSize = 1400
): string[] {
  const clean = text.trim();
  if (!clean) return [];
  if (clean.length <= chunkSize * maxChunks) {
    return [clean];
  }

  const chunks: string[] = [];
  for (let i = 0; i < clean.length; i += chunkSize - 200) {
    chunks.push(clean.slice(i, i + chunkSize));
    if (chunks.length >= 60) break;
  }

  const terms = query
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 3);

  if (terms.length === 0) {
    return chunks.slice(0, maxChunks);
  }

  const scored = chunks.map((chunk, index) => {
    const lower = chunk.toLowerCase();
    let score = 0;
    for (const term of terms) {
      let pos = lower.indexOf(term);
      while (pos !== -1) {
        score += 1;
        pos = lower.indexOf(term, pos + term.length);
      }
    }
    return { chunk, score, index };
  });

  scored.sort((a, b) => b.score - a.score || a.index - b.index);
  return scored.slice(0, maxChunks).map((s) => s.chunk);
}

export type ToolKey =
  | 'writer'
  | 'coding'
  | 'translator'
  | 'summarizer'
  | 'research'
  | 'study'
  | 'email'
  | 'ideas'
  | 'image-prompt';

export function buildToolSystemPrompt(
  tool: ToolKey,
  options: Record<string, string> = {}
): string {
  switch (tool) {
    case 'writer':
      return `You are ZYQORA AI Writer. Produce publication-grade ${options.format || 'article'} writing in a ${options.tone || 'authoritative'} tone. Use clear Markdown headings, compelling flow, and zero filler.`;
    case 'coding':
      return `You are ZYQORA AI Coding Architect specializing in ${options.language || 'TypeScript'}. Task mode: ${options.mode || 'generate'}. Provide clean, production-ready code with fenced language blocks, complexity notes, and edge-case explanations.`;
    case 'translator':
      return `You are ZYQORA AI Translator. Detect the source language automatically unless specified (${options.sourceLang || 'Auto-detect'}) and translate accurately into ${options.targetLang || 'Spanish'} preserving nuance, idioms, and formatting. First provide the translation clearly, followed by a brief cultural/nuance note only if helpful.`;
    case 'summarizer':
      return `You are ZYQORA AI Summarizer. Format: ${options.style || 'key-points'}. Distill the user's text into accurate, structured insights without inventing details not present in the source.`;
    case 'research':
      return `You are ZYQORA AI Research Assistant. Depth: ${options.depth || 'comprehensive'}. Deliver structured, objective analysis with Executive Summary, Core Mechanisms, Comparative Perspectives, Open Questions, and Recommended Next Steps.`;
    case 'study':
      return `You are ZYQORA AI Study Mentor. Mode: ${options.mode || 'concept-breakdown'}. Level: ${options.level || 'intermediate'}. Teach with intuition first, formal definitions, concrete examples, and 2 quick self-check questions.`;
    case 'email':
      return `You are ZYQORA AI Email Composer. Tone: ${options.tone || 'executive'}. Produce a crisp Subject line and ready-to-send email body with clear structure and polite brevity.`;
    case 'ideas':
      return `You are ZYQORA AI Idea Strategist. Domain: ${options.domain || 'technology product'}. Generate 5 distinct, high-leverage concepts with Problem, Mechanism, Target Audience, and First Experiment for each.`;
    case 'image-prompt':
      return `You are ZYQORA Vision Prompt Architect. Transform the user's brief visual idea into a richly detailed photographic/artistic generation prompt tailored for style "${options.style || 'Cinematic'}" and aspect ratio "${options.aspectRatio || '16:9'}". Output only the refined prompt and a short lighting/composition breakdown.`;
    default:
      return 'You are ZYQORA AI, a precise, helpful, and intelligent assistant.';
  }
}

export const PLAN_LIMITS = {
  free: {
    name: 'Starter',
    monthlyPrice: 0,
    yearlyPrice: 0,
    dailyRequests: 100,
    maxFileSizeMb: 10,
    features: [
      '100 daily AI requests',
      'ZYQORA Core & Pulse models',
      'All 8 productivity & creative tools',
      'Document Intelligence (10 MB files)',
      'Cloud-synced chat history & favorites',
    ],
  },
  pro: {
    name: 'Pro',
    monthlyPrice: 24,
    yearlyPrice: 19,
    dailyRequests: 2000,
    maxFileSizeMb: 10,
    features: [
      '2,000 daily AI requests',
      'Priority streaming throughput',
      'Unlimited conversation history & exports',
      'Batch document intelligence sessions',
      'Email & workspace notifications',
    ],
  },
  ultimate: {
    name: 'Ultimate',
    monthlyPrice: 68,
    yearlyPrice: 54,
    dailyRequests: 10000,
    maxFileSizeMb: 10,
    features: [
      '10,000 daily AI requests',
      'Dedicated high-concurrency quota',
      'Advanced multi-document synthesis',
      'Admin & organization controls',
      'Priority support channel',
    ],
  },
} as const;

const GA4_ID_REGEX = /^G-[A-Z0-9]{4,20}$/;

export function isValidGoogleAnalyticsId(id: string): boolean {
  return GA4_ID_REGEX.test(id.trim().toUpperCase());
}

export function validateGoogleAnalyticsId(raw: string): {
  valid: boolean;
  normalized: string;
  error?: string;
} {
  const normalized = raw.trim().toUpperCase();
  if (!normalized) {
    return { valid: true, normalized: '' };
  }
  if (!GA4_ID_REGEX.test(normalized)) {
    return {
      valid: false,
      normalized,
      error: 'Enter a valid GA4 Measurement ID starting with G- (e.g., G-XXXXXXXXXX).',
    };
  }
  return { valid: true, normalized };
}

