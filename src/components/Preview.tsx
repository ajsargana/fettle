import React, { useRef, useState, useMemo } from 'react';
import { RefreshCw, ExternalLink, Smartphone, Monitor, Tablet, AlertCircle } from 'lucide-react';
import { FileNode } from './FileTree';

interface PreviewProps {
  files: FileNode[];
  isLoading?: boolean;
}

type DeviceSize = 'mobile' | 'tablet' | 'desktop';

const DEVICE_SIZES: Record<DeviceSize, { width: string; label: string }> = {
  mobile: { width: '375px', label: 'Mobile' },
  tablet: { width: '768px', label: 'Tablet' },
  desktop: { width: '100%', label: 'Desktop' },
};

interface BundleResult {
  appCode: string;
  componentCode: string;
  cssCode: string;
}

// Collect all code from files into a single bundle
const bundleFiles = (files: FileNode[]): BundleResult => {
  let appCode = '';
  let componentCode = '';
  let cssCode = '';

  const processNode = (node: FileNode) => {
    if (node.type === 'file' && node.content) {
      // Skip entry point and config files
      if (node.name === 'index.tsx' || node.name === 'index.jsx' || node.name === 'main.tsx') {
        return;
      }
      if (node.name === 'App.tsx' || node.name === 'App.jsx') {
        appCode = node.content;
      } else if (node.name.endsWith('.tsx') || node.name.endsWith('.jsx')) {
        componentCode += `\n// === ${node.name} ===\n${node.content}\n`;
      } else if (node.name.endsWith('.css')) {
        cssCode += node.content + '\n';
      }
    }
    node.children?.forEach(processNode);
  };

  files.forEach(processNode);

  return { appCode, componentCode, cssCode };
};

