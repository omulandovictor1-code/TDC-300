import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import './index.css';

registerSW({ immediate: true });

const currentUrl = `${window.location.origin}${window.location.pathname}`;
const canonicalLink = document.querySelector('link[rel="canonical"]');
if (canonicalLink) {
  canonicalLink.setAttribute('href', currentUrl);
}
const ogUrlMeta = document.querySelector('meta[property="og:url"]');
if (ogUrlMeta) {
  ogUrlMeta.setAttribute('content', currentUrl);
}
const ogImageMeta = document.querySelector('meta[property="og:image"]');
if (ogImageMeta) {
  ogImageMeta.setAttribute('content', `${window.location.origin}/pwa-512x512.png`);
}
const twitterImageMeta = document.querySelector('meta[name="twitter:image"]');
if (twitterImageMeta) {
  twitterImageMeta.setAttribute('content', `${window.location.origin}/pwa-512x512.png`);
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>
);
