import React from 'react';
import { Download, Eraser, FileSpreadsheet, FileText, Globe, Loader2, Megaphone, Send, Share2, Upload } from 'lucide-react';
import type { NewsFormData, OutputFormat } from '../types';

interface NewsFormProps {
  pesantrenName: string;
  onPesantrenNameChange: (value: string) => void;
  formData: NewsFormData;
  onFormChange: (field: keyof NewsFormData, value: string) => void;
  format: OutputFormat;
  onFormatChange: (format: OutputFormat) => void;
  onSubmit: (e: React.FormEvent) => void;
  onFillExample: () => void;
  onClearForm: () => void;
  onDownloadTemplate: () => void;
  onDownloadExcelTemplate: () => void;
  onImportTemplate: (file: File) => void;
  isGenerating: boolean;
  isImporting: boolean;
  importError: string | null;
  isOnline: boolean;
}

const FORMAT_OPTIONS: Array<{
  id: OutputFormat;
  label: string;
  subtitle: string;
  icon: React.FC<{ className?: string }>;
}> = [
  {
    id: 'website',
    label: 'Berita Website / Portal Resmi',
    subtitle: 'Gaya Straight News jurnalistik, struktur piramida terbalik.',
    icon: Globe,
  },
  {
    id: 'press_release',
    label: 'Siaran Pers Media Massa',
    subtitle: 'Format Press Release formal untuk redaksi dan wartawan.',
    icon: Megaphone,
  },
  {
    id: 'social_media',
    label: 'Caption Media Sosial',
    subtitle: 'Instagram & Facebook, hangat, ringkas, emoji secukupnya & tagar.',
    icon: Share2,
  },
];

