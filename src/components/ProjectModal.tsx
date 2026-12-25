import React, { useEffect } from 'react';
import { Award, ExternalLink, GraduationCap, Layers, Sparkles, User, X } from 'lucide-react';
import { SCHOOL_DIVISION_META, VETREN_2D_URL } from '../school/exhibitionProjects';
import type { ExhibitionProject } from '../school/types';

interface ProjectModalProps {
  project: ExhibitionProject | null;
  onClose: () => void;
}

export const ProjectModal: React.FC<ProjectModalProps> = ({ project, onClose }) => {
  useEffect(() => {
    if (!project) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [project, onClose]);

  if (!project) return null;

  const divMeta = SCHOOL_DIVISION_META[project.schoolDivision];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-modal-title"
      data-testid="project-modal"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/78 p-3 sm:p-5"
    >
      <div
        dir="rtl"
        className="relative w-full max-w-2xl max-h-[88vh] flex flex-col rounded-2xl bg-[#0a101d] border border-white/15 shadow-2xl overflow-hidden text-right"
      >
        {/* Top school-colored accent bar */}
        <div
          className="h-1.5 w-full shrink-0"
          style={{
            background: `linear-gradient(90deg, ${divMeta.skirtHex}, ${project.primaryHex}, ${divMeta.trimHex})`,
          }}
        />

        {/* Header */}
        <div className="flex items-start justify-between gap-2.5 px-3.5 sm:px-5 pt-3.5 sm:pt-4 pb-3 border-b border-white/10 bg-[#0d1526]">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={`inline-flex items-center gap-1 px-2 sm:px-2.5 py-0.5 rounded-lg border text-[10px] sm:text-[11px] font-bold ${divMeta.badgeClass}`}
              >
                <GraduationCap className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{divMeta.label}</span>
              </span>
              <span className="inline-flex items-center px-2 py-0.5 rounded-lg bg-white/8 border border-white/10 text-[10px] sm:text-[11px] font-medium text-slate-200">
                {project.categoryLabel}
              </span>
              {project.badgeLabel && (
                <span className="inline-flex items-center px-2 py-0.5 rounded-lg bg-white/5 border border-white/10 text-[10px] sm:text-[11px] text-slate-300">
                  {project.badgeLabel}
                </span>
              )}
            </div>
            <h2
              id="project-modal-title"
              className="text-sm sm:text-lg font-extrabold text-white leading-snug break-words"
            >
              {project.detailHeading || project.title}
            </h2>
            <p
              className="text-xs sm:text-sm font-medium leading-relaxed break-words"
              style={{ color: project.primaryHex }}
            >
              {project.detailHook || project.subtitle}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="بستن جزئیات پروژه"
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-white/8 hover:bg-white/18 border border-white/12 flex items-center justify-center text-slate-200 shrink-0 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-3.5 sm:px-5 py-3.5 sm:py-4 space-y-4 sm:space-y-5">
          {/* Prominent 1-Click 2D Exhibition Site Banner */}
          <div className="rounded-xl p-3 sm:p-3.5 bg-gradient-to-l from-sky-500/18 via-indigo-500/14 to-slate-900 border border-sky-400/35 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5 sm:gap-3">
            <div className="space-y-0.5 min-w-0">
              <p className="text-xs sm:text-sm font-bold text-white flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-sky-300 shrink-0" aria-hidden="true" />
                <span>مشاهده عکس‌ها، ویدیو و فایل ارائه این پروژه</span>
              </p>
              <p className="text-[11px] text-slate-300 leading-relaxed">
                برای تماشای کامل گالری تصاویر، دمو ویدیویی و جزئیات در سایت اصلی نمایشگاه ۲بعدی کلیک کنید.
              </p>
            </div>
            <a
              href={VETREN_2D_URL}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="open-2d-exhibition-link"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 font-extrabold text-xs whitespace-nowrap shrink-0 transition-colors shadow-lg shadow-sky-500/20"
            >
              <span>ورود به نمایشگاه ۲بعدی</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>

          {/* Overview */}
          <section className="space-y-2">
            <h3 className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-sky-400" aria-hidden="true" />
              <span>معرفی پروژه</span>
            </h3>
            <div className="space-y-2 text-xs sm:text-sm text-slate-200 leading-7">
              {project.overviewParagraphs.map((para, idx) => (
                <p key={idx}>{para}</p>
              ))}
            </div>
          </section>

          {/* Key Highlights */}
          {project.highlights.length > 0 && (
            <section className="space-y-2.5">
              <h3 className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                <Award className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
                <span>ویژگی‌ها و دستاوردهای شاخص</span>
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {project.highlights.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl p-3 bg-white/[0.04] border border-white/10 space-y-1"
                  >
                    <h4 className="text-xs font-bold text-white">{item.title}</h4>
                    <p className="text-[11px] sm:text-xs text-slate-300 leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Capabilities */}
          {project.capabilities.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {project.capabilities.map((cap, idx) => (
                <span
                  key={idx}
                  className="px-2.5 py-1 rounded-lg bg-white/6 border border-white/10 text-[11px] font-medium text-slate-200"
                >
                  {cap}
                </span>
              ))}
            </div>
          )}

          {/* Creator Card */}
          <section className="rounded-xl p-3.5 bg-[#0f172a] border border-white/12 flex items-center gap-3.5">
            <div
              className="w-11 h-11 rounded-xl flex items-center justify-center font-extrabold text-base text-white shrink-0 border border-white/20"
              style={{ backgroundColor: divMeta.skirtHex }}
            >
              {project.creator.monogram || <User className="w-5 h-5" />}
            </div>
            <div className="min-w-0 space-y-0.5">
              <p className="text-xs sm:text-sm font-bold text-white">{project.creator.fullName}</p>
              <p className="text-[11px] text-slate-300">
                {project.creator.gradeAndMajor}
                {project.creator.role ? ` • ${project.creator.role}` : ''}
              </p>
              {project.creator.bio && (
                <p className="text-[11px] text-slate-400 leading-relaxed">{project.creator.bio}</p>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
