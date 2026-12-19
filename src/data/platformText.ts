import { Language } from '../types/element';

export interface PlatformLabels {
  navTrends: string;
  navLearn: string;
  navAssistant: string;
  navMolecules: string;
  navToolkit: string;
  navMore: string;
  filters: string;
  favorites: string;
  recent: string;
  collections: string;
  sources: string;
  clearAll: string;
  close: string;
  bohrCaveat: string;
  atomicStructure: string;
  isotopesAndCounts: string;
  scientificProperties: string;
  dataProvenance: string;
  compareAddElement: string;
  compareClear: string;
  compareChartTitle: string;
  compareDifferences: string;
  trendsTitle: string;
  trendsSubtitle: string;
  learnTitle: string;
  learnSubtitle: string;
  assistantTitle: string;
  assistantSubtitle: string;
  assistantPlaceholder: string;
  assistantSend: string;
  assistantDisclaimer: string;
}

const EN_LABELS: PlatformLabels = {
  navTrends: 'Trends',
  navLearn: 'Learn',
  navAssistant: 'AI Tutor',
  navMolecules: 'Molecules',
  navToolkit: 'Toolkit',
  navMore: 'More',
  filters: 'Filters',
  favorites: 'Favorites',
  recent: 'Recently Viewed',
  collections: 'Collections',
  sources: 'Scientific Sources',
  clearAll: 'Clear all',
  close: 'Close',
  bohrCaveat:
    'Educational representation: Bohr shell diagrams illustrate principal energy levels (K–Q) and electron counts, not quantum-mechanical orbitals or exact electron paths.',
  atomicStructure: 'Atomic Structure & Electron Distribution',
  isotopesAndCounts: 'Protons, Neutrons, Electrons & Isotopes',
  scientificProperties: 'Extended Scientific Properties',
  dataProvenance: 'Data Sources & Provenance',
  compareAddElement: 'Add Element',
  compareClear: 'Reset',
  compareChartTitle: 'Normalized Property Profile',
  compareDifferences: 'Key Quantitative Differences',
  trendsTitle: 'Periodic Trends Explorer',
  trendsSubtitle: 'Explore how atomic properties vary across periods and down groups using consistent scientific definitions.',
  learnTitle: 'Chemistry Learning Center',
  learnSubtitle: 'Interactive flashcards, progressive quizzes, and mastery tracking built on all 118 elements.',
  assistantTitle: 'AI Chemistry Assistant',
  assistantSubtitle: 'Optional tutor grounded in verified element records and recognized chemistry references.',
  assistantPlaceholder: 'Ask a chemistry question (e.g. Why is sodium more reactive than neon?)',
  assistantSend: 'Ask',
  assistantDisclaimer:
    'Responses distinguish established scientific facts from simplified educational explanations. Verify lab procedures independently; this assistant never provides unsafe experimental instructions.',
};

