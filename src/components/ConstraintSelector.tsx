
import React from 'react';
import { ShieldCheck, Shield, AlertTriangle } from 'lucide-react';
import { AVAILABLE_CONSTRAINTS } from '../services/constraintService';
import { AppMode } from '../types';

interface ConstraintSelectorProps {
  mode: AppMode;
  selectedConstraints: string[];
  onChange: (constraints: string[]) => void;
  disabled?: boolean;
}

export const ConstraintSelector: React.FC<ConstraintSelectorProps> = ({ 
  mode, 
  selectedConstraints, 
  onChange,
  disabled 
}) => {
  const constraints = AVAILABLE_CONSTRAINTS.filter(c => c.mode === mode);

  const toggleConstraint = (id: string) => {
    if (selectedConstraints.includes(id)) {
      onChange(selectedConstraints.filter(c => c !== id));
    } else {
      onChange([...selectedConstraints, id]);
    }
  };

  return (
    <div className="glass p-4 rounded-2xl border border-white/10">
      <div className="flex items-center gap-2 mb-3 text-slate-400">
        <ShieldCheck size={14} className={mode === 'ui' ? 'text-sky-400' : 'text-indigo-400'} />
        <label className="text-[10px] font-black uppercase tracking-[0.15em]">Constraints</label>
      </div>

      <div className="space-y-2">
        {constraints.map(constraint => {
          const isActive = selectedConstraints.includes(constraint.id);
          const isHard = constraint.severity === 'hard';

          return (
            <div
              key={constraint.id}
              onClick={() => !disabled && toggleConstraint(constraint.id)}
              className={`
                group relative p-2 rounded-lg border transition-all cursor-pointer flex items-start gap-2
                ${isActive
                  ? 'bg-white/10 border-white/20'
                  : 'bg-slate-950/30 border-white/5 hover:border-white/10'
                }
                ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
              `}
            >
              <div className={`mt-0.5 w-4 h-4 rounded flex items-center justify-center transition-colors ${isActive ? (isHard ? 'bg-red-500 border-red-500' : 'bg-sky-500 border-sky-500') : 'border border-slate-600 bg-slate-900'}`}>
                {isActive && <Shield size={10} className="text-white" />}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className={`text-xs font-bold truncate ${isActive ? 'text-white' : 'text-slate-400'}`}>{constraint.label}</span>
                  {isHard && (
                    <span className="text-[8px] font-bold uppercase px-1 py-0.5 bg-red-500/10 text-red-400 rounded shrink-0">Hard</span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
