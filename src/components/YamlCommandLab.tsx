import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight, ChevronDown, FileCode2, Terminal } from 'lucide-react';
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
import { IsometricStage } from './IsometricStage';
import { StepTimeline } from './StepTimeline';
import { YamlExecutionEditor } from './YamlExecutionEditor';
import { ErrorBoundary } from './ErrorBoundary';

interface YamlCommandLabProps {
  initialTemplateId?: YamlTemplateId | null;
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

/** Maps a hovered YAML line back to a likely stage node id for bi-directional highlighting */
function matchLineToNodeId(lineText: string | null, nodes: LessonStep['nodes']): string | null {
  if (!lineText) return null;
  const lower = lineText.toLowerCase();
  if (/kind:\s*service|clusterip|nodeport|targetport/.test(lower)) {
    return nodes.find((n) => /svc|service|proxy/i.test(n.id + n.label))?.id ?? null;
  }
  if (/kind:\s*ingress|httproute|host:|path:/.test(lower)) {
    return nodes.find((n) => /ing|ingress|route|gateway/i.test(n.id + n.label))?.id ?? null;
  }
  if (/apiversion:|kind:\s*deployment|metadata:|replicas:/.test(lower)) {
    return nodes.find((n) => /api|ctrl|deploy|rs/i.test(n.id + n.label))?.id ?? null;
  }
  if (/etcd|stateful|persistentvolume|pvc|claim/.test(lower)) {
    return nodes.find((n) => /etcd|pvc|vol|storage/i.test(n.id + n.label))?.id ?? null;
  }
  if (/containers:|image:|readinessprobe:|livenessprobe:|resources:|securitycontext:/.test(lower)) {
    return nodes.find((n) => n.shape === 'pod' || /pod|worker|node/i.test(n.id + n.label))?.id ?? null;
  }
  return null;
}

/** Maps a hovered stage node id to a regex highlighting matching YAML lines */
function nodeIdToYamlPattern(nodeId: string | null): RegExp | null {
  if (!nodeId) return null;
  const lower = nodeId.toLowerCase();
  if (lower.includes('api')) return /(apiVersion:|kind:|metadata:|name:)/i;
  if (lower.includes('etcd')) return /(kind:|metadata:|resourceVersion|storage|volume)/i;
  if (lower.includes('ctrl') || lower.includes('deploy') || lower.includes('rs')) return /(replicas:|selector:|strategy:)/i;
  if (lower.includes('svc') || lower.includes('service') || lower.includes('proxy')) return /(kind:\s*Service|ports:|targetPort:|selector:)/i;
  if (lower.includes('ing') || lower.includes('gateway')) return /(kind:\s*(Ingress|HTTPRoute)|host:|path:)/i;
  if (lower.includes('pod') || lower.includes('worker') || lower.includes('node')) {
    return /(containers:|image:|ports:|readinessProbe:|resources:|securityContext:)/i;
  }
  return null;
}

export function YamlCommandLab({ initialTemplateId = null, modeSwitcher }: YamlCommandLabProps) {
  const [templateId, setTemplateId] = useState<YamlTemplateId>(initialTemplateId ?? 'deployment');
  const [commandId, setCommandId] = useState<K8sCommandId>(
    initialTemplateId ? YAML_TEMPLATE_MAP[initialTemplateId].recommendedCommand : 'apply'
  );
  const [yamlByTemplate, setYamlByTemplate] = useState<Record<YamlTemplateId, string>>(() =>
    Object.fromEntries(YAML_TEMPLATES.map((tpl) => [tpl.id, tpl.defaultYaml])) as Record<YamlTemplateId, string>
  );

  const [stepIndex, setStepIndex] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [replayKey, setReplayKey] = useState(1);

  // Bi-directional hover state
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [hoveredLineText, setHoveredLineText] = useState<string | null>(null);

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

  const highlightedStageNodeId = useMemo(
    () => matchLineToNodeId(hoveredLineText, currentStep.nodes),
    [hoveredLineText, currentStep.nodes]
  );
  const externalYamlPattern = useMemo(
    () => nodeIdToYamlPattern(hoveredNodeId),
    [hoveredNodeId]
  );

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

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const targetEl = e.target as HTMLElement | null;
      const tag = targetEl?.tagName;
      if (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        targetEl?.isContentEditable ||
        Boolean(targetEl?.closest?.('.xterm'))
      ) {
        return;
      }
      const hasMod = e.metaKey || e.ctrlKey || e.altKey;
      if (hasMod) return;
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
      } else if (e.key === ' ' && tag !== 'BUTTON' && tag !== 'A') {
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
    if (!isAutoPlaying && clampedStep >= plan.steps.length - 1) setStepIndex(0);
    setIsAutoPlaying((prev) => !prev);
  };

