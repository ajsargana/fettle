import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Terminal, Trash2, ChevronDown, ChevronUp, AlertCircle, Info, AlertTriangle,
  Search, Copy, Check, Ban, Download, Maximize2, Minimize2, Command, X
} from 'lucide-react';

interface LogEntry {
  id: number;
  type: 'log' | 'error' | 'warn' | 'info' | 'debug' | 'success';
  message: string;
  timestamp: Date;
  count?: number;
  stack?: string;
}

interface ConsoleProps {
  className?: string;
  defaultExpanded?: boolean;
}

export const Console: React.FC<ConsoleProps> = ({ className = '', defaultExpanded = true }) => {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);
  const [filter, setFilter] = useState<'all' | 'error' | 'warn' | 'log' | 'info'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [preserveLogs, setPreserveLogs] = useState(true);
  const [isMaximized, setIsMaximized] = useState(false);
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [commandInput, setCommandInput] = useState('');
  const [commandHistory, setCommandHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);

  const logIdRef = useRef(0);
  const consoleRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Listen for console messages from iframes
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.data?.type === 'console') {
        const { level, message } = event.data;
        addLog(level, message);
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  const addLog = useCallback((type: LogEntry['type'], message: string, stack?: string) => {
    setLogs((prev) => {
      // Check for duplicate consecutive messages
      const lastLog = prev[prev.length - 1];
      if (lastLog && lastLog.message === message && lastLog.type === type) {
        const updated = [...prev];
        updated[updated.length - 1] = {
          ...lastLog,
          count: (lastLog.count || 1) + 1,
          timestamp: new Date(),
        };
        return updated;
      }

      return [
        ...prev.slice(-199), // Keep last 200 logs
        {
          id: logIdRef.current++,
          type,
          message,
          timestamp: new Date(),
          count: 1,
          stack,
        },
      ];
    });
  }, []);

  const clearLogs = () => {
    if (!preserveLogs) {
      setLogs([]);
    } else {
      setLogs([{
        id: logIdRef.current++,
        type: 'info',
        message: 'Console was cleared',
        timestamp: new Date(),
      }]);
    }
  };

  const copyLog = (log: LogEntry) => {
    navigator.clipboard.writeText(log.message);
    setCopiedId(log.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const downloadLogs = () => {
    const content = logs.map(log =>
      `[${log.timestamp.toISOString()}] [${log.type.toUpperCase()}] ${log.message}`
    ).join('\n');

    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `console-logs-${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const executeCommand = () => {
    if (!commandInput.trim()) return;

    // Add to history
    setCommandHistory(prev => [...prev.slice(-49), commandInput]);
    setHistoryIndex(-1);

    // Log the command
    addLog('log', `> ${commandInput}`);

    // Try to execute (sends to iframe)
    try {
      // For now, just log that we'd execute it
      addLog('info', `Command execution not yet connected to preview`);
    } catch (e: any) {
      addLog('error', e.message);
    }

    setCommandInput('');
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      executeCommand();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (commandHistory.length > 0) {
        const newIndex = historyIndex < commandHistory.length - 1 ? historyIndex + 1 : historyIndex;
        setHistoryIndex(newIndex);
        setCommandInput(commandHistory[commandHistory.length - 1 - newIndex] || '');
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIndex > 0) {
        const newIndex = historyIndex - 1;
        setHistoryIndex(newIndex);
        setCommandInput(commandHistory[commandHistory.length - 1 - newIndex] || '');
      } else {
        setHistoryIndex(-1);
        setCommandInput('');
      }
    }
  };

  const filteredLogs = logs.filter(log => {
    const matchesFilter = filter === 'all' || log.type === filter;
    const matchesSearch = !searchQuery ||
      log.message.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  const getIcon = (type: LogEntry['type']) => {
    switch (type) {
      case 'error':
        return <AlertCircle size={12} className="text-red-400 shrink-0" />;
      case 'warn':
        return <AlertTriangle size={12} className="text-amber-400 shrink-0" />;
      case 'info':
        return <Info size={12} className="text-sky-400 shrink-0" />;
      case 'success':
        return <Check size={12} className="text-emerald-400 shrink-0" />;
      case 'debug':
        return <Command size={12} className="text-purple-400 shrink-0" />;
      default:
        return <Terminal size={12} className="text-slate-500 shrink-0" />;
    }
  };

  const getLogStyle = (type: LogEntry['type']) => {
    switch (type) {
      case 'error':
        return 'bg-red-500/5 border-l-2 border-red-500 text-red-300';
      case 'warn':
        return 'bg-amber-500/5 border-l-2 border-amber-500 text-amber-300';
      case 'info':
        return 'text-sky-300';
      case 'success':
        return 'text-emerald-300';
      case 'debug':
        return 'text-purple-300';
      default:
        return 'text-slate-300';
    }
  };

  // Format message - try to parse and pretty-print JSON
  const formatMessage = (message: string) => {
    // Check if it looks like JSON
    if ((message.startsWith('{') && message.endsWith('}')) ||
        (message.startsWith('[') && message.endsWith(']'))) {
      try {
        const parsed = JSON.parse(message);
        return (
          <pre className="text-[10px] bg-slate-900/50 rounded p-1 mt-1 overflow-x-auto">
            {JSON.stringify(parsed, null, 2)}
          </pre>
        );
      } catch {
        return message;
      }
    }
    return message;
  };

  useEffect(() => {
    if (consoleRef.current) {
      consoleRef.current.scrollTop = consoleRef.current.scrollHeight;
    }
  }, [logs]);

  const errorCount = logs.filter((l) => l.type === 'error').length;
  const warnCount = logs.filter((l) => l.type === 'warn').length;
  const totalCount = logs.length;

  const consoleHeight = isMaximized ? 'h-80' : 'h-40';

  return (
    <div className={`bg-slate-950 border-t border-white/10 ${isMaximized ? 'relative z-50' : ''} ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-1.5 bg-slate-900/50">
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="flex items-center gap-2 hover:bg-white/5 px-2 py-1 rounded transition-colors"
        >
          <Terminal size={14} className="text-emerald-500" />
          <span className="text-xs font-bold text-white">Console</span>

          {/* Badges */}
          <div className="flex items-center gap-1.5 ml-1">
            {errorCount > 0 && (
              <span className="px-1.5 py-0.5 bg-red-500/20 text-red-400 text-[10px] font-bold rounded-full min-w-[20px] text-center">
                {errorCount}
              </span>
            )}
            {warnCount > 0 && (
              <span className="px-1.5 py-0.5 bg-amber-500/20 text-amber-400 text-[10px] font-bold rounded-full min-w-[20px] text-center">
                {warnCount}
              </span>
            )}
            {totalCount > 0 && errorCount === 0 && warnCount === 0 && (
              <span className="px-1.5 py-0.5 bg-slate-500/20 text-slate-400 text-[10px] font-bold rounded-full min-w-[20px] text-center">
                {totalCount}
              </span>
            )}
          </div>

          {isExpanded ? (
            <ChevronDown size={14} className="text-slate-500" />
          ) : (
            <ChevronUp size={14} className="text-slate-500" />
          )}
        </button>

        <div className="flex items-center gap-1">
          {/* Search Toggle */}
          <button
            onClick={() => setShowSearch(!showSearch)}
            className={`p-1.5 rounded transition-colors ${showSearch ? 'bg-white/10 text-white' : 'text-slate-500 hover:text-white'}`}
            title="Search logs"
          >
            <Search size={12} />
          </button>

          {/* Preserve Logs Toggle */}
          <button
            onClick={() => setPreserveLogs(!preserveLogs)}
            className={`p-1.5 rounded transition-colors ${preserveLogs ? 'text-sky-400' : 'text-slate-500 hover:text-white'}`}
            title={preserveLogs ? 'Preserve logs on clear' : 'Clear all logs'}
          >
            <Ban size={12} />
          </button>

          {/* Download Logs */}
          <button
            onClick={downloadLogs}
            className="p-1.5 text-slate-500 hover:text-white transition-colors"
            title="Download logs"
          >
            <Download size={12} />
          </button>

          {/* Maximize/Minimize */}
          <button
            onClick={() => setIsMaximized(!isMaximized)}
            className="p-1.5 text-slate-500 hover:text-white transition-colors"
            title={isMaximized ? 'Minimize' : 'Maximize'}
          >
            {isMaximized ? <Minimize2 size={12} /> : <Maximize2 size={12} />}
          </button>

          {/* Clear */}
          <button
            onClick={clearLogs}
            className="p-1.5 text-slate-500 hover:text-red-400 transition-colors"
            title="Clear console"
          >
            <Trash2 size={12} />
          </button>
        </div>
      </div>

      {/* Console Content */}
      {isExpanded && (
        <div className="border-t border-white/5">
          {/* Search Bar */}
          {showSearch && (
            <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-900/30 border-b border-white/5">
              <Search size={12} className="text-slate-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter logs..."
                className="flex-1 bg-transparent text-xs text-white placeholder:text-slate-600 outline-none"
              />
              {searchQuery && (
                <button onClick={() => setSearchQuery('')} className="text-slate-500 hover:text-white">
                  <X size={12} />
                </button>
              )}
              <span className="text-[10px] text-slate-600">
                {filteredLogs.length} / {logs.length}
              </span>
            </div>
          )}

          {/* Filters */}
          <div className="flex items-center gap-1 px-3 py-1 border-b border-white/5 bg-slate-900/20">
            {(['all', 'error', 'warn', 'info', 'log'] as const).map((f) => {
              const count = f === 'all' ? logs.length : logs.filter(l => l.type === f).length;
              return (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={`px-2 py-0.5 text-[10px] font-bold rounded transition-colors flex items-center gap-1 ${
                    filter === f
                      ? f === 'error' ? 'bg-red-500/20 text-red-400' :
                        f === 'warn' ? 'bg-amber-500/20 text-amber-400' :
                        f === 'info' ? 'bg-sky-500/20 text-sky-400' :
                        'bg-white/10 text-white'
                      : 'text-slate-500 hover:text-white hover:bg-white/5'
                  }`}
                >
                  {f.charAt(0).toUpperCase() + f.slice(1)}
                  {count > 0 && f !== 'all' && (
                    <span className="opacity-60">({count})</span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Logs */}
          <div
            ref={consoleRef}
            className={`${consoleHeight} overflow-auto font-mono text-[11px] transition-all duration-200`}
          >
            {filteredLogs.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-slate-600 gap-2">
                <Terminal size={24} className="opacity-30" />
                <span className="text-xs">
                  {logs.length === 0 ? 'No console output yet' : 'No logs match your filter'}
                </span>
              </div>
            ) : (
              filteredLogs.map((log) => (
                <div
                  key={log.id}
                  className={`group flex items-start gap-2 px-3 py-1.5 border-b border-white/5 hover:bg-white/5 ${getLogStyle(log.type)}`}
                >
                  <div className="flex items-center gap-1.5 shrink-0 pt-0.5">
                    {getIcon(log.type)}
                    {log.count && log.count > 1 && (
                      <span className="px-1 py-0.5 bg-slate-700 text-slate-300 text-[9px] font-bold rounded min-w-[18px] text-center">
                        {log.count}
                      </span>
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <span className="whitespace-pre-wrap break-all">
                      {formatMessage(log.message)}
                    </span>
                    {log.stack && (
                      <pre className="mt-1 text-[10px] text-slate-500 whitespace-pre-wrap">
                        {log.stack}
                      </pre>
                    )}
                  </div>

                  <div className="flex items-center gap-1 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={() => copyLog(log)}
                      className="p-1 text-slate-500 hover:text-white rounded hover:bg-white/10"
                      title="Copy message"
                    >
                      {copiedId === log.id ? <Check size={10} /> : <Copy size={10} />}
                    </button>
                  </div>

                  <span className="text-[9px] text-slate-600 shrink-0 pt-0.5 tabular-nums">
                    {log.timestamp.toLocaleTimeString('en-US', {
                      hour12: false,
                      hour: '2-digit',
                      minute: '2-digit',
                      second: '2-digit'
                    })}
                  </span>
                </div>
              ))
            )}
          </div>

          {/* Command Input */}
          <div className="flex items-center gap-2 px-3 py-2 bg-slate-900/50 border-t border-white/5">
            <span className="text-emerald-500 text-xs font-bold">&gt;</span>
            <input
              ref={inputRef}
              type="text"
              value={commandInput}
              onChange={(e) => setCommandInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Enter command..."
              className="flex-1 bg-transparent text-xs text-white placeholder:text-slate-600 outline-none font-mono"
            />
            <span className="text-[9px] text-slate-600">
              Press Enter to run
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
