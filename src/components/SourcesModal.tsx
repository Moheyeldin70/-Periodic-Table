import React, { useEffect } from 'react';
import { motion } from 'motion/react';
import { X, BookOpen, ExternalLink, AlertCircle, ShieldCheck } from 'lucide-react';
import {
  SCIENTIFIC_DATA_UPDATED,
  SCIENTIFIC_REFERENCES,
  STANDARD_CONDITIONS_LABEL,
} from '../data/scientificData';
import { Language } from '../types/element';

interface SourcesModalProps {
  lang: Language;
  onClose: () => void;
}

export const SourcesModal: React.FC<SourcesModalProps> = ({ lang, onClose }) => {
  const isAr = lang === 'ar';

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.16 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-6 bg-slate-950/65 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="sources-modal-title"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.97, y: 14 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.98, y: 10 }}
        transition={{ duration: 0.2 }}
        className="w-full h-dvh sm:h-auto sm:max-w-3xl sm:max-h-[88vh] overflow-y-auto rounded-none sm:rounded-2xl bg-white dark:bg-slate-900 border-0 sm:border sm:border-slate-200 dark:sm:border-slate-800 shadow-2xl text-slate-900 dark:text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 px-5 py-3.5 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <BookOpen className="w-4 h-4 text-sky-600 dark:text-sky-400" />
            <h2 id="sources-modal-title" className="text-base font-semibold">
              {isAr ? 'المصادر العلمية ومعايير البيانات' : 'Scientific Sources & Data Standards'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            aria-label={isAr ? 'إغلاق' : 'Close'}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-6 text-sm">
          {/* Conventions Summary */}
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/35 p-4 space-y-2">
            <div className="flex items-center gap-2 font-semibold text-slate-900 dark:text-slate-100">
              <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>{isAr ? 'الظروف القياسية والوحدات' : 'Standard Conditions, Units & Conventions'}</span>
            </div>
            <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              <li>
                <strong>{isAr ? 'الظروف القياسية:' : 'Standard conditions:'}</strong>{' '}
                {STANDARD_CONDITIONS_LABEL} for physical state classifications.
              </li>
              <li>
                <strong>{isAr ? 'الأوزان الذرية:' : 'Atomic weights:'}</strong>{' '}
                Standard atomic weights (u) follow IUPAC CIAAW. Radioactive elements without a terrestrial isotopic composition display the bracketed mass number{' '}
                <code className="font-mono-tabular px-1 py-0.5 rounded bg-slate-200/70 dark:bg-slate-700/70">[A]</code>{' '}
                of their longest-lived known isotope.
              </li>
              <li>
                <strong>{isAr ? 'أنصاف الأقطار الذرية:' : 'Atomic radius definition:'}</strong>{' '}
                Uses a single consistent calculated SCF radius basis (Clementi et al., pm) for Z=1–86. Elements Z=87–118 are marked <em>Unavailable</em> rather than mixing incompatible van der Waals or empirical definitions.
              </li>
              <li>
                <strong>{isAr ? 'الميل الإلكتروني:' : 'Electron affinity sign convention:'}</strong>{' '}
                Exothermic-positive (kJ/mol released when a neutral atom captures an electron). Elements whose negative ions are unbound (EA ≤ 0) are explicitly labeled <em>Unbound</em> instead of zero.
              </li>
              <li>
                <strong>{isAr ? 'الكثافة والحرارة:' : 'Density & temperature comparisons:'}</strong>{' '}
                Densities reported in g/L (gases) are normalized to g/cm³ (1 g/L = 0.001 g/cm³) before comparison bars are scaled. Phase transitions are compared strictly in Kelvin (K).
              </li>
              <li className="text-slate-500 dark:text-slate-400">
                Dataset reviewed: <span className="font-mono-tabular font-semibold">{SCIENTIFIC_DATA_UPDATED}</span>
              </li>
            </ul>
          </section>

          {/* Reference Registry */}
          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {isAr ? 'المراجع العلمية المعتمدة' : 'Authoritative Reference Registry'}
            </h3>
            <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
              {SCIENTIFIC_REFERENCES.map((ref) => (
                <div key={ref.id} className="p-3.5 bg-white dark:bg-slate-900 flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex flex-wrap items-baseline gap-x-2">
                      <span className="font-semibold text-slate-900 dark:text-slate-100 text-xs sm:text-sm">
                        {ref.shortTitle}
                      </span>
                      <span className="text-[11px] font-mono-tabular text-slate-500 dark:text-slate-400">
                        {ref.edition}
                      </span>
                    </div>
                    <p className="text-xs text-slate-700 dark:text-slate-300 font-medium">
                      {ref.title}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                      {ref.covers}
                    </p>
                  </div>
                  <a
                    href={ref.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-sky-600 dark:text-sky-400 hover:underline shrink-0"
                  >
                    <span>Source</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              ))}
            </div>
          </section>

          {/* Known Limitations */}
          <section className="rounded-xl border border-amber-300/60 dark:border-amber-700/50 bg-amber-50/70 dark:bg-amber-950/25 p-4 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-800 dark:text-amber-300">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{isAr ? 'ملاحظات وحدود معروفة' : 'Known Scientific & Dataset Limitations'}</span>
            </div>
            <ul className="text-xs text-amber-900/85 dark:text-amber-200/85 space-y-1 list-disc list-inside leading-relaxed">
              <li>Superheavy elements (Z=104–118) have extremely short half-lives; most bulk physical properties are theoretical predictions or unavailable.</li>
              <li>Astatine (85) and Tennessine (117) show disputed metalloid/halogen/metal classifications across literature; both are flagged explicitly in their profiles.</li>
              <li>Metallic character and qualitative reactivity scores in Trends Explorer are educational indicators, not standalone SI constants.</li>
              <li>Electron shell diagrams depict simplified Bohr principal levels (K–Q), not 3D quantum-mechanical orbital probability densities.</li>
              <li>Extended scientific notes and quiz prompts are currently complete in English with Arabic navigation/labels; element names, etymology, discovery, and uses retain all 12 languages.</li>
            </ul>
          </section>
        </div>
      </motion.div>
    </motion.div>
  );
};
