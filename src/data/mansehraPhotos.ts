export interface MansehraPhoto {
  id: string;
  src: string;
  labelEn: string;
  labelUr: string;
  altEn: string;
  altUr: string;
  /** CSS object-position tuned so landmarks, signs, and photo credits stay visible when cropped. */
  objectPosition: string;
}

export const MANSEHRA_PHOTOS: Record<
  | 'babusar'
  | 'bypass'
  | 'darband'
  | 'naran'
  | 'shinkiari'
  | 'shogran'
  | 'hillTop',
  MansehraPhoto
> = {
  babusar: {
    id: 'babusar',
    src: '/assets/aistudio/babu_sir_54909d04.jpg',
    labelEn: 'On the way to Babusar',
    labelUr: 'بابو سر کے راستے پر',
    altEn: 'On the way to Babusar — river valley and pine mountains seen from a car window',
    altUr: 'بابو سر کے راستے پر — گاڑی کی کھڑکی سے دریا اور پہاڑی وادی کا منظر',
    objectPosition: '50% 56%',
  },
  bypass: {
    id: 'bypass',
    src: '/assets/aistudio/bypass_mansehra_ff3b82c0.jpg',
    labelEn: 'Mansehra Bypass',
    labelUr: 'مانسہرہ بائی پاس',
    altEn: 'Mansehra Bypass — hillside road overlooking Mansehra city under dramatic clouds',
    altUr: 'مانسہرہ بائی پاس — گھنے بادلوں تلے مانسہرہ شہر کا نظارہ اور سڑک',
    objectPosition: '50% 72%',
  },
  darband: {
    id: 'darband',
    src: '/assets/aistudio/darband_5de82a60.jpg',
    labelEn: 'Darband',
    labelUr: 'دربند',
    altEn: 'Darband — aerial view of Darband town beside the green lake',
    altUr: 'دربند — سرسبز جھیل کے کنارے دربند شہر کا فضائی منظر',
    objectPosition: '50% 24%',
  },
  naran: {
    id: 'naran',
    src: '/assets/aistudio/naran_7b3940d2.jpg',
    labelEn: 'Naran',
    labelUr: 'ناران',
    altEn: 'Naran — evening view of Naran town lights beneath snow-dusted mountain peaks',
    altUr: 'ناران — برف پوش پہاڑوں کے دامن میں شام کے وقت ناران کی روشنیاں',
    objectPosition: '50% 45%',
  },
  shinkiari: {
    id: 'shinkiari',
    src: '/assets/aistudio/shinkayri_2856b56a.jpg',
    labelEn: 'Shinkiari',
    labelUr: 'شنکیاری',
    altEn: 'Shinkiari — sunlit snow-capped mountain range behind pine-covered hills',
    altUr: 'شنکیاری — دیودار کے جنگلات کے پیچھے دھوپ میں چمکتے برفانی پہاڑ',
    objectPosition: '50% 50%',
  },
  shogran: {
    id: 'shogran',
    src: '/assets/aistudio/shogran_491343aa.jpg',
    labelEn: 'Shogran',
    labelUr: 'شوگران',
    altEn: 'Shogran — snow-covered mountain village at sunrise beneath glowing peaks',
    altUr: 'شوگران — طلوعِ آفتاب کے وقت برف سے ڈھکا شوگران گاؤں اور پہاڑ',
    objectPosition: '50% 42%',
  },
  hillTop: {
    id: 'hillTop',
    src: '/assets/aistudio/Mansehra_hill_top_764b5c35.jpeg',
    labelEn: 'Mansehra Hill Top',
    labelUr: 'مانسہرہ ہل ٹاپ',
    altEn: 'Mansehra Hill Top — grassy ridge featuring the large white MANSEHRA sign',
    altUr: 'مانسہرہ ہل ٹاپ — پہاڑی کی چوٹی پر نمایاں سفید مانسہرہ کا سائن بورڈ',
    objectPosition: '50% 38%',
  },
};

export const EXPLORE_MANSEHRA_LIST: MansehraPhoto[] = [
  MANSEHRA_PHOTOS.hillTop,
  MANSEHRA_PHOTOS.babusar,
  MANSEHRA_PHOTOS.naran,
  MANSEHRA_PHOTOS.shogran,
  MANSEHRA_PHOTOS.darband,
  MANSEHRA_PHOTOS.bypass,
  MANSEHRA_PHOTOS.shinkiari,
];
