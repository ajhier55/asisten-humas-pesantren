import type { VercelRequest, VercelResponse } from '@vercel/node';
import {
  ai,
  articleSchema,
  SYSTEM_INSTRUCTION,
  generateWithRetry,
  parseGeminiJson,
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

    const { currentArticle, pesantrenName, action } = req.body as {
      currentArticle?: {
        titles?: string[];
        dateline?: string;
        lead?: string;
        bodyParagraphs?: string[];
        quoteBlock?: string;
        hashtags?: string[];
      };
      pesantrenName?: string;
      action?: 'shorter' | 'formal' | 'ig_caption';
    };

    if (!currentArticle || !currentArticle.lead) {
      return res.status(400).json({ error: 'Data berita saat ini tidak ditemukan untuk disunting.' });
    }

    const institution = pesantrenName?.trim() || 'Pondok Pesantren';
    let instruction = '';
    if (action === 'shorter') {
      instruction =
        'Ubah naskah berita berikut menjadi LEBIH SINGKAT, padat, dan langsung pada inti informasi (hemat kata sekitar 40%), tanpa menghilangkan unsur utama 5W+1H dan kutipan langsung jika ada. Pertahankan 3 opsi judul.';
    } else if (action === 'formal') {
      instruction =
        'Ubah naskah berita berikut menjadi LEBIH FORMAL dengan standar bahasa pers nasional / siaran pers resmi lembaga yang sangat baku sesuai PUEBI, objektif, dan berwibawa. Pertahankan 3 opsi judul yang resmi dan lugas.';
    } else {
      instruction =
        'Transformasikan naskah berita berikut menjadi CAPTION MEDIA SOSIAL (Instagram / Facebook) resmi pesantren yang hangat, ringkas, menyentuh hati, memakai emoji secukupnya secara elegan, memiliki 3 opsi judul/hook pembuka di field titles, dateline dikosongkan (""), serta 5-7 tagar relevan di hashtags.';
    }

    const prompt = `${instruction}

Nama Lembaga: ${institution}

Naskah Sumber:
Judul sebelumnya: ${(currentArticle.titles || []).join(' | ')}
Dateline: ${currentArticle.dateline || ''}
Teras Berita: ${currentArticle.lead}
Tubuh Berita: ${(currentArticle.bodyParagraphs || []).join('\n\n')}
Kutipan Langsung: ${currentArticle.quoteBlock || '(tidak ada)'}`;

    const response = await generateWithRetry({
      model: 'gemini-3.5-flash-lite',
      contents: prompt,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        responseMimeType: 'application/json',
        responseSchema: articleSchema as any,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });

    const article = parseGeminiJson(response.text);
    return res.status(200).json({ article });
  } catch (err) {
    const { status, message } = extractErrorDetails(err);
    return res.status(status).json({ error: message });
  }
}
