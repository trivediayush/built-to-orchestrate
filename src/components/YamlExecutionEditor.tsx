import { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  FileDiff,
  Maximize2,
  Pencil,
  Play,
  RotateCcw,
  Square,
  X,
} from 'lucide-react';
import { tokenizeCodeLine, type CodeTokenKind } from '../logic/codeSyntax';
import { useLanguage } from '../i18n/LanguageContext';
import { UI_TEXT } from '../i18n/translations';
import type { YamlDiffResult } from '../logic/yamlDiff';
import type { YamlQuickAction } from '../logic/yamlCommandSimulator';

export interface YamlExecutionLogEntry {
  id: string;
  timestamp: string;
  source: string;
  message: string;
  level: 'info' | 'ok' | 'warn' | 'exec';
}

interface YamlExecutionEditorProps {
  fileName: string;
  objectSummary: string;
  liveSummary?: string;
  lines: string[];
  rawYaml: string;
  /** Optional before/after unified diff for apply, rollback, scale, or delete */
  diffResult?: YamlDiffResult;
  /** 1-indexed inclusive [start, end] line range executing right now */
  activeRange: [number, number];
  activeLineNote: string;
  logEntries: YamlExecutionLogEntry[];
  isRunning: boolean;
  isEdited: boolean;
  parseWarning?: string | null;
  canScalePods?: boolean;
  canAddSidecar?: boolean;
  canAddService?: boolean;
  canAddIngress?: boolean;
  canAddPvc?: boolean;
  canAddConfigMap?: boolean;
  canAddHpa?: boolean;
  onChangeYaml: (next: string) => void;
  onStartEditing?: () => void;
  onQuickAction?: (action: YamlQuickAction) => void;
  onRunEditedYaml: () => void;
  onToggleRun: () => void;
  onResetYaml: () => void;
  onSelectLine: (lineNumber: number) => void;
}

/** Adaptive editorial syntax tokens — crisp warm ink on light paper, warm ivory on espresso dark */
const TOKEN_CLASS: Record<CodeTokenKind, string> = {
  comment: 'text-[var(--color-ink-muted)] italic',
  docsep: 'text-[var(--color-tangerine)] font-bold',
  key: 'text-[var(--color-plum-deep)] font-semibold',
  string: 'text-[var(--color-confirm)]',
  number: 'text-[var(--color-tangerine)] font-semibold',
  bool: 'text-[var(--color-orchid-deep)] font-semibold',
  command: 'text-[var(--color-plum-deep)] font-semibold',
  flag: 'text-[var(--color-orchid-deep)]',
  operator: 'text-[var(--color-ink-muted)]',
  plain: 'text-[var(--color-ink)]',
};

const LOG_LEVEL_CLASS: Record<YamlExecutionLogEntry['level'], string> = {
  info: 'text-[var(--color-ink-body)]',
  ok: 'text-[var(--color-confirm)]',
  warn: 'text-[var(--color-alert)]',
  exec: 'text-[var(--color-marigold-deep)] font-semibold',
};

