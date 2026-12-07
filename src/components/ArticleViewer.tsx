import React from 'react';
import {
  Check,
  Copy,
  FileCheck2,
  Instagram,
  Loader2,
  Minimize2,
  Newspaper,
  Scale,
} from 'lucide-react';
import type { GeneratedArticle, OutputFormat, RefineAction } from '../types';

interface ArticleViewerProps {
  article: GeneratedArticle | null;
  articleVariants: GeneratedArticle[];
  selectedVariantIndex: number;
  onSelectVariantIndex: (index: number) => void;
  format: OutputFormat;
  pesantrenName: string;
  isLoading: boolean;
  refiningAction: RefineAction | null;
  error: string | null;
  onCopy: () => void;
  copiedRecently: boolean;
  onRefine: (action: RefineAction) => void;
  isOnline: boolean;
}

const FORMAT_LABELS: Record<OutputFormat, string> = {
  website: 'Berita Website',
  press_release: 'Siaran Pers Media Massa',
  social_media: 'Caption Media Sosial',
};

const VARIANT_LABELS: Record<number, string> = {
  0: 'Varian A — Sudut Kebaikan & Manfaat',
  1: 'Varian B — Sudut Proses & Pelaksanaan',
  2: 'Varian C — Sudut Narasumber & Pesan',
};

const VARIANT_SUBTITLES: Record<number, string> = {
  0: 'Mekankan manfaat bagi pesantren, santri, dan masyarakat',
  1: 'Mekankan alur acara dan detail pelaksanaan dari awal hingga akhir',
  2: 'Mekankan kutipan narasumber, sambutan, dan pesan moral',
};

