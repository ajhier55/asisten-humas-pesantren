import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT =
  process.env.NODE_ENV === 'production'
    ? Number(process.env.PORT) || 3000
    : 3000;
const MODEL_NAME = 'gemini-3.5-flash-lite';

const GEMINI_API_KEY = process.env.GEMINI_API_KEY || process.env.API_KEY;

const ai = new GoogleGenAI({
  apiKey: GEMINI_API_KEY,
  httpOptions: {
    timeout: 60000,
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const articleSchema = {
  type: Type.OBJECT,
  properties: {
    titles: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description:
        'Tepat 3 opsi judul berita yang menarik (click-worthy), akurat, etis, dan sesuai PUEBI.',
    },
    dateline: {
      type: Type.STRING,
      description:
        'Baris tempat dan penanda redaksi di awal teras berita (misal: "JOMBANG, HUMAS — ") untuk format website atau siaran pers. Kosongkan string ("") jika format adalah caption media sosial.',
    },
    lead: {
      type: Type.STRING,
      description:
        'Paragraf teras berita (lead) yang memuat unsur utama 5W+1H secara ringkas, kuat, dan mengalir.',
    },
    bodyParagraphs: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description:
        'Paragraf tubuh berita yang terstruktur rapi (piramida terbalik untuk website/siaran pers, atau alur hangat terstruktur untuk media sosial). Jangan memasukkan kutipan langsung yang sudah masuk ke field quoteBlock agar tidak ganda.',
    },
    quoteBlock: {
      type: Type.STRING,
      description:
        'Satu paragraf kutipan langsung yang utuh beserta atribusi narasumber (misal: "Kami berharap kegiatan ini...," tutur KH. Ahmad Fauzi.) jika data kutipan tersedia. Jika tidak ada narasumber/kutipan, kembalikan string kosong "".',
    },
    hashtags: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description:
        'Daftar tagar relevan (misal: ["#SantriIndonesia", "#HumasPesantren"]). Wajib 4-7 tagar untuk format caption media sosial; boleh kosong [] untuk siaran pers atau berita website.',
    },
  },
  required: ['titles', 'dateline', 'lead', 'bodyParagraphs', 'quoteBlock', 'hashtags'],
};

const SYSTEM_INSTRUCTION = `Anda adalah Redaktur Senior Jurnalistik yang ahli dalam gaya berita konvensional standar media massa nasional Indonesia (seperti Kompas, Tempo, Detik, dan Antara) dan Praktisi Humas Pesantren yang menguasai kaidah Dewan Pers serta Ejaan Bahasa Indonesia (PUEBI / EYD V).

Tugas utama Anda: Ubah data 5W+1H yang pendek dari pengguna menjadi rilis berita LENGKAP, DETAIL, dan MENUTUR seperti artikel berita profesional yang siap dipublish di portal berita nasional. JANGAN hanya menyalin data input—embangkan dengan narasi yang mengalir, latar belakang yang relevan, dan detail pendukung yang logis, asalkan tidak mengada-adakan fakta.

Prinsip penulisan wajib:
1. Bahasa Indonesia baku, objektif, jernih, berwibawa, dan netral. Sudut pandang orang ketiga. Hindari gaya puisi, pujian berlebihan, atau opini redaksi.
2. Struktur Piramida Terbalik: fakta terpenting (5W+1H inti) di lead, diikuti rincian sekunder, lalu latar belakang, signifikansi, dan konteks di paragraf tubuh.
3. Lead (terasi berita): satu paragraf padat (maksimal 3 kalimat) yang menjawab siapa, apa, kapan, di mana, mengapa, dan bagaimana secara singkat namun utuh.
4. Body Paragraphs: minimal 3-5 paragraf, masing-masing 2-4 kalimat, 1 ide utama per paragraf. Embangkan 5W+1H menjadi narasi yang detail dan menyeluruh.
5. Sertakan latar belakang acara, signifikansi/manfaat kegiatan bagi pesantren dan masyarakat, serta rincian pelaksanaan yang mencerminka keunggulan acara.
6. Tepat 3 opsi judul: informatif, lugas, bermartabat, etis, menarik untuk dibaca, bukan clickbait. Judul harus mencerminkan inti berita.
7. Jujur pada fakta input: jangan mengarang angka peserta, nama pejabat, tanggal, atau pernyataan yang tidak ada dalam data masukan. Anda boleh mengembangkan narasi di sekitar fakta yang diberikan, tetapi tidak boleh mencipta fakta baru.
8. Kutipan langsung: gunakan tanda kutip ("...") dengan atribusi yang tepat (misal: "...," ujar Nama Jabatan). Letakkan kutipan di paragraf tubuh atau field quoteBlock.
9. Patuh PUEBI/EYD V: huruf kapital pada gelar keagamaan dan jabatan (KH. Ahmad, Ustaz, Gus, Nyai), kata depan di/ke/dari, kata serapan baku (aktivitas, nasihat, tausiah, silaturahmi, Pondok Pesantren), tanda baca yang benar.
10. Dateline: format "KOTA/KABUPATEN — " atau "PESANTREN — " di awal paragraf pertama untuk berita website/siaran pers; kosongkan untuk caption media sosial.
11. Hindari kalimat hiasan berlebihan. Berita harus dapat dipercaya, informatif, dan siap dipublish.`;

