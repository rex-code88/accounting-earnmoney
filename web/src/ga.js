// Google Analytics 4（GA4）整合
// 設定方式：在 .env.local / Vercel 環境變數加入 VITE_GA_ID=G-XXXXXXXXXX
// 未設定時不會載入，也不會影響功能。

const GA_ID = import.meta.env.VITE_GA_ID || 'G-P5SBLHLH92';
export const gaEnabled = Boolean(GA_ID && GA_ID.startsWith('G-'));

export function initGA() {
  if (!gaEnabled) return;

  const s = document.createElement('script');
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
  document.head.appendChild(s);

  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() {
    window.dataLayer.push(arguments);
  };
  window.gtag('js', new Date());
  window.gtag('config', GA_ID);
}

export function trackEvent(name, params = {}) {
  if (!gaEnabled || typeof window.gtag !== 'function') return;
  window.gtag('event', name, params);
}
