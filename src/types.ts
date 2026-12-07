export type OutputFormat = 'website' | 'press_release' | 'social_media';

export type RefineAction = 'shorter' | 'formal' | 'ig_caption';

export interface NewsFormData {
  what: string;
  who: string;
  when: string;
  where: string;
  why: string;
  how: string;
  quoteSpeaker: string;
  quoteText: string;
  signifikansi: string;
  kontakPerson: string;
  kontakPhone: string;
}

export interface GeneratedArticle {
  titles: string[];
  dateline: string;
  lead: string;
  bodyParagraphs: string[];
  quoteBlock: string;
  hashtags: string[];
}

export interface NewsHistoryItem {
  id: string;
  createdAt: string;
  pesantrenName: string;
  format: OutputFormat;
  selectedVariantIndex: number;
  articleVariants: GeneratedArticle[];
  formData: NewsFormData;
}
