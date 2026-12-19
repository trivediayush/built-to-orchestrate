import { useMemo, useState } from 'react';
import {
  Activity,
  ArrowRight,
  BookOpen,
  Compass,
  FileCode2,
  GitCompare,
  Layers,
  ShieldCheck,
  Terminal,
  Waypoints,
} from 'lucide-react';
import type { AppView, CourseModule, CurriculumSectionId, Lesson } from '../types/course';
import { useLanguage } from '../i18n/LanguageContext';
import { SECTION_LABELS, UI_TEXT, type BiText } from '../i18n/translations';
import { GitHubIcon } from './GitHubIcon';
import { OrchestrationDoodle } from './OrchestrationDoodle';

interface ExploreViewProps {
  modules: CourseModule[];
  lessonMap: Record<string, Lesson>;
  completedLessonIds: ReadonlySet<string>;
  activeLessonId: string;
  onNavigateView: (view: AppView) => void;
  onOpenLesson: (lessonId: string) => void;
}

type AudienceMode = 'simple' | 'tech';

const TRACK_ORDER: CurriculumSectionId[] = ['linux', 'networking', 'kubernetes', 'security'];

const TRACK_META: Record<
  CurriculumSectionId,
  {
    icon: typeof Terminal;
    simpleTitle: BiText;
    simpleSummary: BiText;
    techSummary: BiText;
    accentBar: string;
  }
> = {
  linux: {
    icon: Terminal,
    simpleTitle: {
      en: 'How a Single Computer Works Inside',
      hi: 'How a Single Computer Works Inside',
    },
    simpleSummary: {
      en: 'Think of Linux as the building manager of a computer: it decides who gets memory, which program runs next, and keeps files locked safely.',
      hi: 'Think of Linux as the building manager of a computer: it decides who gets memory, which program runs next, and keeps files locked safely.',
    },
    techSummary: {
      en: 'Kernel vs User Space, syscalls, PID 1 & signals, permissions, virtual memory, OOM Killer, and live Linux diagnostics (ss, lsof, tcpdump).',
      hi: 'Kernel vs User Space, syscalls, PID 1 & signals, permissions, virtual memory, OOM Killer, and live Linux diagnostics (ss, lsof, tcpdump).',
    },
    accentBar: '#F59E0B',
  },
  networking: {
    icon: Waypoints,
    simpleTitle: {
      en: 'How Data Travels & Shares Traffic',
      hi: 'How Data Travels & Shares Traffic',
    },
    simpleSummary: {
      en: 'Like a postal system paired with a smart traffic receptionist: messages find the right server address and busy crowds are routed to healthy counters.',
      hi: 'Like a postal system paired with a smart traffic receptionist: messages find the right server address and busy crowds are routed to healthy counters.',
    },
    techSummary: {
      en: 'TCP/TLS 1.3 handshakes, DNS, BGP, Linux network namespaces, veth pairs, iptables/eBPF, and L4/L7 Load Balancing with health checks & Anycast.',
      hi: 'TCP/TLS 1.3 handshakes, DNS, BGP, Linux network namespaces, veth pairs, iptables/eBPF, and L4/L7 Load Balancing with health checks & Anycast.',
    },
    accentBar: '#EA580C',
  },
  kubernetes: {
    icon: Layers,
    simpleTitle: {
      en: 'Running & Auto-Healing Apps at Scale',
      hi: 'Running & Auto-Healing Apps at Scale',
    },
    simpleSummary: {
      en: 'Containers pack each app like a sealed shipping box. Kubernetes acts as the smart port captain—adding copies during rush hour and replacing broken boxes automatically.',
      hi: 'Containers pack each app like a sealed shipping box. Kubernetes acts as the smart port captain—adding copies during rush hour and replacing broken boxes automatically.',
    },
    techSummary: {
      en: 'Namespaces, cgroups v2, Docker/Podman/containerd, etcd Raft, kube-scheduler, Deployments, Gateway API, CSI storage, K3s, EKS/AKS & SRE.',
      hi: 'Namespaces, cgroups v2, Docker/Podman/containerd, etcd Raft, kube-scheduler, Deployments, Gateway API, CSI storage, K3s, EKS/AKS & SRE.',
    },
    accentBar: '#C01874',
  },
  security: {
    icon: ShieldCheck,
    simpleTitle: {
      en: 'Locking Down Apps Against Intruders',
      hi: 'Locking Down Apps Against Intruders',
    },
    simpleSummary: {
      en: 'Just like airport security badges, luggage X-rays, and tamper seals—ensuring every app only opens the doors it actually needs.',
      hi: 'Just like airport security badges, luggage X-rays, and tamper seals—ensuring every app only opens the doors it actually needs.',
    },
    techSummary: {
      en: 'CKS hardening: RBAC least privilege, CIS kube-bench, Pod Security Admission, Cosign/SBOM supply chain, Falco eBPF, SPIFFE mTLS & forensics.',
      hi: 'CKS hardening: RBAC least privilege, CIS kube-bench, Pod Security Admission, Cosign/SBOM supply chain, Falco eBPF, SPIFFE mTLS & forensics.',
    },
    accentBar: '#7C3AED',
  },
};

