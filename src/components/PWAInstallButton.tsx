import { useState } from 'react';
import { Download, Monitor, Smartphone, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'header' | 'card';
  label?: string;
}

export function PWAInstallButton({
  variant = 'header',
  label = 'Download App',
}: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, platform, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const outcome = await install();
      if (outcome === 'accepted') return;
    }
    setShowGuide(true);
  };

  const buttonClasses =
    variant === 'card'
      ? 'w-full px-4 py-3 bg-[#f8f7f3] hover:bg-[#eef1ef] text-[#14362b] border border-[#14362b]/25 font-semibold text-sm rounded-md transition-colors flex items-center justify-center gap-2 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c87d28]'
      : 'inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-[#14362b] bg-[#f8f7f3] hover:bg-[#eef1ef] border border-[#dde2df] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c87d28]';

  return (
    <>
      <button
        type="button"
        data-testid={`pwa-install-${variant}`}
        onClick={() => void handleClick()}
        aria-label="Download and install TDC 300 app on phone or desktop"
        className={buttonClasses}
      >
        <Download className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 text-[#c87d28]" aria-hidden="true" />
        <span className={variant === 'header' ? 'hidden sm:inline' : ''}>{label}</span>
        {variant === 'header' && <span className="sm:hidden">App</span>}
      </button>

      {showGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-guide-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1c2421]/60 p-4"
        >
          <div className="w-full max-w-md bg-white border border-[#dde2df] border-t-4 border-t-[#14362b] rounded-lg p-6 shadow-xl text-[#1c2421] space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-[#c87d28] mb-0.5">
                  Phone &amp; Desktop App Setup
                </p>
                <h3
                  id="pwa-install-guide-title"
                  className="font-display text-lg font-bold text-[#14362b]"
                >
                  Install TDC 300 App
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close installation instructions"
                className="p-1 text-[#4b5853] hover:text-[#14362b] rounded cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <p className="text-xs text-[#4b5853] leading-relaxed">
              Install TDC 300 on your Android phone, iPhone/iPad, or Windows/Mac desktop so it opens full-screen from your home screen or desktop apps list and keeps notes available offline.
            </p>

            <div className="space-y-3 text-xs text-[#1c2421]">
              <div
                className={`p-3 rounded-md border ${
                  platform === 'android'
                    ? 'bg-[#f8f7f3] border-[#c87d28]'
                    : 'bg-[#fcfcfa] border-[#dde2df]'
                }`}
              >
                <p className="font-semibold text-[#14362b] flex items-center gap-1.5 mb-1">
                  <Smartphone className="w-3.5 h-3.5 text-[#c87d28]" aria-hidden="true" />
                  <span>Android Phone (Chrome / Edge)</span>
                </p>
                <p className="text-[#4b5853]">
                  Tap the browser menu (<strong>⋮</strong>) at the top-right and choose{' '}
                  <strong>Install app</strong> or <strong>Add to Home screen</strong>.
                </p>
              </div>

              <div
                className={`p-3 rounded-md border ${
                  platform === 'ios'
                    ? 'bg-[#f8f7f3] border-[#c87d28]'
                    : 'bg-[#fcfcfa] border-[#dde2df]'
                }`}
              >
                <p className="font-semibold text-[#14362b] flex items-center gap-1.5 mb-1">
                  <Share className="w-3.5 h-3.5 text-[#c87d28]" aria-hidden="true" />
                  <span>iPhone / iPad (Safari)</span>
                </p>
                <p className="text-[#4b5853]">
                  1. Tap the <strong>Share</strong> icon in Safari.<br />
                  2. Scroll down and tap <strong>Add to Home Screen</strong>, then tap{' '}
                  <strong>Add</strong>.
                </p>
              </div>

              <div
                className={`p-3 rounded-md border ${
                  platform === 'desktop'
                    ? 'bg-[#f8f7f3] border-[#c87d28]'
                    : 'bg-[#fcfcfa] border-[#dde2df]'
                }`}
              >
                <p className="font-semibold text-[#14362b] flex items-center gap-1.5 mb-1">
                  <Monitor className="w-3.5 h-3.5 text-[#c87d28]" aria-hidden="true" />
                  <span>Desktop &amp; Laptop (Windows / Mac)</span>
                </p>
                <p className="text-[#4b5853]">
                  In Chrome or Edge, click the <strong>Install icon</strong> in the right side of the address bar (or open browser menu <strong>⋮ → Cast, save, and share → Install TDC 300</strong>). On Mac Safari, choose <strong>File → Add to Dock</strong>.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full py-2.5 bg-[#14362b] hover:bg-[#1f4e3e] text-white text-sm font-semibold rounded-md transition-colors cursor-pointer"
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </>
  );
}
