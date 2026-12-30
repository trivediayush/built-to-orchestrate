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
  diffResult?: YamlDiffResult;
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
  /** Bi-directional hover sync callbacks */
  onHoverLineText?: (lineText: string | null) => void;
  externalMatchPattern?: RegExp | null;
}

const TOKEN_CLASS: Record<CodeTokenKind, string> = {
  comment: 'text-[#8B8BA0] italic',
  docsep: 'text-[#F9735B] font-bold',
  key: 'text-[#DDD6FE] font-semibold',
  string: 'text-[#6EE7B7]',
  number: 'text-[#C4B5FD] font-semibold',
  bool: 'text-[#F472B6] font-semibold',
  command: 'text-[#F472B6] font-semibold',
  flag: 'text-[#FDA4AF]',
  operator: 'text-[#9CA3AF]',
  plain: 'text-[#F4F4F8]',
};

const LOG_LEVEL_CLASS: Record<YamlExecutionLogEntry['level'], string> = {
  info: 'text-[#D4D4E0]',
  ok: 'text-[#6EE7B7]',
  warn: 'text-[#FCA5A5]',
  exec: 'text-[#F9735B] font-semibold',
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
  onHoverLineText,
  externalMatchPattern = null,
}: YamlExecutionEditorProps) {
  const [viewMode, setViewMode] = useState<'preview' | 'edit' | 'diff'>('preview');
  const isEditing = viewMode === 'edit';
  const isDiffing = viewMode === 'diff';
  const [copied, setCopied] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [logOpen, setLogOpen] = useState(false);

  const activeLineRef = useRef<HTMLDivElement | null>(null);
  const modalActiveLineRef = useRef<HTMLDivElement | null>(null);
  const logScrollRef = useRef<HTMLDivElement | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const [highlightStart, highlightEnd] = activeRange;
  const lineBadge =
    highlightStart === highlightEnd ? `L${highlightStart}` : `L${highlightStart}–${highlightEnd}`;

  useEffect(() => {
    if (isEditing) return;
    activeLineRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [highlightStart, highlightEnd, isEditing, fileName]);

  useEffect(() => {
    if (!isExpanded || isEditing) return;
    modalActiveLineRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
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

  const toggleEditing = () => {
    setViewMode((prev) => {
      const next = prev === 'edit' ? 'preview' : 'edit';
      if (next === 'edit') onStartEditing?.();
      return next;
    });
  };

  const handleCopy = () => {
    void navigator.clipboard?.writeText(rawYaml).catch(() => undefined);
    setCopied(true);
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => {
      setCopied(false);
      copyTimerRef.current = null;
    }, 1400);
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
      onMouseLeave={() => onHoverLineText?.(null)}
      className={`overflow-auto py-3 font-mono text-[12.5px] leading-[1.7] bg-[var(--surface-code)] ${
        isModal ? 'flex-1 min-h-0' : 'flex-1 min-h-[300px] xl:min-h-0'
      }`}
    >
      {lines.map((lineText, idx) => {
        const lineNo = idx + 1;
        const isActive = lineNo >= highlightStart && lineNo <= highlightEnd;
        const isExternalMatch = externalMatchPattern ? externalMatchPattern.test(lineText) : false;
        const isFirstActive = lineNo === highlightStart;
        const tokens = tokenizeCodeLine(lineText, 'yaml');

        return (
          <div
            key={lineNo}
            ref={isFirstActive ? (isModal ? modalActiveLineRef : activeLineRef) : undefined}
            data-active-line={isActive ? 'true' : undefined}
            onClick={() => onSelectLine(lineNo)}
            onMouseEnter={() => onHoverLineText?.(lineText)}
            className={`px-4 flex items-start gap-3 cursor-pointer transition-colors ${
              isExternalMatch
                ? 'bg-[#6D28D9]/30 border-l-[3px] border-[#A78BFA] pl-[13px]'
                : isActive
                ? 'bg-[#F95738]/20 border-l-[3px] border-[#F95738] pl-[13px]'
                : 'border-l-[3px] border-transparent pl-[13px] opacity-80 hover:opacity-100 hover:bg-white/5'
            }`}
          >
            <span
              className={`w-6 text-right select-none tabular-nums text-[11px] shrink-0 pt-[1px] ${
                isExternalMatch
                  ? 'text-[#C4B5FD] font-bold'
                  : isActive
                  ? 'text-[#F9735B] font-bold'
                  : 'text-[#6E6E85]'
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

  const quickActions: Array<{ action: YamlQuickAction; label: string; enabled: boolean }> = [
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
    onChangeYaml(`${rawYaml.slice(0, start)}  ${rawYaml.slice(end)}`);
    window.requestAnimationFrame(() => {
      target.selectionStart = start + 2;
      target.selectionEnd = start + 2;
    });
  };

  const renderTextarea = (isModal = false) => (
    <div className={`flex flex-col bg-[var(--surface-code)] ${isModal ? 'flex-1 min-h-0' : 'flex-1 min-h-[300px]'}`}>
      <textarea
        aria-label={`Edit ${fileName}`}
        data-testid={isModal ? 'yaml-modal-textarea' : 'yaml-trace-textarea'}
        spellCheck={false}
        value={rawYaml}
        onChange={(e) => onChangeYaml(e.target.value)}
        onKeyDown={handleTextareaKeyDown}
        className={`w-full flex-1 p-4 font-mono text-[12.5px] leading-[1.7] bg-transparent text-[#F4F4F8] caret-[#F95738] resize-none focus:outline-none ${
          isModal ? 'min-h-[400px]' : 'min-h-[260px]'
        }`}
      />
      {onQuickAction && (
        <div
          role="group"
          aria-label="Quickly edit cluster architecture in YAML"
          data-testid="yaml-quick-actions"
          className="px-3 py-2 border-t border-[#2A2A35] bg-[#1C1C24] flex flex-wrap items-center gap-1.5 shrink-0"
        >
          {quickActions.map((item) => (
            <button
              key={item.action}
              type="button"
              disabled={!item.enabled}
              data-testid={`yaml-quick-${item.action}`}
              onClick={() => onQuickAction(item.action)}
              className={`h-6.5 px-2 rounded-md border font-mono text-[10.5px] font-semibold whitespace-nowrap shrink-0 transition-colors ${
                item.enabled
                  ? 'bg-[#262632] border-[#38384A] text-[#F4F4F8] hover:border-[#F95738] hover:text-white'
                  : 'bg-[#1A1A22] border-[#262632] text-[#6E6E85] opacity-50 cursor-default'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
      <div className="px-4 py-2 border-t border-[#2A2A35] bg-[#181820] flex items-center justify-between gap-2 text-[11px] font-mono shrink-0">
        <span className={parseWarning ? 'text-[#FCA5A5] truncate' : 'text-[#8B8BA0] truncate'}>
          {parseWarning ?? 'Edit YAML directly — diagram updates live'}
        </span>
        <span className="text-[#D4D4E0] font-semibold tabular-nums shrink-0 whitespace-nowrap">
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
        className={`flex flex-col bg-[var(--surface-code)] text-[#F4F4F8] ${
          isModal ? 'flex-1 min-h-0' : 'flex-1 min-h-[300px] xl:min-h-0'
        }`}
      >
        <div className="px-4 py-2 border-b border-[#2A2A35] bg-[#1C1C24] flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-[#FCA5A5] font-semibold truncate">Before: {diffResult.beforeLabel}</span>
            <span className="text-[#6E6E85]">→</span>
            <span className="text-[#6EE7B7] font-semibold truncate">After: {diffResult.afterLabel}</span>
          </div>
          <div className="flex items-center gap-2 tabular-nums shrink-0">
            <span className="font-bold text-[#6EE7B7]">+{diffResult.added}</span>
            <span className="font-bold text-[#FCA5A5]">−{diffResult.removed}</span>
          </div>
        </div>

        <div className="flex-1 overflow-auto py-2 font-mono text-[12px] leading-[1.68]">
          {!diffResult.hasChanges ? (
            <div className="px-4 py-8 text-center text-xs text-[#8B8BA0]">No changes yet.</div>
          ) : (
            diffResult.lines.map((line, idx) => {
              const rowClass =
                line.kind === 'added'
                  ? 'bg-[#059669]/25 border-l-[3px] border-[#10B981]'
                  : line.kind === 'removed'
                  ? 'bg-[#DC2626]/25 border-l-[3px] border-[#EF4444]'
                  : 'border-l-[3px] border-transparent opacity-75';
              return (
                <div key={idx} className={`px-3 pl-[10px] flex items-start gap-2 ${rowClass}`}>
                  <span className="w-6 text-right select-none tabular-nums text-[10.5px] text-[#8B8BA0] shrink-0">
                    {line.oldLineNo ?? ''}
                  </span>
                  <span className="w-6 text-right select-none tabular-nums text-[10.5px] text-[#8B8BA0] shrink-0">
                    {line.newLineNo ?? ''}
                  </span>
                  <span className="w-3 text-center select-none font-bold shrink-0">
                    {line.kind === 'added' ? '+' : line.kind === 'removed' ? '−' : ' '}
                  </span>
                  <pre className="m-0 whitespace-pre font-mono flex-1 min-w-0">{line.text || ' '}</pre>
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
        className="rounded-2xl overflow-hidden border border-[#2A2A35] bg-[var(--surface-code)] flex flex-col h-full min-h-[420px] xl:min-h-0"
      >
        <div className="px-4 py-2.5 bg-[#1C1C24] border-b border-[#2A2A35] flex items-center justify-between gap-2 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-mono text-[13px] font-bold text-[#F4F4F8] truncate">{fileName}</span>
              {isEditing ? (
                <span
                  data-testid="yaml-live-sync-badge"
                  className="hidden sm:inline-flex items-center gap-1.5 text-[10px] font-mono font-bold text-[#6EE7B7] uppercase tracking-wide shrink-0"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-[#10B981] animate-pulse" />
                  Live Sync
                </span>
              ) : (
                <span className="hidden sm:inline text-[10px] font-mono font-semibold text-[#C4B5FD] uppercase tracking-wide shrink-0">
                  YAML
                </span>
              )}
            </div>
            <div className="text-[11px] font-mono text-[#8B8BA0] truncate">{objectSummary}</div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {isEdited && (
              <button
                type="button"
                onClick={onResetYaml}
                className="h-8 px-2.5 rounded-lg border border-[#343444] bg-[#262632] text-[11px] font-semibold text-[#D4D4E0] hover:text-white inline-flex items-center gap-1"
              >
                <RotateCcw className="w-3 h-3" />
                <span className="hidden sm:inline">Reset</span>
              </button>
            )}
            {diffResult && (
              <button
                type="button"
                onClick={() => setViewMode((p) => (p === 'diff' ? 'preview' : 'diff'))}
                data-testid="yaml-trace-diff-btn"
                aria-pressed={isDiffing}
                className={`h-8 px-2.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 ${
                  isDiffing
                    ? 'bg-[#6D28D9] border-[#6D28D9] text-white'
                    : 'bg-[#262632] border-[#343444] text-[#D4D4E0] hover:text-white'
                }`}
              >
                <FileDiff className="w-3 h-3" />
                <span>Diff</span>
                {diffResult.hasChanges && (
                  <span className="hidden sm:inline font-mono text-[10px] tabular-nums opacity-90">
                    +{diffResult.added}/−{diffResult.removed}
                  </span>
                )}
              </button>
            )}
            <button
              type="button"
              onClick={toggleEditing}
              data-testid="yaml-trace-edit-btn"
              className={`h-8 px-2.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1.5 ${
                isEditing
                  ? 'bg-[#F95738] border-[#F95738] text-white'
                  : 'bg-[#262632] border-[#343444] text-[#D4D4E0] hover:text-white'
              }`}
            >
              <Pencil className="w-3 h-3" />
              <span>{isEditing ? 'Done' : 'Edit'}</span>
            </button>
            <button
              type="button"
              onClick={handleCopy}
              aria-label="Copy YAML"
              className="h-8 w-8 rounded-lg border border-[#343444] bg-[#262632] text-[#D4D4E0] hover:text-white inline-flex items-center justify-center"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-[#6EE7B7]" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={() => setIsExpanded(true)}
              aria-label="Expand YAML editor"
              className="h-8 w-8 rounded-lg border border-[#343444] bg-[#262632] text-[#D4D4E0] hover:text-white inline-flex items-center justify-center"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handlePrimaryRun}
              data-testid="yaml-trace-run-btn"
              className={`h-8 px-3 rounded-lg text-[11.5px] font-bold inline-flex items-center gap-1.5 whitespace-nowrap ${
                isRunning && !isEditing ? 'bg-[#DC2626] text-white' : 'bg-[#F95738] text-white hover:bg-[#DC3B1E]'
              }`}
            >
              {isRunning && !isEditing ? (
                <>
                  <Square className="w-2.5 h-2.5 fill-current" />
                  <span>Stop</span>
                </>
              ) : (
                <>
                  <Play className="w-3 h-3 fill-current" />
                  <span>Run</span>
                </>
              )}
            </button>
          </div>
        </div>

        {isEditing ? renderTextarea(false) : isDiffing ? renderDiff(false) : renderLines(false)}

        {!isEditing && !isDiffing && (
          <div className="px-4 py-2 border-t border-[#2A2A35] bg-[#181820] flex items-center gap-2.5 text-xs shrink-0">
            <span className="font-mono font-bold text-[#F9735B] tabular-nums shrink-0">{lineBadge}</span>
            <span className="text-[#D4D4E0] truncate">{activeLineNote}</span>
          </div>
        )}

        <div className="border-t border-[#2A2A35] bg-[#181820] shrink-0">
          <button
            type="button"
            onClick={() => setLogOpen((v) => !v)}
            aria-expanded={logOpen}
            data-testid="yaml-trace-log-toggle"
            className="w-full px-4 py-2 flex items-center justify-between text-[11px] font-mono font-semibold text-[#D4D4E0] hover:text-white"
          >
            <span className="inline-flex items-center gap-1.5">
              <span>Control-Plane Log</span>
              {logOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
            </span>
            <span className="tabular-nums text-[#8B8BA0]">{logEntries.length} events</span>
          </button>

          <div className="accordion-grid" data-open={logOpen ? 'true' : 'false'}>
            <div className="accordion-inner">
              <div
                ref={logScrollRef}
                data-testid="yaml-trace-log"
                className="max-h-[180px] overflow-y-auto px-4 pb-3 font-mono text-[11px] leading-[1.55] space-y-1.5 border-t border-[#2A2A35] pt-2.5"
              >
                {logEntries.map((ev) => (
                  <div key={ev.id} className="break-words">
                    <span className="text-[#6E6E85] tabular-nums mr-1.5">
                      {ev.timestamp.replace(/^00:/, '')}
                    </span>
                    <span className="text-[#C4B5FD] font-semibold mr-1.5">[{ev.source.slice(0, 12)}]</span>
                    <span className={LOG_LEVEL_CLASS[ev.level]}>{ev.message}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {isExpanded && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={fileName}
          className="modal-backdrop-in fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/60"
          onClick={() => setIsExpanded(false)}
        >
          <div
            className="modal-panel-in w-full max-w-4xl h-[82vh] max-h-[760px] rounded-2xl overflow-hidden border border-[#2A2A35] bg-[var(--surface-code)] shadow-2xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 bg-[#1C1C24] border-b border-[#2A2A35] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-mono font-bold text-sm text-[#F4F4F8] truncate">{fileName}</span>
                <span className="text-xs font-mono text-[#F9735B] font-semibold shrink-0">{lineBadge}</span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={toggleEditing}
                  className="h-8 px-3 rounded-lg border border-[#343444] bg-[#262632] text-xs font-bold text-[#F4F4F8] inline-flex items-center gap-1.5"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>{isEditing ? 'Done' : 'Edit'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handlePrimaryRun();
                    setIsExpanded(false);
                  }}
                  className="h-8 px-3 rounded-lg bg-[#F95738] text-white text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Run</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsExpanded(false)}
                  aria-label="Close expanded editor"
                  className="h-8 w-8 rounded-lg border border-[#343444] bg-[#262632] text-[#F4F4F8] inline-flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            {isEditing ? renderTextarea(true) : isDiffing ? renderDiff(true) : renderLines(true)}
          </div>
        </div>
      )}
    </>
  );
}
