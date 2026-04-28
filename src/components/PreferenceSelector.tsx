import React from 'react';
import { AppMode } from '../types';
import { AVAILABLE_CONSTRAINTS } from '../services/constraintService';
import { Package, Palette } from 'lucide-react';

interface PreferenceSelectorProps {
  mode: AppMode;
  selectedPreferences: string[];
  onChange: (preferences: string[]) => void;
  disabled?: boolean;
}

export const PreferenceSelector: React.FC<PreferenceSelectorProps> = ({
  mode,
  selectedPreferences,
  onChange,
  disabled
}) => {
  const componentLibs = AVAILABLE_CONSTRAINTS.filter(
    c => c.type === 'preference' && c.id.startsWith('lib-') && c.mode === mode
  );

  const cssFrameworks = AVAILABLE_CONSTRAINTS.filter(
    c => c.type === 'preference' && c.id.startsWith('css-') && c.mode === mode
  );

  // Only show if there are preferences available for this mode
  if (componentLibs.length === 0 && cssFrameworks.length === 0) {
    return null;
  }

  const handleLibrarySelect = (libId: string) => {
    // Remove other library selections (mutually exclusive)
    const filtered = selectedPreferences.filter(id => !id.startsWith('lib-'));
    const newSelection = selectedPreferences.includes(libId)
      ? filtered
      : [...filtered, libId];
    onChange(newSelection);
  };

  const handleCSSSelect = (cssId: string) => {
    // Remove other CSS framework selections (mutually exclusive)
    const filtered = selectedPreferences.filter(id => !id.startsWith('css-'));
    const newSelection = selectedPreferences.includes(cssId)
      ? filtered
      : [...filtered, cssId];
    onChange(newSelection);
  };

  return (
    <div className="glass p-4 rounded-2xl border border-white/10 space-y-3">
      <div className="flex items-center gap-2 text-slate-400">
        <Palette size={14} className="text-primary-400" />
        <h3 className="text-[10px] font-black uppercase tracking-[0.15em]">Preferences</h3>
      </div>

      {componentLibs.length > 0 && (
        <div className="space-y-2">
          <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
            <Package size={10} />
            Component Lib
          </label>
          <div className="grid grid-cols-3 gap-1.5">
            {componentLibs.map(lib => (
              <button
                key={lib.id}
                onClick={() => !disabled && handleLibrarySelect(lib.id)}
                disabled={disabled}
                className={`p-2 border rounded-lg text-[10px] font-bold transition-all ${
                  selectedPreferences.includes(lib.id)
                    ? 'border-primary-500 bg-primary-500/10 text-primary-400'
                    : 'border-white/10 bg-slate-950/50 text-slate-400 hover:border-white/20'
                } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
                title={lib.description}
              >
                {lib.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {cssFrameworks.length > 0 && (
        <div className="space-y-2">
          <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
            CSS Framework
          </label>
          <div className="space-y-1.5">
            {cssFrameworks.map(css => (
              <label
                key={css.id}
                className={`flex items-center space-x-2 p-2 rounded-lg border transition-all cursor-pointer ${
                  selectedPreferences.includes(css.id)
                    ? 'border-primary-500 bg-primary-500/10'
                    : 'border-white/10 bg-slate-950/50 hover:border-white/20'
                } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                <input
                  type="radio"
                  name="css-framework"
                  checked={selectedPreferences.includes(css.id)}
                  onChange={() => !disabled && handleCSSSelect(css.id)}
                  disabled={disabled}
                  className="w-3 h-3 text-primary-600 focus:ring-1 focus:ring-primary-500"
                />
                <span className="text-xs font-bold text-white">{css.label}</span>
              </label>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