export const ArticleViewer: React.FC<ArticleViewerProps> = ({
  article,
  articleVariants,
  selectedVariantIndex,
  onSelectVariantIndex,
  format,
  pesantrenName,
  isLoading,
  refiningAction,
  error,
  onCopy,
  copiedRecently,
  onRefine,
  isOnline,
}) => {
  if (error) {
    const needsReload = error.toLowerCase().includes('muat ulang');
    return (
      <div
        role="alert"
        className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-900"
      >
        <p className="font-semibold">Terjadi Kendala Pemrosesan</p>
        <p className="mt-1 leading-relaxed text-red-800">{error}</p>
        {needsReload && (
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-4 inline-flex min-h-[40px] items-center rounded-xl bg-red-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-red-950 cursor-pointer"
          >
            Muat Ulang Halaman
          </button>
        )}
      </div>
    );
  }

  if (isLoading && articleVariants.length === 0) {
    return (
      <div className="rounded-2xl border border-stone-200 bg-white p-6 sm:p-8">
        <div className="flex items-center gap-3 text-emerald-900">
          <Loader2 className="h-5 w-5 animate-spin text-emerald-700" aria-hidden="true" />
          <span className="text-sm font-semibold">
            Menyusun tiga varian naskah berita sesuai kaidah PUEBI...
          </span>
        </div>
        <div className="mt-6 space-y-4 animate-pulse">
          <div className="h-4 w-1/3 rounded bg-stone-200" />
          <div className="h-8 w-5/6 rounded bg-stone-200" />
          <div className="h-24 w-full rounded bg-stone-100" />
          <div className="h-24 w-full rounded bg-stone-100" />
        </div>
      </div>
    );
  }

  if (!article || articleVariants.length === 0) {
    return (
      <div className="rounded-2xl border border-stone-200 bg-white p-6 sm:p-10 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-800">
          <Newspaper className="h-6 w-6" aria-hidden="true" />
        </div>
        <h2 className="mt-4 font-editorial text-xl font-semibold text-stone-900">
          Meja Redaksi Humas Pesantren
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-stone-600">
          Lengkapi formulir fakta 5W+1H di sebelah kiri, pilih format publikasi, lalu klik{' '}
          <strong className="font-semibold text-stone-800">Susun Rilis Berita</strong>. Tiga varian
          naskah dengan sudut pandang berbeda akan tampil di sini.
        </p>

        <div className="mx-auto mt-8 grid max-w-lg grid-cols-1 gap-3 border-t border-stone-100 pt-6 text-left sm:grid-cols-3">
          <div>
            <p className="text-xs font-semibold text-emerald-900">01. Tiga Varian Berita</p>
            <p className="mt-1 text-xs leading-relaxed text-stone-500">
              Satu kegiatan dijadikan tiga naskah dengan sudut pandang berbeda.
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold text-emerald-900">02. Tanpa Batas Panjang</p>
            <p className="mt-1 text-xs leading-relaxed text-stone-500">
              Setiap varian ditulis sepanjang dan detail mungkin.
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold text-emerald-900">03. Standar Nasional</p>
            <p className="mt-1 text-xs leading-relaxed text-stone-500">
              Gaya berita ala Kompas, Tempo, dan Detik.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const activeVariant = articleVariants[selectedVariantIndex] || article;
  const activeTitle =
    activeVariant.titles[0] || activeVariant.titles[0] || '';
  const institutionLabel = pesantrenName.trim() || 'Humas Pesantren';
  const isBusy = isLoading || refiningAction !== null;

  return (
    <div className="space-y-4">
      {/* Pemilihan Varian Berita */}
      <section className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-stone-900">
            Pilih Varian Berita ({articleVariants.length})
          </h2>
          <span className="text-xs text-stone-500">
            Setiap varian punya sudut pandang yang berbeda
          </span>
        </div>

        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
          {articleVariants.map((variant, idx) => {
            const isSelected = idx === selectedVariantIndex;
            const preview =
              variant.lead.length > 90
                ? variant.lead.slice(0, 90) + '…'
                : variant.lead;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => onSelectVariantIndex(idx)}
                className={`flex flex-col gap-2 rounded-xl border p-3 text-left transition-all cursor-pointer ${
                  isSelected
                    ? 'border-emerald-700 bg-emerald-50/70 shadow-sm'
                    : 'border-stone-200 bg-white hover:border-stone-300 hover:bg-stone-50'
                }`}
              >
                <div className="flex items-start gap-2">
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                      isSelected
                        ? 'bg-emerald-800 text-white'
                        : 'bg-stone-100 text-stone-600'
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <span className="text-xs font-semibold text-stone-800 leading-tight">
                    {VARIANT_LABELS[idx] || `Varian ${idx + 1}`}
                  </span>
                </div>
                <p className="text-xs text-stone-600 leading-relaxed">
                  {VARIANT_SUBTITLES[idx] || ''}
                </p>
                <p className="mt-1 text-sm text-stone-700 font-medium italic leading-relaxed">
                  "{preview}"
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Kotak Baca Artikel (Varian Terpilih) */}
      <article className="relative rounded-2xl border border-stone-200 bg-white p-6 sm:p-8">
        {isBusy && (
          <div className="absolute inset-0 z-10 flex items-center justify-center rounded-2xl bg-white/80 backdrop-blur-[1px]">
            <div className="flex items-center gap-2.5 rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-sm font-medium text-emerald-900 shadow-sm">
              <Loader2 className="h-4 w-4 animate-spin text-emerald-700" aria-hidden="true" />
              <span>Menyempurnakan naskah...</span>
            </div>
          </div>
        )}

        {/* Metadata unboxed */}
        <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500">
          <span className="font-semibold text-emerald-800">{FORMAT_LABELS[format]}</span>
          <span aria-hidden="true">·</span>
          <span>{institutionLabel}</span>
        </div>

        {/* Judul Aktif */}
        <h3 className="mt-3 font-editorial text-2xl font-semibold leading-tight text-stone-950 sm:text-[28px]">
          {activeTitle}
        </h3>

        <div className="my-5 border-t border-stone-100" />

        {/* Isi Berita dengan ukuran measure optimal */}
        <div className="max-w-prose space-y-4 text-[15px] leading-[1.75] text-stone-800 sm:text-base">
          <p className="font-medium text-stone-900">
            {activeVariant.dateline ? (
              <span className="font-semibold tracking-wide text-emerald-900">
                {activeVariant.dateline}{' '}
              </span>
            ) : null}
            {activeVariant.lead}
          </p>

          {activeVariant.bodyParagraphs.map((paragraph, index) => (
            <p key={index} className="whitespace-pre-line">
              {paragraph}
            </p>
          ))}

          {activeVariant.quoteBlock && activeVariant.quoteBlock.trim() !== '' && (
            <blockquote className="my-6 border-y border-amber-200/80 bg-amber-50/40 px-4 py-4 font-editorial text-base italic leading-relaxed text-stone-900">
              {activeVariant.quoteBlock}
            </blockquote>
          )}

          {activeVariant.hashtags && activeVariant.hashtags.length > 0 && (
            <p className="pt-2 text-sm font-medium leading-relaxed text-emerald-800">
              {activeVariant.hashtags
                .map((tag) => (tag.startsWith('#') ? tag : `#${tag}`))
                .join(' ')}
            </p>
          )}
        </div>

        {/* Tombol Salin Utama */}
        <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-stone-100 pt-5">
          <button
            type="button"
            onClick={onCopy}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-emerald-800 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-900 active:scale-[0.99] whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copiedRecently ? (
              <>
                <Check className="h-4 w-4" aria-hidden="true" />
                <span>Tersalin</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" aria-hidden="true" />
                <span>Salin Berita</span>
              </>
            )}
          </button>

          <span className="inline-flex items-center gap-1.5 text-xs text-stone-500">
            <FileCheck2 className="h-3.5 w-3.5 text-amber-700" aria-hidden="true" />
            <span>Siap tempel ke CMS, Word, atau WhatsApp</span>
          </span>
        </div>
      </article>

      {/* Tombol Aksi Cepat di Bawah Hasil */}
      <section className="rounded-2xl border border-stone-200 bg-white p-4 sm:p-5">
        <p className="text-xs font-semibold text-stone-600">Sesuaikan Gaya Naskah</p>
        <div className="mt-3 flex flex-wrap gap-2.5">
          <button
            type="button"
            disabled={isBusy || !isOnline}
            onClick={() => onRefine('shorter')}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-stone-200 bg-stone-50 px-4 py-2 text-xs font-semibold text-stone-800 transition-colors hover:border-emerald-700/40 hover:bg-emerald-50/60 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Minimize2 className="h-3.5 w-3.5 text-emerald-800" aria-hidden="true" />
            <span>Buat Lebih Singkat</span>
          </button>

          <button
            type="button"
            disabled={isBusy || !isOnline}
            onClick={() => onRefine('formal')}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-stone-200 bg-stone-50 px-4 py-2 text-xs font-semibold text-stone-800 transition-colors hover:border-emerald-700/40 hover:bg-emerald-50/60 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Scale className="h-3.5 w-3.5 text-emerald-800" aria-hidden="true" />
            <span>Buat Lebih Formal</span>
          </button>

          <button
            type="button"
            disabled={isBusy || !isOnline}
            onClick={() => onRefine('ig_caption')}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-amber-300/70 bg-amber-50/60 px-4 py-2 text-xs font-semibold text-amber-950 transition-colors hover:bg-amber-100/70 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Instagram className="h-3.5 w-3.5 text-amber-800" aria-hidden="true" />
            <span>Buatkan Caption IG dari Berita Ini</span>
          </button>
        </div>
      </section>
    </div>
  );
};
