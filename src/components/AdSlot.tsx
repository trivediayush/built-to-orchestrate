import { useEffect, useRef } from 'react';
import { resolveAdSenseConfig } from '../logic/adsenseConfig';

declare global {
  interface Window {
    adsbygoogle?: Array<Record<string, unknown>>;
  }
}

interface AdSlotProps {
  /** Optional explicit slot ID; falls back to VITE_ADSENSE_SLOT_ID */
  slotId?: string;
  /** Accessible label describing the sponsorship/ad container */
  label?: string;
  className?: string;
}

/**
 * Unobtrusive, policy-compliant Google AdSense container.
 * Renders nothing (`null`) when VITE_ADSENSE_CLIENT_ID or slot ID is not configured,
 * so development, preview, and self-hosted forks stay 100% clean with zero empty boxes.
 */
export function AdSlot({
  slotId,
  label = 'Sponsored',
  className = '',
}: AdSlotProps) {
  const pushedRef = useRef(false);
  const config = resolveAdSenseConfig(
    import.meta.env.VITE_ADSENSE_CLIENT_ID,
    slotId ?? import.meta.env.VITE_ADSENSE_SLOT_ID
  );

  useEffect(() => {
    if (!config.enabled || !config.clientId || !config.slotId || !config.scriptSrc) {
      return;
    }

    // Ensure the official AdSense loader script exists once in <head>
    const existingScript = document.querySelector<HTMLScriptElement>(
      'script[data-bto-adsense="true"], script[src*="pagead2.googlesyndication.com/pagead/js/adsbygoogle.js"]'
    );

    if (!existingScript) {
      const script = document.createElement('script');
      script.async = true;
      script.src = config.scriptSrc;
      script.crossOrigin = 'anonymous';
      script.dataset.btoAdsense = 'true';
      document.head.appendChild(script);
    }

    if (!pushedRef.current) {
      pushedRef.current = true;
      try {
        window.adsbygoogle = window.adsbygoogle || [];
        window.adsbygoogle.push({});
      } catch {
        // Ignore ad-blocker or duplicate push exceptions cleanly
      }
    }
  }, [config.enabled, config.clientId, config.slotId, config.scriptSrc]);

  if (!config.enabled || !config.clientId || !config.slotId) {
    return null;
  }

  return (
    <aside
      aria-label={label}
      className={`card-paper rounded-2xl p-3 text-center overflow-hidden ${className}`}
    >
      <div className="text-[10px] font-mono uppercase tracking-wider text-[var(--color-ink-muted)] mb-1.5">
        {label}
      </div>
      <ins
        className="adsbygoogle block w-full min-h-[90px]"
        data-ad-client={config.clientId}
        data-ad-slot={config.slotId}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </aside>
  );
}
