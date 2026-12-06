import { ListMusic, Mic, Moon, Settings, Sun } from 'lucide-react';

export type AppDestination = 'record' | 'recordings' | 'qt-code' | 'build-guide';

interface TopBarProps {
  activeDestination: AppDestination;
  onSelectDestination: (dest: AppDestination) => void;
  recordingsCount: number;
  isDark: boolean;
  onToggleDark: () => void;
  onOpenSettings: () => void;
}

const DESKTOP_NAV_ITEMS: Array<{ id: AppDestination; label: string }> = [
  { id: 'record', label: 'Recorder' },
  { id: 'recordings', label: 'Library' },
  { id: 'qt-code', label: 'Qt QML' },
  { id: 'build-guide', label: 'Build Guide' },
];

const MOBILE_NAV_ITEMS: Array<{ id: 'record' | 'recordings'; label: string }> = [
  { id: 'record', label: 'Recorder' },
  { id: 'recordings', label: 'Library' },
];

export function TopBar({
  activeDestination,
  onSelectDestination,
  recordingsCount,
  isDark,
  onToggleDark,
  onOpenSettings,
}: TopBarProps) {
  return (
    <>
      <header className="sticky top-0 z-30 h-[52px] md:h-16 border-b border-[var(--m3-outline-variant)] bg-[var(--m3-surface)]/95 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => onSelectDestination('record')}
            className="text-lg font-bold tracking-tight text-[var(--m3-on-surface)] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--m3-primary)]"
          >
            Sona Recorder
          </button>

          {/* Zone 2: Clean single-line desktop navigation links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium"
          >
            {DESKTOP_NAV_ITEMS.map((item) => {
              const isActive = activeDestination === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => onSelectDestination(item.id)}
                  className={`relative py-2 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--m3-primary)] ${
                    isActive
                      ? 'text-[var(--m3-primary)] font-semibold'
                      : 'text-[var(--m3-on-surface-variant)] hover:text-[var(--m3-on-surface)]'
                  }`}
                >
                  {item.label}
                  {item.id === 'recordings' ? ` (${recordingsCount})` : ''}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 -bottom-[13px] h-[2px] rounded-full bg-[var(--m3-primary)]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Dark mode and Settings icon actions */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onToggleDark}
              aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full text-[var(--m3-on-surface-variant)] transition-colors hover:bg-[var(--m3-surface-container)] hover:text-[var(--m3-on-surface)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--m3-primary)]"
            >
              {isDark ? (
                <Sun className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Moon className="h-5 w-5" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Open audio and theme settings"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full text-[var(--m3-on-surface-variant)] transition-colors hover:bg-[var(--m3-surface-container)] hover:text-[var(--m3-on-surface)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--m3-primary)]"
            >
              <Settings className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Material 3 Bottom Navigation Bar — strictly two buttons: Recorder and Library */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 left-0 right-0 z-40 grid h-[60px] grid-cols-2 border-t border-[var(--m3-outline-variant)] bg-[var(--m3-surface-low)]/95 backdrop-blur-md md:hidden"
      >
        {MOBILE_NAV_ITEMS.map((item) => {
          const isActive = activeDestination === item.id;
          const Icon = item.id === 'record' ? Mic : ListMusic;
          return (
            <button
              key={item.id}
              type="button"
              aria-current={isActive ? 'page' : undefined}
              onClick={() => onSelectDestination(item.id)}
              className="flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[var(--m3-primary)]"
            >
              <span
                className={`flex h-7 w-16 items-center justify-center rounded-full transition-colors ${
                  isActive
                    ? 'bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)]'
                    : 'text-[var(--m3-on-surface-variant)]'
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <span
                className={
                  isActive
                    ? 'font-semibold text-[var(--m3-on-surface)]'
                    : 'text-[var(--m3-on-surface-variant)]'
                }
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