// Clean code for browser execution
const cleanCodeForBrowser = (code: string): string => {
  let cleaned = code;

  // Remove all import statements
  cleaned = cleaned.replace(/import\s+[\s\S]*?from\s+['"].*?['"];?\n?/g, '');

  // Remove export statements
  cleaned = cleaned.replace(/export\s+default\s+/g, '');
  cleaned = cleaned.replace(/export\s+/g, '');

  // Remove TypeScript syntax
  // Remove interface declarations
  cleaned = cleaned.replace(/interface\s+[A-Za-z_][A-Za-z0-9_]*(?:<[^>]*>)?\s*\{[\s\S]*?\n\}/g, '');
  // Remove type declarations
  cleaned = cleaned.replace(/type\s+[A-Za-z_][A-Za-z0-9_]*(?:<[^>]*>)?\s*=\s*[^;]+;/g, '');
  // Remove generic type parameters from hooks
  cleaned = cleaned.replace(/useState<[^>]+>/g, 'useState');
  cleaned = cleaned.replace(/useRef<[^>]+>/g, 'useRef');
  cleaned = cleaned.replace(/useMemo<[^>]+>/g, 'useMemo');
  cleaned = cleaned.replace(/useCallback<[^>]+>/g, 'useCallback');
  cleaned = cleaned.replace(/useReducer<[^>]+>/g, 'useReducer');
  cleaned = cleaned.replace(/useContext<[^>]+>/g, 'useContext');
  cleaned = cleaned.replace(/createContext<[^>]+>/g, 'createContext');
  // Remove React.FC type annotations
  cleaned = cleaned.replace(/:\s*React\.(FC|FunctionComponent|ComponentType|ReactNode|ReactElement)<[^>]*>/g, '');
  cleaned = cleaned.replace(/:\s*React\.(FC|FunctionComponent|ComponentType|ReactNode|ReactElement)/g, '');
  // Remove simple type annotations
  cleaned = cleaned.replace(/:\s*(string|number|boolean|any|void|null|undefined|never)(?=[,)\s=;{\[])/g, '');
  // Remove array type annotations
  cleaned = cleaned.replace(/:\s*[A-Za-z_][A-Za-z0-9_]*\[\](?=[,)\s=;{])/g, '');
  // Remove as type assertions
  cleaned = cleaned.replace(/\s+as\s+const/g, '');
  cleaned = cleaned.replace(/\s+as\s+[A-Za-z_][A-Za-z0-9_<>\[\]|&\s]*/g, '');
  // Remove non-null assertions
  cleaned = cleaned.replace(/!\./g, '.');
  cleaned = cleaned.replace(/!\)/g, ')');
  cleaned = cleaned.replace(/!,/g, ',');
  cleaned = cleaned.replace(/!;/g, ';');

  // Convert const App/let App to var App for global scope
  cleaned = cleaned.replace(/\bconst\s+App\b/g, 'var App');
  cleaned = cleaned.replace(/\blet\s+App\b/g, 'var App');
  // Convert const ComponentName to var ComponentName for any PascalCase names
  cleaned = cleaned.replace(/\bconst\s+([A-Z][A-Za-z0-9]*)\s*=/g, 'var $1 =');
  cleaned = cleaned.replace(/\blet\s+([A-Z][A-Za-z0-9]*)\s*=/g, 'var $1 =');

  // Convert spread syntax to Object.assign (Babel 6 doesn't support spread)
  // Handle: { ...obj } -> Object.assign({}, obj)
  // Handle: { ...obj, key: val } -> Object.assign({}, obj, { key: val })
  // Handle: { key: val, ...obj } -> Object.assign({ key: val }, obj)
  // This uses a function to properly handle nested cases
  cleaned = transformSpreadSyntax(cleaned);

  return cleaned;
};

// Transform object spread syntax to Object.assign for Babel 6 compatibility
const transformSpreadSyntax = (code: string): string => {
  // Replace object spreads: { ...expr } patterns
  // We need to be careful not to break JSX spread attributes

  let result = code;

  // Simple case: { ...variable }
  result = result.replace(/\{\s*\.\.\.([a-zA-Z_$][a-zA-Z0-9_$]*)\s*\}/g, (match, varName) => {
    // Check if this looks like JSX (has < before it on same logical context)
    return `Object.assign({}, ${varName})`;
  });

  // Case: { ...variable, ... more stuff }
  // Match opening { ... and capture until we can close it
  result = result.replace(/\{\s*\.\.\.([a-zA-Z_$][a-zA-Z0-9_$]*)\s*,\s*([^}]+)\}/g, (match, varName, rest) => {
    // Check if rest contains more spreads
    if (rest.includes('...')) {
      // Complex case with multiple spreads - simplified handling
      return `Object.assign({}, ${varName}, {${rest}})`;
    }
    return `Object.assign({}, ${varName}, { ${rest} })`;
  });

  // Case: { key: val, ...variable }
  result = result.replace(/\{\s*([^}]*?),\s*\.\.\.([a-zA-Z_$][a-zA-Z0-9_$]*)\s*\}/g, (match, before, varName) => {
    if (before.includes('...')) {
      // Already has spread, skip
      return match;
    }
    return `Object.assign({ ${before} }, ${varName})`;
  });

  // Handle array spread for simple cases: [...arr] -> arr.slice()
  result = result.replace(/\[\s*\.\.\.([a-zA-Z_$][a-zA-Z0-9_$]*)\s*\]/g, '$1.slice()');

  // Handle [...arr, item] -> arr.concat([item])
  result = result.replace(/\[\s*\.\.\.([a-zA-Z_$][a-zA-Z0-9_$]*)\s*,\s*([^\]]+)\]/g, '$1.concat([$2])');

  // Handle [item, ...arr] -> [item].concat(arr)
  result = result.replace(/\[\s*([^,\]]+)\s*,\s*\.\.\.([a-zA-Z_$][a-zA-Z0-9_$]*)\s*\]/g, '[$1].concat($2)');

  return result;
};

