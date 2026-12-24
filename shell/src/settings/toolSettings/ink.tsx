import { useEffect, useState } from 'react';
import { useStore } from '../../apps/ink/store';
import { InkSettings } from '../../apps/ink/components/SettingsPopover';
import '../../apps/ink/index.css';

export default function InkToolSettings() {
  const [hydrated, setHydrated] = useState(() => useStore.persist.hasHydrated());

  useEffect(() => {
    if (useStore.persist.hasHydrated()) {
      setHydrated(true);
      return;
    }
    return useStore.persist.onFinishHydration(() => setHydrated(true));
  }, []);

  if (!hydrated) {
    return (
      <div className="it-place-ink flex h-full items-center justify-center">
        <span className="text-[13px] text-[var(--color-mute)]">Loading Notes settings…</span>
      </div>
    );
  }

  return (
    <div className="it-place-ink">
      <InkSettings onClose={() => {}} />
    </div>
  );
}
