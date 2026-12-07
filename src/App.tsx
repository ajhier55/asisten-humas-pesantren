import React, { useEffect, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import { CheckCircle2 } from 'lucide-react';
import { ArticleViewer } from './components/ArticleViewer';
import { HistoryPanel } from './components/HistoryPanel';
import { NewsForm } from './components/NewsForm';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import type {
  GeneratedArticle,
  NewsFormData,
  NewsHistoryItem,
  OutputFormat,
  RefineAction,
} from './types';

const STORAGE_PESANTREN_KEY = 'humas_pesantren_name';
const STORAGE_HISTORY_KEY = 'humas_news_history';
const MAX_HISTORY_ITEMS = 5;

const EMPTY_FORM: NewsFormData = {
  what: '',
  who: '',
  when: '',
  where: '',
  why: '',
  how: '',
  quoteSpeaker: '',
  quoteText: '',
  signifikansi: '',
  kontakPerson: '',
  kontakPhone: '',
};

const EXAMPLE_FORM: NewsFormData = {
  what: "Wisuda Tahfidz Al-Qur'an 30 Juz Angkatan ke-12 dan Haflah Akhirussanah",
  who: 'Pengasuh Pondok Pesantren KH. Ahmad Fauzi, 42 santri wisudawan, ratusan wali santri, serta Kepala Kantor Kemenag Kabupaten',
  when: 'Ahad, 15 Juni 2026 pukul 08.00 hingga 12.00 WIB',
  where: 'Aula Utama Pondok Pesantren, Jombang, Jawa Timur',
  why: "Sebagai wujud syukur atas tuntasnya hafalan santri sekaligus menguatkan tradisi keilmuan dan adab Qur'ani di tengah masyarakat",
  how: "Acara diawali pembacaan ayat suci Al-Qur'an, dilanjutkan uji publik sambung ayat oleh dewan penguji, prosesi pengalungan gordon wisuda, serta mauidhoh hasanah pengasuh mengenai pentingnya menjaga muraja'ah dan akhlak mulia setelah boyong.",
  quoteSpeaker: 'KH. Ahmad Fauzi (Pengasuh Pesantren)',
  quoteText:
    'Menghafal Al-Qur’an bukan garis akhir, melainkan awal tanggung jawab untuk mengamalkan nilai-nilai rahmatan lil alamin di tengah umat.',
  signifikansi:
    'Kegiatan ini menjadi momentum penting dalam melestarikan tradisi tahfidz di lingkungan pesantren sekaligus menghasilkan generasi hafiz yang siap menjadi teladan bagi masyarakat luas.',
  kontakPerson: 'Humas Pondok Pesantren Darul Ulum Jombang',
  kontakPhone: '08123456789',
};

function loadSavedPesantren(): string {
  try {
    return localStorage.getItem(STORAGE_PESANTREN_KEY) || '';
  } catch {
    return '';
  }
}

function loadSavedHistory(): NewsHistoryItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, MAX_HISTORY_ITEMS) : [];
  } catch {
    return [];
  }
}

function formatArticleForClipboard(article: GeneratedArticle, titleIndex: number): string {
  const title = article.titles[titleIndex] || article.titles[0] || '';
  const leadLine = article.dateline ? `${article.dateline} ${article.lead}` : article.lead;
  const parts: string[] = [title, '', leadLine, ...article.bodyParagraphs];

  if (article.quoteBlock && article.quoteBlock.trim() !== '') {
    parts.push(article.quoteBlock.trim());
  }

  if (article.hashtags && article.hashtags.length > 0) {
    parts.push(
      article.hashtags.map((tag) => (tag.startsWith('#') ? tag : `#${tag}`)).join(' ')
    );
  }

  return parts
    .filter((part, idx) => idx === 1 || part.trim() !== '')
    .join('\n\n')
    .replace('\n\n\n\n', '\n\n');
}

async function parseApiResponse<T>(response: Response, fallbackMsg: string): Promise<T> {
  const rawText = await response.text();
  let parsed: (T & { error?: string }) | null = null;
  try {
    parsed = JSON.parse(rawText) as T & { error?: string };
  } catch {
    const isHtml = /^\s*<!doctype|^\s*<html/i.test(rawText);
    if (isHtml) {
      throw new Error(
        `Sesi pratinjau perlu disegarkan atau permintaan dialihkan oleh server (HTTP ${response.status}). Silakan muat ulang halaman lalu coba kembali.`
      );
    }
    throw new Error(
      `Server sedang sibuk atau koneksi terputus (HTTP ${response.status}). Silakan coba kirim ulang beberapa saat lagi.`
    );
  }
  if (!response.ok) {
    throw new Error(parsed?.error || fallbackMsg);
  }
  return parsed;
}