export function YamlExecutionEditor({
  fileName,
  objectSummary,
  liveSummary,
  lines,
  rawYaml,
  diffResult,
  activeRange,
  activeLineNote,
  logEntries,
  isRunning,
  isEdited,
  parseWarning = null,
  canScalePods = true,
  canAddSidecar = true,
  canAddService = true,
  canAddIngress = true,
  canAddPvc = true,
  canAddConfigMap = true,
  canAddHpa = true,
  onChangeYaml,
  onStartEditing,
  onQuickAction,
  onRunEditedYaml,
  onToggleRun,
  onResetYaml,
  onSelectLine,
}: YamlExecutionEditorProps) {
  const { t } = useLanguage();
  const [viewMode, setViewMode] = useState<'preview' | 'edit' | 'diff'>('preview');
  const isEditing = viewMode === 'edit';
  const isDiffing = viewMode === 'diff';
  const [copied, setCopied] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [logOpen, setLogOpen] = useState(false);

  const activeLineRef = useRef<HTMLDivElement | null>(null);
  const modalActiveLineRef = useRef<HTMLDivElement | null>(null);
  const logScrollRef = useRef<HTMLDivElement | null>(null);

  const toggleEditing = () => {
    setViewMode((prev) => {
      const next = prev === 'edit' ? 'preview' : 'edit';
      if (next === 'edit') {
        onStartEditing?.();
      }
      return next;
    });
  };

  const toggleDiff = () => {
    setViewMode((prev) => (prev === 'diff' ? 'preview' : 'diff'));
  };

  const [highlightStart, highlightEnd] = activeRange;
  const lineBadge =
    highlightStart === highlightEnd ? `L${highlightStart}` : `L${highlightStart}–${highlightEnd}`;

  useEffect(() => {
    if (isEditing) return;
    activeLineRef.current?.scrollIntoView({
      block: 'nearest',
      behavior: 'smooth',
    });
  }, [highlightStart, highlightEnd, isEditing, fileName]);

  useEffect(() => {
    if (!isExpanded || isEditing) return;
    modalActiveLineRef.current?.scrollIntoView({
      block: 'nearest',
      behavior: 'smooth',
    });
  }, [isExpanded, isEditing, highlightStart]);

  useEffect(() => {
    if (!logOpen || !logScrollRef.current) return;
    logScrollRef.current.scrollTop = logScrollRef.current.scrollHeight;
  }, [logEntries.length, logOpen]);

  useEffect(() => {
    if (!isExpanded) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsExpanded(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isExpanded]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(rawYaml);
    } catch {
      // Clipboard may be restricted in sandboxed iframes
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1400);
  };

  const handlePrimaryRun = () => {
    if (isEditing || isDiffing) {
      setViewMode('preview');
      if (isEditing) {
        onRunEditedYaml();
        return;
      }
    }
    onToggleRun();
  };

  const renderLines = (isModal = false) => (
    <div
      data-testid={isModal ? 'yaml-modal-lines' : 'yaml-line-viewer'}
      className={`overflow-auto stable-scroll py-3 font-mono text-[12.5px] leading-[1.72] bg-[var(--color-paper)] ${
        isModal ? 'flex-1 min-h-0' : 'flex-1 min-h-[300px] xl:min-h-0'
      }`}
    >
      {lines.map((lineText, idx) => {
        const lineNo = idx + 1;
        const isActive = lineNo >= highlightStart && lineNo <= highlightEnd;
        const isFirstActive = lineNo === highlightStart;
        const isComment = lineText.trim().startsWith('#');
        const tokens = tokenizeCodeLine(lineText, 'yaml');

        return (
          <div
            key={lineNo}
            ref={
              isFirstActive
                ? isModal
                  ? modalActiveLineRef
                  : activeLineRef
                : undefined
            }
            data-active-line={isActive ? 'true' : undefined}
            onClick={() => onSelectLine(lineNo)}
            className={`px-4 flex items-start gap-3 cursor-pointer transition-opacity duration-150 ${
              isActive
                ? 'bg-[var(--color-marigold-soft)]/80 border-l-[3px] border-[var(--color-tangerine)] pl-[13px] opacity-100'
                : isComment
                ? 'border-l-[3px] border-transparent pl-[13px] opacity-78 hover:opacity-100'
                : 'border-l-[3px] border-transparent pl-[13px] opacity-72 hover:opacity-100'
            }`}
          >
            <span
              className={`w-6 text-right select-none tabular-nums text-[11px] shrink-0 pt-[1px] ${
                isActive ? 'text-[var(--color-tangerine)] font-bold' : 'text-[var(--color-ink-muted)]'
              }`}
            >
              {lineNo}
            </span>
            <pre className="m-0 whitespace-pre font-mono flex-1 min-w-0">
              {tokens.map((tok, tIdx) => (
                <span key={tIdx} className={TOKEN_CLASS[tok.kind]}>
                  {tok.text}
                </span>
              ))}
            </pre>
          </div>
        );
      })}
    </div>
  );

  const quickActions: Array<{
    action: YamlQuickAction;
    label: string;
    enabled: boolean;
  }> = [
    { action: 'remove-replica', label: '− Pod', enabled: canScalePods },
    { action: 'add-replica', label: '+ Pod', enabled: canScalePods },
    { action: 'add-sidecar', label: '+ Sidecar', enabled: canAddSidecar },
    { action: 'add-service', label: '+ Service', enabled: canAddService },
    { action: 'add-ingress', label: '+ Ingress', enabled: canAddIngress },
    { action: 'add-pvc', label: '+ PVC', enabled: canAddPvc },
    { action: 'add-configmap', label: '+ ConfigMap', enabled: canAddConfigMap },
    { action: 'add-hpa', label: '+ HPA', enabled: canAddHpa },
  ];

  const handleTextareaKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key !== 'Tab') return;
    e.preventDefault();
    const target = e.currentTarget;
    const start = target.selectionStart;
    const end = target.selectionEnd;
    const nextValue = `${rawYaml.slice(0, start)}  ${rawYaml.slice(end)}`;
    onChangeYaml(nextValue);
    window.requestAnimationFrame(() => {
      target.selectionStart = start + 2;
      target.selectionEnd = start + 2;
    });
  };

  const renderTextarea = (isModal = false) => (
    <div className={`flex flex-col bg-[var(--color-paper)] ${isModal ? 'flex-1 min-h-0' : 'flex-1 min-h-[300px]'}`}>
      <textarea
        aria-label={`Edit ${fileName}`}
        data-testid={isModal ? 'yaml-modal-textarea' : 'yaml-trace-textarea'}
        spellCheck={false}
        value={rawYaml}
        onChange={(e) => onChangeYaml(e.target.value)}
        onKeyDown={handleTextareaKeyDown}
        className={`w-full flex-1 p-4 font-mono text-[12.5px] leading-[1.72] bg-transparent text-[var(--color-ink)] caret-[var(--color-tangerine)] resize-none focus:outline-none ${
          isModal ? 'min-h-[400px]' : 'min-h-[260px]'
        }`}
      />
      {onQuickAction && (
        <div
          role="group"
          aria-label="Quickly edit cluster architecture in YAML"
          data-testid="yaml-quick-actions"
          className="px-3 py-2 border-t border-[var(--color-sand)] bg-[var(--color-canvas)] flex flex-wrap items-center gap-1.5 shrink-0"
        >
          {quickActions.map((item) => (
            <button
              key={item.action}
              type="button"
              disabled={!item.enabled}
              data-testid={`yaml-quick-${item.action}`}
              onClick={() => onQuickAction(item.action)}
              className={`h-6.5 px-2 rounded-lg border font-mono text-[10.5px] font-semibold whitespace-nowrap shrink-0 transition-colors ${
                item.enabled
                  ? 'bg-[var(--color-paper)] border-[var(--color-sand-strong)] text-[var(--color-ink)] hover:border-[var(--color-tangerine)] hover:bg-[var(--color-marigold-soft)]/70'
                  : 'bg-[var(--color-cream)]/50 border-[var(--color-sand)] text-[var(--color-ink-muted)] opacity-50 cursor-default'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
      <div className="px-4 py-2 border-t border-[var(--color-sand)] bg-[var(--color-cream)]/60 flex items-center justify-between gap-2 text-[11px] font-mono shrink-0">
        <span className={parseWarning ? 'text-[var(--color-alert)] truncate' : 'text-[var(--color-ink-muted)] truncate'}>
          {parseWarning ?? t(UI_TEXT.lab.yamlEditHint)}
        </span>
        <span className="text-[var(--color-ink)] font-semibold tabular-nums shrink-0 whitespace-nowrap">
          {liveSummary ? `${liveSummary} · ${lines.length}L` : `${lines.length}L`}
        </span>
      </div>
    </div>
  );

  const renderDiff = (isModal = false) => {
    if (!diffResult) return renderLines(isModal);
    return (
      <div
        data-testid={isModal ? 'yaml-modal-diff' : 'yaml-diff-viewer'}
        className={`flex flex-col bg-[var(--color-paper)] ${isModal ? 'flex-1 min-h-0' : 'flex-1 min-h-[300px] xl:min-h-0'}`}
      >
        <div className="px-4 py-2 border-b border-[var(--color-sand)] bg-[var(--color-canvas)] flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-[var(--color-alert)] font-semibold truncate">
              {t(UI_TEXT.trace.diffBefore)}: {diffResult.beforeLabel}
            </span>
            <span className="text-[var(--color-ink-muted)]" aria-hidden="true">→</span>
            <span className="text-[var(--color-confirm)] font-semibold truncate">
              {t(UI_TEXT.trace.diffAfter)}: {diffResult.afterLabel}
            </span>
          </div>
          <div className="flex items-center gap-2 tabular-nums shrink-0">
            <span className="font-bold text-[var(--color-confirm)]">+{diffResult.added}</span>
            <span className="font-bold text-[var(--color-alert)]">−{diffResult.removed}</span>
          </div>
        </div>

        <div className="flex-1 overflow-auto stable-scroll py-2 font-mono text-[12px] leading-[1.68]">
          {!diffResult.hasChanges ? (
            <div className="px-4 py-8 text-center text-xs text-[var(--color-ink-muted)]">
              {t(UI_TEXT.trace.diffNoChanges)}
            </div>
          ) : (
            diffResult.lines.map((line, idx) => {
              const rowClass =
                line.kind === 'added'
                  ? 'bg-[var(--color-confirm-soft)]/75 text-[var(--color-ink)] border-l-[3px] border-[var(--color-confirm)]'
                  : line.kind === 'removed'
                  ? 'bg-[var(--color-alert-soft)]/75 text-[var(--color-ink)] border-l-[3px] border-[var(--color-alert)]'
                  : 'text-[var(--color-ink-body)] opacity-80 border-l-[3px] border-transparent';
              const marker = line.kind === 'added' ? '+' : line.kind === 'removed' ? '−' : ' ';
              const markerColor =
                line.kind === 'added'
                  ? 'text-[var(--color-confirm)] font-bold'
                  : line.kind === 'removed'
                  ? 'text-[var(--color-alert)] font-bold'
                  : 'text-[var(--color-ink-muted)]';

              return (
                <div key={idx} className={`px-3 pl-[10px] flex items-start gap-2 ${rowClass}`}>
                  <span className="w-6 text-right select-none tabular-nums text-[10.5px] text-[var(--color-ink-muted)] shrink-0">
                    {line.oldLineNo ?? ''}
                  </span>
                  <span className="w-6 text-right select-none tabular-nums text-[10.5px] text-[var(--color-ink-muted)] shrink-0">
                    {line.newLineNo ?? ''}
                  </span>
                  <span className={`w-3 text-center select-none shrink-0 ${markerColor}`}>
                    {marker}
                  </span>
                  <pre className="m-0 whitespace-pre font-mono flex-1 min-w-0">
                    {line.text || ' '}
                  </pre>
                </div>
              );
            })
          )}
        </div>
      </div>
    );
  };

  return (
    <>
      <section
        aria-label="Editable Kubernetes YAML manifest"
        data-testid="yaml-trace-panel"
        className="card-paper rounded-2xl overflow-hidden flex flex-col h-full min-h-[420px] xl:min-h-0"
      >
        {/* Calm Adaptive Editorial Header */}
        <div className="px-4 py-2.5 bg-[var(--color-cream)]/70 border-b border-[var(--color-sand)] flex items-center justify-between gap-2 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-mono text-[13px] font-bold text-[var(--color-ink)] truncate">
                {fileName}
              </span>
              {isEditing ? (
                <span
                  data-testid="yaml-live-sync-badge"
                  className="hidden sm:inline-flex items-center gap-1.5 text-[10.5px] font-mono font-bold text-[var(--color-confirm)] uppercase tracking-wide shrink-0"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-confirm)] animate-pulse" aria-hidden="true" />
                  Live Sync
                </span>
              ) : (
                <span className="hidden sm:inline text-[10.5px] font-mono font-semibold text-[var(--color-plum-deep)] uppercase tracking-wide shrink-0">
                  YAML
                </span>
              )}
            </div>
            <div className="text-[11px] font-mono text-[var(--color-ink-muted)] truncate">
              {objectSummary}
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {isEdited && (
              <button
                type="button"
                onClick={onResetYaml}
                title={t(UI_TEXT.compare.reset)}
                aria-label={t(UI_TEXT.compare.reset)}
                className="h-8 px-2.5 rounded-lg border border-[var(--color-sand-strong)] bg-[var(--color-paper)] text-[11px] font-semibold text-[var(--color-ink-body)] hover:text-[var(--color-ink)] hover:border-[var(--color-ink)] inline-flex items-center gap-1 transition-colors"
              >
                <RotateCcw className="w-3 h-3" aria-hidden="true" />
                <span className="hidden sm:inline">{t(UI_TEXT.compare.reset)}</span>
              </button>
            )}

            {diffResult && (
              <button
                type="button"
                onClick={toggleDiff}
                data-testid="yaml-trace-diff-btn"
                aria-pressed={isDiffing}
                className={`h-8 px-2.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 transition-colors ${
                  isDiffing
                    ? 'bg-[var(--color-plum-soft)] border-[var(--color-plum)] text-[var(--color-plum-deep)]'
                    : 'bg-[var(--color-paper)] border-[var(--color-sand-strong)] text-[var(--color-ink-body)] hover:text-[var(--color-ink)] hover:border-[var(--color-ink)]'
                }`}
              >
                <FileDiff className="w-3 h-3" aria-hidden="true" />
                <span>{t(UI_TEXT.trace.diffTab)}</span>
                {diffResult.hasChanges && (
                  <span className="hidden sm:inline font-mono text-[10px] tabular-nums opacity-85">
                    +{diffResult.added}/−{diffResult.removed}
                  </span>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={toggleEditing}
              data-testid="yaml-trace-edit-btn"
              className={`h-8 px-2.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1.5 transition-colors ${
                isEditing
                  ? 'bg-[var(--color-marigold-soft)] border-[var(--color-btn-border)] text-[var(--color-ink)]'
                  : 'bg-[var(--color-paper)] border-[var(--color-sand-strong)] text-[var(--color-ink-body)] hover:text-[var(--color-ink)] hover:border-[var(--color-ink)]'
              }`}
            >
              <Pencil className="w-3 h-3" aria-hidden="true" />
              <span>{isEditing ? t(UI_TEXT.trace.doneEdit) : t(UI_TEXT.trace.edit)}</span>
            </button>

            <button
              type="button"
              onClick={handleCopy}
              title={t(UI_TEXT.learn.copy)}
              aria-label={t(UI_TEXT.learn.copy)}
              className={`h-8 w-8 rounded-lg border inline-flex items-center justify-center transition-colors ${
                copied
                  ? 'bg-[var(--color-confirm-soft)] border-[var(--color-confirm)] text-[var(--color-confirm)]'
                  : 'bg-[var(--color-paper)] border-[var(--color-sand-strong)] text-[var(--color-ink-body)] hover:text-[var(--color-ink)] hover:border-[var(--color-ink)]'
              }`}
            >
              {copied ? <Check className="w-3.5 h-3.5" aria-hidden="true" /> : <Copy className="w-3.5 h-3.5" aria-hidden="true" />}
            </button>

            <button
              type="button"
              onClick={() => setIsExpanded(true)}
              title={t(UI_TEXT.trace.expand)}
              aria-label={t(UI_TEXT.trace.expand)}
              className="h-8 w-8 rounded-lg border border-[var(--color-sand-strong)] bg-[var(--color-paper)] text-[var(--color-ink-body)] hover:text-[var(--color-ink)] hover:border-[var(--color-ink)] inline-flex items-center justify-center transition-colors"
            >
              <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={handlePrimaryRun}
              data-testid="yaml-trace-run-btn"
              className={`tactile-btn h-8 px-3 rounded-lg text-[11.5px] font-bold inline-flex items-center gap-1.5 whitespace-nowrap leading-none ${
                isRunning && !isEditing
                  ? 'bg-[var(--color-alert)] text-white'
                  : 'bg-[var(--color-marigold)] text-[#1f120a]'
              }`}
            >
              {isRunning && !isEditing ? (
                <>
                  <Square className="w-2.5 h-2.5 fill-current" aria-hidden="true" />
                  <span>{t(UI_TEXT.trace.stop)}</span>
                </>
              ) : (
                <>
                  <Play className="w-3 h-3 fill-current" aria-hidden="true" />
                  <span>{t(UI_TEXT.trace.run)}</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* YAML Body */}
        {isEditing ? renderTextarea(false) : isDiffing ? renderDiff(false) : renderLines(false)}

        {/* Quiet Active Line Caption */}
        {!isEditing && !isDiffing && (
          <div className="px-4 py-2 border-t border-[var(--color-sand)] bg-[var(--color-canvas)] flex items-center gap-2.5 text-xs shrink-0">
            <span className="font-mono font-bold text-[var(--color-tangerine)] tabular-nums shrink-0">
              {lineBadge}
            </span>
            <span className="text-[var(--color-ink-body)] truncate">{activeLineNote}</span>
          </div>
        )}

        {/* Optional Collapsible Control-Plane Log (Closed by default for zero clutter!) */}
        <div className="border-t border-[var(--color-sand)] bg-[var(--color-cream)]/45 shrink-0">
          <button
            type="button"
            onClick={() => setLogOpen((v) => !v)}
            aria-expanded={logOpen}
            data-testid="yaml-trace-log-toggle"
            className="w-full px-4 py-2 flex items-center justify-between text-[11px] font-mono font-semibold text-[var(--color-ink-body)] hover:text-[var(--color-ink)] transition-colors"
          >
            <span className="inline-flex items-center gap-1.5">
              <span>{t(UI_TEXT.trace.eventMonitor)}</span>
              {logOpen ? <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" /> : <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />}
            </span>
            <span className="tabular-nums text-[var(--color-ink-muted)]">
              {logEntries.length} {t(UI_TEXT.trace.logs)}
            </span>
          </button>

          <div className="accordion-grid" data-open={logOpen ? 'true' : 'false'}>
            <div className="accordion-inner">
              <div
                ref={logScrollRef}
                data-testid="yaml-trace-log"
                className="max-h-[180px] overflow-y-auto overscroll-contain stable-scroll px-4 pb-3 font-mono text-[11px] leading-[1.55] space-y-1.5 border-t border-[var(--color-sand)]/70 pt-2.5"
              >
                {logEntries.map((ev) => (
                  <div key={ev.id} className="leading-[1.48] break-words">
                    <span className="text-[var(--color-ink-muted)] tabular-nums mr-1.5">
                      {ev.timestamp.replace(/^00:/, '')}
                    </span>
                    <span className="text-[var(--color-plum-deep)] font-semibold mr-1.5">
                      [{ev.source.slice(0, 12)}]
                    </span>
                    <span className={LOG_LEVEL_CLASS[ev.level]}>{ev.message}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Spacious Expand Modal */}
      {isExpanded && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={fileName}
          className="modal-backdrop-in fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/55"
          onClick={() => setIsExpanded(false)}
        >
          <div
            className="modal-panel-in w-full max-w-4xl h-[82vh] max-h-[760px] card-paper rounded-2xl overflow-hidden shadow-2xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 bg-[var(--color-cream)] border-b border-[var(--color-sand-strong)] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-mono font-bold text-sm text-[var(--color-ink)] truncate">
                  {fileName}
                </span>
                <span className="text-xs font-mono text-[var(--color-tangerine)] font-semibold shrink-0">
                  {lineBadge}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={toggleEditing}
                  className="h-8 px-3 rounded-lg border border-[var(--color-sand-strong)] bg-[var(--color-paper)] text-xs font-bold text-[var(--color-ink)] inline-flex items-center gap-1.5"
                >
                  <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{isEditing ? t(UI_TEXT.trace.doneEdit) : t(UI_TEXT.trace.edit)}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handlePrimaryRun();
                    setIsExpanded(false);
                  }}
                  className="tactile-btn h-8 px-3 rounded-lg bg-[var(--color-marigold)] text-[#1f120a] text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                  <span>{t(UI_TEXT.trace.run)}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsExpanded(false)}
                  aria-label={t(UI_TEXT.learn.close)}
                  className="h-8 w-8 rounded-lg border border-[var(--color-sand-strong)] bg-[var(--color-paper)] text-[var(--color-ink)] inline-flex items-center justify-center"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            {isEditing ? renderTextarea(true) : isDiffing ? renderDiff(true) : renderLines(true)}

            {!isEditing && !isDiffing && (
              <div className="px-4 py-2.5 bg-[var(--color-canvas)] border-t border-[var(--color-sand)] flex items-center gap-2 text-xs">
                <span className="font-mono font-bold text-[var(--color-tangerine)] shrink-0">
                  {lineBadge}
                </span>
                <span className="text-[var(--color-ink-body)]">{activeLineNote}</span>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
