import { useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  FileCode2,
  Terminal,
} from 'lucide-react';
import type { LessonStep } from '../types/course';
import {
  K8S_COMMANDS,
  YAML_TEMPLATES,
  YAML_TEMPLATE_GROUPS,
  YAML_TEMPLATE_MAP,
  applyYamlQuickAction,
  buildCommandTrace,
  buildYamlMonitorAndState,
  type K8sCommandId,
  type YamlQuickAction,
  type YamlTemplateId,
} from '../logic/yamlCommandSimulator';
import { buildCommandDiffPreview } from '../logic/yamlDiff';
import { useLanguage } from '../i18n/LanguageContext';
import { UI_TEXT } from '../i18n/translations';
import { IsometricStage } from './IsometricStage';
import { StepTimeline } from './StepTimeline';
import { YamlExecutionEditor } from './YamlExecutionEditor';

interface YamlCommandLabProps {
  /** Optional Kubernetes YAML manifest preselected when jumping from a K8s lesson */
  initialTemplateId?: YamlTemplateId | null;
  /** Optional inline lab-mode switcher rendered quietly in the studio bar */
  modeSwitcher?: ReactNode;
}

const COMMAND_PILL_LABEL: Record<K8sCommandId, string> = {
  apply: 'apply',
  create: 'create',
  rollback: 'rollback',
  'helm-rollback': 'helm rollback',
  delete: 'delete',
  scale: 'scale',
  replace: 'replace',
};

/**
 * Original 2-pane Kubernetes YAML Studio inside Live Labs.
 * Left pane: dominant isometric execution canvas + calm story strip + scrubber.
 * Right pane: adaptive warm-paper editable YAML surface with line-by-line spotlight.
 * Zero sidebars, zero card soup, zero non-Kubernetes shell scripts.
 */
