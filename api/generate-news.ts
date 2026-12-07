import type { VercelRequest, VercelResponse } from '@vercel/node';
import {
  ai,
  articlesSchema,
  SYSTEM_INSTRUCTION,
  generateWithRetry,
  parseGeminiJson,
  buildPrompt,
  extractErrorDetails,
  ThinkingLevel,
  Type,
} from '../lib/gemini.ts';

export default async function handler(
  req: VercelRequest,
  res: VercelResponse
) {
  const method = req.method as string;

  if (method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    return res.status(200).end();
  }

  if (method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({
      error: 'Permintaan API tidak valid atau metode HTTP tidak didukung.',
    });
  }

  // Enable CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  try {
    if (!process.env.GEMINI_API_KEY && !process.env.API_KEY) {
      return res.status(401).json({
        error: 'GEMINI_API_KEY belum dikonfigurasi pada server. Silakan atur di Settings > Secrets.',
      });
    }

    const { pesantrenName, formData, format } = req.body as {
      pesantrenName?: string;
      formData?: any;
      format?: string;
    };

    if (!formData || !formData.what?.trim()) {
      return res.status(400).json({ error: 'Kolom What (Apa kegiatannya) wajib diisi.' });
    }

    const institution = pesantrenName?.trim() || 'Pondok Pesantren';

    const prompt = buildPrompt(institution, format || 'website', formData);

    const response = await generateWithRetry({
      model: 'gemini-3.5-flash-lite',
      contents: prompt,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        responseMimeType: 'application/json',
        responseSchema: articlesSchema as any,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });

    const articles = parseGeminiJson(response.text);
    return res.status(200).json({ articles });
  } catch (err) {
    const { status, message } = extractErrorDetails(err);
    return res.status(status).json({ error: message });
  }
}
