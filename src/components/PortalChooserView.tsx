import { GraduationCap, ShieldCheck, ArrowRight } from 'lucide-react';

interface PortalChooserViewProps {
  onSelectPortal: (portal: 'student' | 'teacher') => void;
}

export function PortalChooserView({ onSelectPortal }: PortalChooserViewProps) {
  return (
    <main
      id="top"
      className="flex-1 flex items-center justify-center py-10 sm:py-16 px-4 sm:px-6"
    >
      <div className="w-full max-w-3xl space-y-6">
        <div className="text-center space-y-1.5">
          <p className="text-xs font-semibold tracking-wider uppercase text-[#c87d28]">
            TDC 300 · Official Sign-In
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#14362b]">
            Select Portal to Sign In
          </h1>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-stretch">
          <article
            data-testid="portal-card-student"
            className="bg-white text-[#1c2421] rounded-lg p-6 border border-[#dde2df] border-t-4 border-t-[#c87d28] flex flex-col justify-between gap-5"
          >
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#c87d28]">
                <GraduationCap className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>STUDENT LOGIN</span>
              </div>
              <h2 className="font-display text-xl font-bold text-[#14362b]">
                Student Portal
              </h2>
              <p className="text-sm text-[#4b5853]">
                Sign in with your Google account or email and password.
              </p>
            </div>

            <button
              type="button"
              data-testid="enter-student-portal-btn"
              onClick={() => onSelectPortal('student')}
              className="w-full px-5 py-3 bg-[#c87d28] hover:bg-[#a8651b] text-white font-semibold text-sm rounded-md transition-colors flex items-center justify-center gap-2 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14362b]"
            >
              <span>Student Sign-In</span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>
          </article>

          <article
            data-testid="portal-card-teacher"
            className="bg-white text-[#1c2421] rounded-lg p-6 border border-[#dde2df] border-t-4 border-t-[#14362b] flex flex-col justify-between gap-5"
          >
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#14362b]">
                <ShieldCheck className="w-4 h-4 shrink-0 text-[#137333]" aria-hidden="true" />
                <span>TEACHER &amp; ADMIN LOGIN</span>
              </div>
              <h2 className="font-display text-xl font-bold text-[#14362b]">
                Teacher &amp; Admin Portal
              </h2>
              <p className="text-sm text-[#4b5853]">
                Authorized sign-in for Teacher Omulando and Co-Teachers.
              </p>
            </div>

            <button
              type="button"
              data-testid="enter-teacher-portal-btn"
              onClick={() => onSelectPortal('teacher')}
              className="w-full px-5 py-3 bg-[#14362b] hover:bg-[#1f4e3e] text-white font-semibold text-sm rounded-md transition-colors flex items-center justify-center gap-2 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c87d28]"
            >
              <span>Teacher / Admin Sign-In</span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>
          </article>
        </div>
      </div>
    </main>
  );
}
