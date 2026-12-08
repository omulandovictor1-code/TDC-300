import { Clock, ShieldCheck } from 'lucide-react';
import { formatCountdown } from '../utils/assessment';
import { PWAInstallButton } from './PWAInstallButton';

export type PortalTab =
  | 'assessment'
  | 'past-papers'
  | 'lecture-notes'
  | 'student-portal'
  | 'feedback'
  | 'teacher-portal';

export type SelectedPortalMode = 'chooser' | 'student' | 'teacher';

interface HeaderProps {
  selectedPortal: SelectedPortalMode;
  isAuthenticated: boolean;
  isTeacher: boolean;
  activeTab: PortalTab;
  timerSeconds: number;
  isSubmitted: boolean;
  pastTimerState?: { active: boolean; timerSeconds: number; submitted: boolean };
  onSelectPortal: (portal: SelectedPortalMode) => void;
  onSelectTab: (tab: PortalTab) => void;
  onStartClick: () => void;
  onSignOut: () => void;
}

export function Header({
  selectedPortal,
  isAuthenticated,
  isTeacher,
  activeTab,
  timerSeconds,
  isSubmitted,
  pastTimerState,
  onSelectPortal,
  onSelectTab,
  onStartClick,
  onSignOut,
}: HeaderProps) {
  const showPastTimer = activeTab === 'past-papers' && pastTimerState?.active;
  const activeTimerSeconds = showPastTimer
    ? pastTimerState.timerSeconds
    : timerSeconds;
  const activeTimerDone = showPastTimer
    ? pastTimerState.submitted
    : isSubmitted;
  const isLowTime = activeTimerSeconds > 0 && activeTimerSeconds <= 300;

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-[#dde2df] print:hidden">
      <div className="max-w-[1180px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3 lg:gap-6">
        <button
          type="button"
          onClick={() => {
            if (!isAuthenticated) {
              onSelectPortal('student');
            } else if (isTeacher && selectedPortal === 'teacher') {
              onSelectTab('teacher-portal');
            } else {
              onSelectTab('assessment');
            }
          }}
          className="text-left font-display text-sm sm:text-lg lg:text-xl font-bold tracking-tight text-[#14362b] whitespace-nowrap truncate flex-1 min-w-0 lg:flex-initial focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c87d28] rounded cursor-pointer"
        >
          TDC 300 by Teacher Omulando
        </button>

        <nav
          aria-label="Primary"
          className="hidden lg:flex items-center gap-4 xl:gap-5 text-sm font-medium text-[#4b5853]"
        >
          {!isAuthenticated ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                data-testid="header-student-signin-btn"
                onClick={() => onSelectPortal('student')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedPortal !== 'teacher'
                    ? 'bg-[#c87d28] text-white border-[#c87d28]'
                    : 'bg-white text-[#14362b] border-[#dde2df] hover:bg-[#f8f7f3]'
                }`}
              >
                Student Sign-In
              </button>
              <button
                type="button"
                data-testid="header-teacher-signin-btn"
                onClick={() => onSelectPortal('teacher')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedPortal === 'teacher'
                    ? 'bg-[#14362b] text-white border-[#14362b]'
                    : 'bg-white text-[#14362b] border-[#dde2df] hover:bg-[#f8f7f3]'
                }`}
              >
                Teacher Sign-In
              </button>
            </div>
          ) : isTeacher && selectedPortal === 'teacher' ? (
            <>
              <button
                type="button"
                onClick={() => onSelectTab('teacher-portal')}
                className={`cursor-pointer whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition-colors ${
                  activeTab === 'teacher-portal'
                    ? 'text-[#14362b] font-semibold underline underline-offset-4'
                    : 'hover:text-[#14362b]'
                }`}
              >
                <ShieldCheck className="w-4 h-4 text-[#137333]" aria-hidden="true" />
                <span>Teacher &amp; Admin Workspace</span>
              </button>
              <button
                type="button"
                onClick={() => onSelectTab('lecture-notes')}
                className={`cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                  activeTab === 'lecture-notes'
                    ? 'text-[#14362b] font-semibold underline underline-offset-4'
                    : 'hover:text-[#14362b]'
                }`}
              >
                Notes
              </button>
              <button
                type="button"
                onClick={() => {
                  onSelectPortal('student');
                  onSelectTab('assessment');
                }}
                className="cursor-pointer whitespace-nowrap shrink-0 hover:text-[#14362b] transition-colors"
              >
                Preview Student Portal
              </button>
              <button
                type="button"
                onClick={onSignOut}
                className="cursor-pointer whitespace-nowrap shrink-0 text-[#4b5853] hover:text-[#c5221f] transition-colors"
              >
                Sign Out
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => onSelectTab('assessment')}
                className={`cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                  activeTab === 'assessment'
                    ? 'text-[#14362b] font-semibold underline underline-offset-4'
                    : 'hover:text-[#14362b]'
                }`}
              >
                Topics
              </button>
              <button
                type="button"
                onClick={() => onSelectTab('past-papers')}
                className={`cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                  activeTab === 'past-papers'
                    ? 'text-[#14362b] font-semibold underline underline-offset-4'
                    : 'hover:text-[#14362b]'
                }`}
              >
                Past Papers
              </button>
              <button
                type="button"
                onClick={() => onSelectTab('lecture-notes')}
                className={`cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                  activeTab === 'lecture-notes'
                    ? 'text-[#14362b] font-semibold underline underline-offset-4'
                    : 'hover:text-[#14362b]'
                }`}
              >
                Notes
              </button>
              <button
                type="button"
                onClick={() => onSelectTab('student-portal')}
                className={`cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                  activeTab === 'student-portal'
                    ? 'text-[#14362b] font-semibold underline underline-offset-4'
                    : 'hover:text-[#14362b]'
                }`}
              >
                My Results
              </button>
              <button
                type="button"
                onClick={() => onSelectTab('feedback')}
                className={`cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                  activeTab === 'feedback'
                    ? 'text-[#14362b] font-semibold underline underline-offset-4'
                    : 'hover:text-[#14362b]'
                }`}
              >
                Feedback
              </button>
              {isTeacher && (
                <button
                  type="button"
                  onClick={() => {
                    onSelectPortal('teacher');
                    onSelectTab('teacher-portal');
                  }}
                  className="cursor-pointer whitespace-nowrap shrink-0 font-semibold text-[#14362b] hover:underline underline-offset-4"
                >
                  Back to Teacher Portal
                </button>
              )}
              <button
                type="button"
                onClick={onSignOut}
                className="cursor-pointer whitespace-nowrap shrink-0 text-[#4b5853] hover:text-[#c5221f] transition-colors"
              >
                Sign Out
              </button>
            </>
          )}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          {isAuthenticated && <PWAInstallButton variant="header" label="Download App" />}
          {!isAuthenticated ? (
            <div className="lg:hidden flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onSelectPortal('student')}
                className={`px-2.5 py-1.5 text-xs font-semibold rounded-md border whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedPortal !== 'teacher'
                    ? 'bg-[#c87d28] text-white border-[#c87d28]'
                    : 'bg-white text-[#14362b] border-[#dde2df]'
                }`}
              >
                Student
              </button>
              <button
                type="button"
                onClick={() => onSelectPortal('teacher')}
                className={`px-2.5 py-1.5 text-xs font-semibold rounded-md border whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedPortal === 'teacher'
                    ? 'bg-[#14362b] text-white border-[#14362b]'
                    : 'bg-white text-[#14362b] border-[#dde2df]'
                }`}
              >
                Teacher
              </button>
            </div>
          ) : (activeTab === 'assessment' || showPastTimer) && !(isTeacher && selectedPortal === 'teacher') ? (
            <div
              role="timer"
              aria-live="polite"
              aria-label="Time remaining"
              className={`flex items-center gap-1.5 sm:gap-2.5 px-2.5 py-1.5 sm:px-3.5 sm:py-2 rounded-md border text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 ${
                isLowTime && !activeTimerDone
                  ? 'bg-[#fce8e6] text-[#c5221f] border-[#c5221f]/30'
                  : 'bg-[#14362b] text-white border-[#c87d28]'
              }`}
            >
              <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Time Left:</span>
              <span
                data-testid="timer-display"
                className={`font-mono tabular-nums text-sm sm:text-base font-semibold ${
                  isLowTime && !activeTimerDone ? 'text-[#c5221f]' : 'text-[#f4c483]'
                }`}
              >
                {formatCountdown(activeTimerSeconds)}
              </span>
            </div>
          ) : isTeacher && selectedPortal === 'teacher' ? (
            <button
              type="button"
              onClick={() => onSelectTab('teacher-portal')}
              className="px-3 py-1.5 sm:px-4 sm:py-2 text-xs sm:text-sm font-semibold text-white bg-[#14362b] hover:bg-[#1f4e3e] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Teacher Inbox
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onSelectTab('assessment')}
              className="px-3 py-1.5 sm:px-4 sm:py-2 text-xs sm:text-sm font-semibold text-white bg-[#14362b] hover:bg-[#1f4e3e] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Back to Paper
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
