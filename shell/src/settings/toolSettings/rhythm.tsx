import '../../apps/rhythm/index.css';
import { useRegister } from '../../apps/rhythm/store';
import { SettingsView } from '../../apps/rhythm/views/SettingsView';

export default function RhythmToolSettings() {
  const motion = useRegister((s) => s.settings.motion);

  return (
    <div className="it-place-rhythm" data-motion={motion}>
      <SettingsView embedded />
    </div>
  );
}
