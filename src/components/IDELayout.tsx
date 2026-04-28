import React, { useState, useMemo, useCallback } from 'react';
import { FileTree, FileNode } from './FileTree';
import { CodeEditor } from './CodeEditor';
import { Preview } from './Preview';
import { Console } from './Console';
import { GripVertical, PanelLeftClose, PanelLeft, Download, Share2, Zap } from 'lucide-react';

interface IDELayoutProps {
  code: string;
  mode: 'ui' | 'replica';
  isLoading?: boolean;
  onExport?: () => void;
}

// Parse single code string into file structure
const parseCodeToFiles = (code: string, _mode: string): FileNode[] => {
  if (!code || code.trim().length === 0) {
    return [];
  }

  // Try to detect if code has file markers
  const fileMarkers = code.match(/\/\/ ===+ (.+?) ===+/g);

  if (fileMarkers && fileMarkers.length > 1) {
    // Multi-file code with markers
    const files: FileNode[] = [];
    const sections = code.split(/\/\/ ===+ .+? ===+\n?/);
    const names = fileMarkers.map((m) => m.replace(/\/\/ ===+ | ===+/g, '').trim());

    const srcFolder: FileNode = {
      name: 'src',
      type: 'folder',
      path: 'src',
      children: [],
    };

    names.forEach((name, i) => {
      const content = sections[i + 1]?.trim();
      if (content) {
        const ext = name.split('.').pop() || 'tsx';
        srcFolder.children!.push({
          name,
          type: 'file',
          path: `src/${name}`,
          content,
          language: ext,
        });
      }
    });

    if (srcFolder.children!.length > 0) {
      files.push(srcFolder);
    }
    return files;
  }

  // Single file - create a minimal structure
  // Extract component names from the code
  const componentMatches = code.match(/(?:function|const)\s+([A-Z][a-zA-Z]*)/g) || [];
  const componentNames = componentMatches
    .map((m) => m.replace(/(?:function|const)\s+/, ''))
    .filter((name) => name !== 'App');

  const files: FileNode[] = [];

  // Create src folder
  const srcFolder: FileNode = {
    name: 'src',
    type: 'folder',
    path: 'src',
    children: [],
  };

  // Add main App.tsx
  srcFolder.children!.push({
    name: 'App.tsx',
    type: 'file',
    path: 'src/App.tsx',
    content: code,
    language: 'tsx',
  });

  // If we have extracted components, show them as separate "virtual" files
  if (componentNames.length > 0) {
    const componentsFolder: FileNode = {
      name: 'components',
      type: 'folder',
      path: 'src/components',
      children: [],
    };

    componentNames.forEach((name) => {
      // Extract the component code (simplified)
      const componentRegex = new RegExp(
        `(?:function|const)\\s+${name}[\\s\\S]*?(?=(?:function|const)\\s+[A-Z]|export|$)`,
        'g'
      );
      const match = code.match(componentRegex);
      if (match) {
        componentsFolder.children!.push({
          name: `${name}.tsx`,
          type: 'file',
          path: `src/components/${name}.tsx`,
          content: `// Component extracted from App.tsx\n// In a real project, this would be a separate file\n\n${match[0].trim()}`,
          language: 'tsx',
        });
      }
    });

    if (componentsFolder.children!.length > 0) {
      srcFolder.children!.push(componentsFolder);
    }
  }

  // Add index.tsx
  srcFolder.children!.push({
    name: 'index.tsx',
    type: 'file',
    path: 'src/index.tsx',
    content: `import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

const root = document.getElementById('root');
if (root) {
  ReactDOM.createRoot(root).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
}`,
    language: 'tsx',
  });

  // Add index.css
  srcFolder.children!.push({
    name: 'index.css',
    type: 'file',
    path: 'src/index.css',
    content: `@tailwind base;
@tailwind components;
@tailwind utilities;

/* Custom styles */
body {
  margin: 0;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  -webkit-font-smoothing: antialiased;
}`,
    language: 'css',
  });

  files.push(srcFolder);

  // Add config files
  files.push({
    name: 'package.json',
    type: 'file',
    path: 'package.json',
    content: JSON.stringify(
      {
        name: 'generated-app',
        version: '1.0.0',
        type: 'module',
        scripts: {
          dev: 'vite',
          build: 'vite build',
          preview: 'vite preview',
        },
        dependencies: {
          react: '^18.2.0',
          'react-dom': '^18.2.0',
          'lucide-react': '^0.344.0',
        },
        devDependencies: {
          '@types/react': '^18.2.0',
          '@types/react-dom': '^18.2.0',
          '@vitejs/plugin-react': '^4.2.0',
          autoprefixer: '^10.4.0',
          postcss: '^8.4.0',
          tailwindcss: '^3.4.0',
          typescript: '^5.2.0',
          vite: '^5.0.0',
        },
      },
      null,
      2
    ),
    language: 'json',
  });

  files.push({
    name: 'tailwind.config.js',
    type: 'file',
    path: 'tailwind.config.js',
    content: `/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {},
  },
  plugins: [],
}`,
    language: 'js',
  });

  files.push({
    name: 'tsconfig.json',
    type: 'file',
    path: 'tsconfig.json',
    content: JSON.stringify(
      {
        compilerOptions: {
          target: 'ES2020',
          useDefineForClassFields: true,
          lib: ['ES2020', 'DOM', 'DOM.Iterable'],
          module: 'ESNext',
          skipLibCheck: true,
          moduleResolution: 'bundler',
          allowImportingTsExtensions: true,
          resolveJsonModule: true,
          isolatedModules: true,
          noEmit: true,
          jsx: 'react-jsx',
          strict: true,
          noUnusedLocals: true,
          noUnusedParameters: true,
          noFallthroughCasesInSwitch: true,
        },
        include: ['src'],
      },
      null,
      2
    ),
    language: 'json',
  });

  return files;
};