export function YamlCommandLab({ initialTemplateId = null, modeSwitcher }: YamlCommandLabProps) {
  const { t, localizeProse } = useLanguage();
  const [templateId, setTemplateId] = useState<YamlTemplateId>(
    initialTemplateId ?? 'deployment'
  );
  const [commandId, setCommandId] = useState<K8sCommandId>(
    initialTemplateId
      ? YAML_TEMPLATE_MAP[initialTemplateId].recommendedCommand
      : 'apply'
  );

  const [yamlByTemplate, setYamlByTemplate] = useState<Record<YamlTemplateId, string>>(() =>
    Object.fromEntries(YAML_TEMPLATES.map((tpl) => [tpl.id, tpl.defaultYaml])) as Record<
      YamlTemplateId,
      string
    >
  );

  const [stepIndex, setStepIndex] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [replayKey, setReplayKey] = useState(1);

  // Sync when arriving from a Kubernetes Visual Lesson bridge
  useEffect(() => {
    if (!initialTemplateId) return;
    const tpl = YAML_TEMPLATE_MAP[initialTemplateId];
    if (!tpl) return;
    setTemplateId(initialTemplateId);
    setCommandId(tpl.recommendedCommand);
    setStepIndex(0);
    setIsAutoPlaying(false);
    setIsPaused(false);
    setReplayKey((k) => k + 1);
  }, [initialTemplateId]);

  const activeTemplate = YAML_TEMPLATE_MAP[templateId];
  const activeCommandMeta = K8S_COMMANDS.find((c) => c.id === commandId) ?? K8S_COMMANDS[0];
  const rawYaml = yamlByTemplate[templateId];

  const plan = useMemo(
    () => buildCommandTrace(commandId, rawYaml, activeTemplate.fileName),
    [commandId, rawYaml, activeTemplate.fileName]
  );

  const clampedStep = Math.max(0, Math.min(stepIndex, plan.steps.length - 1));
  const currentStep = plan.steps[clampedStep];
  const nextStep = clampedStep < plan.steps.length - 1 ? plan.steps[clampedStep + 1] : null;
  const isEdited = rawYaml.trim() !== activeTemplate.defaultYaml.trim();

  const { events, whatChanged } = useMemo(
    () => buildYamlMonitorAndState(plan, clampedStep),
    [plan, clampedStep]
  );

  const diffResult = useMemo(
    () => buildCommandDiffPreview(commandId, activeTemplate.defaultYaml, rawYaml),
    [commandId, activeTemplate.defaultYaml, rawYaml]
  );

  const timelineSteps: LessonStep[] = useMemo(
    () =>
      plan.steps.map((s) => ({
        id: s.id,
        shortLabel: s.shortLabel,
        category: 'Flow',
        title: s.title,
        paragraphs: [s.backgroundSummary],
        metrics: s.metrics,
        nodes: s.nodes,
        edges: s.edges,
        completedObjectives: [],
      })),
    [plan.steps]
  );

  // Synchronized playback across IsometricStage and YAML line spotlight
  useEffect(() => {
    if (!isAutoPlaying || isPaused) return;
    if (clampedStep >= plan.steps.length - 1) {
      setIsAutoPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setStepIndex((prev) => Math.min(plan.steps.length - 1, prev + 1));
    }, 2400);
    return () => window.clearTimeout(timer);
  }, [isAutoPlaying, isPaused, clampedStep, plan.steps.length]);

  // Keyboard shortcuts (ignored when editing YAML inside textarea or selects)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        setIsAutoPlaying(false);
        setStepIndex((s) => Math.min(plan.steps.length - 1, s + 1));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setIsAutoPlaying(false);
        setStepIndex((s) => Math.max(0, s - 1));
      } else if (e.key.toLowerCase() === 'r') {
        e.preventDefault();
        setIsPaused(false);
        setStepIndex(0);
        setReplayKey((k) => k + 1);
      } else if (e.key === ' ') {
        e.preventDefault();
        setIsAutoPlaying(false);
        setIsPaused((p) => !p);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [plan.steps.length]);

  const handleSelectCommand = (nextCmd: K8sCommandId) => {
    setIsAutoPlaying(false);
    setIsPaused(false);
    if (nextCmd === 'helm-rollback' && templateId !== 'helm-release') {
      setTemplateId('helm-release');
    }
    setCommandId(nextCmd);
    setStepIndex(0);
    setReplayKey((k) => k + 1);
  };

  const handleSelectTemplate = (nextId: YamlTemplateId) => {
    const tpl = YAML_TEMPLATE_MAP[nextId];
    setIsAutoPlaying(false);
    setIsPaused(false);
    setTemplateId(nextId);
    setCommandId(tpl.recommendedCommand);
    setStepIndex(0);
    setReplayKey((k) => k + 1);
  };

  const handleToggleRun = () => {
    setIsPaused(false);
    if (!isAutoPlaying && clampedStep >= plan.steps.length - 1) {
      setStepIndex(0);
    }
    setIsAutoPlaying((prev) => !prev);
  };

  const handleRunEditedYaml = () => {
    setIsPaused(false);
    setStepIndex(0);
    setReplayKey((k) => k + 1);
    setIsAutoPlaying(true);
  };

  const handleResetYaml = () => {
    setIsAutoPlaying(false);
    setIsPaused(false);
    setYamlByTemplate((prev) => ({
      ...prev,
      [templateId]: YAML_TEMPLATE_MAP[templateId].defaultYaml,
    }));
    setStepIndex(0);
    setReplayKey((k) => k + 1);
  };

  const handleSelectLine = (lineNo: number) => {
    const idx = plan.steps.findIndex(
      (s) => lineNo >= s.highlightLines[0] && lineNo <= s.highlightLines[1]
    );
    if (idx >= 0) {
      setIsAutoPlaying(false);
      setStepIndex(idx);
    }
  };

  const liveStepIndex = commandId === 'delete' ? Math.min(3, plan.steps.length - 1) : plan.steps.length - 1;
  const manifestKindLower = plan.manifest.kind.toLowerCase();
  const isSingleNonWorkload =
    plan.manifest.documents.length <= 1 &&
    [
      'configmap',
      'secret',
      'persistentvolumeclaim',
      'pvc',
      'role',
      'rolebinding',
      'clusterrole',
      'clusterrolebinding',
      'service',
      'ingress',
      'httproute',
      'networkpolicy',
      'horizontalpodautoscaler',
      'poddisruptionbudget',
      'resourcequota',
    ].includes(manifestKindLower);
  const canScalePods = !isSingleNonWorkload && manifestKindLower !== 'pod' && manifestKindLower !== 'daemonset';
  const canAddSidecar = !isSingleNonWorkload && !plan.manifest.containerNames.includes('metrics-sidecar') && rawYaml.includes('containers:');

  const handleStartEditing = () => {
    setIsAutoPlaying(false);
    setIsPaused(false);
    setStepIndex(liveStepIndex);
  };

  const handleQuickAction = (action: YamlQuickAction) => {
    setIsAutoPlaying(false);
    setIsPaused(false);
    setStepIndex(liveStepIndex);
    setYamlByTemplate((prev) => ({
      ...prev,
      [templateId]: applyYamlQuickAction(prev[templateId], action),
    }));
  };

  const objectSummary =
    plan.manifest.documents.length > 1
      ? `${plan.manifest.documents.length} docs · ${plan.manifest.documents.map((d) => d.kind).join(' + ')}`
      : `${plan.manifest.kind} · ${plan.manifest.namespace}/${plan.manifest.name}`;

  const liveSummary = [
    !isSingleNonWorkload ? `${plan.manifest.replicas} ${plan.manifest.replicas === 1 ? 'Pod' : 'Pods'}` : null,
    plan.manifest.containerNames.length > 1 ? `${plan.manifest.containerNames.length} ctr` : null,
    `${plan.manifest.documents.length} ${plan.manifest.documents.length === 1 ? 'doc' : 'docs'}`,
  ]
    .filter(Boolean)
    .join(' · ');

  const stepNum = String(clampedStep + 1).padStart(2, '0');
  const totalNum = String(plan.steps.length).padStart(2, '0');

  return (
    <div className="view-soft-reveal flex-1 min-h-0 max-w-[1560px] w-full mx-auto flex flex-col xl:overflow-hidden">
      {/* Top Quiet Studio Deck — single calm bar on desktop, clean stacked rows on mobile */}
      <header className="px-4 sm:px-6 lg:px-8 py-3 border-b border-[var(--color-sand)] bg-[var(--color-canvas)] shrink-0 space-y-2.5">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2.5">
          {modeSwitcher && (
            <div className="md:order-2 flex items-center justify-start md:justify-end overflow-x-auto no-scrollbar max-w-full shrink-0">
              {modeSwitcher}
            </div>
          )}

          {/* Manifest Picker (All 16 K8s/Helm Kinds grouped cleanly) + Command Strip */}
          <div className="md:order-1 flex flex-col sm:flex-row sm:items-center gap-2 min-w-0 flex-1">
            <label className="relative inline-flex items-center shrink-0 w-full sm:w-auto">
              <FileCode2
                className="w-3.5 h-3.5 text-[var(--color-plum-deep)] absolute left-2.5 pointer-events-none"
                aria-hidden="true"
              />
              <select
                aria-label="Select Kubernetes or Helm YAML manifest"
                data-testid="yaml-kind-select"
                value={templateId}
                onChange={(e) => handleSelectTemplate(e.target.value as YamlTemplateId)}
                className="h-9 w-full sm:w-auto pl-8 pr-8 rounded-xl border border-[var(--color-sand-strong)] bg-[var(--color-paper)] text-xs font-bold text-[var(--color-ink)] appearance-none cursor-pointer hover:border-[var(--color-ink)] focus:outline-2 focus:outline-[var(--color-plum)] transition-colors"
              >
                {YAML_TEMPLATE_GROUPS.map((group) => (
                  <optgroup key={group.id} label={group.label}>
                    {group.templateIds.map((id) => {
                      const tpl = YAML_TEMPLATE_MAP[id];
                      return (
                        <option key={id} value={id}>
                          {tpl.label}
                        </option>
                      );
                    })}
                  </optgroup>
                ))}
              </select>
              <ChevronDown
                className="w-3.5 h-3.5 text-[var(--color-ink-muted)] absolute right-2.5 pointer-events-none"
                aria-hidden="true"
              />
            </label>

            {/* Quiet Horizontal Command Strip */}
            <div
              role="group"
              aria-label="Choose kubectl or helm command"
              className="flex items-center gap-1 overflow-x-auto no-scrollbar w-full sm:w-auto sm:flex-1 min-w-0 py-0.5"
            >
              {K8S_COMMANDS.map((cmd) => {
                const active = commandId === cmd.id;
                return (
                  <button
                    key={cmd.id}
                    type="button"
                    data-testid={`yaml-cmd-${cmd.id}`}
                    aria-pressed={active}
                    onClick={() => handleSelectCommand(cmd.id)}
                    className={`h-8 px-2.5 rounded-lg font-mono text-[11.5px] whitespace-nowrap shrink-0 transition-colors ${
                      active
                        ? 'bg-[var(--color-ink)] text-[var(--color-canvas)] font-bold'
                        : 'text-[var(--color-ink-body)] hover:bg-[var(--color-cream)] hover:text-[var(--color-ink)] font-medium'
                    }`}
                  >
                    {COMMAND_PILL_LABEL[cmd.id]}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Quiet Single-Line CLI Context */}
        <div className="flex items-center justify-between gap-3 text-[11.5px] font-mono text-[var(--color-ink-muted)] min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            <Terminal className="w-3.5 h-3.5 text-[var(--color-tangerine)] shrink-0" aria-hidden="true" />
            <code
              data-testid="yaml-cli-command"
              className="font-semibold text-[var(--color-ink)] truncate"
            >
              $ {plan.cliCommand}
            </code>
          </div>
          <span className="hidden md:inline truncate shrink-0">
            {activeCommandMeta.summary}
          </span>
        </div>
      </header>

      {/* Spacious 2-Pane Hero Split — No 3-Column Clone, No Card Soup */}
      <main className="flex-1 min-h-0 px-4 sm:px-6 lg:px-8 py-4 grid grid-cols-1 xl:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] gap-5 lg:gap-6 xl:overflow-hidden">
        {/* Left Pane: Dominant Visual Stage + Quiet Story Strip + Scrubber */}
        <div className="flex flex-col gap-3 min-w-0 min-h-0 xl:h-full">
          <div className="flex-1 min-h-[280px] xl:min-h-[240px] flex flex-col">
            <IsometricStage
              lessonId={`yaml-${templateId}-${commandId}`}
              nodes={currentStep.nodes}
              edges={currentStep.edges}
              metrics={currentStep.metrics}
              isPaused={isPaused}
              isAutoPlaying={isAutoPlaying}
              replayKey={replayKey}
              onTogglePause={() => {
                setIsAutoPlaying(false);
                setIsPaused((p) => !p);
              }}
              onToggleAutoPlay={handleToggleRun}
              onReplay={() => {
                setIsPaused(false);
                setStepIndex(0);
                setReplayKey((k) => k + 1);
                setIsAutoPlaying(true);
              }}
              onPrevStep={() => {
                setIsAutoPlaying(false);
                setStepIndex((s) => Math.max(0, s - 1));
              }}
              onNextStep={() => {
                setIsAutoPlaying(false);
                setStepIndex((s) => Math.min(plan.steps.length - 1, s + 1));
              }}
              canPrevStep={clampedStep > 0}
              canNextStep={clampedStep < plan.steps.length - 1}
              stepCaption={`${plan.cliCommand} — ${t(UI_TEXT.learn.step)} ${clampedStep + 1}/${plan.steps.length}: ${currentStep.title}`}
            />
          </div>

          {/* Quiet Borderless Story Strip */}
          <section
            aria-label="Current background step explanation"
            className="pt-1 pb-0.5 space-y-2.5 shrink-0"
          >
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div className="space-y-1 min-w-0 flex-1">
                <div className="flex items-center gap-2 text-[11px] font-mono tabular-nums text-[var(--color-ink-muted)]">
                  <span className="font-bold text-[var(--color-tangerine)]">
                    {stepNum} / {totalNum}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="uppercase tracking-wider">{activeCommandMeta.shortLabel}</span>
                </div>
                <h2 className="text-[17px] sm:text-[18px] font-bold tracking-tight text-[var(--color-ink)] leading-snug">
                  {localizeProse(currentStep.title)}
                </h2>
                <p className="text-[13.5px] leading-relaxed text-[var(--color-ink-body)] max-w-3xl">
                  {localizeProse(currentStep.backgroundSummary)}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0 sm:pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setIsAutoPlaying(false);
                    setStepIndex((s) => Math.max(0, s - 1));
                  }}
                  disabled={clampedStep === 0}
                  className="tactile-btn inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-xl bg-[var(--color-paper)] text-xs font-bold text-[var(--color-ink)] whitespace-nowrap disabled:opacity-40"
                >
                  <ArrowLeft className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{t(UI_TEXT.learn.back)}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsAutoPlaying(false);
                    setStepIndex((s) => Math.min(plan.steps.length - 1, s + 1));
                  }}
                  disabled={!nextStep}
                  className="tactile-btn inline-flex items-center justify-center gap-1.5 h-9 px-3.5 rounded-xl bg-[var(--color-marigold)] text-xs font-bold text-[#1f120a] whitespace-nowrap disabled:opacity-45"
                >
                  <span>{nextStep ? t(UI_TEXT.learn.next) : 'Done'}</span>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Always-Visible "What Changed" Delta Summary */}
            {whatChanged.length > 0 && (
              <div className="border-t border-[var(--color-sand)] pt-2 space-y-1">
                <div className="text-[10.5px] font-mono font-bold uppercase tracking-wider text-[var(--color-plum-deep)]">
                  {t(UI_TEXT.learn.whatChanged)}
                </div>
                <ul className="space-y-0.5 text-[12.5px] text-[var(--color-ink-body)]">
                  {whatChanged.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span
                        className="font-mono font-bold text-[var(--color-tangerine)] shrink-0"
                        aria-hidden="true"
                      >
                        +
                      </span>
                      <span>{localizeProse(item)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          {/* Airy Story Chapter Scrubber */}
          <StepTimeline
            steps={timelineSteps}
            currentStepIndex={clampedStep}
            onSelectStep={(idx) => {
              setIsAutoPlaying(false);
              setStepIndex(idx);
            }}
          />
        </div>

        {/* Right Pane: Full-Height Adaptive Warm-Paper Editable YAML Studio */}
        <div className="min-w-0 min-h-0 xl:h-full">
          <YamlExecutionEditor
            fileName={activeTemplate.fileName}
            objectSummary={objectSummary}
            liveSummary={liveSummary}
            lines={plan.manifest.lines}
            rawYaml={rawYaml}
            diffResult={diffResult}
            activeRange={currentStep.highlightLines}
            activeLineNote={localizeProse(currentStep.lineNote)}
            logEntries={events.map((ev) => ({ ...ev, message: localizeProse(ev.message) }))}
            isRunning={isAutoPlaying}
            isEdited={isEdited}
            parseWarning={plan.manifest.parseWarnings[0] ?? null}
            canScalePods={canScalePods}
            canAddSidecar={canAddSidecar}
            canAddService={!plan.manifest.hasServiceDoc}
            canAddIngress={!plan.manifest.hasIngressDoc}
            canAddPvc={!plan.manifest.hasPvcDoc}
            canAddConfigMap={!plan.manifest.hasConfigMapDoc}
            canAddHpa={!plan.manifest.hasHpaDoc}
            onChangeYaml={(nextText) => {
              setIsAutoPlaying(false);
              setYamlByTemplate((prev) => ({ ...prev, [templateId]: nextText }));
            }}
            onStartEditing={handleStartEditing}
            onQuickAction={handleQuickAction}
            onRunEditedYaml={handleRunEditedYaml}
            onToggleRun={handleToggleRun}
            onResetYaml={handleResetYaml}
            onSelectLine={handleSelectLine}
          />
        </div>
      </main>
    </div>
  );
}
