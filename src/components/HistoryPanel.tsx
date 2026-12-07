import React from 'react';
import { Clock, RotateCcw, Trash2 } from 'lucide-react';
import type { NewsHistoryItem, OutputFormat } from '../types';

interface HistoryPanelProps {
  history: NewsHistoryItem[];
  activeHistoryId: string | null;
  onSelectHistory: (item: NewsHistoryItem) => void;
  onDeleteHistory: (id: string) => void;
  onClearHistory: () => void;
}

const FORMAT_LABELS: Record<OutputFormat, string> = {
  website: 'Berita Website',
  press_release: 'Siaran Pers',
  social_media: 'Caption Medsos',
};

function formatTimestamp(isoString: string): string {
  try {
    const date = new Date(isoString);
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  } catch {
    return '';
  }
}

export const HistoryPanel: React.FC<HistoryPanelProps> = ({
  history,
  activeHistoryId,
  onSelectHistory,
  onDeleteHistory,
  onClearHistory,
}) => {
  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6">
      <div className="flex items-center justify-between gap-2 border-b border-stone-100 pb-3.5">
        <div>
          <h2 className="font-editorial text-base font-semibold text-stone-900">
            Riwayat 5 Berita Terakhir
          </h2>
          <p className="mt-0.5 text-xs text-stone-500">
            Tersimpan lokal di peramban agar tidak hilang saat halaman ditutup.
          </p>
        </div>
        {history.length > 0 && (
          <button
            type="button"
            onClick={onClearHistory}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium text-stone-500 transition-colors hover:bg-stone-100 hover:text-stone-800 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Hapus Semua</span>
          </button>
        )}
      </div>

      {history.length === 0 ? (
        <div className="py-8 text-center">
          <Clock className="mx-auto h-6 w-6 text-stone-300" aria-hidden="true" />
          <p className="mt-2 text-xs text-stone-500">
            Belum ada riwayat rilis berita yang dibuat.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-stone-100">
          {history.map((item) => {
            const title =
              item.articleVariants[item.selectedVariantIndex || 0]?.titles[0] ||
              item.articleVariants[0]?.titles[0] ||
              item.formData.what;
            const isActive = item.id === activeHistoryId;

            return (
              <li key={item.id} className="py-3 first:pt-4 last:pb-0">
                <div
                  className={`flex items-start justify-between gap-3 rounded-xl p-2.5 transition-colors ${
                    isActive ? 'bg-emerald-50/70' : 'hover:bg-stone-50'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectHistory(item)}
                    className="min-w-0 flex-1 text-left cursor-pointer"
                  >
                    <p className="line-clamp-2 text-sm font-semibold text-stone-900">{title}</p>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-stone-500">
                      <span className="font-medium text-emerald-800">
                        {FORMAT_LABELS[item.format]}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{formatTimestamp(item.createdAt)}</span>
                      {item.pesantrenName ? (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="truncate max-w-[180px]">{item.pesantrenName}</span>
                        </>
                      ) : null}
                    </div>
                  </button>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onSelectHistory(item)}
                      title="Muat ulang berita ini"
                      aria-label="Muat ulang berita ini"
                      className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-stone-500 hover:bg-white hover:text-emerald-800 cursor-pointer"
                    >
                      <RotateCcw className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteHistory(item.id)}
                      title="Hapus dari riwayat"
                      aria-label="Hapus dari riwayat"
                      className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-stone-400 hover:bg-white hover:text-red-700 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
};