interface NewsFormInput {
  what?: string;
  who?: string;
  when?: string;
  where?: string;
  why?: string;
  how?: string;
  quoteSpeaker?: string;
  quoteText?: string;
  signifikansi?: string;
  kontakPerson?: string;
  kontakPhone?: string;
}

function getFormatDirective(format: string): string {
  switch (format) {
    case 'press_release':
      return `Format: SIARAN PERS MEDIA MASSA (Press Release formal ala Kompas, Tempo, Detik).
- Gaya Straight News Jurnalistik, objektif, orang ketiga, piramida terbalik.
- Dateline resmi di awal: "KOTA/KABUPATEN, HUMAS PESANTREN — " sesuai lokasi.
- Lead: satu paragraf padat (maks 3 kalimat) yang menjawab 5W+1H inti.
- Body Paragraphs: minimal 3-5 paragraf substansial, masing-masing 2-4 kalimat, 1 ide utama per paragraf. Embangkan 5W+1H menjadi narasi detail dengan latar belakang, signifikansi, dan rincian pelaksanaan.
- Kutipan langsung dengan atribusi: "...," ujar Nama Jabatan.
- Akhiri dengan kalimat penutup singkat mengenai kontak Humas pesantren untuk konfirmasi media.
- Jangan gunakan bahasa puisi, pujian berlebihan, atau opini redaksi.`;
    case 'social_media':
      return `Format: CAPTION MEDIA SOSIAL (Instagram / Facebook resmi pesantren) dengan nuansa berita ringan namun informatif.
- Bahasa hangat, komunikatif, dan menarik, namun tetap objektif dan PUEBI.
- Emoji maksimal 1-2 per paragraf, hanya yang relevan (✨, 📖, 🕌, 🤝).
- Dateline dikosongkan ("").
- Tetap sediakan 3 opsi judul/hook pembuka di field titles, lead ringkas dengan inti 5W+1H, bodyParagraphs untuk isi caption yang detail (minimal 2-3 paragraf), quoteBlock untuk kutipan tokoh (jika ada), serta 5-7 tagar di hashtags.`;
    case 'website':
    default:
      return `Format: BERITA WEBSITE / PORTAL (Straight News ala Kompas, Tempo, Detik).
- Gaya Straight News Jurnalistik dengan piramida terbalik: fakta terpenting di awal, rincian diikuti, konteks di akhir.
- Dateline jurnalistik singkat di awal: "JOMBANG — " atau "PESANTREN — " sesuai lokasi.
- Lead: satu paragraf padat (maks 3 kalimat) yang menangkap 5W+1H utama.
- Body Paragraphs: minimal 3-5 paragraf substansial, masing-masing 2-4 kalimat, 1 ide utama per paragraf. Embangkan 5W+1H menjadi narasi lengkap dengan latar belakang, signifikansi, dan konteks yang relevan.
- Sutradara netral, orang ketiga, tanpa opini atau pujian berlebihan.
- Kutipan langsung dengan atribusi yang tepat jika tersedia.`;
  }
}

