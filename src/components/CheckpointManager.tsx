import React, { useState } from 'react';
import { History, Save, RotateCcw, Trash2, ChevronDown, ChevronUp, Clock, Tag } from 'lucide-react';
import { Checkpoint, AppMode } from '../types';

interface CheckpointManagerProps {
  checkpoints: Checkpoint[];
  currentCheckpointId: string | null;
  onSaveCheckpoint: (label: string) => void;
  onRestoreCheckpoint: (checkpoint: Checkpoint) => void;
  onDeleteCheckpoint: (id: string) => void;
  mode: AppMode;
  disabled?: boolean;
}

export const CheckpointManager: React.FC<CheckpointManagerProps> = ({
  checkpoints,
  currentCheckpointId,
  onSaveCheckpoint,
  onRestoreCheckpoint,
  onDeleteCheckpoint,
  mode,
  disabled
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [newLabel, setNewLabel] = useState('');
  const [showSaveInput, setShowSaveInput] = useState(false);

  const modeColors: Record<AppMode, string> = {
    ui: 'bg-sky-500',
    replica: 'bg-purple-500',
    devops: 'bg-indigo-500',
    'backend-api': 'bg-green-500',
    'database-schema': 'bg-orange-500'
  };

  const handleSave = () => {
    if (newLabel.trim()) {
      onSaveCheckpoint(newLabel.trim());
      setNewLabel('');
      setShowSaveInput(false);
    }
  };

  const formatTime = (date: Date) => {
    return new Date(date).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatDate = (date: Date) => {
    const d = new Date(date);
    const today = new Date();
    if (d.toDateString() === today.toDateString()) {
      return 'Today';
    }
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  return (
    <div className="glass rounded-2xl border border-white/10 overflow-hidden">
      {/* Header */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full px-4 py-3 flex items-center justify-between hover:bg-white/5 transition-colors"
      >
        <div className="flex items-center gap-2">
          <History size={14} className="text-amber-400" />
          <span className="text-xs font-bold text-white">Checkpoints</span>
          {checkpoints.length > 0 && (
            <span className="px-1.5 py-0.5 bg-amber-500/20 text-amber-400 text-[10px] font-bold rounded">
              {checkpoints.length}
            </span>
          )}
        </div>
        {isExpanded ? (
          <ChevronUp size={14} className="text-slate-400" />
        ) : (
          <ChevronDown size={14} className="text-slate-400" />
        )}
      </button>

      {/* Expanded Content */}
      {isExpanded && (
        <div className="px-4 pb-4 space-y-3">
          {/* Save New Checkpoint */}
          {!showSaveInput ? (
            <button
              onClick={() => setShowSaveInput(true)}
              disabled={disabled}
              className="w-full py-2 rounded-lg border border-dashed border-amber-500/30 bg-amber-500/5 hover:bg-amber-500/10 text-amber-400 text-xs font-bold flex items-center justify-center gap-2 transition-all disabled:opacity-50"
            >
              <Save size={12} />
              Save Checkpoint
            </button>
          ) : (
            <div className="flex gap-2">
              <input
                type="text"
                value={newLabel}
                onChange={(e) => setNewLabel(e.target.value)}
                placeholder="Checkpoint name..."
                className="flex-1 px-3 py-2 bg-slate-800 border border-white/10 rounded-lg text-xs text-white placeholder:text-slate-500 focus:outline-none focus:ring-1 focus:ring-amber-500/50"
                onKeyDown={(e) => e.key === 'Enter' && handleSave()}
                autoFocus
              />
              <button
                onClick={handleSave}
                disabled={!newLabel.trim()}
                className="px-3 py-2 bg-amber-500 hover:bg-amber-400 disabled:bg-slate-700 text-white text-xs font-bold rounded-lg transition-colors"
              >
                Save
              </button>
              <button
                onClick={() => { setShowSaveInput(false); setNewLabel(''); }}
                className="px-3 py-2 bg-slate-700 hover:bg-slate-600 text-slate-300 text-xs rounded-lg transition-colors"
              >
                Cancel
              </button>
            </div>
          )}

          {/* Checkpoint List */}
          {checkpoints.length === 0 ? (
            <p className="text-[10px] text-slate-500 text-center py-4">
              No checkpoints yet. Save your progress to create restore points.
            </p>
          ) : (
            <div className="space-y-2 max-h-[200px] overflow-y-auto">
              {checkpoints.map((checkpoint, index) => (
                <div
                  key={checkpoint.id}
                  className={`p-3 rounded-xl border transition-all ${
                    currentCheckpointId === checkpoint.id
                      ? 'bg-amber-500/10 border-amber-500/30'
                      : 'bg-slate-800/50 border-white/5 hover:border-white/10'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <div className={`w-2 h-2 rounded-full ${modeColors[checkpoint.mode]}`} />
                        <span className="text-xs font-bold text-white truncate">
                          {checkpoint.label}
                        </span>
                        {currentCheckpointId === checkpoint.id && (
                          <span className="px-1.5 py-0.5 bg-amber-500/20 text-amber-400 text-[8px] font-bold rounded uppercase">
                            Current
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 mt-1">
                        <Clock size={10} className="text-slate-500" />
                        <span className="text-[10px] text-slate-500">
                          {formatDate(checkpoint.timestamp)} at {formatTime(checkpoint.timestamp)}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      {currentCheckpointId !== checkpoint.id && (
                        <button
                          onClick={() => onRestoreCheckpoint(checkpoint)}
                          className="p-1.5 hover:bg-white/10 rounded-lg transition-colors text-slate-400 hover:text-white"
                          title="Restore this checkpoint"
                        >
                          <RotateCcw size={12} />
                        </button>
                      )}
                      <button
                        onClick={() => onDeleteCheckpoint(checkpoint.id)}
                        className="p-1.5 hover:bg-red-500/10 rounded-lg transition-colors text-slate-400 hover:text-red-400"
                        title="Delete checkpoint"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Version Info */}
          {checkpoints.length > 0 && (
            <p className="text-[10px] text-slate-600 text-center">
              {checkpoints.length} checkpoint{checkpoints.length !== 1 ? 's' : ''} saved
            </p>
          )}
        </div>
      )}
    </div>
  );
};
