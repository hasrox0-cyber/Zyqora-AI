import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { getPublicAnalyticsConfig } from '../lib/firestoreStore';
import { validateGoogleAnalyticsId } from '../lib/zyqoraLogic';

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

const SCRIPT_ATTR = 'data-zyqora-ga';

export function GoogleAnalyticsTracker() {
  const location = useLocation();
  const [measurementId, setMeasurementId] = useState<string>('');
  const [enabled, setEnabled] = useState<boolean>(false);

  useEffect(() => {
    let active = true;

    const loadConfig = async () => {
      const envFallback = (import.meta.env.VITE_GA_MEASUREMENT_ID as string | undefined) || '';
      const remote = await getPublicAnalyticsConfig();
      if (!active) return;

      if (remote) {
        const check = validateGoogleAnalyticsId(remote.measurementId || '');
        setMeasurementId(check.valid ? check.normalized : '');
        setEnabled(Boolean(remote.enabled && check.valid && check.normalized));
        return;
      }

      const envCheck = validateGoogleAnalyticsId(envFallback);
      setMeasurementId(envCheck.valid ? envCheck.normalized : '');
      setEnabled(Boolean(envCheck.valid && envCheck.normalized));
    };

    void loadConfig();

    const onUpdated = () => {
      void loadConfig();
    };
    window.addEventListener('zyqora:analytics-updated', onUpdated);

    return () => {
      active = false;
      window.removeEventListener('zyqora:analytics-updated', onUpdated);
    };
  }, []);

  useEffect(() => {
    if (!enabled || !measurementId) return;
    const check = validateGoogleAnalyticsId(measurementId);
    if (!check.valid || !check.normalized) return;

    const safeId = check.normalized;
    const scriptId = `ga-script-${safeId}`;

    if (!document.getElementById(scriptId)) {
      window.dataLayer = window.dataLayer || [];
      window.gtag =
        window.gtag ||
        function gtag(...args: unknown[]) {
          window.dataLayer!.push(args);
        };
      window.gtag('js', new Date());
      window.gtag('config', safeId, { send_page_view: false });

      const script = document.createElement('script');
      script.id = scriptId;
      script.async = true;
      script.setAttribute(SCRIPT_ATTR, safeId);
      script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(safeId)}`;
      document.head.appendChild(script);
    }
  }, [enabled, measurementId]);

  useEffect(() => {
    if (!enabled || !measurementId || typeof window.gtag !== 'function') return;
    window.gtag('event', 'page_view', {
      page_path: `${location.pathname}${location.search}`,
      page_title: document.title,
      send_to: measurementId,
    });
  }, [enabled, measurementId, location.pathname, location.search]);

  return null;
}
