export const APP_NAME_AR = 'الوليد جروب';
export const APP_NAME_EN = 'Al Waleed Group';

export type Gov = { slug: string; ar: string; en: string };

export const GOVERNORATES: Gov[] = [
  { slug: 'cairo', ar: 'القاهرة', en: 'Cairo' },
  { slug: 'giza', ar: 'الجيزة', en: 'Giza' },
  { slug: 'alexandria', ar: 'الإسكندرية', en: 'Alexandria' },
  { slug: 'dakahlia', ar: 'الدقهلية', en: 'Dakahlia' },
  { slug: 'red-sea', ar: 'البحر الأحمر', en: 'Red Sea' },
  { slug: 'beheira', ar: 'البحيرة', en: 'Beheira' },
  { slug: 'fayoum', ar: 'الفيوم', en: 'Fayoum' },
  { slug: 'gharbia', ar: 'الغربية', en: 'Gharbia' },
  { slug: 'ismailia', ar: 'الإسماعيلية', en: 'Ismailia' },
  { slug: 'monufia', ar: 'المنوفية', en: 'Monufia' },
  { slug: 'minya', ar: 'المنيا', en: 'Minya' },
  { slug: 'qalyubia', ar: 'القليوبية', en: 'Qalyubia' },
  { slug: 'new-valley', ar: 'الوادي الجديد', en: 'New Valley' },
  { slug: 'suez', ar: 'السويس', en: 'Suez' },
  { slug: 'aswan', ar: 'أسوان', en: 'Aswan' },
  { slug: 'asyut', ar: 'أسيوط', en: 'Asyut' },
  { slug: 'beni-suef', ar: 'بني سويف', en: 'Beni Suef' },
  { slug: 'port-said', ar: 'بورسعيد', en: 'Port Said' },
  { slug: 'damietta', ar: 'دمياط', en: 'Damietta' },
  { slug: 'sharqia', ar: 'الشرقية', en: 'Sharqia' },
  { slug: 'south-sinai', ar: 'جنوب سيناء', en: 'South Sinai' },
  { slug: 'kafr-el-sheikh', ar: 'كفر الشيخ', en: 'Kafr El Sheikh' },
  { slug: 'matrouh', ar: 'مطروح', en: 'Matrouh' },
  { slug: 'luxor', ar: 'الأقصر', en: 'Luxor' },
  { slug: 'qena', ar: 'قنا', en: 'Qena' },
  { slug: 'north-sinai', ar: 'شمال سيناء', en: 'North Sinai' },
  { slug: 'sohag', ar: 'سوهاج', en: 'Sohag' },
];

export const govLabel = (slug: string | null | undefined, lang: 'ar' | 'en') => {
  const g = GOVERNORATES.find((x) => x.slug === slug);
  return g ? g[lang] : (slug || '');
};

export const PAY_TYPES = [
  { value: 'daily', ar: 'يومي', en: 'Daily' },
  { value: 'monthly', ar: 'شهري', en: 'Monthly' },
  { value: 'per_job', ar: 'بالمهمة', en: 'Per job' },
] as const;

export const payTypeLabel = (v: string, lang: 'ar' | 'en') => {
  const p = PAY_TYPES.find((x) => x.value === v);
  return p ? p[lang] : v;
};

export const BUSINESS_TYPES = [
  { value: 'company', ar: 'شركة', en: 'Company' },
  { value: 'workshop', ar: 'ورشة', en: 'Workshop' },
  { value: 'factory', ar: 'مصنع', en: 'Factory' },
  { value: 'shop', ar: 'متجر', en: 'Shop' },
  { value: 'individual', ar: 'فرد', en: 'Individual' },
] as const;

export const businessLabel = (v: string | null, lang: 'ar' | 'en') => {
  const b = BUSINESS_TYPES.find((x) => x.value === v);
  return b ? b[lang] : (v || '');
};

export const APP_STATUS = {
  pending: { ar: 'قيد المراجعة', en: 'Pending' },
  accepted: { ar: 'مقبول', en: 'Accepted' },
  rejected: { ar: 'مرفوض', en: 'Rejected' },
  withdrawn: { ar: 'مسحوب', en: 'Withdrawn' },
} as const;

export const statusLabel = (v: string, lang: 'ar' | 'en') => {
  const s = (APP_STATUS as Record<string, { ar: string; en: string }>)[v];
  return s ? s[lang] : v;
};

export const REPORT_REASONS = [
  { value: 'fake', ar: 'إعلان وهمي أو محتال', en: 'Fake or scam posting' },
  { value: 'abuse', ar: 'إساءة أو ألفاظ غير لائقة', en: 'Abusive language' },
  { value: 'wrong_info', ar: 'بيانات غير صحيحة', en: 'Wrong information' },
  { value: 'other', ar: 'سبب آخر', en: 'Other' },
] as const;
