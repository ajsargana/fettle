import React, { useEffect, useRef, useState } from 'react';
import { Loader2, Code, Brain, Sparkles, CheckCircle2 } from 'lucide-react';

interface StreamingCodePreviewProps {
  isStreaming: boolean;
  streamedCode: string;
  thinkingSteps: string[];
  progress: number;
  mode: 'ui' | 'devops' | 'replica' | 'backend-api' | 'database-schema';
}

export const StreamingCodePreview: React.FC<StreamingCodePreviewProps> = ({
  isStreaming,
  streamedCode,
  thinkingSteps,
  progress,
  mode
}) => {
  const codeRef = useRef<HTMLPreElement>(null);
  const [activeTab, setActiveTab] = useState<'thinking' | 'code'>('thinking');

  useEffect(() => {
    if (codeRef.current && streamedCode) {
      codeRef.current.scrollTop = codeRef.current.scrollHeight;
    }
  }, [streamedCode]);

  useEffect(() => {
    // Switch to code tab when code starts streaming
    if (streamedCode.length > 100) {
      setActiveTab('code');
    }
  }, [streamedCode]);

  const modeColors = {
    ui: 'from-sky-500 to-blue-600',
    replica: 'from-purple-500 to-pink-600',
    devops: 'from-indigo-500 to-purple-600',
    'backend-api': 'from-green-500 to-emerald-600',
    'database-schema': 'from-orange-500 to-amber-600'
  };

  const modeLabels = {
    ui: 'UI Interface',
    replica: 'Visual Replica',
    devops: 'Infrastructure',
    'backend-api': 'Backend API',
    'database-schema': 'Database Schema'
  };

  return (
    <div className="h-[600px] max-h-[calc(100vh-250px)] w-full max-w-full flex flex-col bg-slate-900 rounded-3xl border border-white/10 overflow-hidden shadow-2xl">
      {/* Header */}
      <div className="bg-slate-950/80 px-5 py-4 border-b border-white/5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-lg bg-gradient-to-br ${modeColors[mode]} bg-opacity-20`}>
              <Sparkles size={18} className="text-white" />
            </div>
            <div>
              <span className="text-sm font-bold text-white">Generating {modeLabels[mode]}</span>
              <div className="flex items-center gap-2 mt-0.5">
                <Loader2 size={10} className="animate-spin text-sky-400" />
                <span className="text-[10px] text-slate-500">AI is working...</span>
              </div>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="flex items-center gap-3">
            <div className="w-32 h-1.5 bg-slate-800 rounded-full overflow-hidden">
              <div
                className={`h-full bg-gradient-to-r ${modeColors[mode]} transition-all duration-300`}
                style={{ width: `${progress}%` }}
              />
            </div>
            <span className="text-[10px] text-slate-500 font-mono w-8">{progress}%</span>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mt-4">
          <button
            onClick={() => setActiveTab('thinking')}
            className={`px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase transition-colors flex items-center gap-1.5 ${
              activeTab === 'thinking'
                ? 'bg-slate-700 text-white'
                : 'text-slate-500 hover:text-slate-300'
            }`}
          >
            <Brain size={12} />
            Thinking ({thinkingSteps.length})
          </button>
          <button
            onClick={() => setActiveTab('code')}
            className={`px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase transition-colors flex items-center gap-1.5 ${
              activeTab === 'code'
                ? 'bg-slate-700 text-white'
                : 'text-slate-500 hover:text-slate-300'
            }`}
          >
            <Code size={12} />
            Code Preview
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-hidden">
        {activeTab === 'thinking' ? (
          <div className="h-full overflow-y-auto p-4 space-y-3">
            {thinkingSteps.length === 0 ? (
              <div className="flex items-center gap-3 text-slate-500">
                <Loader2 size={16} className="animate-spin" />
                <span className="text-sm">Analyzing your input...</span>
              </div>
            ) : (
              thinkingSteps.map((step, index) => (
                <div
                  key={index}
                  className="flex items-start gap-3 animate-in fade-in slide-in-from-left-2 duration-300"
                  style={{ animationDelay: `${index * 50}ms` }}
                >
                  <div className={`mt-1 w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                    index === thinkingSteps.length - 1 && isStreaming
                      ? 'bg-sky-500/20 text-sky-400'
                      : 'bg-emerald-500/20 text-emerald-400'
                  }`}>
                    {index === thinkingSteps.length - 1 && isStreaming ? (
                      <Loader2 size={10} className="animate-spin" />
                    ) : (
                      <CheckCircle2 size={10} />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-slate-300 leading-relaxed">{step}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        ) : (
          <pre
            ref={codeRef}
            className="h-full overflow-auto p-4 font-mono text-xs text-slate-300 leading-relaxed bg-slate-950 whitespace-pre-wrap break-all"
          >
            <code>
              {streamedCode || '// Waiting for code generation...'}
              {isStreaming && (
                <span className="inline-block w-2 h-4 bg-sky-500 animate-pulse ml-0.5" />
              )}
            </code>
          </pre>
        )}
      </div>

      {/* Footer Status */}
      <div className="bg-slate-950/80 px-5 py-3 border-t border-white/5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-sky-500 animate-pulse" />
          <span className="text-[10px] text-slate-500">
            {streamedCode.length > 0
              ? `${streamedCode.split('\n').length} lines generated`
              : 'Initializing...'
            }
          </span>
        </div>
        <span className="text-[10px] text-slate-600 font-mono">
          {streamedCode.length} chars
        </span>
      </div>
    </div>
  );
};
