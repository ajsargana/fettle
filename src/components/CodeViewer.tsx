
import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Copy, Check, Server, Network, Eye, Code as CodeIcon, Info, Layout, Sparkles, ExternalLink, Beaker, FileCode, MousePointer2 } from 'lucide-react';

interface ElementInfo {
  selector: string;
  tagName: string;
  className: string;
  textContent: string;
  position: { x: number; y: number };
}

interface CodeViewerProps {
  code: string;
  testCode?: string; // Optional test code for Replica Mode
  explanation?: string;
  type: 'ui-wireframe' | 'ui-modern' | 'devops-compose' | 'devops-mermaid' | 'ui-replica' | 'backend-express' | 'backend-fastapi' | 'backend-openapi' | 'database-sql' | 'database-prisma' | 'database-mongodb' | 'database-migration' | 'database-seed';
  label: string;
  onElementSelect?: (elementInfo: ElementInfo) => void;
}

// Element selector script to inject into iframe
const ELEMENT_SELECTOR_SCRIPT = `
<script>
  let isSelectionMode = false;
  let highlightedElement = null;
  const originalStyles = new Map();

  function generateSelector(element) {
    if (element.id) return '#' + element.id;

    let path = [];
    while (element && element.nodeType === Node.ELEMENT_NODE) {
      let selector = element.nodeName.toLowerCase();
      if (element.className && typeof element.className === 'string') {
        const classes = element.className.split(' ').filter(c => c).slice(0, 2);
        if (classes.length) selector += '.' + classes.join('.');
      }
      path.unshift(selector);
      element = element.parentNode;
      if (path.length > 3) break;
    }
    return path.join(' > ');
  }

  function highlightElement(element) {
    if (highlightedElement === element) return;

    // Remove previous highlight
    if (highlightedElement) {
      const original = originalStyles.get(highlightedElement);
      if (original) {
        highlightedElement.style.outline = original.outline;
        highlightedElement.style.outlineOffset = original.outlineOffset;
        highlightedElement.style.cursor = original.cursor;
      }
    }

    // Store original styles
    originalStyles.set(element, {
      outline: element.style.outline,
      outlineOffset: element.style.outlineOffset,
      cursor: element.style.cursor
    });

    // Apply highlight
    element.style.outline = '2px solid #3b82f6';
    element.style.outlineOffset = '2px';
    element.style.cursor = 'pointer';
    highlightedElement = element;
  }

  function clearHighlight() {
    if (highlightedElement) {
      const original = originalStyles.get(highlightedElement);
      if (original) {
        highlightedElement.style.outline = original.outline;
        highlightedElement.style.outlineOffset = original.outlineOffset;
        highlightedElement.style.cursor = original.cursor;
      }
      highlightedElement = null;
    }
  }

  function handleElementClick(e) {
    if (!isSelectionMode) return;

    e.preventDefault();
    e.stopPropagation();

    const element = e.target;
    const rect = element.getBoundingClientRect();

    window.parent.postMessage({
      type: 'ELEMENT_SELECTED',
      data: {
        selector: generateSelector(element),
        tagName: element.tagName,
        className: element.className || '',
        textContent: element.textContent?.trim().substring(0, 100) || '',
        position: {
          x: rect.left + window.scrollX,
          y: rect.top + window.scrollY
        }
      }
    }, '*');

    clearHighlight();
    isSelectionMode = false;
  }

  function handleElementHover(e) {
    if (!isSelectionMode) return;
    if (e.target.tagName === 'BODY' || e.target.tagName === 'HTML') return;
    highlightElement(e.target);
  }

  window.addEventListener('message', (event) => {
    if (event.data.type === 'TOGGLE_SELECTION_MODE') {
      isSelectionMode = event.data.enabled;
      if (!isSelectionMode) {
        clearHighlight();
      }
    }
  });

  document.addEventListener('click', handleElementClick, true);
  document.addEventListener('mouseover', handleElementHover, true);
  document.addEventListener('mouseout', (e) => {
    if (isSelectionMode && e.target === highlightedElement) {
      // Don't clear on mouseout, keep highlight until new element
    }
  }, true);
</script>
`;

