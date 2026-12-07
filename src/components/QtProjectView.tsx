import { useMemo, useState } from 'react';
import { ArrowLeft, Check, Copy, Download, FileCode2 } from 'lucide-react';
import {
  type QtFileGroup,
  type QtProjectConfig,
  generateQtProjectFiles,
} from '../qt/projectFiles';
import { MATERIAL_THEME_SEEDS } from '../qt/themeTokens';
import { AUDIO_FORMATS } from '../utils/audioLogic';

interface QtProjectViewProps {
  config: QtProjectConfig;
  onExportZip: () => void;
  exportConfirmed: boolean;
  onBack?: () => void;
}

const GROUP_LABELS: Record<QtFileGroup, string> = {
  qml: 'Qt Quick Controls 2 · QML',
  cpp: 'C++20 Qt Multimedia Backend',
  build: 'CMake, Android & Debian Packaging',
};

export function QtProjectView({
  config,
  onExportZip,
  exportConfirmed,
  onBack,
}: QtProjectViewProps) {
  const files = useMemo(() => generateQtProjectFiles(config), [config]);
  const [selectedPath, setSelectedPath] = useState<string>('qml/Main.qml');
  const [copiedPath, setCopiedPath] = useState<string | null>(null);

  const selectedFile =
    files.find((f) => f.path === selectedPath) ?? files[0];

  const groupedFiles = useMemo(() => {
    const groups: Record<QtFileGroup, typeof files> = {
      qml: [],
      cpp: [],
      build: [],
    };
    for (const file of files) {
      groups[file.group].push(file);
    }
    return groups;
  }, [files]);

  const handleCopy = async () => {
    if (!selectedFile) return;
    try {
      await navigator.clipboard.writeText(selectedFile.content);
      setCopiedPath(selectedFile.path);
      setTimeout(() => setCopiedPath(null), 1800);
    } catch {
      setCopiedPath(selectedFile.path);
      setTimeout(() => setCopiedPath(null), 1800);
    }
  };

  const handleDownloadSingle = () => {
    if (!selectedFile) return;
    const blob = new Blob([selectedFile.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = selectedFile.label;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const lines = selectedFile.content.split('\n');

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 pb-24 sm:px-6 lg:px-8 md:pb-10">
      {onBack && (
        <div className="mb-4">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-full bg-[var(--m3-surface-low)] px-4 text-sm font-semibold text-[var(--m3-on-surface)] transition-colors hover:bg-[var(--m3-surface-container)]"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Back to Recorder</span>
          </button>
        </div>
      )}
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--m3-on-surface)]">
            Qt 6 QML Project Source
          </h1>
          <p className="mt-1 text-sm text-[var(--m3-on-surface-variant)]">
            {files.length} files synced to{' '}
            {config.followSystemTheme ? 'System Dynamic' : MATERIAL_THEME_SEEDS[config.seedId].label} ·{' '}
            {AUDIO_FORMATS[config.defaultFormat].shortLabel} · {config.sampleRate / 1000} kHz ·{' '}
            {config.followSystemTheme
              ? 'Follows OS theme'
              : config.isDarkDefault
                ? 'Dark default'
                : 'Light default'}
          </p>
        </div>

        <button
          type="button"
          onClick={onExportZip}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[var(--m3-primary)] px-5 text-sm font-semibold text-[var(--m3-on-primary)] transition-opacity hover:opacity-92 whitespace-nowrap"
        >
          <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{exportConfirmed ? 'Downloaded Zip' : 'Export Qt Zip'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Left file tree */}
        <aside
          aria-label="Qt project files"
          className="rounded-3xl bg-[var(--m3-surface-low)] p-4 lg:col-span-4"
        >
          <div className="space-y-5">
            {(['qml', 'cpp', 'build'] as const).map((groupKey) => (
              <div key={groupKey}>
                <h2 className="px-3 pb-2 text-xs font-semibold text-[var(--m3-on-surface-variant)]">
                  {GROUP_LABELS[groupKey]}
                </h2>
                <ul className="space-y-1">
                  {groupedFiles[groupKey].map((file) => {
                    const isSelected = file.path === selectedFile.path;
                    return (
                      <li key={file.path}>
                        <button
                          type="button"
                          onClick={() => setSelectedPath(file.path)}
                          aria-current={isSelected ? 'true' : undefined}
                          className={`flex w-full min-h-[40px] items-center gap-2.5 rounded-2xl px-3 py-2 text-left text-xs font-medium transition-colors ${
                            isSelected
                              ? 'bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] font-semibold'
                              : 'text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-container)]'
                          }`}
                        >
                          <FileCode2 className="h-4 w-4 shrink-0 opacity-75" aria-hidden="true" />
                          <span className="truncate font-mono-tabular">{file.path}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        </aside>

        {/* Right code inspector */}
        <section
          aria-label={`Source code for ${selectedFile.path}`}
          className="overflow-hidden rounded-3xl bg-[var(--m3-surface-low)] lg:col-span-8"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--m3-outline-variant)] px-5 py-4">
            <div className="min-w-0">
              <h2 className="truncate font-mono-tabular text-sm font-semibold text-[var(--m3-on-surface)]">
                {selectedFile.path}
              </h2>
              <p className="mt-0.5 text-xs text-[var(--m3-on-surface-variant)]">
                {selectedFile.summary}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  void handleCopy();
                }}
                aria-label={`Copy ${selectedFile.path}`}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[var(--m3-surface-container)] px-3.5 text-xs font-semibold text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-high)] whitespace-nowrap"
              >
                {copiedPath === selectedFile.path ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[var(--m3-primary)]" aria-hidden="true" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Copy</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleDownloadSingle}
                aria-label={`Download ${selectedFile.label}`}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[var(--m3-surface-container)] px-3.5 text-xs font-semibold text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-high)] whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>File</span>
              </button>
            </div>
          </div>

          <div className="max-h-[640px] overflow-auto bg-[var(--m3-surface)] p-4 sm:p-5">
            <pre className="font-mono-tabular text-xs leading-relaxed text-[var(--m3-on-surface)]">
              <code>
                {lines.map((line, idx) => (
                  <div key={idx} className="table-row">
                    <span className="table-cell select-none pr-4 text-right text-[var(--m3-outline)]">
                      {idx + 1}
                    </span>
                    <span className="table-cell whitespace-pre">{line}</span>
                  </div>
                ))}
              </code>
            </pre>
          </div>
        </section>
      </div>
    </div>
  );
}