const getPreviewHtml = (files: FileNode[]) => {
  const { appCode, componentCode, cssCode } = bundleFiles(files);

  if (!appCode) {
    return `<!DOCTYPE html><html><body style="display:flex;align-items:center;justify-content:center;min-height:100vh;background:#0f172a;color:#64748b;font-family:system-ui;text-align:center;padding:2rem;">
      <div>
        <div style="font-size:48px;margin-bottom:16px;">📝</div>
        <div style="font-size:18px;font-weight:600;margin-bottom:8px;color:#e2e8f0;">No App Component</div>
        <div style="font-size:14px;opacity:0.7;">Generate code to see the preview</div>
      </div>
    </body></html>`;
  }

  // Process the code
  const cleanedApp = cleanCodeForBrowser(appCode);
  const cleanedComponents = cleanCodeForBrowser(componentCode);

  // Escape special characters for embedding in HTML
  const escapeForHtml = (str: string) => {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  };

  // For script content, we need different escaping
  const escapeForScript = (str: string) => {
    return str
      .replace(/<\/script>/gi, '<\\/script>');
  };

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <script src="https://cdn.tailwindcss.com?v=${Date.now()}"></script>
  <script crossorigin src="https://cdnjs.cloudflare.com/ajax/libs/react/18.2.0/umd/react.production.min.js"></script>
  <script crossorigin src="https://cdnjs.cloudflare.com/ajax/libs/react-dom/18.2.0/umd/react-dom.production.min.js"></script>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/babel-standalone/6.26.0/babel.min.js"></script>
  <style>
    * { box-sizing: border-box; }
    html, body { margin: 0; padding: 0; min-height: 100%; }
    #error-display { display: none; padding: 20px; background: #fef2f2; color: #991b1b; border-bottom: 2px solid #fecaca; font-family: monospace; font-size: 12px; white-space: pre-wrap; }
    #root { min-height: 100vh; }
    ${cssCode.replace(/<\/style>/gi, '<\\/style>')}
  </style>
</head>
<body class="bg-slate-50">
  <div id="error-display"></div>
  <div id="root"></div>

  <script>
    // Console forwarding
    (function() {
      var origLog = console.log, origErr = console.error, origWarn = console.warn, origInfo = console.info;
      function send(level, args) {
        try {
          var msg = Array.prototype.slice.call(args).map(function(a) {
            if (typeof a === 'object') try { return JSON.stringify(a, null, 2); } catch(e) { return String(a); }
            return String(a);
          }).join(' ');
          window.parent.postMessage({ type: 'console', level: level, message: msg }, '*');
        } catch(e) {}
      }
      console.log = function() { origLog.apply(console, arguments); send('log', arguments); };
      console.error = function() { origErr.apply(console, arguments); send('error', arguments); };
      console.warn = function() { origWarn.apply(console, arguments); send('warn', arguments); };
      console.info = function() { origInfo.apply(console, arguments); send('info', arguments); };
    })();

    function showError(msg, type) {
      var el = document.getElementById('error-display');
      if (el) {
        el.style.display = 'block';
        el.textContent = type + ' Error: ' + msg;
      }
      console.error(type + ': ' + msg);
    }

    window.onerror = function(msg, url, line, col, error) {
      var errorMsg = msg;
      if (error && error.message) errorMsg = error.message;
      if (error && error.stack) errorMsg += '\\n' + error.stack;
      if (line) errorMsg += ' (line ' + line + ')';
      showError(errorMsg, 'Runtime');
      return true;
    };

    // Also catch unhandled promise rejections
    window.onunhandledrejection = function(event) {
      showError(event.reason ? (event.reason.message || event.reason) : 'Promise rejected', 'Async');
    };
  </script>

  <script>
    // Setup globals before Babel compilation
    (function() {
      // React hooks
      var useState = React.useState;
      var useEffect = React.useEffect;
      var useRef = React.useRef;
      var useMemo = React.useMemo;
      var useCallback = React.useCallback;
      var useReducer = React.useReducer;
      var createContext = React.createContext;
      var useContext = React.useContext;
      var Fragment = React.Fragment;

      // Make them global
      window.useState = useState;
      window.useEffect = useEffect;
      window.useRef = useRef;
      window.useMemo = useMemo;
      window.useCallback = useCallback;
      window.useReducer = useReducer;
      window.createContext = createContext;
      window.useContext = useContext;
      window.Fragment = Fragment;

      // Mock Lucide icons - create icon component factory
      function createIcon(name) {
        return function IconComponent(props) {
          props = props || {};
          var size = props.size || 24;
          var color = props.color || 'currentColor';
          var className = props.className || '';
          var style = Object.assign({ display: 'inline-block', verticalAlign: 'middle' }, props.style || {});

          return React.createElement('svg', {
            width: size,
            height: size,
            viewBox: '0 0 24 24',
            fill: 'none',
            stroke: color,
            strokeWidth: 2,
            strokeLinecap: 'round',
            strokeLinejoin: 'round',
            className: 'lucide lucide-' + name.toLowerCase() + ' ' + className,
            style: style
          }, [
            React.createElement('rect', { key: 'bg', x: 3, y: 3, width: 18, height: 18, rx: 2, strokeOpacity: 0.2 }),
            React.createElement('text', { key: 'txt', x: 12, y: 16, textAnchor: 'middle', fontSize: 10, stroke: 'none', fill: color }, name.slice(0, 2))
          ]);
        };
      }

      // Create all common icons
      var iconNames = [
        'Search', 'Menu', 'X', 'ChevronDown', 'ChevronUp', 'ChevronLeft', 'ChevronRight',
        'User', 'Users', 'UserPlus', 'UserMinus', 'UserCheck', 'UserX', 'UserCircle', 'UserCog',
        'Settings', 'Bell', 'BellRing', 'BellOff', 'Home', 'Heart', 'HeartOff', 'Star', 'StarOff',
        'Plus', 'PlusCircle', 'PlusSquare', 'Minus', 'MinusCircle', 'MinusSquare',
        'Edit', 'Edit2', 'Edit3', 'Trash', 'Trash2', 'Check', 'CheckCircle', 'CheckSquare',
        'Filter', 'Calendar', 'CalendarDays', 'CalendarCheck', 'Mail', 'MailOpen', 'Phone', 'PhoneCall',
        'MapPin', 'Clock', 'Clock2', 'Clock3', 'Clock4', 'Image', 'ImagePlus', 'Video', 'VideoOff',
        'File', 'FileText', 'FilePlus', 'FileCheck', 'FileX', 'FileEdit', 'FileSearch', 'Files',
        'Folder', 'FolderOpen', 'FolderPlus', 'FolderMinus', 'FolderCheck',
        'Download', 'Upload', 'Share', 'Share2', 'Link', 'Link2', 'Unlink', 'ExternalLink',
        'Eye', 'EyeOff', 'Lock', 'Unlock', 'Key', 'KeyRound', 'ShoppingCart', 'ShoppingBag',
        'CreditCard', 'DollarSign', 'Euro', 'Coins', 'Banknote', 'TrendingUp', 'TrendingDown',
        'BarChart', 'BarChart2', 'BarChart3', 'BarChart4', 'PieChart', 'LineChart', 'AreaChart',
        'Activity', 'Zap', 'ZapOff', 'Award', 'Gift', 'Tag', 'Tags', 'Bookmark', 'BookmarkPlus',
        'Flag', 'AlertCircle', 'AlertTriangle', 'AlertOctagon', 'Info', 'HelpCircle', 'CircleHelp',
        'MessageCircle', 'MessageSquare', 'MessagesSquare', 'Send', 'SendHorizontal',
        'Inbox', 'Archive', 'ArchiveRestore', 'RefreshCw', 'RefreshCcw', 'RotateCw', 'RotateCcw',
        'Play', 'PlayCircle', 'Pause', 'PauseCircle', 'Stop', 'StopCircle', 'Square', 'Circle',
        'ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown', 'ArrowUpRight', 'ArrowDownRight',
        'ArrowUpLeft', 'ArrowDownLeft', 'ArrowBigRight', 'ArrowBigLeft', 'ArrowBigUp', 'ArrowBigDown',
        'MoreHorizontal', 'MoreVertical', 'Grid', 'Grid2X2', 'Grid3X3', 'List', 'ListOrdered',
        'Layout', 'LayoutGrid', 'LayoutList', 'Sidebar', 'SidebarOpen', 'SidebarClose',
        'Copy', 'Clipboard', 'ClipboardCheck', 'ClipboardList', 'ClipboardCopy',
        'Save', 'Printer', 'Wifi', 'WifiOff', 'Battery', 'BatteryLow', 'BatteryCharging',
        'Sun', 'Moon', 'Cloud', 'CloudRain', 'CloudSun', 'CloudOff', 'Loader', 'Loader2',
        'Bed', 'BedDouble', 'BedSingle', 'Hotel', 'Building', 'Building2', 'Warehouse',
        'Plane', 'PlaneTakeoff', 'PlaneLanding', 'Car', 'CarFront', 'Bus', 'Train', 'Tram',
        'Bike', 'Truck', 'Navigation', 'Navigation2', 'Map', 'MapPinned', 'Compass', 'Globe', 'Globe2',
        'Briefcase', 'BriefcaseBusiness', 'Backpack', 'Luggage', 'GraduationCap',
        'Utensils', 'UtensilsCrossed', 'Coffee', 'Pizza', 'Cake', 'Wine', 'Beer', 'ChefHat', 'Soup',
        'Store', 'Storefront', 'Package', 'PackageCheck', 'PackageX', 'Wallet', 'Receipt', 'Percent', 'Ticket',
        'Camera', 'CameraOff', 'Film', 'Music', 'Music2', 'Music3', 'Music4',
        'Mic', 'MicOff', 'Mic2', 'Volume', 'Volume1', 'Volume2', 'VolumeX', 'Headphones', 'Radio', 'Tv', 'Tv2',
        'Monitor', 'Laptop', 'Laptop2', 'Smartphone', 'Tablet', 'Watch', 'Gamepad', 'Gamepad2',
        'Sparkles', 'Flame', 'Target', 'Crosshair', 'Scan', 'ScanLine', 'QrCode',
        'Layers', 'Layers2', 'Layers3', 'Box', 'Boxes', 'Shapes', 'Puzzle', 'Lightbulb', 'LightbulbOff',
        'Palette', 'Brush', 'PaintBucket', 'Pencil', 'PencilLine', 'Pen', 'PenTool', 'Ruler', 'Scissors', 'Eraser',
        'Type', 'Bold', 'Italic', 'Underline', 'Strikethrough', 'AlignLeft', 'AlignCenter', 'AlignRight', 'AlignJustify',
        'Code', 'Code2', 'Terminal', 'TerminalSquare', 'Database', 'Server', 'HardDrive', 'Cpu',
        'LifeBuoy', 'Shield', 'ShieldCheck', 'ShieldAlert', 'ShieldOff', 'ShieldQuestion',
        'Crown', 'Trophy', 'Medal', 'Gem', 'Diamond', 'Infinity', 'Hash', 'AtSign',
        'Wind', 'Umbrella', 'Thermometer', 'ThermometerSun', 'Snowflake', 'Droplet', 'Droplets', 'Ship', 'Anchor',
        'LogOut', 'LogIn', 'Power', 'PowerOff', 'ToggleLeft', 'ToggleRight',
        'LayoutDashboard', 'PanelLeft', 'PanelRight', 'PanelTop', 'PanelBottom',
        'Maximize', 'Minimize', 'Maximize2', 'Minimize2', 'Expand', 'Shrink', 'Move', 'GripVertical', 'GripHorizontal',
        'Facebook', 'Twitter', 'Instagram', 'Linkedin', 'Youtube', 'Github', 'Gitlab', 'Figma', 'Slack', 'Dribbble',
        'Chrome', 'Apple', 'Command', 'Option', 'Delete', 'Backspace',
        'CornerUpLeft', 'CornerUpRight', 'CornerDownLeft', 'CornerDownRight',
        'Repeat', 'Repeat1', 'Shuffle', 'SkipBack', 'SkipForward', 'Rewind', 'FastForward',
        'ZoomIn', 'ZoomOut', 'Focus', 'Aperture', 'SunMedium', 'Sunrise', 'Sunset',
        'Table', 'Table2', 'Columns', 'Rows', 'PanelLeftClose', 'PanelRightClose',
        'BookOpen', 'Book', 'BookMarked', 'Notebook', 'Library', 'ScrollText', 'Newspaper',
        'Pencil', 'PenLine', 'Highlighter', 'TextCursor', 'TextCursorInput',
        'Wrench', 'Hammer', 'Screwdriver', 'Construction', 'HardHat', 'Factory',
        'Atom', 'Dna', 'Microscope', 'Stethoscope', 'Pill', 'Syringe', 'Heartbeat', 'HeartPulse',
        'Baby', 'PersonStanding', 'Accessibility', 'Footprints', 'Hand', 'HandMetal', 'ThumbsUp', 'ThumbsDown',
        'Smile', 'Frown', 'Meh', 'Angry', 'Laugh', 'PartyPopper', 'Cake', 'Candy',
        'Dog', 'Cat', 'Bird', 'Fish', 'Bug', 'Leaf', 'TreeDeciduous', 'TreePine', 'Flower', 'Flower2',
        'Mountain', 'MountainSnow', 'Tent', 'Campfire', 'Sunrise', 'Sunset', 'Rainbow',
        'Rocket', 'Satellite', 'Orbit', 'Earth', 'Moon', 'SunMoon', 'Stars',
        'Cog', 'Cogs', 'SlidersHorizontal', 'SlidersVertical', 'Settings2', 'Wrench', 'Tool'
      ];

      iconNames.forEach(function(name) {
        window[name] = createIcon(name);
      });

      // Also create lowercase versions
      iconNames.forEach(function(name) {
        window[name.toLowerCase()] = createIcon(name);
      });

      // Create a fallback "icon" variable for shorthand property usage like { icon }
      window.icon = createIcon('Icon');

      // Create a Proxy to catch any undefined icon access
      if (typeof Proxy !== 'undefined') {
        window.Icons = new Proxy({}, {
          get: function(target, prop) {
            if (typeof prop === 'string') {
              return window[prop] || createIcon(prop);
            }
            return createIcon('Unknown');
          }
        });
      }

      console.log('Preview environment ready: React ' + React.version + ', ' + iconNames.length + ' icons available');
    })();
  </script>

  <script>
    // Programmatic Babel compilation with full error handling
    (function() {
      var componentsCode = ${JSON.stringify(cleanedComponents)};
      var appCode = ${JSON.stringify(cleanedApp)};

      console.log('Starting compilation...');
      console.log('App code length:', appCode.length);

      // Compile components first
      if (componentsCode && componentsCode.trim()) {
        try {
          console.log('Compiling components...');
          var compiledComp = Babel.transform(componentsCode, {
            presets: ['react']
          }).code;
          eval(compiledComp);
          console.log('Components compiled OK');
        } catch (compErr) {
          console.error('Component compilation error:', compErr.message);
        }
      }

      // Compile app
      try {
        console.log('Compiling App...');
        console.log('App code preview:', appCode.substring(0, 300));

        var compiledApp = Babel.transform(appCode, {
          presets: ['react']
        }).code;

        // Fix: Make sure App is exposed globally
        // Replace trailing "App;" with "window.App = App;"
        compiledApp = compiledApp.replace(/\bApp;\s*$/, 'window.App = App;');
        // Also handle if there's no trailing App reference - add it
        if (compiledApp.indexOf('window.App') === -1 && compiledApp.indexOf('function App') !== -1) {
          compiledApp += '\\nwindow.App = App;';
        }

        console.log('Babel transform successful');
        console.log('Compiled code preview:', compiledApp.substring(0, 300));

        // Check if App is defined in the compiled code
        var hasAppFunction = compiledApp.indexOf('function App') !== -1;
        var hasVarApp = compiledApp.indexOf('var App') !== -1;
        console.log('Has function App:', hasAppFunction);
        console.log('Has var App:', hasVarApp);

        // Show end of compiled code to see export
        console.log('Compiled code end:', compiledApp.substring(compiledApp.length - 500));

        eval(compiledApp);
        console.log('Eval successful, App defined:', typeof App !== 'undefined');

        // Debug: Check what got defined
        console.log('Checking for common component names...');
        console.log('- App:', typeof App);
        console.log('- Dashboard:', typeof Dashboard);
        console.log('- Main:', typeof Main);
        console.log('- HomePage:', typeof HomePage);
        console.log('- Page:', typeof Page);

        // If App isn't defined, look for other common names
        if (typeof App === 'undefined') {
          if (typeof Dashboard !== 'undefined') { window.App = Dashboard; console.log('Using Dashboard as App'); }
          else if (typeof Main !== 'undefined') { window.App = Main; console.log('Using Main as App'); }
          else if (typeof HomePage !== 'undefined') { window.App = HomePage; console.log('Using HomePage as App'); }
          else if (typeof Page !== 'undefined') { window.App = Page; console.log('Using Page as App'); }
        }

      } catch (babelErr) {
        console.error('Babel compilation failed:', babelErr.message);
        console.error('Error details:', babelErr);
        showError('Babel: ' + babelErr.message, 'Compile');
        return;
      }

      // Mount the app
      try {
        var AppComponent = window.App || (typeof App !== 'undefined' ? App : null);
        console.log('AppComponent resolved:', !!AppComponent);

        if (AppComponent) {
          console.log('Mounting App...');
          var root = ReactDOM.createRoot(document.getElementById('root'));
          root.render(React.createElement(AppComponent));
          console.info('App mounted successfully!');
        } else {
          console.error('App is undefined after eval');
          showError('App component not found. Make sure code exports an App component.', 'Mount');
        }
      } catch (mountErr) {
        console.error('Mount error:', mountErr.message);
        console.error('Mount stack:', mountErr.stack);
        showError(mountErr.message, 'Mount');
      }
    })();
  </script>
</body>
</html>`;
};

export const Preview: React.FC<PreviewProps> = ({ files, isLoading }) => {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [deviceSize, setDeviceSize] = useState<DeviceSize>('desktop');
  const [key, setKey] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const srcDoc = useMemo(() => {
    try {
      setError(null);
      return getPreviewHtml(files);
    } catch (e) {
      setError((e as Error).message);
      return '';
    }
  }, [files]);

  const handleRefresh = () => setKey((k) => k + 1);

  const handleOpenExternal = () => {
    const win = window.open();
    if (win) {
      win.document.write(srcDoc);
      win.document.close();
    }
  };

  return (
    <div className="flex flex-col h-full bg-slate-950 rounded-2xl border border-white/10 overflow-hidden">
      {/* Toolbar */}
      <div className="flex items-center justify-between px-3 py-2 bg-slate-900/80 border-b border-white/5">
        <div className="flex items-center gap-1">
          <button
            onClick={() => setDeviceSize('mobile')}
            className={`p-1.5 rounded transition-colors ${
              deviceSize === 'mobile' ? 'bg-white/10 text-white' : 'text-slate-500 hover:text-white'
            }`}
            title="Mobile view"
          >
            <Smartphone size={14} />
          </button>
          <button
            onClick={() => setDeviceSize('tablet')}
            className={`p-1.5 rounded transition-colors ${
              deviceSize === 'tablet' ? 'bg-white/10 text-white' : 'text-slate-500 hover:text-white'
            }`}
            title="Tablet view"
          >
            <Tablet size={14} />
          </button>
          <button
            onClick={() => setDeviceSize('desktop')}
            className={`p-1.5 rounded transition-colors ${
              deviceSize === 'desktop' ? 'bg-white/10 text-white' : 'text-slate-500 hover:text-white'
            }`}
            title="Desktop view"
          >
            <Monitor size={14} />
          </button>
        </div>

        <div className="text-xs text-slate-500 font-medium">
          Live Preview
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={handleRefresh}
            className="p-1.5 text-slate-500 hover:text-white transition-colors"
            title="Refresh preview"
          >
            <RefreshCw size={14} />
          </button>
          <button
            onClick={handleOpenExternal}
            className="p-1.5 text-slate-500 hover:text-white transition-colors"
            title="Open in new tab"
          >
            <ExternalLink size={14} />
          </button>
        </div>
      </div>

      {/* Preview Area */}
      <div className="flex-1 bg-slate-900 flex items-start justify-center p-4 overflow-auto">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center h-full text-slate-500">
            <RefreshCw size={32} className="animate-spin mb-4" />
            <p className="text-sm">Generating preview...</p>
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center h-full text-red-400 p-8">
            <AlertCircle size={32} className="mb-4" />
            <p className="text-sm text-center">{error}</p>
          </div>
        ) : (
          <div
            className="bg-white rounded-lg shadow-2xl overflow-hidden transition-all duration-300"
            style={{
              width: DEVICE_SIZES[deviceSize].width,
              maxWidth: '100%',
              height: deviceSize === 'desktop' ? '100%' : 'auto',
              minHeight: '400px',
            }}
          >
            <iframe
              key={key}
              ref={iframeRef}
              srcDoc={srcDoc}
              className="w-full h-full border-none"
              style={{ minHeight: '400px' }}
              sandbox="allow-scripts allow-same-origin allow-popups"
              title="Preview"
            />
          </div>
        )}
      </div>

      {/* Status Bar */}
      <div className="flex items-center justify-between px-3 py-1 bg-slate-900/80 border-t border-white/5 text-[10px] text-slate-500">
        <span>{DEVICE_SIZES[deviceSize].label} View</span>
        <span className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          Hot Reload Active
        </span>
      </div>
    </div>
  );
};