const getPreviewHtml = (code: string | undefined, mode: 'wireframe' | 'modern', enableElementSelector: boolean = false) => {
  if (!code || code.trim().length === 0) {
    return `<!DOCTYPE html><html><body style="display:flex;align-items:center;justify-content:center;min-height:100vh;background:#f8fafc;color:#64748b;font-family:system-ui;text-align:center;padding:2rem;">
      <div>
        <div style="font-size:48px;margin-bottom:16px;">📝</div>
        <div style="font-size:18px;font-weight:600;margin-bottom:8px;">No Code Generated</div>
        <div style="font-size:14px;opacity:0.7;">The AI hasn't generated any code yet.</div>
      </div>
    </body></html>`;
  }
  let sanitizedCode = code;
  let injectedVariables = '';
  
  try {
    // --- 1. Import Handling Strategy ---
    
    // A. Lucide React Handling
    const lucideImportRegex = /import\s+{([^}]+)}\s+from\s+['"]lucide-react['"];?/g;
    let match;
    const lucideIcons = new Set<string>();
    while ((match = lucideImportRegex.exec(sanitizedCode)) !== null) {
      const imports = match[1].split(',').map(s => s.trim().split(' as ')[0].trim()).filter(s => s);
      imports.forEach(icon => lucideIcons.add(icon));
    }
    if (lucideIcons.size > 0) {
      injectedVariables += `const { ${Array.from(lucideIcons).join(', ')} } = window.Lucide;\n`;
    }

    // B. Framer Motion Handling
    const framerImportRegex = /import\s+{([^}]+)}\s+from\s+['"]framer-motion['"];?/g;
    const framerComponents = new Set<string>();
    while ((match = framerImportRegex.exec(sanitizedCode)) !== null) {
        const imports = match[1].split(',').map(s => s.trim().split(' as ')[0].trim()).filter(s => s);
        imports.forEach(c => framerComponents.add(c));
    }
    if (framerComponents.size > 0) {
        injectedVariables += `const { ${Array.from(framerComponents).join(', ')} } = window.FramerMotion;\n`;
    }

    // C. Chakra UI Handling
    const chakraImportRegex = /import\s+{([^}]+)}\s+from\s+['"]@chakra-ui\/react['"];?/g;
    const chakraComponents = new Set<string>();
    while ((match = chakraImportRegex.exec(sanitizedCode)) !== null) {
        const imports = match[1].split(',').map(s => s.trim().split(' as ')[0].trim()).filter(s => s);
        imports.forEach(c => chakraComponents.add(c));
    }
    if (chakraComponents.size > 0) {
        injectedVariables += `const { ${Array.from(chakraComponents).join(', ')} } = window.ChakraUI;\n`;
    }

    // D. Material-UI Handling
    const muiImportRegex = /import\s+{([^}]+)}\s+from\s+['"]@mui\/material['"];?/g;
    const muiComponents = new Set<string>();
    while ((match = muiImportRegex.exec(sanitizedCode)) !== null) {
        const imports = match[1].split(',').map(s => s.trim().split(' as ')[0].trim()).filter(s => s);
        imports.forEach(c => muiComponents.add(c));
    }
    if (muiComponents.size > 0) {
        injectedVariables += `const { ${Array.from(muiComponents).join(', ')} } = window.MUI;\n`;
    }

    // E. Common Utils Handling (clsx, tailwind-merge)
    sanitizedCode = sanitizedCode.replace(/import\s+.*from\s+['"]clsx['"];?/g, '');
    sanitizedCode = sanitizedCode.replace(/import\s+.*from\s+['"]tailwind-merge['"];?/g, '');

    // F. Remove processed library imports (Chakra, MUI, etc.)
    sanitizedCode = sanitizedCode.replace(/import\s+.*from\s+['"]@chakra-ui\/react['"];?/g, '');
    sanitizedCode = sanitizedCode.replace(/import\s+.*from\s+['"]@mui\/material['"];?/g, '');
    sanitizedCode = sanitizedCode.replace(/import\s+.*from\s+['"]@mui\/icons-material['"];?/g, '');

    // G. Remove ALL other imports
    sanitizedCode = sanitizedCode.replace(/import\s+[\s\S]*?from\s+['"].*?['"];?/g, '');
    
    // --- 2. Intelligent "App" Component Detection ---
    if (/export\s+default\s+function\s+App/.test(sanitizedCode)) {
      sanitizedCode = sanitizedCode.replace(/export\s+default\s+/, '');
    } 
    else if (/export\s+default\s+function\s+\w+/.test(sanitizedCode)) {
      sanitizedCode = sanitizedCode.replace(/export\s+default\s+function\s+(\w+)/, 'function App');
    }
    else {
        const defaultExportMatch = sanitizedCode.match(/export\s+default\s+(\w+);?/);
        if (defaultExportMatch) {
            const exportedName = defaultExportMatch[1];
            sanitizedCode = sanitizedCode.replace(/export\s+default\s+(\w+);?/, '');
            if (exportedName !== 'App') {
                sanitizedCode += `\nconst App = ${exportedName};`;
            }
        }
    }

  } catch (e) {
    console.warn("Code sanitization failed:", e);
    return `<!DOCTYPE html><html><body><div style="color:red">Error preparing preview: ${(e as Error).message}</div></body></html>`;
  }

  // Escape code for template literal injection
  // We double-escape backslashes, escape backticks, and escape dollar signs (to prevent interpolation)
  const safeCode = (sanitizedCode || '')
    .replace(/\\/g, '\\\\')
    .replace(/`/g, '\\`')
    .replace(/\$/g, '\\$');

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      <script src="https://cdn.tailwindcss.com"></script>
      <script src="https://unpkg.com/react@18/umd/react.development.js"></script>
      <script src="https://unpkg.com/react-dom@18/umd/react-dom.development.js"></script>
      <script src="https://unpkg.com/@babel/standalone/babel.min.js"></script>
      <style>
        ::-webkit-scrollbar { width: 6px; background: #f1f5f9; }
        ::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 3px; }
        ::-webkit-scrollbar-thumb:hover { background: #94a3b8; }
        * { box-sizing: border-box; }
        html, body { margin: 0; padding: 0; min-height: 100%; width: 100%; }
        body { overflow-x: hidden; overflow-y: auto; }
        #error-display { display: none; padding: 20px; background: #FEF2F2; color: #991B1B; border-bottom: 2px solid #FECACA; font-family: sans-serif; position: relative; z-index: 1000; }
        #root { display: block; min-height: 100vh; width: 100%; }
        #loading { display: flex; align-items: center; justify-content: center; min-height: 200px; color: #64748b; font-family: system-ui; }
        #loading.hidden { display: none; }
      </style>
    </head>
    <body class="${mode === 'wireframe' ? 'bg-white' : 'bg-slate-50'}">
      <div id="error-display"></div>
      <div id="loading" style="padding:40px;text-align:center;font-family:system-ui;">
        <div style="font-size:24px;margin-bottom:12px;">⏳</div>
        <div>Loading preview...</div>
        <div style="font-size:12px;color:#94a3b8;margin-top:8px;">If this persists, check browser console for errors</div>
      </div>
      <div id="root"></div>
      
      <script>
        // --- Error Handling Utility ---
        function showError(err, type = 'Runtime') {
            const el = document.getElementById('error-display');
            const loadingEl = document.getElementById('loading');
            if (loadingEl) loadingEl.style.display = 'none';
            if (el) {
                el.style.display = 'block';
                el.innerHTML = '<strong>⚠️ ' + type + ' Error:</strong><br/><pre style="white-space:pre-wrap;margin-top:8px;font-size:12px;opacity:0.8;max-height:200px;overflow:auto;">' + (err.message || err.toString()) + '</pre>';
            }
            console.error('[Preview Error]', type, err);
        }

        window.onerror = function(msg, url, line, col, error) {
            showError(error || msg, 'Uncaught');
            return true;
        };

        // Check if required libraries are loaded
        window.addEventListener('DOMContentLoaded', function() {
            console.log('[Preview] DOM loaded, checking dependencies...');
            if (typeof React === 'undefined') {
                showError(new Error('React failed to load. Check internet connection.'), 'Dependency');
                return;
            }
            if (typeof ReactDOM === 'undefined') {
                showError(new Error('ReactDOM failed to load.'), 'Dependency');
                return;
            }
            if (typeof Babel === 'undefined') {
                showError(new Error('Babel failed to load.'), 'Dependency');
                return;
            }
            console.log('[Preview] All dependencies loaded successfully');
        });

        // --- Polyfills & Mocks ---
        window.process = { env: { NODE_ENV: 'development' } };
        
        // standard 'clsx' implementation
        const clsx = (...args) => {
           const toVal = (mix) => {
             var k, y, str='';
             if (typeof mix === 'string' || typeof mix === 'number') {
               str += mix;
             } else if (typeof mix === 'object') {
               if (Array.isArray(mix)) {
                 for (k=0; k < mix.length; k++) {
                   if (mix[k]) {
                     if (y = toVal(mix[k])) {
                       str && (str += ' ');
                       str += y;
                     }
                   }
                 }
               } else {
                 for (k in mix) {
                   if (mix[k]) {
                     str && (str += ' ');
                     str += k;
                   }
                 }
               }
             }
             return str;
           }
           return args.map(toVal).filter(Boolean).join(' ');
        }
        
        const twMerge = (...args) => clsx(...args);
        const cn = (...args) => twMerge(clsx(...args));

        // Mock Lucide Icons
        window.Lucide = new Proxy({}, { 
            get: (t, p) => (props) => React.createElement('span', { 
                ...props, 
                style: { 
                  ...props.style, 
                  display: 'inline-flex', 
                  alignItems: 'center', 
                  justifyContent: 'center', 
                  minWidth: '1em',
                  minHeight: '1em'
                },
                className: ('lucide lucide-' + p.toString().toLowerCase() + ' ' + (props.className || '')).trim()
            }, [
              React.createElement('svg', { 
                width: "24", height: "24", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round",
                style: { width: '100%', height: '100%' }
              }, [
                 React.createElement('rect', { x: "2", y: "2", width: "20", height: "20", rx: "5", strokeOpacity: "0.2" }),
                 React.createElement('text', { x: "12", y: "16", textAnchor: "middle", fontSize: "10", stroke: "none", fill: "currentColor" }, p.toString().substr(0, 2))
              ])
            ]) 
        });

        // Mock Chakra UI
        window.ChakraUI = {
          Box: (props) => React.createElement('div', { ...props, style: { ...props.style } }),
          Flex: (props) => React.createElement('div', { ...props, style: { display: 'flex', ...props.style } }),
          Stack: (props) => React.createElement('div', { ...props, style: { display: 'flex', flexDirection: 'column', gap: '1rem', ...props.style } }),
          VStack: (props) => React.createElement('div', { ...props, style: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem', ...props.style } }),
          HStack: (props) => React.createElement('div', { ...props, style: { display: 'flex', flexDirection: 'row', alignItems: 'center', gap: '1rem', ...props.style } }),
          Text: (props) => React.createElement('p', props),
          Heading: (props) => React.createElement('h2', { ...props, style: { fontWeight: 'bold', fontSize: '1.5rem', ...props.style } }),
          Button: (props) => React.createElement('button', { ...props, className: 'px-4 py-2 rounded font-medium ' + (props.colorScheme === 'blue' ? 'bg-blue-500 text-white' : props.colorScheme === 'green' ? 'bg-green-500 text-white' : props.colorScheme === 'red' ? 'bg-red-500 text-white' : 'bg-gray-200') }),
          Input: (props) => React.createElement('input', { ...props, className: 'border rounded px-3 py-2 w-full ' + (props.className || '') }),
          Container: (props) => React.createElement('div', { ...props, style: { maxWidth: '1200px', margin: '0 auto', padding: '0 1rem', ...props.style } }),
          Grid: (props) => React.createElement('div', { ...props, style: { display: 'grid', ...props.style } }),
          GridItem: (props) => React.createElement('div', props),
          Center: (props) => React.createElement('div', { ...props, style: { display: 'flex', alignItems: 'center', justifyContent: 'center', ...props.style } }),
          Spacer: () => React.createElement('div', { style: { flex: 1 } }),
          Divider: () => React.createElement('hr', { style: { border: 'none', borderTop: '1px solid #e2e8f0', margin: '1rem 0' } }),
          Badge: (props) => React.createElement('span', { ...props, className: 'px-2 py-1 text-xs rounded ' + (props.colorScheme === 'green' ? 'bg-green-100 text-green-800' : props.colorScheme === 'red' ? 'bg-red-100 text-red-800' : 'bg-gray-100') }),
          Card: (props) => React.createElement('div', { ...props, className: 'bg-white rounded-lg shadow p-4 ' + (props.className || '') }),
          CardBody: (props) => React.createElement('div', props),
          CardHeader: (props) => React.createElement('div', { ...props, className: 'font-bold mb-2' }),
          Image: (props) => React.createElement('img', { ...props, loading: 'lazy' }),
          Avatar: (props) => React.createElement('div', { ...props, style: { width: props.size === 'sm' ? '32px' : props.size === 'lg' ? '64px' : '40px', height: props.size === 'sm' ? '32px' : props.size === 'lg' ? '64px' : '40px', borderRadius: '50%', backgroundColor: '#e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center' } }, props.name ? props.name[0] : '?'),
          IconButton: (props) => React.createElement('button', { ...props, className: 'p-2 rounded hover:bg-gray-100' }),
          ChakraProvider: ({ children }) => children,
          useColorMode: () => ({ colorMode: 'light', toggleColorMode: () => {} }),
          useDisclosure: () => ({ isOpen: false, onOpen: () => {}, onClose: () => {} }),
        };

        // Mock Material-UI
        window.MUI = {
          Box: (props) => React.createElement('div', { ...props, style: { ...props.sx } }),
          Container: (props) => React.createElement('div', { ...props, style: { maxWidth: props.maxWidth === 'lg' ? '1200px' : props.maxWidth === 'md' ? '900px' : '600px', margin: '0 auto', padding: '0 1rem' } }),
          Typography: (props) => React.createElement(props.variant === 'h1' ? 'h1' : props.variant === 'h2' ? 'h2' : props.variant === 'h3' ? 'h3' : props.variant === 'h4' ? 'h4' : props.variant === 'h5' ? 'h5' : props.variant === 'h6' ? 'h6' : 'p', { ...props, style: { color: props.color || 'inherit' } }),
          Button: (props) => React.createElement('button', { ...props, className: 'px-4 py-2 rounded font-medium ' + (props.variant === 'contained' ? (props.color === 'primary' ? 'bg-blue-600 text-white' : props.color === 'secondary' ? 'bg-purple-600 text-white' : 'bg-gray-600 text-white') : props.variant === 'outlined' ? 'border border-blue-600 text-blue-600' : 'text-blue-600') }),
          TextField: (props) => React.createElement('div', { className: 'mb-4' }, [
            props.label && React.createElement('label', { key: 'label', className: 'block text-sm mb-1' }, props.label),
            React.createElement('input', { key: 'input', ...props, className: 'border rounded px-3 py-2 w-full' })
          ]),
          Paper: (props) => React.createElement('div', { ...props, className: 'bg-white rounded shadow p-4 ' + (props.className || '') }),
          Card: (props) => React.createElement('div', { ...props, className: 'bg-white rounded shadow overflow-hidden ' + (props.className || '') }),
          CardContent: (props) => React.createElement('div', { ...props, className: 'p-4' }),
          CardActions: (props) => React.createElement('div', { ...props, className: 'p-4 pt-0 flex gap-2' }),
          CardMedia: (props) => React.createElement('img', { ...props, className: 'w-full h-48 object-cover' }),
          Grid: (props) => React.createElement('div', { ...props, style: { display: props.container ? 'flex' : 'block', flexWrap: 'wrap', gap: props.spacing ? props.spacing * 8 + 'px' : '0' } }),
          Stack: (props) => React.createElement('div', { ...props, style: { display: 'flex', flexDirection: props.direction || 'column', gap: props.spacing ? props.spacing * 8 + 'px' : '1rem' } }),
          AppBar: (props) => React.createElement('header', { ...props, className: 'bg-blue-600 text-white p-4' }),
          Toolbar: (props) => React.createElement('div', { ...props, className: 'flex items-center gap-4' }),
          IconButton: (props) => React.createElement('button', { ...props, className: 'p-2 rounded-full hover:bg-white/10' }),
          Avatar: (props) => React.createElement('div', { ...props, style: { width: '40px', height: '40px', borderRadius: '50%', backgroundColor: '#e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center' } }),
          Chip: (props) => React.createElement('span', { ...props, className: 'px-3 py-1 rounded-full text-sm ' + (props.color === 'primary' ? 'bg-blue-100 text-blue-800' : props.color === 'secondary' ? 'bg-purple-100 text-purple-800' : 'bg-gray-100') }),
          Divider: () => React.createElement('hr', { style: { border: 'none', borderTop: '1px solid #e2e8f0', margin: '1rem 0' } }),
          List: (props) => React.createElement('ul', { ...props, className: 'list-none p-0' }),
          ListItem: (props) => React.createElement('li', { ...props, className: 'py-2 px-4 hover:bg-gray-50' }),
          ListItemText: (props) => React.createElement('div', null, [
            props.primary && React.createElement('div', { key: 'primary', className: 'font-medium' }, props.primary),
            props.secondary && React.createElement('div', { key: 'secondary', className: 'text-sm text-gray-500' }, props.secondary)
          ]),
          ThemeProvider: ({ children }) => children,
          createTheme: () => ({}),
        };

        // Mock Framer Motion
        const createMotionValue = (v) => ({
            get: () => v,
            getVelocity: () => 0,
            set: () => {},
            on: () => () => {},
            onChange: () => () => {},
            destroy: () => {},
            stop: () => {},
            isAnimating: () => false,
        });

        window.FramerMotion = {
            motion: new Proxy({}, {
                get: (target, prop) => {
                    return React.forwardRef((props, ref) => {
                         const { 
                            initial, animate, exit, transition, variants, 
                            whileHover, whileTap, whileDrag, whileFocus, 
                            viewport, onViewportEnter, onViewportLeave,
                            ...domProps 
                        } = props;
                        return React.createElement(prop, { ...domProps, ref });
                    });
                }
            }),
            AnimatePresence: ({ children }) => React.createElement(React.Fragment, null, children),
            useScroll: () => ({ 
                scrollY: createMotionValue(0), 
                scrollYProgress: createMotionValue(0),
                scrollX: createMotionValue(0),
                scrollXProgress: createMotionValue(0)
            }),
            useTransform: () => createMotionValue(0),
            useSpring: () => createMotionValue(0),
            useAnimation: () => ({ start: () => {}, stop: () => {} }),
            useMotionValue: (v) => createMotionValue(v),
        };

        // --- Execution Engine ---
        try {
            console.log('[Preview] Starting execution engine...');

            // 1. Destructure React Globals so they are available in scope
            const { useState, useEffect, useRef, useMemo, useCallback, useReducer, createContext, useContext } = React;

            // 2. Injected Variables (Icons etc)
            ${injectedVariables}

            // 3. User Code Raw String
            const rawCode = \`${safeCode}\`;
            console.log('[Preview] Raw code length:', rawCode.length);
            
            // 4. Compile with Babel explicitly (catches SyntaxErrors)
            const compiled = Babel.transform(rawCode, {
                presets: ['react', ['env', { modules: false }]],
                filename: 'app.tsx'
            }).code;

            // 5. Execute Code (catches RuntimeErrors)
            eval(compiled);
            
            // 6. Mount App
            if (typeof App !== 'undefined') {
                // Hide loading indicator
                const loadingEl = document.getElementById('loading');
                if (loadingEl) loadingEl.style.display = 'none';

                const rootEl = document.getElementById('root');
                const root = ReactDOM.createRoot(rootEl);

                // Add an internal ErrorBoundary for React render errors
                class InnerErrorBoundary extends React.Component {
                    constructor(props) {
                        super(props);
                        this.state = { hasError: false, error: null };
                    }
                    static getDerivedStateFromError(error) {
                        return { hasError: true, error };
                    }
                    componentDidCatch(error) {
                        showError(error, 'Render');
                    }
                    render() {
                        if (this.state.hasError) return null;
                        return this.props.children;
                    }
                }

                root.render(React.createElement(InnerErrorBoundary, null, React.createElement(App)));
                console.log('[Preview] App mounted successfully');
            } else {
                throw new Error("Component 'App' is not defined. Ensure your code exports or defines 'function App'.");
            }

        } catch (e) {
            // Hide loading, show error
            const loadingEl = document.getElementById('loading');
            if (loadingEl) loadingEl.style.display = 'none';
            showError(e, e.name === 'SyntaxError' ? 'Syntax' : 'Compilation');
        }
      </script>
      ${enableElementSelector ? ELEMENT_SELECTOR_SCRIPT : ''}
    </body>
    </html>`;
};

const getMermaidHtml = (def: string | undefined) => {
  if (!def) return '';
  let cleanDef = def.replace(/```mermaid/g, '').replace(/```/g, '').trim();
  if (!cleanDef.startsWith('graph') && !cleanDef.startsWith('flowchart')) {
     cleanDef = 'graph TD\n' + cleanDef;
  }
  
  // Sanitize common syntax issues that break Mermaid
  cleanDef = cleanDef
    // Remove parentheses from labels (they have special meaning in Mermaid)
    .replace(/\[([^\]]*)\(([^)]*)\)([^\]]*)\]/g, '[$1$2$3]')
    // Replace forward slashes with spaces in labels
    .replace(/\[([^\]]*)\//g, '[' + '$1 ');
  
  // Escape backticks and dollar signs for safe template literal injection
  const safeCode = cleanDef.replace(/`/g, '\\`').replace(/\$/g, '\\$');

  return `
  <!DOCTYPE html><html><head><script src="https://cdn.jsdelivr.net/npm/mermaid/dist/mermaid.min.js"></script>
  <style>
    ::-webkit-scrollbar { width: 6px; background: #f1f5f9; }
    ::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 3px; }
    ::-webkit-scrollbar-thumb:hover { background: #94a3b8; }
    body { margin:0; padding:2rem; display:flex; justify-content:center; align-items:flex-start; background:#fff; min-height:auto; font-family: sans-serif; overflow-y: auto; }
    #diagram-container { width:100%; max-width:1200px; }
    #error-display { display:none; color:#991B1B; background:#FEF2F2; padding:20px; border-radius:8px; border:2px solid #FECACA; font-family:monospace; white-space:pre-wrap; max-width:800px; font-size:13px; line-height:1.5; }
    .error-title { font-weight:bold; margin-bottom:10px; font-size:14px; }
  </style>
  </head>
  <body>
    <div id="diagram-container"></div>
    <div id="error-display"></div>
    <script>
      try {
        mermaid.initialize({ 
          startOnLoad: false, 
          theme: 'neutral', 
          securityLevel: 'loose',
          flowchart: { useMaxWidth: true, htmlLabels: true, curve: 'basis' }
        });
        const code = \`${safeCode}\`;
        mermaid.render('diagram', code).then(result => {
          document.getElementById('diagram-container').innerHTML = result.svg;
        }).catch(err => {
          const errorEl = document.getElementById('error-display');
          errorEl.style.display = 'block';
          errorEl.innerHTML = '<div class="error-title">🚫 Mermaid Syntax Error</div>' + 
                              'The AI generated invalid Mermaid diagram syntax.\\n\\n' +
                              '<strong>Error:</strong>\\n' + err.message + '\\n\\n' +
                              '<strong>Generated Code:</strong>\\n' + code.replace(/</g, '&lt;').replace(/>/g, '&gt;');
          console.error('Mermaid error:', err, 'Code:', code);
        });
      } catch(e) { 
        document.getElementById('error-display').style.display = 'block';
        document.getElementById('error-display').innerHTML = '<div class="error-title">🚫 Initialization Error</div>' + e.message; 
      }
    </script>
  </body></html>`;
};

export const CodeViewer: React.FC<CodeViewerProps> = ({ code = "", testCode = "", explanation, type, label, onElementSelect }) => {
  const [view, setView] = useState<'preview' | 'code' | 'tests'>('preview');
  const [copied, setCopied] = useState(false);
  const [selectionMode, setSelectionMode] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    console.log(`[CodeViewer] Received code for ${type}, length: ${code?.length || 0}`);
  }, [code, type]);

  useEffect(() => {
    setView(type.includes('mermaid') || type.includes('ui') ? 'preview' : 'code');
  }, [type]);

  const previewSrcDoc = useMemo(() => {
    try {
      if (type === 'devops-mermaid') return getMermaidHtml(code);
      const supportsElementSelection = type.includes('ui') && !type.includes('wireframe');
      if (type === 'ui-wireframe') return getPreviewHtml(code, 'wireframe', false);
      if (type === 'ui-modern' || type === 'ui-replica') return getPreviewHtml(code, 'modern', !!onElementSelect);
      return `<!DOCTYPE html><html><body style="background:#0f172a;color:#94a3b8;padding:2rem;font-family:monospace;white-space:pre;">${code || 'No code generated.'}</body></html>`;
    } catch (e) {
      return `<!DOCTYPE html><html><body><div style="color:red;padding:20px">Error generating preview: ${(e as Error).message}</div></body></html>`;
    }
  }, [code, type, onElementSelect]);

  // Handle messages from iframe (element selection)
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.data.type === 'ELEMENT_SELECTED' && onElementSelect) {
        onElementSelect(event.data.data);
        setSelectionMode(false);
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [onElementSelect]);

  // Toggle selection mode in iframe
  useEffect(() => {
    if (iframeRef.current?.contentWindow) {
      iframeRef.current.contentWindow.postMessage({
        type: 'TOGGLE_SELECTION_MODE',
        enabled: selectionMode
      }, '*');
    }
  }, [selectionMode]);

  const Icon = type.includes('ui')
    ? (type.includes('wireframe') ? Layout : Sparkles)
    : type.includes('backend')
      ? Server
      : type.includes('database')
        ? FileCode
        : (type.includes('mermaid') ? Network : Server);
  const displayCode = view === 'tests' ? testCode : code;

  return (
    <div className="flex flex-col h-[600px] max-h-[calc(100vh-250px)] w-full max-w-full bg-slate-900 rounded-3xl border border-white/10 overflow-hidden shadow-2xl transition-all">
      <div className="bg-slate-950/80 px-4 py-3 flex items-center justify-between border-b border-white/5 gap-2 flex-shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <div className="p-1.5 rounded-lg bg-primary-500/10 text-primary-400 flex-shrink-0"><Icon size={16} /></div>
          <span className="text-xs font-bold text-white uppercase tracking-wider truncate">{label}</span>
        </div>
        <div className="flex items-center gap-1 flex-shrink-0">
          {type.includes('ui') && onElementSelect && view === 'preview' && (
            <button
              onClick={() => setSelectionMode(!selectionMode)}
              className={`px-2 py-1 rounded-lg text-[10px] font-bold transition-all flex items-center gap-1 ${
                selectionMode
                  ? 'bg-primary-600 text-white'
                  : 'bg-slate-800 text-slate-400 hover:text-white'
              }`}
              title="Click to select and modify elements"
            >
              <MousePointer2 size={12} />
              <span className="hidden sm:inline">{selectionMode ? 'Selecting...' : 'Select'}</span>
            </button>
          )}
          {type.includes('ui') && (
            <button
              onClick={() => {
                 const win = window.open();
                 if (win) {
                    win.document.write(previewSrcDoc);
                    win.document.close();
                 }
              }}
              className="text-slate-500 hover:text-white transition-colors p-1.5"
              title="Open in new tab"
            >
              <ExternalLink size={14} />
            </button>
          )}
          <div className="flex items-center gap-1 bg-slate-900 p-0.5 rounded-lg border border-white/5">
            <button onClick={() => setView('preview')} className={`px-2 py-1 rounded text-[10px] font-bold uppercase transition-colors flex items-center gap-1 ${view === 'preview' ? 'bg-slate-700 text-white' : 'text-slate-500 hover:text-slate-300'}`}>
                <Eye size={10} /> <span className="hidden sm:inline">Preview</span>
            </button>
            <button onClick={() => setView('code')} className={`px-2 py-1 rounded text-[10px] font-bold uppercase transition-colors flex items-center gap-1 ${view === 'code' ? 'bg-slate-700 text-white' : 'text-slate-500 hover:text-slate-300'}`}>
                <CodeIcon size={10} /> <span className="hidden sm:inline">Source</span>
            </button>
            {type === 'ui-replica' && testCode && (
              <button onClick={() => setView('tests')} className={`px-2 py-1 rounded text-[10px] font-bold uppercase transition-colors flex items-center gap-1 ${view === 'tests' ? 'bg-slate-700 text-white' : 'text-slate-500 hover:text-slate-300'}`}>
                <Beaker size={10} /> <span className="hidden sm:inline">Tests</span>
              </button>
            )}
          </div>
        </div>
      </div>
      <div className="flex-1 bg-slate-950 relative" style={{ minHeight: '400px' }}>
        {view === 'preview' ? (
          <iframe
            ref={iframeRef}
            srcDoc={previewSrcDoc}
            className="absolute inset-0 w-full h-full border-none bg-white"
            sandbox="allow-scripts allow-same-origin allow-popups"
            title="Preview"
          />
        ) : (
          <div className="absolute inset-0 overflow-auto p-4">
            <button onClick={() => { navigator.clipboard.writeText(displayCode); setCopied(true); setTimeout(() => setCopied(false), 2000); }} className="absolute top-2 right-2 p-2 bg-white/5 hover:bg-white/10 rounded-lg text-slate-400 transition-colors z-10">{copied ? <Check size={14} /> : <Copy size={14} />}</button>
            <pre className="font-mono text-xs text-slate-300 leading-relaxed whitespace-pre-wrap break-all"><code>{displayCode}</code></pre>
          </div>
        )}
      </div>
      {explanation && (
        <div className="bg-slate-950/60 p-5 border-t border-white/5 flex items-start gap-3">
          <Info size={14} className="text-primary-400 mt-1 shrink-0" />
          <div className="flex-1">
            <h4 className="text-[10px] font-bold text-slate-500 uppercase mb-1">Architect's Insight</h4>
            <p className="text-sm text-slate-300 italic">"{explanation}"</p>
          </div>
        </div>
      )}
    </div>
  );
};
