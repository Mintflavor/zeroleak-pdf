import { useEffect } from 'react';
import { MONETIZATION_CONFIG } from '../config/monetization';

interface AdSlotProps {
  className?: string;
}

export function AdSlot({ className = '' }: AdSlotProps) {
  const { adsenseClientId, adsenseSlotFooter } = MONETIZATION_CONFIG;

  useEffect(() => {
    if (!adsenseClientId || !adsenseSlotFooter) return;
    if (typeof document === 'undefined') return;

    const scriptId = 'zeroleak-adsense-script';
    if (!document.getElementById(scriptId)) {
      const s = document.createElement('script');
      s.id = scriptId;
      s.async = true;
      s.crossOrigin = 'anonymous';
      s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(adsenseClientId)}`;
      document.head.appendChild(s);
    }

    try {
      const w = window as unknown as { adsbygoogle?: Array<Record<string, unknown>> };
      w.adsbygoogle = w.adsbygoogle || [];
      w.adsbygoogle.push({});
    } catch {
      // Ignore AdSense runtime errors if blocked
    }
  }, [adsenseClientId, adsenseSlotFooter]);

  if (!adsenseClientId || !adsenseSlotFooter) {
    return null;
  }

  return (
    <div className={`mx-auto my-6 max-w-4xl px-4 text-center ${className}`}>
      <ins
        className="adsbygoogle block"
        style={{ display: 'block' }}
        data-ad-client={adsenseClientId}
        data-ad-slot={adsenseSlotFooter}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </div>
  );
}