export default function App() {
  const isOnline = useOnlineStatus();

  const [pesantrenName, setPesantrenName] = useState<string>(loadSavedPesantren);
  const [formData, setFormData] = useState<NewsFormData>(EMPTY_FORM);
  const [format, setFormat] = useState<OutputFormat>('website');

  const [currentArticle, setCurrentArticle] = useState<GeneratedArticle | null>(null);
  const [articleVariants, setArticleVariants] = useState<GeneratedArticle[]>([]);
  const [selectedVariantIndex, setSelectedVariantIndex] = useState<number>(0);
  const [activeHistoryId, setActiveHistoryId] = useState<string | null>(null);
  const [history, setHistory] = useState<NewsHistoryItem[]>(loadSavedHistory);

  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [refiningAction, setRefiningAction] = useState<RefineAction | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isImporting, setIsImporting] = useState<boolean>(false);
  const [importError, setImportError] = useState<string | null>(null);

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [copiedRecently, setCopiedRecently] = useState<boolean>(false);
  const [mobileTab, setMobileTab] = useState<'form' | 'result' | 'history'>('form');

  const formSectionRef = useRef<HTMLDivElement>(null);
  const resultSectionRef = useRef<HTMLDivElement>(null);
  const historySectionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PESANTREN_KEY, pesantrenName);
    } catch {
      // Ignore storage quota errors
    }
  }, [pesantrenName]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_HISTORY_KEY, JSON.stringify(history.slice(0, MAX_HISTORY_ITEMS)));
    } catch {
      // Ignore storage quota errors
    }
  }, [history]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => {
      setToastMessage(null);
    }, 3000);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  useEffect(() => {
    if (!copiedRecently) return;
    const timer = window.setTimeout(() => {
      setCopiedRecently(false);
    }, 2000);
    return () => window.clearTimeout(timer);
  }, [copiedRecently]);

  const handleFormChange = (field: keyof NewsFormData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleFillExample = () => {
    setFormData(EXAMPLE_FORM);
    if (!pesantrenName.trim()) {
      setPesantrenName('Pondok Pesantren Darul Ulum Jombang');
    }
  };

  const handleClearForm = () => {
    setFormData(EMPTY_FORM);
  };

  const handleDownloadTemplate = () => {
    const headers = [
      'pesantrenName',
      'what',
      'who',
      'when',
      'where',
      'why',
      'how',
      'quoteSpeaker',
      'quoteText',
      'signifikansi',
      'kontakPerson',
      'kontakPhone',
      'format',
    ];
    const exampleRow = [
      'Pondok Pesantren Darul Ulum Jombang',
      "Wisuda Tahfidz Al-Qur'an 30 Juz Angkatan ke-12",
      'KH. Ahmad Fauzi, 42 santri wisudawan, wali santri',
      'Ahad, 15 Juni 2026 pukul 08.00 WIB',
      'Aula Utama Pesantren, Jombang, Jawa Timur',
      'Syukur atas tuntas hafalan santri',
      'Pembacaan ayat suci, uji publik hafalan, prosesi wisuda',
      'KH. Ahmad Fauzi (Pengasuh)',
      'Hafal Al-Qur’an adalah awal tanggung jawab beramal.',
      'Melestarikan tradisi tahfidz dan menghasilkan generasi hafiz.',
      'Humas Pesantren',
      '08123456789',
      'website',
    ];

    const csvContent = [
      headers.join(','),
      exampleRow.map((v) => `"${v.replace(/"/g, '""')}"`).join(','),
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', 'template_rilis_berita.csv');
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDownloadExcelTemplate = () => {
    const headers = [
      'Nama Pesantren',
      'Apa kegiatannya (What)',
      'Siapa yang terlibat (Who)',
      'Kapan (When)',
      'Di mana (Where)',
      'Mengapa (Why)',
      'Bagaimana (How)',
      'Nama Narasumber',
      'Inti Pernyataan Narasumber',
      'Signifikansi & Dampak',
      'Kontak Person',
      'Kontak Telepon',
      'Format Publikasi',
    ];
    const exampleRow = [
      'Pondok Pesantren Darul Ulum Jombang',
      "Wisuda Tahfidz Al-Qur'an 30 Juz Angkatan ke-12 dan Haflah Akhirussanah",
      'Pengasuh KH. Ahmad Fauzi, 42 santri wisudawan, ratusan wali santri, Kepala Kemenag Kabupaten',
      'Ahad, 15 Juni 2026 pukul 08.00 hingga 12.00 WIB',
      'Aula Utama Pondok Pesantren, Jombang, Jawa Timur',
      "Sebagai wujud syukur atas tuntasnya hafalan santri sekaligus menguatkan tradisi keilmuan",
      "Acara diawali pembacaan ayat suci, uji publik sambung ayat, prosesi pengalungan gordon wisuda",
      'KH. Ahmad Fauzi (Pengasuh Pesantren)',
      "Menghafal Al-Qur’an bukan garis akhir, melainkan awal tanggung jawab beramal.",
      'Melestarikan tradisi tahfidz, menghasilkan generasi hafiz sebagai teladan masyarakat.',
      'Humas Pondok Pesantren Darul Ulum Jombang',
      '08123456789',
      'website',
    ];

    const ws = XLSX.utils.aoa_to_sheet([headers, exampleRow]);

    // Set column widths
    const colWidths = headers.map((h) => ({ wch: Math.max(h.length, 20) + 5 }));
    ws['!cols'] = colWidths;

    // Style header row
    const ref = ws['!ref'];
    if (ref) {
      const headerRange = XLSX.utils.decode_range(ref);
      for (let col = headerRange.s.c; col <= headerRange.e.c; col++) {
        const cellRef = XLSX.utils.encode_col(col) + '1';
        if (ws[cellRef]) {
          ws[cellRef].s = {
            font: { bold: true, color: { rgb: 'FFFFFF' } },
            fill: { fgColor: { rgb: '10B981' } },
            alignment: { horizontal: 'center', vertical: 'center', wrapText: true },
            border: {
              top: { style: 'thin', color: { rgb: '059669' } },
              bottom: { style: 'thin', color: { rgb: '059669' } },
              left: { style: 'thin', color: { rgb: '059669' } },
              right: { style: 'thin', color: { rgb: '059669' } },
            },
          };
        }
      }
    }

    // Style example row
    if (ref) {
      const headerRange = XLSX.utils.decode_range(ref);
      for (let col = headerRange.s.c; col <= headerRange.e.c; col++) {
        const cellRef = XLSX.utils.encode_col(col) + '2';
        if (ws[cellRef]) {
          ws[cellRef].s = {
            font: { color: { rgb: '374151' } },
            fill: { fgColor: { rgb: 'F0FDF4' } },
            alignment: { horizontal: 'left', vertical: 'center', wrapText: true },
            border: {
              top: { style: 'thin', color: { rgb: 'D1D5DB' } },
              bottom: { style: 'thin', color: { rgb: 'D1D5DB' } },
              left: { style: 'thin', color: { rgb: 'D1D5DB' } },
              right: { style: 'thin', color: { rgb: 'D1D5DB' } },
            },
          };
        }
      }
    }

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Template Rilis Berita');

    XLSX.writeFile(wb, 'Template_Rilis_Berita_Pesantren.xlsx');
  };

  const handleImportTemplate = (file: File) => {
    setImportError(null);
    setIsImporting(true);

    const fileName = file.name.toLowerCase();

    if (fileName.endsWith('.xlsx') || fileName.endsWith('.xls')) {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const arrayBuffer = e.target?.result as ArrayBuffer;
          const workbook = XLSX.read(arrayBuffer, { type: 'array' });
          const sheetName = workbook.SheetNames[0];
          const worksheet = workbook.Sheets[sheetName];
          const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

          if (!jsonData || jsonData.length < 2) {
            setImportError('File Excel kosong atau tidak memiliki data.');
            setIsImporting(false);
            return;
          }

          const headers = jsonData[0] as string[];
          const values = jsonData[1] as string[];

          const headerMap: Record<string, string> = {
            'Nama Pesantren': 'pesantrenName',
            'Apa kegiatannya (What)': 'what',
            'Siapa yang terlibat (Who)': 'who',
            'Kapan (When)': 'when',
            'Di mana (Where)': 'where',
            'Mengapa (Why)': 'why',
            'Bagaimana (How)': 'how',
            'Nama Narasumber': 'quoteSpeaker',
            'Inti Pernyataan Narasumber': 'quoteText',
            'Signifikansi & Dampak': 'signifikansi',
            'Kontak Person': 'kontakPerson',
            'Kontak Telepon': 'kontakPhone',
            'Format Publikasi': 'format',
          };

          const formData: Partial<NewsFormData> = {};
          headers.forEach((header, index) => {
            const normalizedHeader = header.trim();
            const fieldName = headerMap[normalizedHeader];
            const value = values?.[index] || '';

            if (fieldName === 'pesantrenName') {
              setPesantrenName(value);
            } else if (fieldName === 'format') {
              if (['website', 'press_release', 'social_media'].includes(value)) {
                setFormat(value as OutputFormat);
              }
            } else if (fieldName) {
              formData[fieldName as keyof NewsFormData] = value;
            }
          });

          setFormData((prev) => ({ ...prev, ...formData }));
          setMobileTab('form');
        } catch (err) {
          setImportError(
            err instanceof Error ? err.message : 'Gagal mengimpor file Excel.'
          );
        } finally {
          setIsImporting(false);
        }
      };
      reader.onerror = () => {
        setImportError('Gagal membaca file Excel.');
        setIsImporting(false);
      };
      reader.readAsArrayBuffer(file);
    } else {
      // CSV fallback
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const text = e.target?.result as string;
          const lines = text.split('\n').filter((line) => line.trim());

          if (lines.length < 2) {
            setImportError('File CSV kosong atau tidak memiliki data.');
            setIsImporting(false);
            return;
          }

          const headerLine = lines[0];
          const headers = headerLine.split(',').map((h) => h.trim().replace(/"/g, ''));

          const dataLine = lines[1];
          const values = parseCSVLine(dataLine);

          const formData: Partial<NewsFormData> = {};
          headers.forEach((header, index) => {
            const value = values[index] || '';
            switch (header) {
              case 'pesantrenName':
                setPesantrenName(value);
                break;
              case 'what':
                formData.what = value;
                break;
              case 'who':
                formData.who = value;
                break;
              case 'when':
                formData.when = value;
                break;
              case 'where':
                formData.where = value;
                break;
              case 'why':
                formData.why = value;
                break;
              case 'how':
                formData.how = value;
                break;
              case 'quoteSpeaker':
                formData.quoteSpeaker = value;
                break;
              case 'quoteText':
                formData.quoteText = value;
                break;
              case 'signifikansi':
                formData.signifikansi = value;
                break;
              case 'kontakPerson':
                formData.kontakPerson = value;
                break;
              case 'kontakPhone':
                formData.kontakPhone = value;
                break;
              case 'format':
                if (['website', 'press_release', 'social_media'].includes(value)) {
                  setFormat(value as OutputFormat);
                }
                break;
            }
          });

          setFormData((prev) => ({ ...prev, ...formData }));
          setMobileTab('form');
        } catch (err) {
          setImportError(
            err instanceof Error ? err.message : 'Gagal mengimpor file template.'
          );
        } finally {
          setIsImporting(false);
        }
      };
      reader.onerror = () => {
        setImportError('Gagal membaca file.');
        setIsImporting(false);
      };
      reader.readAsText(file);
    }
  };

  function parseCSVLine(line: string): string[] {
    const result: string[] = [];
    let current = '';
    let inQuotes = false;

    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (char === ',' && !inQuotes) {
        result.push(current);
        current = '';
      } else {
        current += char;
      }
    }
    result.push(current);
    return result;
  }

  const pushToHistory = (
    articleVariants: GeneratedArticle[],
    usedFormat: OutputFormat,
    usedFormData: NewsFormData
  ) => {
    const newItem: NewsHistoryItem = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: new Date().toISOString(),
      pesantrenName: pesantrenName.trim(),
      format: usedFormat,
      selectedVariantIndex: 0,
      articleVariants,
      formData: { ...usedFormData },
    };
    setActiveHistoryId(newItem.id);
    setHistory((prev) => [newItem, ...prev].slice(0, MAX_HISTORY_ITEMS));
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.what.trim()) return;

    setError(null);
    setIsGenerating(true);
    setMobileTab('result');

    try {
      const response = await fetch('/api/generate-news', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pesantrenName,
          formData,
          format,
        }),
      });

      const data = await parseApiResponse<{ articles: GeneratedArticle[] }>(
        response,
        'Gagal menyusun berita.'
      );
      const generated = data.articles;
      setArticleVariants(generated);
      setCurrentArticle(generated[0] || null);
      setSelectedVariantIndex(0);
      pushToHistory(generated, format, formData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan saat menghubungi server.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleRefine = async (action: RefineAction) => {
    if (!currentArticle) return;

    setError(null);
    setRefiningAction(action);

    try {
      const response = await fetch('/api/refine-news', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentArticle,
          pesantrenName,
          action,
        }),
      });

      const data = await parseApiResponse<{ article: GeneratedArticle }>(
        response,
        'Gagal menyempurnakan berita.'
      );

      const nextFormat: OutputFormat =
        action === 'ig_caption'
          ? 'social_media'
          : action === 'formal'
          ? 'press_release'
          : format;

      const refined = data.article;
      setCurrentArticle(refined);
      setArticleVariants([refined]);
      setSelectedVariantIndex(0);
      setFormat(nextFormat);
      pushToHistory([refined], nextFormat, formData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyempurnakan berita.');
    } finally {
      setRefiningAction(null);
    }
  };

  const handleSelectVariantIndex = (index: number) => {
    setSelectedVariantIndex(index);
    setCurrentArticle(articleVariants[index] || null);
    if (activeHistoryId) {
      setHistory((prev) =>
        prev.map((item) =>
          item.id === activeHistoryId ? { ...item, selectedVariantIndex: index } : item
        )
      );
    }
  };

  const handleCopyArticle = async () => {
    if (!currentArticle) return;
    const textToCopy = formatArticleForClipboard(currentArticle, selectedVariantIndex);

    try {
      await navigator.clipboard.writeText(textToCopy);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = textToCopy;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }

    setCopiedRecently(true);
    setToastMessage('Teks berhasil disalin!');
  };

  const handleSelectHistory = (item: NewsHistoryItem) => {
    setArticleVariants(item.articleVariants);
    setCurrentArticle(item.articleVariants[item.selectedVariantIndex || 0] || null);
    setSelectedVariantIndex(item.selectedVariantIndex || 0);
    setFormat(item.format);
    setFormData(item.formData);
    if (item.pesantrenName) {
      setPesantrenName(item.pesantrenName);
    }
    setActiveHistoryId(item.id);
    setError(null);
    setMobileTab('result');
    resultSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleDeleteHistory = (id: string) => {
    setHistory((prev) => prev.filter((item) => item.id !== id));
    if (activeHistoryId === id) {
      setActiveHistoryId(null);
    }
  };

  const handleClearHistory = () => {
    setHistory([]);
    setActiveHistoryId(null);
  };

  const scrollToSection = (ref: React.RefObject<HTMLDivElement | null>) => {
    ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="min-h-screen bg-[#FAFAF9] text-stone-900">
      {/* Top Bar: 3-zone contract, <=56px height */}
      <header className="sticky top-0 z-30 border-b border-stone-200/90 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          {/* Zone 1: Brand Title */}
          <a
            href="#top"
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-emerald-700"
          >
            <img
              src="/icon.svg"
              alt="Logo Asisten Humas Pesantren"
              className="h-7 w-7 rounded-lg"
            />
            <span className="font-editorial text-base font-semibold tracking-tight text-stone-950 sm:text-lg">
              Asisten Humas Pesantren
            </span>
          </a>

          {/* Zone 2: Clean Text Navigation Links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-stone-600">
            <button
              type="button"
              onClick={() => scrollToSection(formSectionRef)}
              className="whitespace-nowrap shrink-0 transition-colors hover:text-emerald-900 hover:underline underline-offset-4 cursor-pointer"
            >
              Formulir 5W+1H
            </button>
            <button
              type="button"
              onClick={() => scrollToSection(resultSectionRef)}
              className="whitespace-nowrap shrink-0 transition-colors hover:text-emerald-900 hover:underline underline-offset-4 cursor-pointer"
            >
              Hasil Berita
            </button>
            <button
              type="button"
              onClick={() => scrollToSection(historySectionRef)}
              className="whitespace-nowrap shrink-0 transition-colors hover:text-emerald-900 hover:underline underline-offset-4 cursor-pointer"
            >
              Riwayat ({history.length})
            </button>
          </nav>

          {/* Zone 3: Single Primary Action (Install PWA) */}
          <div className="flex items-center shrink-0">
            <PWAInstallButton />
          </div>
        </div>
      </header>

      <main id="top" className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        {/* Page Masthead */}
        <section className="mb-6 border-b border-stone-200 pb-6 sm:mb-8">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold tracking-wider text-amber-800 uppercase">
                Meja Redaksi Jurnalistik Pesantren
              </p>
              <h1 className="mt-1 font-editorial text-2xl font-semibold tracking-tight text-stone-950 sm:text-3xl">
                Asisten Humas Pesantren - Generator Rilis Berita
              </h1>
            </div>
            <p className="max-w-md text-sm leading-relaxed text-stone-600">
              Olah fakta 5W+1H menjadi naskah berita baku sesuai PUEBI, siaran pers media massa,
              hingga caption media sosial yang hangat dan berwibawa.
            </p>
          </div>
        </section>

        {/* Mobile Segmented Switcher */}
        <div className="mb-5 grid grid-cols-3 gap-1 rounded-xl border border-stone-200 bg-stone-100/90 p-1 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileTab('form')}
            className={`min-h-[44px] rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              mobileTab === 'form'
                ? 'bg-white text-emerald-900 shadow-sm'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            Formulir
          </button>
          <button
            type="button"
            onClick={() => setMobileTab('result')}
            className={`min-h-[44px] rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              mobileTab === 'result'
                ? 'bg-white text-emerald-900 shadow-sm'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            Hasil Berita
          </button>
          <button
            type="button"
            onClick={() => setMobileTab('history')}
            className={`min-h-[44px] rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap tabular-nums cursor-pointer ${
              mobileTab === 'history'
                ? 'bg-white text-emerald-900 shadow-sm'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            Riwayat ({history.length})
          </button>
        </div>

        {/* Desktop 2-Column Workspace / Mobile Tabbed Workspace */}
        <div className="grid grid-cols-1 gap-7 lg:grid-cols-12 lg:items-start">
          {/* Left Column: 5W+1H Form */}
          <div
            ref={formSectionRef}
            className={`lg:col-span-5 ${mobileTab === 'form' ? 'block' : 'hidden lg:block'}`}
          >
            <NewsForm
              pesantrenName={pesantrenName}
              onPesantrenNameChange={setPesantrenName}
              formData={formData}
              onFormChange={handleFormChange}
              format={format}
              onFormatChange={setFormat}
              onSubmit={handleGenerate}
              onFillExample={handleFillExample}
              onClearForm={handleClearForm}
              onDownloadTemplate={handleDownloadTemplate}
              onDownloadExcelTemplate={handleDownloadExcelTemplate}
              onImportTemplate={handleImportTemplate}
              isGenerating={isGenerating}
              isImporting={isImporting}
              importError={importError}
              isOnline={isOnline}
            />
          </div>

          {/* Right Column: Result Viewer + History */}
          <div className="space-y-6 lg:col-span-7">
            <div
              ref={resultSectionRef}
              className={mobileTab === 'result' ? 'block' : 'hidden lg:block'}
            >
              <ArticleViewer
                article={currentArticle}
                articleVariants={articleVariants}
                selectedVariantIndex={selectedVariantIndex}
                onSelectVariantIndex={handleSelectVariantIndex}
                format={format}
                pesantrenName={pesantrenName}
                isLoading={isGenerating}
                refiningAction={refiningAction}
                error={error}
                onCopy={handleCopyArticle}
                copiedRecently={copiedRecently}
                onRefine={handleRefine}
                isOnline={isOnline}
              />
            </div>

            <div
              ref={historySectionRef}
              className={mobileTab === 'history' ? 'block' : 'hidden lg:block'}
            >
              <HistoryPanel
                history={history}
                activeHistoryId={activeHistoryId}
                onSelectHistory={handleSelectHistory}
                onDeleteHistory={handleDeleteHistory}
                onClearHistory={handleClearHistory}
              />
            </div>
          </div>
        </div>
      </main>

      <footer className="mt-12 border-t border-stone-200 bg-white py-6">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 text-xs text-stone-500 sm:flex-row sm:px-6 lg:px-8">
          <span>Asisten Humas Pesantren — Pengolah Rilis Berita Jurnalistik PUEBI</span>
          <span>Data lembaga &amp; 5 riwayat terakhir tersimpan aman di peramban Anda.</span>
        </div>
      </footer>

      {/* Toast Notification: Teks berhasil disalin! */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-xl bg-emerald-900 px-4 py-3 text-sm font-medium text-white shadow-lg"
        >
          <CheckCircle2 className="h-4 w-4 text-amber-300" aria-hidden="true" />
          <span>{toastMessage}</span>
        </div>
      )}

      <OfflineIndicator />
    </div>
  );
}
