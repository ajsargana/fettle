import React, { useState } from 'react';
import { X, Type, Palette, Maximize2, Move, Trash2, Copy, Plus, Sparkles } from 'lucide-react';

interface ElementInfo {
  selector: string;
  tagName: string;
  className: string;
  textContent: string;
  position: { x: number; y: number };
}

interface ElementSelectorProps {
  elementInfo: ElementInfo | null;
  onClose: () => void;
  onModify: (instruction: string) => void;
}

export const ElementSelector: React.FC<ElementSelectorProps> = ({
  elementInfo,
  onClose,
  onModify
}) => {
  const [customInstruction, setCustomInstruction] = useState('');
  const [showCustomInput, setShowCustomInput] = useState(false);

  if (!elementInfo) return null;

  const quickActions = [
    {
      icon: Type,
      label: 'Change Text',
      color: 'blue',
      action: () => {
        const newText = prompt('Enter new text:', elementInfo.textContent);
        if (newText) {
          onModify(`Change the text of the element "${elementInfo.selector}" from "${elementInfo.textContent}" to "${newText}"`);
        }
      }
    },
    {
      icon: Palette,
      label: 'Change Color',
      color: 'purple',
      action: () => {
        const colorOptions = ['primary', 'secondary', 'success', 'danger', 'warning', 'info'];
        const newColor = prompt(`Choose a color scheme:\n${colorOptions.join(', ')}\n\nOr enter a custom color:`, 'primary');
        if (newColor) {
          onModify(`Change the color scheme of the element "${elementInfo.selector}" to ${newColor}. Update background, text, and border colors appropriately.`);
        }
      }
    },
    {
      icon: Maximize2,
      label: 'Resize',
      color: 'green',
      action: () => {
        const sizeOptions = ['Make it larger', 'Make it smaller', 'Make it full width', 'Make it compact'];
        const choice = prompt(`Select size change:\n1. ${sizeOptions[0]}\n2. ${sizeOptions[1]}\n3. ${sizeOptions[2]}\n4. ${sizeOptions[3]}\n\nEnter 1-4 or custom instruction:`, '1');
        if (choice) {
          const index = parseInt(choice) - 1;
          const instruction = !isNaN(index) && sizeOptions[index]
            ? `${sizeOptions[index]} for the element "${elementInfo.selector}"`
            : `Change the size of element "${elementInfo.selector}": ${choice}`;
          onModify(instruction);
        }
      }
    },
    {
      icon: Move,
      label: 'Reposition',
      color: 'amber',
      action: () => {
        const position = prompt('Move this element to:\n(e.g., "top right", "center", "below the header", "left side")', 'center');
        if (position) {
          onModify(`Move the element "${elementInfo.selector}" to ${position}. Adjust layout and positioning classes accordingly.`);
        }
      }
    },
    {
      icon: Copy,
      label: 'Duplicate',
      color: 'cyan',
      action: () => {
        const location = prompt('Where should the duplicate appear?\n(e.g., "next to it", "below it", "at the top")', 'next to it');
        if (location) {
          onModify(`Duplicate the element "${elementInfo.selector}" and place it ${location}. Ensure unique keys and IDs.`);
        }
      }
    },
    {
      icon: Plus,
      label: 'Add Similar',
      color: 'teal',
      action: () => {
        const description = prompt('Describe what to add near this element:', 'Add a similar button');
        if (description) {
          onModify(`Near the element "${elementInfo.selector}", ${description}. Match the styling and layout.`);
        }
      }
    },
    {
      icon: Trash2,
      label: 'Remove',
      color: 'red',
      action: () => {
        if (confirm(`Remove the element "${elementInfo.tagName}"?`)) {
          onModify(`Remove the element "${elementInfo.selector}" from the code. Clean up any orphaned layout code.`);
        }
      }
    }
  ];

  const handleCustomModification = () => {
    if (customInstruction.trim()) {
      onModify(`For the element "${elementInfo.selector}": ${customInstruction}`);
      setCustomInstruction('');
      setShowCustomInput(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/50 backdrop-blur-sm animate-in fade-in">
      <div
        className="bg-slate-900 border border-white/10 rounded-2xl shadow-2xl max-w-2xl w-full mx-4 animate-in zoom-in-95 slide-in-from-bottom-4 duration-300"
        style={{
          position: 'fixed',
          top: `${Math.min(elementInfo.position.y + 20, window.innerHeight - 400)}px`,
          left: `${Math.min(elementInfo.position.x, window.innerWidth - 600)}px`,
          transform: 'none'
        }}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-white/10">
          <div>
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Sparkles size={18} className="text-primary-400" />
              Element Selected
            </h3>
            <p className="text-xs text-slate-400 font-mono mt-1">
              {elementInfo.tagName} {elementInfo.className && `· ${elementInfo.className.split(' ').slice(0, 2).join(' ')}`}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-white/5 rounded-lg text-slate-400 hover:text-white transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Content Preview */}
        {elementInfo.textContent && (
          <div className="p-4 bg-slate-950/50 border-b border-white/5">
            <p className="text-xs text-slate-500 uppercase font-bold mb-1">Current Content</p>
            <p className="text-sm text-slate-300 truncate">"{elementInfo.textContent}"</p>
          </div>
        )}

        {/* Quick Actions Grid */}
        <div className="p-5">
          <p className="text-xs text-slate-500 uppercase font-bold mb-3">Quick Actions</p>
          <div className="grid grid-cols-2 gap-2 mb-4">
            {quickActions.map((action, index) => (
              <button
                key={index}
                onClick={action.action}
                className={`flex items-center gap-3 p-3 rounded-xl border transition-all hover:scale-105 active:scale-95 ${
                  action.color === 'red'
                    ? 'border-red-500/20 bg-red-500/10 hover:bg-red-500/20 text-red-400'
                    : `border-${action.color}-500/20 bg-${action.color}-500/10 hover:bg-${action.color}-500/20 text-${action.color}-400`
                } hover:border-${action.color}-500/50`}
              >
                <action.icon size={16} />
                <span className="text-sm font-bold">{action.label}</span>
              </button>
            ))}
          </div>

          {/* Custom Modification */}
          {!showCustomInput ? (
            <button
              onClick={() => setShowCustomInput(true)}
              className="w-full p-3 border border-white/10 rounded-xl text-slate-400 hover:text-white hover:border-white/20 transition-all text-sm font-bold"
            >
              + Custom Modification
            </button>
          ) : (
            <div className="space-y-2">
              <textarea
                value={customInstruction}
                onChange={(e) => setCustomInstruction(e.target.value)}
                placeholder="Describe what you want to change about this element..."
                className="w-full p-3 bg-slate-950 border border-white/10 rounded-xl text-slate-200 text-sm outline-none focus:ring-2 focus:ring-primary-500/30 resize-none"
                rows={3}
                autoFocus
              />
              <div className="flex gap-2">
                <button
                  onClick={handleCustomModification}
                  disabled={!customInstruction.trim()}
                  className="flex-1 py-2 bg-primary-600 hover:bg-primary-500 disabled:bg-slate-700 disabled:text-slate-500 text-white rounded-lg font-bold text-sm transition-all"
                >
                  Apply Change
                </button>
                <button
                  onClick={() => {
                    setShowCustomInput(false);
                    setCustomInstruction('');
                  }}
                  className="px-4 py-2 bg-white/5 hover:bg-white/10 text-slate-400 rounded-lg font-bold text-sm transition-all"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer Tip */}
        <div className="px-5 pb-5">
          <div className="bg-primary-500/10 border border-primary-500/20 rounded-lg p-3">
            <p className="text-xs text-primary-400">
              <span className="font-bold">Tip:</span> All changes use AI refinement and preserve your existing code structure
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