const AR_LABELS: PlatformLabels = {
  navTrends: 'الاتجاهات',
  navLearn: 'التعلّم',
  navAssistant: 'المساعد',
  navMolecules: 'الجزيئات',
  navToolkit: 'الأدوات',
  navMore: 'المزيد',
  filters: 'تصفية',
  favorites: 'المفضلة',
  recent: 'شوهد مؤخراً',
  collections: 'المجموعات',
  sources: 'المصادر العلمية',
  clearAll: 'مسح الكل',
  close: 'إغلاق',
  bohrCaveat:
    'نموذج تعليمي مبسّط: يوضح مخطط بور مستويات الطاقة الرئيسية (K–Q) وأعداد الإلكترونات فقط، ولا يمثل المدارات الكمومية أو المسارات الفعلية للإلكترونات.',
  atomicStructure: 'البنية الذرية وتوزيع الإلكترونات',
  isotopesAndCounts: 'البروتونات والنيوترونات والإلكترونات والنظائر',
  scientificProperties: 'الخواص العلمية الموسّعة',
  dataProvenance: 'المصادر العلمية ودقة البيانات',
  compareAddElement: 'إضافة عنصر',
  compareClear: 'إعادة ضبط',
  compareChartTitle: 'مخطط مقارنة مُعاير للخواص',
  compareDifferences: 'أبرز الفروقات الكمية',
  trendsTitle: 'مستكشف الاتجاهات الدورية',
  trendsSubtitle: 'استكشف كيف تتغير الخواص الذرية عبر الدورات والمجموعات وفق تعريفات ووحدات علمية متسقة.',
  learnTitle: 'مركز تعلّم الكيمياء',
  learnSubtitle: 'بطاقات تعليمية تفاعلية واختبارات متدرجة الصعوبة وتتبع للتقدم لجميع العناصر الـ118.',
  assistantTitle: 'مساعد الكيمياء الذكي',
  assistantSubtitle: 'مساعد اختياري يستند إلى بيانات التطبيق الموثقة والمراجع الكيميائية المعتمدة.',
  assistantPlaceholder: 'اسأل سؤالاً في الكيمياء (مثال: لماذا الصوديوم أكثر نشاطاً من النيون؟)',
  assistantSend: 'إرسال',
  assistantDisclaimer:
    'يميز المساعد بين الحقائق العلمية الثابتة والشروحات التعليمية المبسطة، ولا يقدم تعليمات تجريبية غير آمنة.',
};

const PARTIAL_NAV: Partial<Record<Language, Partial<PlatformLabels>>> = {
  fr: { navTrends: 'Tendances', navLearn: 'Apprendre', navAssistant: 'Tuteur IA', filters: 'Filtres', favorites: 'Favoris', recent: 'Récents', collections: 'Collections', sources: 'Sources' },
  es: { navTrends: 'Tendencias', navLearn: 'Aprender', navAssistant: 'Tutor IA', filters: 'Filtros', favorites: 'Favoritos', recent: 'Recientes', collections: 'Colecciones', sources: 'Fuentes' },
  de: { navTrends: 'Trends', navLearn: 'Lernen', navAssistant: 'KI-Tutor', filters: 'Filter', favorites: 'Favoriten', recent: 'Zuletzt', collections: 'Sammlungen', sources: 'Quellen' },
  ja: { navTrends: '周期傾向', navLearn: '学習', navAssistant: 'AI講師', filters: '絞り込み', favorites: 'お気に入り', recent: '最近表示', collections: 'コレクション', sources: '出典' },
  zh: { navTrends: '周期趋势', navLearn: '学习', navAssistant: 'AI助教', filters: '筛选', favorites: '收藏', recent: '最近查看', collections: '合集', sources: '数据来源' },
  ru: { navTrends: 'Тренды', navLearn: 'Обучение', navAssistant: 'ИИ-гид', filters: 'Фильтры', favorites: 'Избранное', recent: 'Недавние', collections: 'Коллекции', sources: 'Источники' },
  pt: { navTrends: 'Tendências', navLearn: 'Aprender', navAssistant: 'Tutor IA', filters: 'Filtros', favorites: 'Favoritos', recent: 'Recentes', collections: 'Coleções', sources: 'Fontes' },
  ko: { navTrends: '주기 경향', navLearn: '학습', navAssistant: 'AI 튜터', filters: '필터', favorites: '즐겨찾기', recent: '최근 본 항목', collections: '컬렉션', sources: '출처' },
  it: { navTrends: 'Tendenze', navLearn: 'Impara', navAssistant: 'Tutor IA', filters: 'Filtri', favorites: 'Preferiti', recent: 'Recenti', collections: 'Raccolte', sources: 'Fonti' },
  hi: { navTrends: 'प्रवृत्तियाँ', navLearn: 'सीखें', navAssistant: 'AI ट्यूटर', filters: 'फ़िल्टर', favorites: 'पसंदीदा', recent: 'हाल के', collections: 'संग्रह', sources: 'स्रोत' },
};

export function getPlatformLabels(language: Language): PlatformLabels {
  if (language === 'ar') return AR_LABELS;
  const overrides = PARTIAL_NAV[language];
  return overrides ? { ...EN_LABELS, ...overrides } : EN_LABELS;
}