function parseGeminiJson(text: string | undefined) {
  if (!text) {
    throw new Error('Model tidak mengembalikan teks respons.');
  }
  const cleaned = text.trim().replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
  const parsed = JSON.parse(cleaned);
  return {
    titles: Array.isArray(parsed.titles) ? parsed.titles.slice(0, 3) : [],
    dateline: typeof parsed.dateline === 'string' ? parsed.dateline : '',
    lead: typeof parsed.lead === 'string' ? parsed.lead : '',
    bodyParagraphs: Array.isArray(parsed.bodyParagraphs) ? parsed.bodyParagraphs : [],
    quoteBlock: typeof parsed.quoteBlock === 'string' ? parsed.quoteBlock : '',
    hashtags: Array.isArray(parsed.hashtags) ? parsed.hashtags : [],
  };
}

async function generateWithRetry(
  params: Parameters<typeof ai.models.generateContent>[0],
  maxRetries = 8
) {
  const startedAt = Date.now();
  let lastError: unknown;

  const sleep = (ms: number) =>
    new Promise((resolve) => setTimeout(resolve, ms));

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await ai.models.generateContent({
        ...params,
        model: MODEL_NAME,
        config: {
          ...(params.config || {}),
          thinkingConfig:
            attempt > 0
              ? { thinkingLevel: ThinkingLevel.MINIMAL }
              : params.config?.thinkingConfig,
        },
      });
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isTransient =
        msg.includes('503') ||
        msg.includes('UNAVAILABLE') ||
        msg.includes('high demand') ||
        msg.includes('500') ||
        msg.includes('504') ||
        msg.includes('DEADLINE_EXCEEDED') ||
        msg.includes('429') ||
        msg.includes('RESOURCE_EXHAUSTED');
      const elapsed = Date.now() - startedAt;

      if (!isTransient || elapsed >= 120000) {
        throw err;
      }

      const jitter = Math.floor(Math.random() * 1000);
      const backoffMs = Math.min(
        1500 * Math.pow(1.8, attempt) + jitter,
        12000
      );
      await sleep(backoffMs);
    }
  }
  throw lastError;
}