  const handleSelectLine = (lineNo: number) => {
    const idx = plan.steps.findIndex((s) => lineNo >= s.highlightLines[0] && lineNo <= s.highlightLines[1]);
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
  const canAddSidecar =
    !isSingleNonWorkload && !plan.manifest.containerNames.includes('metrics-sidecar') && rawYaml.includes('containers:');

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

  return (
    <div className="view-soft-reveal flex-1 min-h-0 max-w-[1600px] w-full mx-auto flex flex-col xl:overflow-hidden">
      <header className="px-4 sm:px-6 lg:px-8 py-3 border-b border-[var(--border-subtle)] bg-[var(--surface-canvas)] shrink-0 space-y-2.5">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2.5">
          {modeSwitcher && <div className="md:order-2 flex items-center overflow-x-auto shrink-0">{modeSwitcher}</div>}

          <div className="md:order-1 flex flex-col sm:flex-row sm:items-center gap-2 min-w-0 flex-1">
            <label className="relative inline-flex items-center shrink-0 w-full sm:w-auto">
              <FileCode2 className="w-3.5 h-3.5 text-[var(--accent-violet)] absolute left-2.5 pointer-events-none" />
              <select
                aria-label="Select Kubernetes or Helm YAML manifest"
                data-testid="yaml-kind-select"
                value={templateId}
                onChange={(e) => handleSelectTemplate(e.target.value as YamlTemplateId)}
                className="h-9 w-full sm:w-auto pl-8 pr-8 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-card)] text-xs font-bold text-[var(--ink-primary)] appearance-none cursor-pointer"
              >
                {YAML_TEMPLATE_GROUPS.map((group) => (
                  <optgroup key={group.id} label={group.label}>
                    {group.templateIds.map((id) => (
                      <option key={id} value={id}>
                        {YAML_TEMPLATE_MAP[id].label}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-[var(--ink-muted)] absolute right-2.5 pointer-events-none" />
            </label>

            <div className="flex items-center gap-1 overflow-x-auto w-full sm:w-auto sm:flex-1 min-w-0 py-0.5">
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
                        ? 'bg-[var(--ink-primary)] text-white font-bold'
                        : 'text-[var(--ink-body)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    {COMMAND_PILL_LABEL[cmd.id]}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 text-[11.5px] font-mono text-[var(--ink-muted)] min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            <Terminal className="w-3.5 h-3.5 text-[var(--accent-coral)] shrink-0" />
            <code data-testid="yaml-cli-command" className="font-semibold text-[var(--ink-primary)] truncate">
              $ {plan.cliCommand}
            </code>
          </div>
          <span className="hidden md:inline truncate shrink-0">
            Hover YAML lines or diagram nodes for live bi-directional sync
          </span>
        </div>
      </header>

      <main className="flex-1 min-h-0 px-4 sm:px-6 lg:px-8 py-4 grid grid-cols-1 xl:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] gap-5 lg:gap-6 xl:overflow-hidden">
        <div className="flex flex-col gap-3 min-w-0 min-h-0 xl:h-full">
          <div className="flex-1 min-h-[280px] xl:min-h-[240px] flex flex-col">
            <ErrorBoundary
              compact
              resetKey={`${templateId}:${commandId}:${clampedStep}`}
              title="YAML diagram could not render"
              description="Try resetting this diagram or reload the studio to continue."
            >
              <IsometricStage
                lessonId={`yaml-${templateId}-${commandId}`}
                nodes={currentStep.nodes}
                edges={currentStep.edges}
                metrics={currentStep.metrics}
                isPaused={isPaused}
                isAutoPlaying={isAutoPlaying}
                replayKey={replayKey}
                highlightedNodeId={highlightedStageNodeId}
                onHoverNode={setHoveredNodeId}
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
                stepCaption={`${plan.cliCommand} — Step ${clampedStep + 1}/${plan.steps.length}: ${currentStep.title}`}
              />
            </ErrorBoundary>
          </div>

          <section className="pt-1 space-y-2 shrink-0">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div className="space-y-1 min-w-0 flex-1">
                <div className="flex items-center gap-2 text-[11px] font-mono tabular-nums text-[var(--ink-muted)]">
                  <span className="font-bold text-[var(--accent-coral)]">
                    {String(clampedStep + 1).padStart(2, '0')} / {String(plan.steps.length).padStart(2, '0')}
                  </span>
                  <span>·</span>
                  <span className="uppercase tracking-wider">{activeCommandMeta.shortLabel}</span>
                </div>
                <h2 className="text-[17px] font-bold tracking-tight text-[var(--ink-primary)] leading-snug">
                  {currentStep.title}
                </h2>
                <p className="text-[13px] leading-relaxed text-[var(--ink-body)] max-w-3xl">
                  {currentStep.backgroundSummary}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0 sm:pt-3">
                <button
                  type="button"
                  onClick={() => {
                    setIsAutoPlaying(false);
                    setStepIndex((s) => Math.max(0, s - 1));
                  }}
                  disabled={clampedStep === 0}
                  className="studio-btn inline-flex items-center gap-1 h-9 px-3 rounded-lg text-xs font-semibold disabled:opacity-40"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsAutoPlaying(false);
                    setStepIndex((s) => Math.min(plan.steps.length - 1, s + 1));
                  }}
                  disabled={!nextStep}
                  className="studio-btn-primary inline-flex items-center gap-1 h-9 px-3.5 rounded-lg text-xs font-semibold disabled:opacity-45"
                >
                  <span>{nextStep ? 'Next' : 'Done'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {whatChanged.length > 0 && (
              <div className="border-t border-[var(--border-subtle)] pt-2 space-y-1">
                <div className="text-[10.5px] font-mono font-bold uppercase tracking-wider text-[var(--accent-violet-deep)]">
                  What Changed
                </div>
                <ul className="space-y-0.5 text-[12px] text-[var(--ink-body)]">
                  {whatChanged.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="font-mono font-bold text-[var(--accent-coral)] shrink-0">+</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          <StepTimeline
            steps={timelineSteps}
            currentStepIndex={clampedStep}
            onSelectStep={(idx) => {
              setIsAutoPlaying(false);
              setStepIndex(idx);
            }}
          />
        </div>

        <div className="min-w-0 min-h-0 xl:h-full">
          <YamlExecutionEditor
            fileName={activeTemplate.fileName}
            objectSummary={objectSummary}
            liveSummary={liveSummary}
            lines={plan.manifest.lines}
            rawYaml={rawYaml}
            diffResult={diffResult}
            activeRange={currentStep.highlightLines}
            activeLineNote={currentStep.lineNote}
            logEntries={events}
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
            onHoverLineText={setHoveredLineText}
            externalMatchPattern={externalYamlPattern}
            onChangeYaml={(nextText) => {
              setIsAutoPlaying(false);
              setYamlByTemplate((prev) => ({ ...prev, [templateId]: nextText }));
            }}
            onStartEditing={() => {
              setIsAutoPlaying(false);
              setIsPaused(false);
              setStepIndex(liveStepIndex);
            }}
            onQuickAction={handleQuickAction}
            onRunEditedYaml={() => {
              setIsPaused(false);
              setStepIndex(0);
              setReplayKey((k) => k + 1);
              setIsAutoPlaying(true);
            }}
            onToggleRun={handleToggleRun}
            onResetYaml={() => {
              setIsAutoPlaying(false);
              setIsPaused(false);
              setYamlByTemplate((prev) => ({
                ...prev,
                [templateId]: YAML_TEMPLATE_MAP[templateId].defaultYaml,
              }));
              setStepIndex(0);
              setReplayKey((k) => k + 1);
            }}
            onSelectLine={handleSelectLine}
          />
        </div>
      </main>
    </div>
  );
}
