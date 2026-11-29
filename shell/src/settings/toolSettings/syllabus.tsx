import { useEffect, useRef } from 'react';
import { useFolio } from '../../apps/syllabus/store';
import { SettingsView } from '../../apps/syllabus/views/SettingsView';
import '../../apps/syllabus/index.css';

export default function SyllabusToolSettings() {
  const settings = useFolio((s) => s.settings);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (rootRef.current) rootRef.current.dataset.motion = settings.motion;
  }, [settings.motion]);

  return (
    <div ref={rootRef} className="it-place-syllabus" data-app="syllabus">
      <SettingsView embedded />
    </div>
  );
}
