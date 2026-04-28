import React, { useState, useRef } from 'react';
import { Copy, Check, X, FileCode, Download, Maximize2, Minimize2 } from 'lucide-react';
import { FileNode } from './FileTree';

interface CodeEditorProps {
  files: FileNode[];
  selectedFile: string | null;
  onSelectFile: (path: string) => void;
  onCloseFile: (path: string) => void;
  openFiles: string[];
}

// Simple syntax highlighting
const highlightCode = (code: string, language: string): string => {
  if (!code) return '';

  let highlighted = code
    // Escape HTML
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  if (language === 'tsx' || language === 'jsx' || language === 'ts' || language === 'js') {
    highlighted = highlighted
      // Comments
      .replace(/(\/\/.*$)/gm, '<span class="text-slate-500">$1</span>')
      .replace(/(\/\*[\s\S]*?\*\/)/g, '<span class="text-slate-500">$1</span>')
      // Strings
      .replace(/(['"`])((?:\\.|(?!\1)[^\\])*?)\1/g, '<span class="text-emerald-400">$1$2$1</span>')
      // Keywords
      .replace(/\b(import|export|from|default|const|let|var|function|return|if|else|for|while|class|extends|new|this|try|catch|throw|async|await|typeof|instanceof)\b/g, '<span class="text-purple-400">$1</span>')
      // React/Types
      .replace(/\b(React|useState|useEffect|useRef|useMemo|useCallback|useContext|useReducer|Component|FC|Props|State)\b/g, '<span class="text-sky-400">$1</span>')
      // JSX tags
      .replace(/(&lt;\/?)([\w]+)/g, '$1<span class="text-rose-400">$2</span>')
      // Numbers
      .replace(/\b(\d+\.?\d*)\b/g, '<span class="text-amber-400">$1</span>')
      // Boolean/null
      .replace(/\b(true|false|null|undefined)\b/g, '<span class="text-amber-400">$1</span>');
  } else if (language === 'css' || language === 'scss') {
    highlighted = highlighted
      // Selectors
      .replace(/([.#][\w-]+)/g, '<span class="text-amber-400">$1</span>')
      // Properties
      .replace(/([\w-]+)(?=\s*:)/g, '<span class="text-sky-400">$1</span>')
      // Values
      .replace(/:\s*([^;{]+)/g, ': <span class="text-emerald-400">$1</span>');
  } else if (language === 'json') {
    highlighted = highlighted
      // Keys
      .replace(/"([^"]+)"(?=\s*:)/g, '<span class="text-sky-400">"$1"</span>')
      // String values
      .replace(/:\s*"([^"]*)"/g, ': <span class="text-emerald-400">"$1"</span>')
      // Numbers
      .replace(/:\s*(\d+)/g, ': <span class="text-amber-400">$1</span>')
      // Boolean
      .replace(/:\s*(true|false|null)/g, ': <span class="text-purple-400">$1</span>');
  }

  return highlighted;
};

const getLanguageFromPath = (path: string): string => {
  const ext = path.split('.').pop()?.toLowerCase() || '';
  const langMap: Record<string, string> = {
    tsx: 'tsx',
    ts: 'ts',
    jsx: 'jsx',
    js: 'js',
    css: 'css',
    scss: 'scss',
    json: 'json',
    md: 'md',
    html: 'html',
  };
  return langMap[ext] || 'text';
};

export const CodeEditor: React.FC<CodeEditorProps> = ({
  files,
  selectedFile,
  onSelectFile,
  onCloseFile,
  openFiles,
}) => {
  const [copied, setCopied] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const codeRef = useRef<HTMLPreElement>(null);

  const findFile = (nodes: FileNode[], path: string): FileNode | null => {
    for (const node of nodes) {
      if (node.path === path) return node;
      if (node.children) {
        const found = findFile(node.children, path);
        if (found) return found;
      }
    }
    return null;
  };

  const currentFile = selectedFile ? findFile(files, selectedFile) : null;
  const code = currentFile?.content || '';
  const language = selectedFile ? getLanguageFromPath(selectedFile) : 'text';
  const lines = code.split('\n');

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    if (!currentFile) return;
    const blob = new Blob([code], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = currentFile.name;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadAll = () => {
    // Create a simple text representation of all files
    let allCode = '';
    const collectFiles = (nodes: FileNode[], prefix = '') => {
      for (const node of nodes) {
        if (node.type === 'file' && node.content) {
          allCode += `\n// ========== ${node.path} ==========\n\n`;
          allCode += node.content;
          allCode += '\n';
        }
        if (node.children) {
          collectFiles(node.children, prefix + '  ');
        }
      }
    };
    collectFiles(files);

    const blob = new Blob([allCode], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'project-code.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className={`flex flex-col h-full bg-slate-950 ${isFullscreen ? 'fixed inset-0 z-50' : ''}`}>
      {/* Tabs */}
      <div className="flex items-center bg-slate-900/80 border-b border-white/5 overflow-x-auto">
        <div className="flex items-center flex-1 min-w-0">
          {openFiles.map((path) => {
            const file = findFile(files, path);
            if (!file) return null;
            return (
              <div
                key={path}
                className={`flex items-center gap-2 px-3 py-2 border-r border-white/5 cursor-pointer group min-w-0 ${
                  selectedFile === path
                    ? 'bg-slate-950 text-white'
                    : 'text-slate-500 hover:text-slate-300 hover:bg-slate-900'
                }`}
                onClick={() => onSelectFile(path)}
              >
                <FileCode size={12} className="shrink-0" />
                <span className="text-xs truncate max-w-[100px]">{file.name}</span>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onCloseFile(path);
                  }}
                  className="opacity-0 group-hover:opacity-100 hover:text-white transition-opacity shrink-0"
                >
                  <X size={12} />
                </button>
              </div>
            );
          })}
        </div>
        <div className="flex items-center gap-1 px-2 shrink-0">
          <button
            onClick={handleCopy}
            className="p-1.5 text-slate-500 hover:text-white transition-colors"
            title="Copy code"
          >
            {copied ? <Check size={14} /> : <Copy size={14} />}
          </button>
          <button
            onClick={handleDownload}
            className="p-1.5 text-slate-500 hover:text-white transition-colors"
            title="Download file"
          >
            <Download size={14} />
          </button>
          <button
            onClick={() => setIsFullscreen(!isFullscreen)}
            className="p-1.5 text-slate-500 hover:text-white transition-colors"
            title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
          >
            {isFullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
          </button>
        </div>
      </div>

      {/* Code Area */}
      <div className="flex-1 overflow-auto">
        {currentFile ? (
          <div className="flex min-h-full">
            {/* Line Numbers */}
            <div className="flex-shrink-0 bg-slate-900/50 text-slate-600 text-right select-none py-4 px-2 font-mono text-xs border-r border-white/5">
              {lines.map((_, i) => (
                <div key={i} className="leading-relaxed h-5">
                  {i + 1}
                </div>
              ))}
            </div>
            {/* Code */}
            <pre
              ref={codeRef}
              className="flex-1 p-4 font-mono text-xs text-slate-300 leading-relaxed overflow-x-auto"
            >
              <code
                dangerouslySetInnerHTML={{
                  __html: highlightCode(code, language),
                }}
              />
            </pre>
          </div>
        ) : (
          <div className="flex items-center justify-center h-full text-slate-600">
            <div className="text-center">
              <FileCode size={48} className="mx-auto mb-4 opacity-50" />
              <p className="text-sm">Select a file to view its code</p>
            </div>
          </div>
        )}
      </div>

      {/* Status Bar */}
      <div className="flex items-center justify-between px-3 py-1 bg-slate-900/80 border-t border-white/5 text-[10px] text-slate-500">
        <div className="flex items-center gap-4">
          {currentFile && (
            <>
              <span>{language.toUpperCase()}</span>
              <span>{lines.length} lines</span>
              <span>{code.length} chars</span>
            </>
          )}
        </div>
        <button
          onClick={handleDownloadAll}
          className="hover:text-white transition-colors"
        >
          Download All Files
        </button>
      </div>
    </div>
  );
};