export const NewsForm: React.FC<NewsFormProps> = ({
  pesantrenName,
  onPesantrenNameChange,
  formData,
  onFormChange,
  format,
  onFormatChange,
  onSubmit,
  onFillExample,
  onClearForm,
  onDownloadTemplate,
  onDownloadExcelTemplate,
  onImportTemplate,
  isGenerating,
  isImporting,
  importError,
  isOnline,
}) => {
  const inputBase =
    'w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 transition-colors focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/15';

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      {/* Pengaturan Identitas Lembaga */}
      <section className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <label htmlFor="pesantrenName" className="text-sm font-semibold text-stone-900">
            Nama Pesantren <span className="font-normal text-stone-500">(Opsional)</span>
          </label>
          <span className="text-xs text-emerald-800">Tersimpan otomatis di perangkat ini</span>
        </div>
        <input
          id="pesantrenName"
          type="text"
          value={pesantrenName}
          onChange={(e) => onPesantrenNameChange(e.target.value)}
          placeholder="Contoh: Pondok Pesantren Darul Ulum Jombang"
          className={`${inputBase} mt-2.5 min-h-[44px]`}
        />
      </section>

      {/* Formulir 5W+1H */}
      <section className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-4">
          <div>
            <h2 className="font-editorial text-lg font-semibold text-stone-900">
              Data Fakta 5W+1H
            </h2>
            <p className="mt-0.5 text-xs text-stone-500">
              Isi poin fakta kegiatan agar naskah akurat dan sesuai PUEBI.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onFillExample}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs font-medium text-stone-700 transition-colors hover:bg-stone-100 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileText className="h-3.5 w-3.5 text-emerald-800" aria-hidden="true" />
              <span>Isi Contoh</span>
            </button>
            <button
              type="button"
              onClick={onClearForm}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-600 transition-colors hover:bg-stone-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Eraser className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Bersihkan</span>
            </button>
            <button
              type="button"
              onClick={onDownloadTemplate}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs font-medium text-stone-700 transition-colors hover:bg-stone-100 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5 text-emerald-800" aria-hidden="true" />
              <span>Unduh Template</span>
            </button>
            <button
              type="button"
              onClick={onDownloadExcelTemplate}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs font-medium text-stone-700 transition-colors hover:bg-stone-100 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-green-600" aria-hidden="true" />
              <span>Unduh Excel</span>
            </button>
            <label
              htmlFor="import-template"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs font-medium text-stone-700 transition-colors hover:bg-stone-100 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5 text-emerald-800" aria-hidden="true" />
              <span>Impor Template</span>
              <input
                id="import-template"
                type="file"
                accept=".csv,.xlsx,.xls"
                onChange={(e) => {
                  const file = e.target?.files?.[0];
                  if (file) {
                    onImportTemplate(file);
                  }
                  e.target.value = '';
                }}
                className="sr-only"
              />
            </label>
            {importError && (
              <span className="text-xs text-red-600 mt-1 block">{importError}</span>
            )}
          </div>
        </div>

        <div className="mt-5 space-y-4">
          <div>
            <label htmlFor="field-what" className="block text-sm font-semibold text-stone-800">
              What — Apa kegiatannya? <span className="text-amber-700">*</span>
            </label>
            <input
              id="field-what"
              type="text"
              required
              value={formData.what}
              onChange={(e) => onFormChange('what', e.target.value)}
              placeholder="Contoh: Wisuda Tahfidz Al-Qur'an 30 Juz Angkatan ke-12 dan Haflah Akhirussanah"
              className={`${inputBase} mt-1.5 min-h-[44px]`}
            />
          </div>

          <div>
            <label htmlFor="field-who" className="block text-sm font-semibold text-stone-800">
              Who — Siapa saja yang terlibat atau hadir?
            </label>
            <input
              id="field-who"
              type="text"
              value={formData.who}
              onChange={(e) => onFormChange('who', e.target.value)}
              placeholder="Contoh: Pengasuh KH. Ahmad Fauzi, 45 santri wisudawan, wali santri, dan Kepala Kemenag"
              className={`${inputBase} mt-1.5 min-h-[44px]`}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="field-when" className="block text-sm font-semibold text-stone-800">
                When — Kapan waktunya?
              </label>
              <input
                id="field-when"
                type="text"
                value={formData.when}
                onChange={(e) => onFormChange('when', e.target.value)}
                placeholder="Contoh: Ahad, 15 Juni 2026 pukul 08.00 WIB"
                className={`${inputBase} mt-1.5 min-h-[44px]`}
              />
            </div>

            <div>
              <label htmlFor="field-where" className="block text-sm font-semibold text-stone-800">
                Where — Di mana lokasinya?
              </label>
              <input
                id="field-where"
                type="text"
                value={formData.where}
                onChange={(e) => onFormChange('where', e.target.value)}
                placeholder="Contoh: Aula Utama Pesantren, Jombang, Jawa Timur"
                className={`${inputBase} mt-1.5 min-h-[44px]`}
              />
            </div>
          </div>

          <div>
            <label htmlFor="field-why" className="block text-sm font-semibold text-stone-800">
              Why — Mengapa kegiatan diadakan / tujuannya?
            </label>
            <textarea
              id="field-why"
              rows={2}
              value={formData.why}
              onChange={(e) => onFormChange('why', e.target.value)}
              placeholder="Contoh: Bentuk syukur atas khatamnya hafalan santri sekaligus menguatkan tradisi keilmuan Al-Qur'an"
              className={`${inputBase} mt-1.5 resize-y`}
            />
          </div>

          <div>
            <label htmlFor="field-how" className="block text-sm font-semibold text-stone-800">
              How — Bagaimana jalannya acara &amp; poin penting sambutan?
            </label>
            <textarea
              id="field-how"
              rows={3}
              value={formData.how}
              onChange={(e) => onFormChange('how', e.target.value)}
              placeholder="Contoh: Acara dibuka pembacaan ayat suci, dilanjutkan uji publik hafalan, prosesi penyematan mahkota, dan mauidhoh hasanah pengasuh tentang adab penghafal Al-Qur'an"
              className={`${inputBase} mt-1.5 resize-y`}
            />
          </div>

          {/* Signifikansi / Dampak Kegiatan */}
          <div className="rounded-xl border border-stone-200 bg-stone-50/70 p-4">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-sm font-semibold text-stone-800">
                Signifikansi &amp; Dampak <span className="font-normal text-stone-500">(Opsional)</span>
              </span>
              <span className="text-xs text-stone-500">Mengapa kegiatan ini penting bagi pesantren dan masyarakat</span>
            </div>
            <div className="mt-3">
              <label htmlFor="field-signifikansi" className="sr-only">
                Signifikansi
              </label>
              <textarea
                id="field-signifikansi"
                rows={2}
                value={formData.signifikansi}
                onChange={(e) => onFormChange('signifikansi', e.target.value)}
                placeholder="Contoh: Melestarikan tradisi tahfidz, menghasilkan generasi hafiz yang menjadi teladan, dan memperkuat keilmuan Al-Qur'an di kalangan santri"
                className={`${inputBase} mt-1.5 resize-y`}
              />
            </div>
          </div>

          {/* Kontak Person */}
          <div className="rounded-xl border border-stone-200 bg-stone-50/70 p-4">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-sm font-semibold text-stone-800">
                Kontak Person <span className="font-normal text-stone-500">(Opsional)</span>
              </span>
              <span className="text-xs text-stone-500">Untuk konfirmasi siaran pers</span>
            </div>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-5">
              <div className="sm:col-span-2">
                <label htmlFor="field-kontak-person" className="sr-only">
                  Nama &amp; jabatan kontak
                </label>
                <input
                  id="field-kontak-person"
                  type="text"
                  value={formData.kontakPerson}
                  onChange={(e) => onFormChange('kontakPerson', e.target.value)}
                  placeholder="Nama dan jabatan kontak Humas"
                  className={`${inputBase} min-h-[44px]`}
                />
              </div>
              <div className="sm:col-span-3">
                <label htmlFor="field-kontak-phone" className="sr-only">
                  Nomor telepon kontak
                </label>
                <input
                  id="field-kontak-phone"
                  type="text"
                  value={formData.kontakPhone}
                  onChange={(e) => onFormChange('kontakPhone', e.target.value)}
                  placeholder="Nomor telepon atau email"
                  className={`${inputBase} min-h-[44px]`}
                />
              </div>
            </div>
          </div>

          {/* Kutipan Tokoh Opsional */}
          <div className="rounded-xl border border-stone-200 bg-stone-50/70 p-4">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-sm font-semibold text-stone-800">
                Kutipan Tokoh <span className="font-normal text-stone-500">(Opsional)</span>
              </span>
              <span className="text-xs text-stone-500">Menjadi kutipan langsung</span>
            </div>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-5">
              <div className="sm:col-span-2">
                <label htmlFor="field-quote-speaker" className="sr-only">
                  Nama Narasumber
                </label>
                <input
                  id="field-quote-speaker"
                  type="text"
                  value={formData.quoteSpeaker}
                  onChange={(e) => onFormChange('quoteSpeaker', e.target.value)}
                  placeholder="Nama & jabatan narasumber"
                  className={`${inputBase} min-h-[44px]`}
                />
              </div>
              <div className="sm:col-span-3">
                <label htmlFor="field-quote-text" className="sr-only">
                  Inti Pernyataan
                </label>
                <input
                  id="field-quote-text"
                  type="text"
                  value={formData.quoteText}
                  onChange={(e) => onFormChange('quoteText', e.target.value)}
                  placeholder="Inti pernyataan atau pesan yang disampaikan"
                  className={`${inputBase} min-h-[44px]`}
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Opsi Format Output */}
      <section className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6">
        <h2 className="font-editorial text-lg font-semibold text-stone-900">Format Rilis Berita</h2>
        <p className="mt-0.5 text-xs text-stone-500">
          Pilih saluran publikasi untuk menyesuaikan gaya penulisan.
        </p>

        <div className="mt-4 grid grid-cols-1 gap-2.5" role="radiogroup" aria-label="Format Output Berita">
          {FORMAT_OPTIONS.map((option) => {
            const Icon = option.icon;
            const active = format === option.id;
            return (
              <button
                key={option.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => onFormatChange(option.id)}
                className={`flex min-h-[56px] w-full items-start gap-3.5 rounded-xl border p-3.5 text-left transition-all cursor-pointer ${
                  active
                    ? 'border-emerald-700 bg-emerald-50/70 ring-1 ring-emerald-700/20'
                    : 'border-stone-200 bg-white hover:border-stone-300 hover:bg-stone-50/70'
                }`}
              >
                <div
                  className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                    active
                      ? 'bg-emerald-800 text-white'
                      : 'bg-stone-100 text-stone-600'
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold text-stone-900">{option.label}</div>
                  <div className="mt-0.5 text-xs leading-relaxed text-stone-600">
                    {option.subtitle}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <button
          type="submit"
          disabled={isGenerating || isImporting || !isOnline || !formData.what.trim()}
          className="mt-5 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-800 px-5 py-3 text-sm font-semibold text-white shadow-sm transition-all hover:bg-emerald-900 active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-stone-300 disabled:text-stone-600 cursor-pointer"
        >
          {isImporting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>Sedang Mengimpor Template...</span>
            </>
          ) : isGenerating ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>Sedang Menyusun Naskah PUEBI...</span>
            </>
          ) : (
            <>
              <Send className="h-4 w-4" aria-hidden="true" />
              <span>Susun Rilis Berita</span>
            </>
          )}
        </button>
      </section>
    </form>
  );
};