function extractErrorDetails(err: unknown): { status: number; message: string } {
  const msg = err instanceof Error ? err.message : String(err);

  console.error('[Gemini API Error Detail]', {
    message: msg,
    status: (err as any)?.status,
    statusText: (err as any)?.statusText,
    stack: err instanceof Error ? err.stack : undefined,
    body: (err as any)?.body ?? (err as any)?.response?.body,
  });

  if (msg.includes('API_KEY') || msg.includes('PERMISSION_DENIED') || msg.includes('403')) {
    return {
      status: 401,
      message: `Kunci API Gemini tidak valid atau tidak tersedia (${msg}). Pastikan GEMINI_API_KEY atau API_KEY sudah diisi di file .env.`,
    };
  }
  if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429')) {
    return {
      status: 429,
      message: `Batas penggunaan API Gemini tercapai (${msg}). Silakan tunggu beberapa saat lalu coba kembali.`,
    };
  }
  if (msg.includes('503') || msg.includes('UNAVAILABLE') || msg.includes('high demand')) {
    return {
      status: 429,
      message: `Server AI Gemini sedang lonjakan permintaan (${msg}). Silakan tunggu beberapa detik lalu coba kembali.`,
    };
  }
  if (msg.includes('504') || msg.includes('DEADLINE_EXCEEDED')) {
    return {
      status: 429,
      message: `Permintaan ke AI Gemini melebihi batas waktu (${msg}). Server sedang sibuk, silakan tunggu beberapa detik lalu coba kembali.`,
    };
  }
  if (msg.includes('404') || msg.includes('NOT_FOUND') || msg.includes('model')) {
    return {
      status: 400,
      message: `Model Gemini tidak valid atau tidak tersedia (${msg}). Pastikan model menggunakan nama yang benar, misal gemini-3.5-flash-lite.`,
    };
  }
  return {
    status: 500,
    message: `Gagal mengolah naskah berita: ${msg}`,
  };
}

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post('/api/generate-news', async (req: Request, res: Response) => {
    try {
      if (!GEMINI_API_KEY) {
        res.status(401).json({
          error: 'GEMINI_API_KEY belum dikonfigurasi pada server. Silakan atur di Settings > Secrets.',
        });
        return;
      }

      const { pesantrenName, formData, format } = req.body as {
        pesantrenName?: string;
        formData?: NewsFormInput;
        format?: string;
      };

      if (!formData || !formData.what?.trim()) {
        res.status(400).json({ error: 'Kolom What (Apa kegiatannya) wajib diisi.' });
        return;
      }

      const institution = pesantrenName?.trim() || 'Pondok Pesantren';
      const hasQuote = Boolean(formData.quoteSpeaker?.trim() || formData.quoteText?.trim());

      const prompt = `Buatkan rilis berita jurnalistik berdasarkan data berikut.

Nama Lembaga/Pesantren: ${institution}
${getFormatDirective(format || 'website')}

Data 5W+1H:
- What (Apa kegiatannya): ${formData.what || '-'}
- Who (Siapa saja yang terlibat/hadir): ${formData.who || '-'}
- When (Kapan waktunya): ${formData.when || '-'}
- Where (Di mana lokasinya): ${formData.where || '-'}
- Why (Mengapa kegiatan diadakan / tujuannya): ${formData.why || '-'}
- How (Bagaimana jalannya acara & poin sambutan): ${formData.how || '-'}
- Signifikansi & Dampak (Mengapa penting): ${formData.signifikansi || '-'}
- Kutipan Tokoh (Opsional): ${
        hasQuote
          ? `Narasumber: "${formData.quoteSpeaker || 'Pimpinan Pesantren'}", Inti pernyataan: "${formData.quoteText || ''}"`
          : 'Tidak ada kutipan tokoh yang diisi. Kosongkan field quoteBlock menjadi "".'
      }
- Kontak Person (Opsional): ${formData.kontakPerson || '-'}${formData.kontakPhone ? ` (${formData.kontakPhone})` : ''}

Pastikan seluruh fakta dari 5W+1H terakomodasi dengan apik, teras berita (lead) merangkum unsur utama, dan bahasa sesuai PUEBI.`;

      const response = await generateWithRetry({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          responseMimeType: 'application/json',
          responseSchema: articleSchema,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const article = parseGeminiJson(response.text);
      res.json({ article });
    } catch (err) {
      const { status, message } = extractErrorDetails(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/refine-news', async (req: Request, res: Response) => {
    try {
      if (!GEMINI_API_KEY) {
        res.status(401).json({
          error: 'GEMINI_API_KEY belum dikonfigurasi pada server. Silakan atur di Settings > Secrets.',
        });
        return;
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
        res.status(400).json({ error: 'Data berita saat ini tidak ditemukan untuk disunting.' });
        return;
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
        model: MODEL_NAME,
        contents: prompt,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          responseMimeType: 'application/json',
          responseSchema: articleSchema,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const article = parseGeminiJson(response.text);
      res.json({ article });
    } catch (err) {
      const { status, message } = extractErrorDetails(err);
      res.status(status).json({ error: message });
    }
  });

  app.all('/api/*', (_req: Request, res: Response) => {
    res.status(405).json({
      error: 'Permintaan API tidak valid atau metode HTTP tidak didukung.',
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR === 'true' ? false : { server: httpServer },
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (req: Request, res: Response, next) => {
      if (req.path.startsWith('/api/')) {
        next();
        return;
      }
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Server berjalan di http://localhost:${PORT}`);
  });
}

startServer();