export const IDELayout: React.FC<IDELayoutProps> = ({ code, mode, isLoading, onExport }) => {
  const [selectedFile, setSelectedFile] = useState<string | null>('src/App.tsx');
  const [openFiles, setOpenFiles] = useState<string[]>(['src/App.tsx']);
  const [showFileTree, setShowFileTree] = useState(true);
  const [splitPosition, setSplitPosition] = useState(50); // percentage
  const [showConsole, setShowConsole] = useState(true);

  const files = useMemo(() => parseCodeToFiles(code, mode), [code, mode]);

  // Auto-select App.tsx when files change
  React.useEffect(() => {
    if (files.length > 0 && !selectedFile) {
      setSelectedFile('src/App.tsx');
      setOpenFiles(['src/App.tsx']);
    }
  }, [files]);

  const handleSelectFile = useCallback((path: string) => {
    setSelectedFile(path);
    setOpenFiles((prev) => (prev.includes(path) ? prev : [...prev, path]));
  }, []);

  const handleCloseFile = useCallback((path: string) => {
    setOpenFiles((prev) => {
      const newFiles = prev.filter((p) => p !== path);
      if (selectedFile === path) {
        setSelectedFile(newFiles[newFiles.length - 1] || null);
      }
      return newFiles;
    });
  }, [selectedFile]);

  const handleDownloadProject = () => {
    let allCode = '// Generated by CodeCanvas AI\n// Mode: ' + mode + '\n\n';
    const collectFiles = (nodes: FileNode[]) => {
      for (const node of nodes) {
        if (node.type === 'file' && node.content) {
          allCode += `\n// ========== ${node.path} ==========\n\n`;
          allCode += node.content;
          allCode += '\n';
        }
        if (node.children) {
          collectFiles(node.children);
        }
      }
    };
    collectFiles(files);

    const blob = new Blob([allCode], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `codecanvas-project-${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const fileCount = files.reduce((acc, node) => {
    const count = (n: FileNode): number => {
      if (n.type === 'file') return 1;
      return (n.children || []).reduce((a, c) => a + count(c), 0);
    };
    return acc + count(node);
  }, 0);

  return (
    <div className="flex flex-col h-[750px] bg-slate-950 rounded-2xl border border-white/10 overflow-hidden shadow-2xl shadow-black/50">
      {/* IDE Header */}
      <div className="flex items-center justify-between px-4 py-2 bg-slate-900/80 border-b border-white/5">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <div className={`w-3 h-3 rounded-full ${mode === 'ui' ? 'bg-sky-500' : 'bg-purple-500'}`} />
            <span className="text-sm font-bold text-white">
              {mode === 'ui' ? 'UI Project' : 'Replica Project'}
            </span>
          </div>
          <div className="h-4 w-px bg-white/10" />
          <div className="flex items-center gap-1 text-[10px] text-slate-500">
            <Zap size={10} className="text-emerald-400" />
            <span>Live</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowConsole(!showConsole)}
            className={`px-2 py-1 text-[10px] font-bold rounded transition-colors ${
              showConsole ? 'bg-white/10 text-white' : 'text-slate-500 hover:text-white'
            }`}
          >
            Console
          </button>
          <button
            onClick={handleDownloadProject}
            className="p-1.5 text-slate-500 hover:text-white transition-colors"
            title="Download project"
          >
            <Download size={14} />
          </button>
          {onExport && (
            <button
              onClick={onExport}
              className="px-3 py-1.5 bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5"
            >
              <Share2 size={12} />
              Export
            </button>
          )}
        </div>
      </div>

      {/* Main Content */}
      <div className="flex flex-1 min-h-0">
        {/* File Tree */}
        {showFileTree && (
          <div className="w-52 bg-slate-900/50 border-r border-white/5 flex flex-col shrink-0">
            <div className="flex items-center justify-between px-3 py-2 border-b border-white/5">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Explorer</span>
              <button
                onClick={() => setShowFileTree(false)}
                className="p-1 text-slate-500 hover:text-white transition-colors rounded hover:bg-white/5"
              >
                <PanelLeftClose size={14} />
              </button>
            </div>
            <div className="flex-1 overflow-auto scrollbar-thin">
              <FileTree
                files={files}
                selectedFile={selectedFile}
                onSelectFile={handleSelectFile}
              />
            </div>
            <div className="px-3 py-2 border-t border-white/5 text-[10px] text-slate-600">
              {fileCount} files
            </div>
          </div>
        )}

        {/* Toggle button when tree is hidden */}
        {!showFileTree && (
          <button
            onClick={() => setShowFileTree(true)}
            className="w-10 bg-slate-900/50 border-r border-white/5 flex items-center justify-center hover:bg-white/5 transition-colors"
            title="Show file explorer"
          >
            <PanelLeft size={14} className="text-slate-500" />
          </button>
        )}

        {/* Code Editor */}
        <div className="flex-1 min-w-0" style={{ width: `${splitPosition}%` }}>
          <CodeEditor
            files={files}
            selectedFile={selectedFile}
            onSelectFile={handleSelectFile}
            onCloseFile={handleCloseFile}
            openFiles={openFiles}
          />
        </div>

        {/* Resizer */}
        <div
          className="w-1.5 bg-white/5 hover:bg-sky-500/50 cursor-col-resize transition-colors flex items-center justify-center group"
          onMouseDown={(e) => {
            const startX = e.clientX;
            const startPos = splitPosition;
            const container = e.currentTarget.parentElement;
            if (!container) return;

            const handleMouseMove = (e: MouseEvent) => {
              const containerWidth = container.clientWidth;
              const delta = ((e.clientX - startX) / containerWidth) * 100;
              setSplitPosition(Math.min(80, Math.max(20, startPos + delta)));
            };

            const handleMouseUp = () => {
              document.removeEventListener('mousemove', handleMouseMove);
              document.removeEventListener('mouseup', handleMouseUp);
              document.body.style.cursor = '';
              document.body.style.userSelect = '';
            };

            document.body.style.cursor = 'col-resize';
            document.body.style.userSelect = 'none';
            document.addEventListener('mousemove', handleMouseMove);
            document.addEventListener('mouseup', handleMouseUp);
          }}
        >
          <GripVertical size={12} className="text-slate-600 group-hover:text-sky-400 transition-colors" />
        </div>

        {/* Preview */}
        <div className="flex-1 min-w-0" style={{ width: `${100 - splitPosition}%` }}>
          <Preview files={files} isLoading={isLoading} />
        </div>
      </div>

      {/* Console */}
      {showConsole && <Console />}
    </div>
  );
};