export function ExploreView({
  modules,
  lessonMap,
  completedLessonIds,
  activeLessonId,
  onNavigateView,
  onOpenLesson,
}: ExploreViewProps) {
  const { t, getModuleTitle, getModuleAnalogy, getLessonTitle } = useLanguage();
  const [audience, setAudience] = useState<AudienceMode>('simple');
  const [selectedTrack, setSelectedTrack] = useState<CurriculumSectionId>('linux');

  const hasProgress = completedLessonIds.size > 0;

  const modulesByTrack = useMemo(() => {
    const grouped: Record<CurriculumSectionId, CourseModule[]> = {
      linux: [],
      networking: [],
      kubernetes: [],
      security: [],
    };
    for (const m of modules) {
      grouped[m.sectionId].push(m);
    }
    return grouped;
  }, [modules]);

  const activeTrackModules = modulesByTrack[selectedTrack];
  const activeTrackMeta = TRACK_META[selectedTrack];

  const pillars = [
    {
      id: 'learn' as AppView,
      icon: BookOpen,
      title: t(UI_TEXT.explore.pillars.lessonsTitle),
      desc:
        audience === 'simple'
          ? t(UI_TEXT.explore.pillars.lessonsDescSimple)
          : t(UI_TEXT.explore.pillars.lessonsDescTech),
      cta: t(UI_TEXT.explore.pillars.lessonsCta),
      accentBg: 'bg-[var(--color-marigold-soft)]',
      accentText: 'text-[var(--color-marigold-deep)]',
      onClick: () => onOpenLesson(activeLessonId),
    },
    {
      id: 'lab' as AppView,
      icon: Activity,
      title: t(UI_TEXT.explore.pillars.labsTitle),
      desc:
        audience === 'simple'
          ? t(UI_TEXT.explore.pillars.labsDescSimple)
          : t(UI_TEXT.explore.pillars.labsDescTech),
      cta: t(UI_TEXT.explore.pillars.labsCta),
      accentBg: 'bg-[var(--color-tangerine-soft)]',
      accentText: 'text-[var(--color-tangerine)]',
      onClick: () => onNavigateView('lab'),
    },
    {
      id: 'compare' as AppView,
      icon: GitCompare,
      title: t(UI_TEXT.explore.pillars.compareTitle),
      desc:
        audience === 'simple'
          ? t(UI_TEXT.explore.pillars.compareDescSimple)
          : t(UI_TEXT.explore.pillars.compareDescTech),
      cta: t(UI_TEXT.explore.pillars.compareCta),
      accentBg: 'bg-[var(--color-plum-soft)]',
      accentText: 'text-[var(--color-plum-deep)]',
      onClick: () => onNavigateView('compare'),
    },
    {
      id: 'cheatsheets' as AppView,
      icon: FileCode2,
      title: t(UI_TEXT.explore.pillars.cheatTitle),
      desc:
        audience === 'simple'
          ? t(UI_TEXT.explore.pillars.cheatDescSimple)
          : t(UI_TEXT.explore.pillars.cheatDescTech),
      cta: t(UI_TEXT.explore.pillars.cheatCta),
      accentBg: 'bg-[var(--color-orchid-soft)]',
      accentText: 'text-[var(--color-orchid-deep)]',
      onClick: () => onNavigateView('cheatsheets'),
    },
  ];

  return (
    <main className="view-soft-reveal max-w-[1380px] mx-auto px-3.5 sm:px-6 lg:px-8 py-4 sm:py-8 space-y-6 sm:space-y-10">
      {/* Hero Section: Immediate Clarity + Interactive Doodle */}
      <section className="card-paper rounded-2xl sm:rounded-3xl p-4 sm:p-8 lg:p-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 lg:gap-8 items-stretch">
          {/* Left: Proposition, Audience Switcher & Primary CTA (Locked Box Heights across EN/HI) */}
          <div className="lg:col-span-6 xl:col-span-7 flex flex-col justify-between gap-4 sm:gap-5">
            <div className="space-y-3 sm:space-y-4">
              <div className="text-[11px] sm:text-xs font-mono font-semibold text-[var(--color-plum-deep)] min-h-[18px] leading-[1.35]">
                {t(UI_TEXT.explore.kicker)}
              </div>

              <h1 className="text-[clamp(1.55rem,3.2vw,2.85rem)] font-bold tracking-tight leading-[1.18] text-[var(--color-ink)] sm:min-h-[124px] lg:min-h-[144px]">
                {t(UI_TEXT.explore.heroTitle)}
              </h1>

              {/* Audience Lens Switcher: Equal-width symmetric grid stops width jumps */}
              <div
                role="tablist"
                aria-label="Choose explanation style"
                className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[var(--color-cream)] border border-[var(--color-sand-strong)] max-w-xl"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={audience === 'simple'}
                  onClick={() => setAudience('simple')}
                  className={`h-8 sm:h-9 px-2 sm:px-3 rounded-lg text-[11px] sm:text-xs font-bold whitespace-nowrap leading-none inline-flex items-center justify-center border-[1.5px] transition-colors ${
                    audience === 'simple'
                      ? 'bg-[var(--color-marigold)] text-[#1f120a] border-[var(--color-btn-border)]'
                      : 'bg-transparent text-[var(--color-ink-body)] border-transparent hover:text-[var(--color-ink)]'
                  }`}
                >
                  <span className="sm:hidden truncate">
                    {t(UI_TEXT.explore.audienceSimple).split(' (')[0]}
                  </span>
                  <span className="hidden sm:inline truncate">
                    {t(UI_TEXT.explore.audienceSimple)}
                  </span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={audience === 'tech'}
                  onClick={() => setAudience('tech')}
                  className={`h-8 sm:h-9 px-2 sm:px-3 rounded-lg text-[11px] sm:text-xs font-bold whitespace-nowrap leading-none inline-flex items-center justify-center border-[1.5px] transition-colors ${
                    audience === 'tech'
                      ? 'bg-[var(--color-marigold)] text-[#1f120a] border-[var(--color-btn-border)]'
                      : 'bg-transparent text-[var(--color-ink-body)] border-transparent hover:text-[var(--color-ink)]'
                  }`}
                >
                  <span className="sm:hidden truncate">
                    {t(UI_TEXT.explore.audienceTech).split(' (')[0]}
                  </span>
                  <span className="hidden sm:inline truncate">
                    {t(UI_TEXT.explore.audienceTech)}
                  </span>
                </button>
              </div>

              <p className="text-[14px] sm:text-base leading-[1.55] text-[var(--color-ink-body)] max-w-2xl min-h-[68px] sm:min-h-[64px]">
                {audience === 'simple'
                  ? t(UI_TEXT.explore.heroSubtitleSimple)
                  : t(UI_TEXT.explore.heroSubtitleTech)}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-2.5 sm:gap-3 pt-1">
              <button
                type="button"
                onClick={() => onOpenLesson(activeLessonId)}
                className="tactile-btn w-full sm:w-auto inline-flex items-center justify-center gap-2 h-10 sm:h-11 sm:min-w-[186px] px-4 sm:px-5 rounded-xl bg-[var(--color-marigold)] text-sm font-bold text-[#1f120a] whitespace-nowrap leading-none"
              >
                <Compass className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{hasProgress ? t(UI_TEXT.explore.ctaResume) : t(UI_TEXT.explore.ctaStart)}</span>
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => onNavigateView('lab')}
                className="tactile-btn w-full sm:w-auto inline-flex items-center justify-center gap-2 h-10 sm:h-11 sm:min-w-[174px] px-4 sm:px-5 rounded-xl bg-[var(--color-paper)] text-sm font-bold text-[var(--color-ink)] whitespace-nowrap leading-none"
              >
                <Activity className="w-4 h-4 text-[var(--color-tangerine)] shrink-0" aria-hidden="true" />
                <span>{t(UI_TEXT.explore.ctaLab)}</span>
              </button>
            </div>
          </div>

          {/* Right: Playful Interactive Orchestration Harbor Doodle */}
          <div className="lg:col-span-6 xl:col-span-5 flex flex-col">
            <OrchestrationDoodle />
            <p className="mt-2 px-1 text-[11px] sm:text-[11.5px] font-medium text-[var(--color-ink-muted)] sm:min-h-[34px] leading-[1.4]">
              {audience === 'simple'
                ? t(UI_TEXT.explore.heroCaptionSimple)
                : t(UI_TEXT.explore.heroCaptionTech)}
            </p>
          </div>
        </div>
      </section>

      {/* Whole-Platform Destinations (4 Crisp 1-Click Cards) */}
      <section aria-labelledby="destinations-heading" className="space-y-4">
        <div className="space-y-1">
          <h2 id="destinations-heading" className="text-xl sm:text-2xl font-bold text-[var(--color-ink)]">
            {t(UI_TEXT.explore.destinationsHeading)}
          </h2>
          <p className="text-sm text-[var(--color-ink-body)]">
            {t(UI_TEXT.explore.destinationsSub)}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4 items-stretch">
          {pillars.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.id}
                className="card-paper rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-3 sm:gap-4"
              >
                <div className="space-y-2.5 sm:space-y-3">
                  <div
                    className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl ${item.accentBg} ${item.accentText} flex items-center justify-center border border-[var(--color-sand-strong)]`}
                  >
                    <Icon className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true" />
                  </div>
                  <h3 className="text-base font-bold text-[var(--color-ink)] sm:min-h-[26px] leading-[1.3]">
                    {item.title}
                  </h3>
                  <p className="text-[13px] sm:text-[13.5px] leading-[1.5] text-[var(--color-ink-body)] sm:min-h-[64px]">
                    {item.desc}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={item.onClick}
                  className="tactile-btn w-full h-10 inline-flex items-center justify-between px-3.5 rounded-xl bg-[var(--color-canvas)] text-xs font-bold text-[var(--color-ink)] hover:bg-[var(--color-marigold-soft)] whitespace-nowrap leading-none"
                >
                  <span>{item.cta}</span>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Interactive 4-Track Curriculum Explorer (Zero Endless Scrolling) */}
      <section aria-labelledby="tracks-heading" className="card-paper rounded-2xl sm:rounded-3xl p-4 sm:p-7 space-y-4 sm:space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-1">
            <h2 id="tracks-heading" className="text-xl sm:text-2xl font-bold text-[var(--color-ink)]">
              {t(UI_TEXT.explore.tracksHeading)}
            </h2>
            <p className="text-sm text-[var(--color-ink-body)] max-w-2xl">
              {t(UI_TEXT.explore.tracksSub)}
            </p>
          </div>

          {/* 4 Fixed-Column Track Selector Tabs (Never wrap or jump across EN/HI) */}
          <div
            role="tablist"
            aria-label="Curriculum learning paths"
            className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 rounded-xl bg-[var(--color-cream)] border border-[var(--color-sand-strong)] shrink-0"
          >
            {TRACK_ORDER.map((trackId, index) => {
              const active = selectedTrack === trackId;
              const trackMods = modulesByTrack[trackId];
              const lessonCount = trackMods.reduce((acc, m) => acc + m.lessonIds.length, 0);
              return (
                <button
                  key={trackId}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedTrack(trackId)}
                  className={`h-9 px-2.5 rounded-lg text-xs font-bold whitespace-nowrap leading-none inline-flex items-center justify-center border-[1.5px] transition-colors ${
                    active
                      ? 'bg-[var(--color-marigold)] text-[#1f120a] border-[var(--color-btn-border)]'
                      : 'bg-transparent text-[var(--color-ink-body)] border-transparent hover:text-[var(--color-ink)]'
                  }`}
                >
                  <span className="truncate">
                    0{index + 1}. {t(SECTION_LABELS[trackId])} ({lessonCount})
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Track Overview + Module Directory */}
        <div className="p-3.5 sm:p-5 rounded-2xl bg-[var(--color-canvas)] border border-[var(--color-sand-strong)] space-y-4 sm:space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4 pb-3.5 sm:pb-4 border-b border-[var(--color-sand)] md:min-h-[108px]">
            <div className="space-y-1.5 max-w-3xl">
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 text-xs font-mono font-semibold text-[var(--color-ink-muted)]">
                <span
                  aria-hidden="true"
                  className="w-2 h-2 rounded-sm shrink-0"
                  style={{ backgroundColor: activeTrackMeta.accentBar }}
                />
                <span>{t(SECTION_LABELS[selectedTrack])}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  {activeTrackModules.length}{' '}
                  {activeTrackModules.length === 1 ? 'module' : t(UI_TEXT.explore.modulesUnit)}
                </span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  {activeTrackModules.reduce((sum, m) => sum + m.lessonIds.length, 0)}{' '}
                  {t(UI_TEXT.explore.lessonsUnit)}
                </span>
              </div>
              <h3 className="text-lg sm:text-xl font-bold text-[var(--color-ink)] leading-[1.3]">
                {audience === 'simple'
                  ? t(activeTrackMeta.simpleTitle)
                  : `${t(SECTION_LABELS[selectedTrack])} — ${t(activeTrackMeta.simpleTitle)}`}
              </h3>
              <p className="text-sm text-[var(--color-ink-body)] leading-relaxed sm:min-h-[44px]">
                {audience === 'simple'
                  ? t(activeTrackMeta.simpleSummary)
                  : t(activeTrackMeta.techSummary)}
              </p>
            </div>

            {activeTrackModules[0]?.lessonIds[0] && (
              <button
                type="button"
                onClick={() => onOpenLesson(activeTrackModules[0].lessonIds[0])}
                className="tactile-btn w-full sm:w-auto inline-flex items-center justify-center gap-2 h-10 sm:min-w-[138px] px-4 rounded-xl bg-[var(--color-marigold)] text-xs font-bold text-[#1f120a] whitespace-nowrap leading-none shrink-0 self-start md:self-center"
              >
                <span>{t(UI_TEXT.explore.startTrack)}</span>
                <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-3.5">
            {activeTrackModules.map((mod) => {
              const firstLessonId = mod.lessonIds[0];
              const firstLesson = firstLessonId ? lessonMap[firstLessonId] : undefined;
              const analogyText = getModuleAnalogy(mod.id);
              const doneCount = mod.lessonIds.filter((id) => completedLessonIds.has(id)).length;

              return (
                <div
                  key={mod.id}
                  className="p-3.5 sm:p-4 rounded-xl bg-[var(--color-paper)] border border-[var(--color-sand-strong)] flex flex-col justify-between gap-2.5 sm:gap-3"
                >
                  <div className="space-y-1.5 sm:space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs font-mono text-[var(--color-ink-muted)]">
                      <span>
                        {mod.index} · {mod.lessonIds.length} {t(UI_TEXT.explore.lessonsUnit)}
                      </span>
                      <span className="tabular-nums">
                        {doneCount}/{mod.lessonIds.length}
                      </span>
                    </div>
                    <h4 className="text-sm font-bold text-[var(--color-ink)] leading-snug sm:min-h-[40px]">
                      {getModuleTitle(mod)}
                    </h4>
                    {analogyText && (
                      <p className="text-xs leading-relaxed text-[var(--color-ink-body)] sm:min-h-[54px]">
                        {analogyText}
                      </p>
                    )}
                    {firstLesson && (
                      <div className="text-[11.5px] text-[var(--color-ink-muted)] pt-1 border-t border-[var(--color-sand)] truncate">
                        {t(UI_TEXT.explore.startTrack)}: {getLessonTitle(firstLesson)}
                      </div>
                    )}
                  </div>

                  {firstLessonId && (
                    <button
                      type="button"
                      onClick={() => onOpenLesson(firstLessonId)}
                      className="inline-flex items-center justify-between px-3 py-2 rounded-lg bg-[var(--color-canvas)] border border-[var(--color-sand-strong)] text-xs font-bold text-[var(--color-ink)] hover:bg-[var(--color-marigold-soft)] hover:border-[var(--color-btn-border)] transition-colors"
                    >
                      <span className="truncate">{getLessonTitle(firstLesson!)}</span>
                      <ArrowRight className="w-3.5 h-3.5 shrink-0 ml-2" aria-hidden="true" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Quiet Editorial Footer */}
      <footer className="pt-2 pb-6 border-t border-[var(--color-sand-strong)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[var(--color-ink-muted)]">
        <div className="flex flex-wrap items-center gap-3">
          <a
            href="https://github.com/trivediayush"
            target="_blank"
            rel="noopener noreferrer"
            aria-label={t(UI_TEXT.topBar.githubAria)}
            className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-[var(--color-sand-strong)] bg-[var(--color-paper)] font-semibold text-[var(--color-ink)] hover:bg-[var(--color-marigold-soft)] transition-colors"
          >
            <GitHubIcon className="w-3.5 h-3.5 shrink-0" />
            <span>{t(UI_TEXT.explore.footerCredit)}</span>
          </a>
          <a
            href="https://github.com/trivediayush/built-to-orchestrate"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 underline underline-offset-4 hover:text-[var(--color-ink)]"
          >
            <span>{t(UI_TEXT.explore.footerViewOnGithub)}</span>
          </a>
        </div>
        <div className="flex flex-wrap items-center gap-4 font-semibold">
          <button
            type="button"
            onClick={() => onOpenLesson(activeLessonId)}
            className="hover:text-[var(--color-ink)]"
          >
            {t(UI_TEXT.nav.learn)}
          </button>
          <button
            type="button"
            onClick={() => onNavigateView('lab')}
            className="hover:text-[var(--color-ink)]"
          >
            {t(UI_TEXT.nav.lab)}
          </button>
          <button
            type="button"
            onClick={() => onNavigateView('compare')}
            className="hover:text-[var(--color-ink)]"
          >
            {t(UI_TEXT.nav.compare)}
          </button>
          <button
            type="button"
            onClick={() => onNavigateView('cheatsheets')}
            className="hover:text-[var(--color-ink)]"
          >
            {t(UI_TEXT.nav.cheatsheets)}
          </button>
        </div>
      </footer>
    </main>
  );
}
