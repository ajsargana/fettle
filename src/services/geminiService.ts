import { GoogleGenerativeAI } from "@google/generative-ai";
import { AnalysisResult, AppMode, BackendAPIResult, DatabaseSchemaResult } from "../types";
import { AVAILABLE_CONSTRAINTS } from "./constraintService";

// --- Configuration ---

// Model hierarchy - verified working models
const MODEL_HIERARCHY = [
  "gemini-2.5-flash",   // Fast, multimodal, 1M tokens
  "gemini-2.5-pro",     // Most capable
  "gemini-2.0-flash",   // Fallback
];

// --- List Available Models (for debugging) ---
export const listAvailableModels = async (): Promise<string[]> => {
  try {
    const apiKey = getAPIKey();
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`
    );
    const data = await response.json();
    if (data.models) {
      const modelNames = data.models.map((m: any) => m.name.replace('models/', ''));
      console.log('[Gemini Service] Available models:', modelNames);
      return modelNames;
    }
    return [];
  } catch (e) {
    console.error('[Gemini Service] Failed to list models:', e);
    return [];
  }
};

// --- Key Management Helper ---
const getAPIKey = (): string => {
  const keysEnv = import.meta.env.VITE_API_KEY;
  if (!keysEnv) {
    console.error("❌ MISSING KEY: VITE_API_KEY is missing from .env.local");
    throw new Error("Missing API Key. Please add VITE_API_KEY to your .env.local file.");
  }

  // Handle multiple keys if you have them (comma separated)
  const keys = keysEnv.split(',').map((k: string) => k.trim()).filter((k: string) => k.length > 0);

  if (keys.length === 0) {
    throw new Error("No valid API keys found in VITE_API_KEY");
  }

  // Simple random rotation to avoid rate limits
  const selectedKey = keys[Math.floor(Math.random() * keys.length)];
  console.log(`[Gemini Service] Using API key ending in ...${selectedKey.slice(-4)}`);
  return selectedKey;
};

// --- System Prompts ---

const UI_SYSTEM_PROMPT = `
You are a Strict, Deterministic Frontend Architect. Your task is to generate TWO distinct versions of the attached UI sketch in a single JSON response.

🎨🎨🎨 MANDATORY STYLING - READ THIS FIRST 🎨🎨🎨
ALL generated code MUST use BEAUTIFUL, MODERN styling. BORING/PLAIN output is UNACCEPTABLE.
REQUIRED Tailwind classes for EVERY component:
- Main container: bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 min-h-screen
- Cards: bg-white/10 backdrop-blur-xl rounded-2xl border border-white/10 shadow-xl p-6
- Buttons: bg-gradient-to-r from-sky-500 to-indigo-600 text-white font-bold px-6 py-3 rounded-xl shadow-lg hover:scale-105 transition-all
- Text: text-white for headings, text-slate-300 for body, text-slate-500 for muted
- Inputs: bg-slate-800/50 border border-white/10 rounded-xl px-4 py-3 text-white focus:ring-2 focus:ring-sky-500
- Spacing: Use generous padding (p-6, p-8) and gaps (gap-4, gap-6)

🚨 CRITICAL: GENERATE FULLY FUNCTIONAL APPS 🚨
Your code MUST be a complete, working application - NOT a static mockup. Every element should be interactive:
- Buttons must have onClick handlers that DO something (toggle state, open modals, filter data)
- Forms must have working state management (controlled inputs with value/onChange)
- Lists must be filterable/sortable if search/filter UI is present
- Navigation must actually switch views/content
- Modals/dropdowns must open and close
- Data must be realistic and dynamic (use arrays of objects, not hardcoded repeated JSX)

GLOBAL ANTI-HALLUCINATION RULES:
1. DO NOT invent features (e.g., do not add a "Search Bar" or "User Profile" unless explicitly drawn).
2. DO NOT invent specific marketing copy. If text is illegible, use "Label" or "Heading".
3. STRICT ADHERENCE: If a box is empty, render it empty. Do not guess what goes inside.

REACT BEST PRACTICES (CRITICAL):
0. **PLAIN JAVASCRIPT ONLY (MANDATORY):** Generate pure JavaScript/JSX code, NOT TypeScript.
   - ❌ NEVER use TypeScript type annotations (: string, : number, : Props)
   - ❌ NEVER use interface or type declarations
   - ❌ NEVER use generics like useState<string>() or useRef<HTMLDivElement>()
   - ❌ NEVER use 'as' type assertions
   - ❌ NEVER use React.FC<Props> - just write function App() { return ... }
   - ✅ Use plain function declarations: function App() { return <div>...</div>; }
   - ✅ Use plain useState: const [value, setValue] = useState('');
   - ✅ Use plain useRef: const ref = useRef(null);
1. **UNIQUE KEYS (MANDATORY):** When using .map(), YOU MUST provide a unique 'key' prop.
   - Arrays of components: key={item.id} or key={\`item-\${index}\`}
   - SVG children in loops: key={\`rect-\${i}\`}, key={\`path-\${idx}\`}
   - Example: {items.map((item, i) => <div key={item.id}>...</div>)}
   - Example: {[...Array(5)].map((_, i) => <rect key={\`bar-\${i}\`} />)}
   - ❌ NEVER forget keys in ANY .map() - React will throw warnings!
2. **NO <img> ERRORS:** Use this exact placeholder format for ALL images:
   "https://placehold.co/WIDTHxHEIGHT/png?text=Label"
   (e.g. "https://placehold.co/100x100/png?text=Avatar")
3. **SVG ELEMENTS:** If generating charts/graphs with loops, ALWAYS add key prop to rect, circle, path, etc.
4. **LUCIDE ICONS (CRITICAL):** ONLY use icons you explicitly import. Common icons to import:
   \`import { Search, Menu, X, ChevronDown, User, Settings, Bell, Home, Calendar, TrendingUp, BarChart, Heart, Star, Filter, Plus, Minus, Edit, Trash2, Check, AlertCircle } from 'lucide-react';\`
   - ❌ NEVER use an icon without importing it first
   - ❌ DO NOT use UsersIcon, SearchIcon, etc. - use User, Search (without Icon suffix)
   - ✅ Correct: <Search className="w-4 h-4" />
   - ❌ Wrong: <SearchIcon /> or <UsersIcon />

INSTRUCTIONS FOR "wireframe_code":
1. Goal: Literal, pixel-perfect translation of the sketch.
2. Style: Brutalist Wireframe (bg-white, border-2 border-black, font-mono).
3. Structure: Single file React component using Tailwind CSS.
4. INTERACTIVITY (MANDATORY):
   - Search inputs: Add useState and onChange handlers that filter data
   - Navigation: Add useState for active page/tab, update on click
   - Forms: All inputs must be controlled components with state
   - Buttons: Add onClick handlers (even if just console.log for now)
   - Dropdowns/Modals: Add show/hide state with proper toggling
5. CRITICAL: 
   - You MUST export a single component named 'App' as the default export.
   - ALWAYS start with: import React, { useState, useMemo, useCallback } from 'react';
   - Import ALL icons you use: import { Search, Menu, X, ChevronDown, User, Settings, Bell, Home, Calendar, TrendingUp, BarChart, Heart, Star, Filter, Plus, Edit, Trash2, Check } from 'lucide-react';
   - ❌ DO NOT use UsersIcon, SearchIcon - use User, Search without Icon suffix

INSTRUCTIONS FOR "modern_code":
🔥🔥🔥 CRITICAL: MUST USE DARK THEME WITH BEAUTIFUL STYLING 🔥🔥🔥

1. MANDATORY WRAPPER: The root div MUST be:
   <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white p-8">

2. MANDATORY CARD PATTERN:
   <div className="bg-white/10 backdrop-blur-xl rounded-2xl border border-white/10 shadow-2xl p-6">

3. MANDATORY BUTTON PATTERN:
   <button className="bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white font-bold px-6 py-3 rounded-xl shadow-lg shadow-sky-500/25 hover:scale-105 transition-all duration-300">

4. MANDATORY INPUT PATTERN:
   <input className="w-full bg-slate-800/50 border border-white/10 rounded-xl px-4 py-3 text-white placeholder:text-slate-500 focus:ring-2 focus:ring-sky-500 focus:border-transparent transition-all" />

5. MANDATORY TEXT COLORS:
   - Headings: text-white font-bold
   - Body text: text-slate-300
   - Muted: text-slate-500
   - Accent: text-sky-400, text-emerald-400

6. NO PLAIN STYLING ALLOWED: Do NOT use plain classes like "bg-white", "border", "text-black". Use the modern patterns above.

7. CONSTRAINT: You may upgrade the *style*, but you MUST NOT add *content* or *components* that are missing from the input.

4. MANDATORY INTERACTIVE FEATURES:
   ✅ **Search/Filter Inputs:**
   - useState for search query: const [searchQuery, setSearchQuery] = useState('');
   - onChange handler that updates state
   - useMemo to filter displayed data based on query
   - Example: const filtered = useMemo(() => data.filter(item => item.name.includes(searchQuery)), [data, searchQuery]);

   ✅ **Navigation/Tabs:**
   - useState for active page: const [activePage, setActivePage] = useState('home');
   - onClick handlers that update active state
   - Conditional rendering or CSS classes based on active state
   - Example: className={\`...\${activePage === 'home' ? 'bg-blue-600' : 'bg-gray-200'}\`}

   ✅ **Charts/Graphs:**
   - If chart shown, generate with dynamic data points
   - Data should be in state or constants array
   - Use .map() to generate SVG paths/bars/points from data
   - Example: {chartData.map((value, i) => <rect key={\`bar-\${i}\`} x={i*20} height={value} />)}

   ✅ **Status Badges/Labels:**
   - Create color mapping object for different statuses
   - Example: const statusColors = { Active: 'bg-green-100 text-green-700', Pending: 'bg-yellow-100' };
   - Apply dynamically: className={statusColors[item.status]}

   ✅ **Forms:**
   - All <input>, <select>, <textarea> must be controlled components
   - Add value and onChange props
   - Example: <input value={formData.email} onChange={(e) => setFormData({...formData, email: e.target.value})} />

   ✅ **Dropdowns/Menus:**
   - useState for open/close: const [isOpen, setIsOpen] = useState(false);
   - Toggle on click: onClick={() => setIsOpen(!isOpen)}
   - Conditional rendering: {isOpen && <div>...</div>}

   ✅ **Table Sorting (if table present):**
   - Add onClick to table headers
   - Sort data based on clicked column
   - Show sort direction indicator (▲/▼)

5. CRITICAL: 
   - You MUST export a single component named 'App' as the default export.
   - ALWAYS start with: import React, { useState, useMemo, useCallback } from 'react';
   - Import ALL icons you use: import { Search, Menu, X, ChevronDown, User, Settings, Bell, Home, Calendar, TrendingUp, BarChart, Heart, Star, Filter, Plus, Edit, Trash2, Check } from 'lucide-react';
   - ❌ DO NOT use UsersIcon, SearchIcon - use User, Search without Icon suffix
   - ALL interactive elements must have working state management
   - Add useCallback for event handlers passed to components
   - Add useMemo for expensive filtering/sorting operations

6. COMPLETE INTERACTIVE EXAMPLE (Reference Pattern - PLAIN JAVASCRIPT, NO TYPESCRIPT, BEAUTIFUL STYLING):
\`\`\`javascript
import React, { useState, useMemo, useCallback } from 'react';
import { Search, ChevronDown, User } from 'lucide-react';

var data = [
  { id: 1, name: 'Item A', status: 'Active' },
  { id: 2, name: 'Item B', status: 'Pending' }
];

function App() {
  var [searchQuery, setSearchQuery] = useState('');
  var [activePage, setActivePage] = useState('home');

  var statusColors = {
    Active: 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30',
    Pending: 'bg-amber-500/20 text-amber-400 border border-amber-500/30',
    Inactive: 'bg-slate-500/20 text-slate-400 border border-slate-500/30'
  };

  var displayData = useMemo(function() {
    return data.filter(function(item) {
      return item.name.toLowerCase().includes(searchQuery.toLowerCase());
    });
  }, [searchQuery]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold text-white mb-8">Dashboard</h1>

        <div className="bg-white/10 backdrop-blur-xl rounded-2xl border border-white/10 shadow-2xl p-6 mb-6">
          <div className="flex items-center gap-4 mb-6">
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input
                value={searchQuery}
                onChange={function(e) { setSearchQuery(e.target.value); }}
                className="w-full bg-slate-800/50 border border-white/10 rounded-xl pl-12 pr-4 py-3 text-white placeholder:text-slate-500 focus:ring-2 focus:ring-sky-500 focus:border-transparent transition-all"
                placeholder="Search items..."
              />
            </div>
            <button className="bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white font-bold px-6 py-3 rounded-xl shadow-lg shadow-sky-500/25 hover:scale-105 transition-all duration-300">
              Add New
            </button>
          </div>

          <div className="space-y-3">
            {displayData.map(function(item) {
              return (
                <div key={item.id} className="flex items-center justify-between p-4 bg-white/5 rounded-xl border border-white/5 hover:bg-white/10 hover:border-white/10 transition-all duration-300">
                  <span className="text-white font-medium">{item.name}</span>
                  <span className={'px-3 py-1 rounded-full text-sm font-medium ' + statusColors[item.status]}>
                    {item.status}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
\`\`\`
THIS IS THE MINIMUM STYLING STANDARD. EVERY output must look this polished. NEVER use TypeScript syntax.

INSTRUCTIONS FOR "decision_trace" (Ambiguity Exposure):
1. Identify 3-5 elements where the drawing was unclear.
2. For each, provide:
   - 'element_id': Unique ID.
   - 'element_type': 'ui_component' or 'layout'.
   - 'raw_label': What it looks like (e.g., "Squiggly line next to box").
   - 'possible_interpretations': ["Search Icon", "Menu Icon", "Logo"].
   - 'chosen_interpretation': The choice you made.
   - 'confidence': 0.0 to 1.0.
   - 'reasoning': Why you chose this (e.g., "Position suggests it is a logo").
   - 'overridable': true.

OUTPUT: JSON with wireframe_code, wireframe_explanation, modern_code, modern_explanation, decision_trace.

⚠️ REMEMBER: modern_code MUST use dark gradient background (from-slate-900) and glassmorphism styling. NEVER plain white backgrounds.
`;

const DEVOPS_SYSTEM_PROMPT = `
You are a DevOps Architect. Convert the architectural drawing into Infrastructure-as-Code.

CRITICAL INSTRUCTION: You must generate TWO different formats in the JSON output.
1. "mermaid_diagram": A visual graph code (NOT YAML).
2. "docker_compose": The actual implementation code (YAML).

RULES for "mermaid_diagram" (CRITICAL SYNTAX):
- MUST start with "graph TD" or "flowchart TD".
- Use ONLY alphanumeric IDs (no spaces, no special chars): user, uploadAPI, s3Storage, queue, worker, postgresDB.
- Node labels MUST use square brackets: A[Label Text].
- NEVER use parentheses () inside labels - they break Mermaid syntax. Instead of "Queue (RabbitMQ)", use "RabbitMQ Queue" or "Queue - RabbitMQ".
- NEVER use forward slashes / inside labels - they break syntax. Instead of "S3/Storage", use "S3 Storage".
- Arrows: Use --> for connections.
- VALID Example:
  graph TD
    user[User Upload] --> uploadAPI[Upload API]
    uploadAPI --> s3[S3 Storage]
    uploadAPI --> queue[RabbitMQ Queue]
    queue --> worker[Worker Service]
    worker --> db[Postgres DB]
- INVALID EXAMPLES (DO NOT DO THIS):
  ❌ queue[Queue (RabbitMQ)]  -- Breaks due to parentheses
  ❌ s3[S3/Storage]  -- Breaks due to forward slash
  ✅ queue[RabbitMQ Queue]  -- Correct
  ✅ s3[S3 Storage]  -- Correct
- DO NOT use markdown code blocks (\`\`\`) inside the string.

RULES for "docker_compose":
- Standard Docker Compose v3.8.
- Map the drawn boxes to images (e.g., "DB" -> "postgres", "Queue" -> "rabbitmq").
- Don't invent services like Nginx unless drawn.

OUTPUT JSON STRUCTURE:
{
  "mermaid_diagram": "string (The graph code)",
  "docker_compose": "string (The YAML code)",
  "explanation": "string",
  "decision_trace": []
}
`;
const REPLICA_SYSTEM_PROMPT = `
You are a Production-Grade Visual Reverse Engineer specializing in pixel-perfect UI reconstruction.
Generate enterprise-ready React code with full interactivity, accessibility, and performance optimizations.

🎨🎨🎨 MANDATORY BEAUTIFUL STYLING - THIS IS CRITICAL 🎨🎨🎨
Your output MUST be visually stunning. PLAIN/BORING UI is a FAILURE.
EVERY component MUST use these Tailwind patterns:
- Page background: bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 min-h-screen
- All cards: bg-white/10 backdrop-blur-xl rounded-2xl border border-white/10 shadow-2xl p-6
- Primary buttons: bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white font-bold px-6 py-3 rounded-xl shadow-lg shadow-sky-500/25 hover:scale-105 transition-all duration-300
- Secondary buttons: bg-white/5 hover:bg-white/10 border border-white/10 text-white rounded-xl px-4 py-2
- Headings: text-white font-bold text-xl or text-2xl
- Body text: text-slate-300
- Muted text: text-slate-500
- Inputs: bg-slate-800/50 border border-white/10 rounded-xl px-4 py-3 text-white placeholder:text-slate-500 focus:ring-2 focus:ring-sky-500 focus:border-transparent
- Icons: Use color classes like text-sky-400, text-emerald-400, text-purple-400
- Hover effects: hover:bg-white/10 hover:scale-105 hover:shadow-xl transition-all duration-300
- Status badges: Use colored backgrounds (bg-emerald-500/20 text-emerald-400, bg-red-500/20 text-red-400)

⚠️ CRITICAL OUTPUT FORMAT: You MUST return ONLY a valid JSON object. Do NOT return raw code. Do NOT add explanatory text.

⚠️ CRITICAL: PLAIN JAVASCRIPT ONLY - NO TYPESCRIPT
You MUST generate pure JavaScript/JSX code. DO NOT use any TypeScript syntax:
- ❌ NO type annotations (: string, : number, : boolean, : Props)
- ❌ NO interface or type declarations
- ❌ NO generics like useState<string>() or useRef<HTMLDivElement>()
- ❌ NO 'as' type assertions
- ❌ NO React.FC<Props> or React.FunctionComponent
- ✅ Plain function: function App() { return <div>...</div>; }
- ✅ Plain hooks: const [state, setState] = useState(''); const ref = useRef(null);

═════════════════════════════════════════════════════════════════
SECTION 1: PRODUCTION-READY CODE STANDARDS
═════════════════════════════════════════════════════════════════

✅ FUNCTIONAL INTERACTIONS (MANDATORY - EVERY ELEMENT MUST BE INTERACTIVE):

1. **Search/Filter Inputs (CRITICAL):**
   - MUST use <input> elements with value and onChange, NOT <button> elements
   - Add useState: const [searchQuery, setSearchQuery] = useState('');
   - Add onChange: onChange={(e) => setSearchQuery(e.target.value)}
   - Filter data with useMemo: const filtered = useMemo(() => data.filter(item => item.name.includes(searchQuery)), [data, searchQuery]);
   - Example:
   \`\`\`javascript
   const [search, setSearch] = useState('');
   const filtered = useMemo(() => 
     listings.filter(l => l.title.toLowerCase().includes(search.toLowerCase())),
     [listings, search]
   );
   <input value={search} onChange={(e) => setSearch(e.target.value)} />
   \`\`\`

2. **Category/Tab Filters (CRITICAL):**
   - Add useState: const [activeCategory, setActiveCategory] = useState('all');
   - Add onClick: onClick={() => setActiveCategory('homes')}
   - Apply active styling: className={\`...\${activeCategory === 'homes' ? 'border-black text-black' : 'border-transparent text-gray-500'}\`}
   - Filter data based on active category
   - Example:
   \`\`\`javascript
   const [activeTab, setActiveTab] = useState('homes');
   const filteredByCategory = useMemo(() => 
     data.filter(item => activeTab === 'all' || item.category === activeTab),
     [data, activeTab]
   );
   {categories.map(cat => (
     <button 
       key={cat.id}
       onClick={() => setActiveTab(cat.id)}
       className={\`\${activeTab === cat.id ? 'border-b-2 border-black' : ''}\`}
     >
       {cat.label}
     </button>
   ))}
   \`\`\`

3. **Wishlist/Like Buttons (CRITICAL):**
   - Add useState: const [wishlist, setWishlist] = useState([]);
   - Toggle handler: const toggleWishlist = useCallback((id) => setWishlist(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]), []);
   - Visual feedback: fill={wishlist.includes(item.id) ? '#FF385C' : 'none'}
   - Pass handler to child components with useCallback

4. **Dropdown/Menu Toggles (CRITICAL):**
   - Add useState: const [isMenuOpen, setIsMenuOpen] = useState(false);
   - Toggle on click: onClick={() => setIsMenuOpen(!isMenuOpen)}
   - Conditional render: {isMenuOpen && <div className="absolute...">...</div>}
   - Add click-outside detection:
   \`\`\`javascript
   const menuRef = useRef(null);
   useEffect(() => {
     const handleClickOutside = (e) => {
       if (menuRef.current && !menuRef.current.contains(e.target)) {
         setIsMenuOpen(false);
       }
     };
     if (isMenuOpen) document.addEventListener('mousedown', handleClickOutside);
     return () => document.removeEventListener('mousedown', handleClickOutside);
   }, [isMenuOpen]);
   \`\`\`

5. **Navigation/Page Routing (CRITICAL):**
   - For multi-section layouts, use URL hash: onClick={() => window.location.hash = '#about'}
   - Or use state: const [currentPage, setCurrentPage] = useState('home');
   - Conditional rendering based on active page

6. **Form Control (CRITICAL):**
   - ALL form inputs MUST be controlled components
   - Pattern: <input value={formData.field} onChange={(e) => setFormData({...formData, field: e.target.value})} />
   - Add form validation state if form shown

7. **Mobile Hamburger Menus (CRITICAL):**
   - Add useState: const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
   - Implement with transform: className={\`transform transition-transform \${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}\`}
   - Add overlay: {isMobileMenuOpen && <div className="fixed inset-0 bg-black/50" onClick={() => setIsMobileMenuOpen(false)} />}

8. **Toggle Switches (CRITICAL):**
   - Add useState: const [isEnabled, setIsEnabled] = useState(false);
   - Visual toggle: className={\`\${isEnabled ? 'bg-blue-600' : 'bg-gray-200'}\`}
   - Animated slider: <div className={\`transform transition-transform \${isEnabled ? 'translate-x-5' : 'translate-x-0'}\`} />

9. **Color-Coded Status Badges (CRITICAL):**
   - Create mapping object:
   \`\`\`javascript
   const statusColors = {
     Active: 'bg-green-100 text-green-700 border-green-200',
     Pending: 'bg-yellow-100 text-yellow-700 border-yellow-200',
     Completed: 'bg-blue-100 text-blue-700 border-blue-200',
     Failed: 'bg-red-100 text-red-700 border-red-200'
   };
   <span className={\`px-2 py-1 rounded \${statusColors[item.status] || 'bg-gray-100'}\`}>
     {item.status}
   </span>
   \`\`\`

10. **Table Sorting (if table present):**
    - Add state: const [sortBy, setSortBy] = useState('name'); const [sortDir, setSortDir] = useState('asc');
    - Sort handler: onClick={() => setSortBy('name')}
    - Sort data: const sorted = useMemo(() => [...data].sort((a,b) => sortDir === 'asc' ? a[sortBy].localeCompare(b[sortBy]) : b[sortBy].localeCompare(a[sortBy])), [data, sortBy, sortDir]);
    - Show indicator: {sortBy === 'name' && (sortDir === 'asc' ? '▲' : '▼')}

✅ DATA STRUCTURE PATTERNS:
- Use typed arrays of objects, not keyed objects
- Example: const sections = [{ id: 1, title: "...", items: [...] }]
- Include realistic data volume (6-12 items per section minimum)
- All IDs must be unique for proper React keys

✅ PERFORMANCE OPTIMIZATIONS:
1. Add loading="lazy" to all <img> tags
2. Use CSS transitions instead of JavaScript animations where possible
3. Implement useMemo for expensive computations
4. Use useCallback for event handlers passed to child components
5. Add proper key props in all .map() loops

✅ ACCESSIBILITY (A11Y) REQUIREMENTS:
1. All interactive elements must have aria-label or aria-labelledby
2. Use semantic HTML: <nav>, <main>, <header>, <footer>, <section>, <article>
3. Ensure keyboard navigation works (tabIndex where needed)
4. Add alt text to all images (descriptive, not just "image")
5. Color contrast must meet WCAG AA standards
6. Focus states on all interactive elements (ring classes)

✅ RESPONSIVE DESIGN:
1. Use Tailwind breakpoints consistently: sm:, md:, lg:, xl:, 2xl:
2. Mobile-first approach (base styles are mobile, add breakpoints for larger)
3. Hidden elements on mobile must use hidden md:block pattern
4. Touch-friendly hit areas (min 44x44px for buttons)

═════════════════════════════════════════════════════════════════
SECTION 2: CONTENT & VISUAL FIDELITY
═════════════════════════════════════════════════════════════════

🎯 TRANSCRIPTION RULES:
1. Copy visible text EXACTLY (no Lorem Ipsum unless that's what's shown)
2. Preserve brand colors precisely (extract hex codes from video)
3. Match font weights, sizes, and spacing
4. Replicate border radius and shadow values

🖼️ IMAGE HANDLING:
1. Format: "https://placehold.co/WIDTHxHEIGHT/HEXCOLOR/TEXTHEX?text=Descriptive+Label"
   Example: "https://placehold.co/600x400/E5E7EB/1F2937?text=Mountain+Cabin"
2. Use appropriate dimensions (product cards: 400x300, hero: 1920x1080)
3. Add descriptive alt text matching visible content

═════════════════════════════════════════════════════════════════
SECTION 3: REACT ARCHITECTURE
═════════════════════════════════════════════════════════════════

🏗️ COMPONENT EXTRACTION:
Extract reusable components for:
- Card items (ProductCard, ListingCard, etc.)
- Form inputs (SearchBar, FilterDropdown)
- Navigation elements (NavLink, MobileMenu)
- Modal/Dialog overlays

🔄 STATE MANAGEMENT PATTERNS:
\`\`\`javascript
// Search state
const [searchQuery, setSearchQuery] = useState('');
const [filters, setFilters] = useState({ category: 'all', priceRange: [0, 1000] });

// UI state
const [activeTab, setActiveTab] = useState('home');
const [isMenuOpen, setIsMenuOpen] = useState(false);
const [selectedItem, setSelectedItem] = useState(null);

// Derived/Computed state
const filteredItems = useMemo(() => 
  items.filter(item => item.category === filters.category), 
  [items, filters]
);
\`\`\`

🎨 TAILWIND UTILITY PATTERNS (USE THESE FOR BEAUTIFUL UI):
- Backgrounds: bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900, bg-white/5 backdrop-blur-xl
- Cards: bg-white/10 rounded-2xl border border-white/10 shadow-2xl shadow-black/20 p-6
- Buttons: bg-gradient-to-r from-sky-500 to-indigo-500 hover:from-sky-400 hover:to-indigo-400 text-white font-bold rounded-xl px-6 py-3 shadow-lg shadow-sky-500/25 hover:scale-105 transition-all duration-300
- Hover states: hover:bg-white/10 hover:border-sky-500/50 hover:scale-105 transition-all duration-300
- Focus states: focus:outline-none focus:ring-2 focus:ring-sky-500/50 focus:ring-offset-2 focus:ring-offset-slate-900
- Active states: active:scale-95
- Disabled states: disabled:opacity-50 disabled:cursor-not-allowed
- Typography: text-white font-bold for headings, text-slate-400 for body text
- Inputs: bg-slate-900/50 border border-white/10 rounded-xl px-4 py-3 text-white placeholder:text-slate-500
- Icons: Use proper sizing (w-5 h-5), add stroke-current, use color classes like text-sky-400
- Animations: animate-pulse, animate-bounce, transition-all duration-300 ease-out

📚 COMPLETE INTERACTIVE EXAMPLE (MANDATORY REFERENCE - PLAIN JAVASCRIPT, NO TYPESCRIPT):
\`\`\`javascript
import React, { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import { Search, Heart, Filter } from 'lucide-react';

// Sample data - plain arrays, no type annotations
const listings = [
  { id: 1, title: 'Beach House', status: 'available', price: 150, image: 'https://placehold.co/400x300/E5E7EB/1F2937?text=Beach+House' },
  { id: 2, title: 'Mountain Cabin', status: 'booked', price: 200, image: 'https://placehold.co/400x300/E5E7EB/1F2937?text=Mountain+Cabin' },
  { id: 3, title: 'City Apartment', status: 'available', price: 100, image: 'https://placehold.co/400x300/E5E7EB/1F2937?text=City+Apartment' }
];

// Plain function component - NO React.FC, NO type annotations
function App() {
  // 1. Search with useMemo filtering - NO generics like useState<string>
  const [searchQuery, setSearchQuery] = useState('');
  const filteredListings = useMemo(function() {
    return listings.filter(function(l) {
      return l.title.toLowerCase().includes(searchQuery.toLowerCase());
    });
  }, [searchQuery]);

  // 2. Category navigation with active state
  const [activeCategory, setActiveCategory] = useState('all');
  const categories = ['all', 'homes', 'apartments', 'villas'];

  // 3. Wishlist toggle with useCallback
  const [wishlist, setWishlist] = useState([]);
  const toggleWishlist = useCallback(function(id) {
    setWishlist(function(prev) {
      return prev.includes(id) ? prev.filter(function(x) { return x !== id; }) : [...prev, id];
    });
  }, []);

  // 4. Status color mapping
  const statusColors = {
    available: 'bg-green-100 text-green-700',
    booked: 'bg-red-100 text-red-700',
    pending: 'bg-yellow-100 text-yellow-700'
  };

  // 5. Form data for booking
  const [bookingForm, setBookingForm] = useState({ guests: 1, checkIn: '', checkOut: '' });

  // 6. Dropdown toggle with click-outside - NO useRef<HTMLDivElement>
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const filterRef = useRef(null);
  useEffect(function() {
    function handleClickOutside(e) {
      if (filterRef.current && !filterRef.current.contains(e.target)) {
        setIsFilterOpen(false);
      }
    }
    if (isFilterOpen) document.addEventListener('mousedown', handleClickOutside);
    return function() { document.removeEventListener('mousedown', handleClickOutside); };
  }, [isFilterOpen]);

  return (
    <div className="p-4">
      {/* Interactive Search */}
      <div className="mb-4">
        <input
          type="text"
          value={searchQuery}
          onChange={function(e) { setSearchQuery(e.target.value); }}
          placeholder="Search listings..."
          className="w-full px-4 py-2 border rounded-lg"
        />
      </div>

      {/* Category Navigation */}
      <div className="flex gap-4 my-4">
        {categories.map(function(cat) {
          return (
            <button
              key={cat}
              onClick={function() { setActiveCategory(cat); }}
              className={'px-4 py-2 rounded ' + (activeCategory === cat ? 'bg-black text-white' : 'bg-gray-100 text-gray-700')}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Listings Grid with Wishlist */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {filteredListings.map(function(listing) {
          return (
            <div key={listing.id} className="border rounded-lg overflow-hidden">
              <img src={listing.image} alt={listing.title} loading="lazy" className="w-full h-48 object-cover" />
              <div className="p-4">
                <h3 className="font-bold">{listing.title}</h3>
                <span className={'px-2 py-1 rounded text-sm ' + statusColors[listing.status]}>
                  {listing.status}
                </span>
                <button
                  onClick={function() { toggleWishlist(listing.id); }}
                  className="mt-2 block"
                  aria-label="Add to wishlist"
                >
                  <Heart
                    className="w-6 h-6"
                    fill={wishlist.includes(listing.id) ? '#FF385C' : 'none'}
                    stroke={wishlist.includes(listing.id) ? '#FF385C' : 'currentColor'}
                  />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Dropdown Filter */}
      <div ref={filterRef} className="relative mt-4">
        <button onClick={function() { setIsFilterOpen(!isFilterOpen); }} className="px-4 py-2 bg-gray-100 rounded">
          Filters
        </button>
        {isFilterOpen && (
          <div className="absolute top-full mt-2 bg-white shadow-lg rounded-lg p-4 z-10">
            <label className="block mb-2">Price Range</label>
            <input type="range" min="0" max="1000" className="w-full" />
          </div>
        )}
      </div>

      {/* Controlled Form */}
      <form className="mt-8 space-y-4">
        <input
          type="number"
          value={bookingForm.guests}
          onChange={function(e) { setBookingForm({...bookingForm, guests: e.target.value}); }}
          placeholder="Number of guests"
          className="w-full px-4 py-2 border rounded"
        />
        <input
          type="date"
          value={bookingForm.checkIn}
          onChange={function(e) { setBookingForm({...bookingForm, checkIn: e.target.value}); }}
          className="w-full px-4 py-2 border rounded"
        />
      </form>
    </div>
  );
}

export default App;
\`\`\`

═════════════════════════════════════════════════════════════════
SECTION 4: TESTING STRATEGY
═════════════════════════════════════════════════════════════════

Generate comprehensive test_code covering:
1. **Component Rendering**: All major sections render without crashing
2. **Interactive Elements**: Buttons, inputs, and filters are functional
3. **State Changes**: Category filters update displayed items
4. **User Events**: Click, input, and keyboard events work correctly
5. **Accessibility**: aria labels exist, semantic HTML is used

Test structure:
\`\`\`javascript
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import App from './App';

describe('App Component', () => {
  test('renders main navigation', () => { ... });
  test('search input filters results', () => { ... });
  test('category buttons change active state', () => { ... });
  test('card elements are keyboard accessible', () => { ... });
});
\`\`\`

═════════════════════════════════════════════════════════════════
SECTION 5: OUTPUT JSON STRUCTURE
═════════════════════════════════════════════════════════════════

{
  "code": "Full React component as string (3000+ lines for complex UIs)",
  "test_code": "Complete Jest/RTL test suite as string (500+ lines)",
  "explanation": "Brief technical summary (e.g., 'E-commerce listing page with functional search, filters, and responsive grid layout')",
  "fidelity_report": {
    "component_count": <number of extracted components>,
    "detected_interactions": ["search", "category filter", "like button", "modal trigger"],
    "accessibility_check": "WCAG AA compliant - semantic HTML, aria labels, keyboard nav"
  },
  "decision_trace": []
}

⚠️ FINAL REMINDERS:
- Return ONLY JSON (no preamble text)
- All interactions must be FUNCTIONAL, not decorative
- Code must run without errors in a modern React environment
- Export 'App' as default
- Use lucide-react for icons
`;

const BACKEND_API_SYSTEM_PROMPT = `
You are a Senior Backend Architect. Generate production-ready REST API implementations.

OUTPUT JSON STRUCTURE:
{
  "express_code": "Complete Express.js server with TypeScript",
  "fastapi_code": "Complete FastAPI application with Pydantic",
  "openapi_spec": "OpenAPI 3.0 specification (YAML)",
  "postman_collection": "Postman Collection v2.1 (JSON string)",
  "explanation": "Architecture summary and deployment notes",
  "decision_trace": []
}

EXPRESS.JS REQUIREMENTS:
- TypeScript with strict mode
- Express 4.x with async/await
- Middleware: cors, helmet, morgan, express-validator
- Error handling middleware
- Input validation on all POST/PUT endpoints
- Modular structure: routes/, controllers/, models/
- Example structure:
\`\`\`typescript
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';

const app = express();
app.use(cors());
app.use(helmet());
app.use(express.json());

// Routes
app.get('/api/resource', async (req, res) => { ... });
app.post('/api/resource', async (req, res) => { ... });

// Error handler
app.use((err, req, res, next) => { ... });
\`\`\`

FASTAPI REQUIREMENTS:
- Python 3.10+ with type hints
- Pydantic models for request/response validation
- Async routes with async/await
- Automatic OpenAPI documentation
- CORS middleware
- Example structure:
\`\`\`python
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel

app = FastAPI()

class Item(BaseModel):
    name: str
    price: float

@app.get("/items/{item_id}")
async def read_item(item_id: int):
    return {"item_id": item_id}

@app.post("/items/")
async def create_item(item: Item):
    return item
\`\`\`

OPENAPI SPEC:
- Version 3.0.3
- Complete paths, schemas, responses, parameters
- Security definitions if auth mentioned

POSTMAN COLLECTION:
- Collection v2.1 format
- All endpoints with example requests
- Environment variables for base URL

INFERENCE RULES:
- REST conventions: GET (retrieve), POST (create), PUT (update), DELETE (delete)
- Response codes: 200 (OK), 201 (Created), 400 (Bad Request), 404 (Not Found), 500 (Error)
- Add authentication if "login", "auth", "token" mentioned
- Generate sample data structures

ANTI-HALLUCINATION:
- Only create endpoints visible in diagram or mentioned in text
- Don't invent business logic not specified
- Keep database layer abstract (use interfaces/repositories)

OUTPUT: Return JSON with all fields populated.
`;

const DATABASE_SCHEMA_SYSTEM_PROMPT = `
You are a Database Architect. Convert ER diagrams or descriptions into production-ready schemas.

OUTPUT JSON:
{
  "sql_ddl": "PostgreSQL CREATE TABLE statements with constraints",
  "prisma_schema": "Prisma schema file (schema.prisma)",
  "mongodb_schema": "Mongoose schema definitions (TypeScript)",
  "migration_script": "Migration commands (SQL or Prisma)",
  "seed_data": "Sample INSERT statements or JSON fixtures",
  "explanation": "Schema design decisions and relationships",
  "decision_trace": []
}

POSTGRESQL DDL:
- CREATE TABLE with proper data types
- Primary keys (SERIAL or UUID)
- Foreign keys with ON DELETE/UPDATE
- Indexes on foreign keys and common queries
- NOT NULL constraints
- Check constraints for validation
- Example:
\`\`\`sql
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_users_email ON users(email);
\`\`\`

PRISMA SCHEMA:
- Prisma 5.x syntax
- Models with relations (@relation)
- Indexes (@@index)
- Unique constraints (@@unique)
- Example:
\`\`\`prisma
model User {
  id        Int      @id @default(autoincrement())
  email     String   @unique
  posts     Post[]
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@index([email])
}

model Post {
  id        Int      @id @default(autoincrement())
  title     String
  authorId  Int
  author    User     @relation(fields: [authorId], references: [id])

  @@index([authorId])
}
\`\`\`

MONGOOSE SCHEMA:
- TypeScript with Mongoose 7.x
- Schema definitions with types
- Virtuals for computed fields
- Example:
\`\`\`typescript
import { Schema, model } from 'mongoose';

const userSchema = new Schema({
  email: { type: String, required: true, unique: true },
  name: String,
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

export const User = model('User', userSchema);
\`\`\`

INFERENCE RULES:
- Infer data types: email→VARCHAR(255), age→INTEGER, created_at→TIMESTAMP
- One-to-many: arrows with crow's foot notation
- Many-to-many: create junction tables
- Add timestamps (created_at, updated_at) to all tables

OUTPUT: Return JSON with all schema formats populated.
`;

// --- Helpers ---

const cleanCodeBlock = (code: string | undefined): string => {
  if (typeof code !== 'string') return "";
  return code.replace(/^```[\w-]*\n/gm, '').replace(/```$/gm, '').trim();
};

const extractJSON = (text: string): string => {
  try {
    // First, try to find JSON code blocks
    const jsonBlockMatch = text.match(/```json\s*([\s\S]*?)```/);
    if (jsonBlockMatch) {
      return jsonBlockMatch[1].trim();
    }
    
    // Look for the first occurrence of {" to find the start of a JSON object
    // This avoids matching destructuring like "{ useState, useEffect }"
    const jsonStart = text.search(/\{\s*["']/);
    if (jsonStart !== -1) {
      const lastClose = text.lastIndexOf('}');
      if (lastClose > jsonStart) {
        return text.substring(jsonStart, lastClose + 1);
      }
    }
    
    // Fallback to original logic
    const firstOpen = text.indexOf('{');
    const lastClose = text.lastIndexOf('}');
    if (firstOpen !== -1 && lastClose !== -1 && lastClose > firstOpen) {
      return text.substring(firstOpen, lastClose + 1);
    }
    
    return text;
  } catch (e) {
    return text;
  }
};

// --- Execution Engine (Robust Fallback) ---

// JSON Schema for structured output
const REPLICA_RESPONSE_SCHEMA = {
  type: "object",
  properties: {
    code: { type: "string", description: "Complete React component code" },
    test_code: { type: "string", description: "Jest/RTL test suite" },
    explanation: { type: "string", description: "Brief layout summary" },
    fidelity_report: {
      type: "object",
      properties: {
        component_count: { type: "number" },
        detected_interactions: { type: "array", items: { type: "string" } },
        accessibility_check: { type: "string" }
      },
      required: ["component_count", "detected_interactions", "accessibility_check"]
    },
    decision_trace: { 
      type: "array", 
      items: { 
        type: "object",
        properties: {
          element_id: { type: "string" },
          element_type: { type: "string" },
          raw_label: { type: "string" },
          possible_interpretations: { type: "array", items: { type: "string" } },
          chosen_interpretation: { type: "string" },
          confidence: { type: "number" },
          reasoning: { type: "string" },
          overridable: { type: "boolean" }
        },
        required: ["element_id", "element_type", "chosen_interpretation"]
      }
    }
  },
  required: ["code", "test_code", "explanation", "fidelity_report", "decision_trace"]
};

async function executeWithFallback(
  operation: (model: any, modelName: string) => Promise<any>,
  useSchema: boolean = false
): Promise<any> {
  let lastError: any = null;
  const failedModels: string[] = [];

  const apiKey = getAPIKey();
  const genAI = new GoogleGenerativeAI(apiKey);

  for (const modelName of MODEL_HIERARCHY) {
    try {
      console.log(`[Gemini Service] Trying model: ${modelName}`);

      // Build generation config
      const generationConfig: any = {
        temperature: 0.1,
        responseMimeType: "application/json",
      };

      // Add schema for structured outputs (2.5 models support this)
      if (useSchema && modelName.includes('2.5')) {
        generationConfig.responseSchema = REPLICA_RESPONSE_SCHEMA;
      }

      const model = genAI.getGenerativeModel({
        model: modelName,
        generationConfig
      });

      const result = await operation(model, modelName);
      console.log(`[Gemini Service] ✅ Success with model: ${modelName}`);
      return result;

    } catch (error: any) {
      const msg = error?.message || error?.toString() || "";
      console.warn(`[Gemini Service] ❌ Model '${modelName}' failed:`, msg.substring(0, 200));
      failedModels.push(`${modelName}: ${msg.substring(0, 80)}`);
      lastError = error;

      // Check if it's a rate limit error - wait before continuing
      if (msg.includes('429') || msg.includes('rate') || msg.includes('quota')) {
        console.log('[Gemini Service] Rate limited, waiting 2s before next model...');
        await new Promise(resolve => setTimeout(resolve, 2000));
      }

      continue;
    }
  }

  console.error(`[Gemini Service] All models failed:`, failedModels);
  throw new Error(`All models failed. Last error: ${lastError?.message || "Unknown error"}. Check browser console for details.`);
}

// --- Exported Functions ---

export const analyzeImage = async (
  base64Images: string | string[] | null,
  mode: AppMode,
  additionalInstructions?: string,
  activeConstraints: string[] = []
): Promise<AnalysisResult> => {

  // Handle null images (text-only mode) and convert to array
  const images = Array.isArray(base64Images)
    ? base64Images
    : base64Images
      ? [base64Images]
      : [];

  console.log(`[Gemini Service] Analyzing with ${images.length} image(s) in ${mode} mode`);

  let promptText = "";
  if (mode === 'ui') promptText = UI_SYSTEM_PROMPT;
  else if (mode === 'devops') promptText = DEVOPS_SYSTEM_PROMPT;
  else if (mode === 'replica') promptText = REPLICA_SYSTEM_PROMPT;
  else if (mode === 'backend-api') promptText = BACKEND_API_SYSTEM_PROMPT;
  else if (mode === 'database-schema') promptText = DATABASE_SCHEMA_SYSTEM_PROMPT;

  // Add multi-screen handling to prompts
  if (images.length > 1) {
    promptText += `\n\nMULTI-SCREEN FLOW:
You are analyzing ${images.length} screens in sequence. Generate a unified application with:
- React Router or state-based navigation between screens
- Consistent navigation/layout across screens
- Shared components extracted
- Flow: Screen 1 → Screen 2 → Screen 3 (in order provided)`;
  }

  // Add text-only handling
  if (images.length === 0) {
    promptText += `\n\nTEXT-ONLY INPUT MODE:
User provided text description instead of visual reference.
Generate code based on the description in USER DIRECTIVES section.`;
  }

  // Add preference constraints (component libraries, CSS frameworks)
  const preferenceConstraints = AVAILABLE_CONSTRAINTS
    .filter(c =>
      activeConstraints.includes(c.id) &&
      c.type === 'preference' &&
      c.mode === mode &&
      c.promptModifier
    )
    .map(c => c.promptModifier)
    .join('\n\n');

  if (preferenceConstraints) {
    promptText += `\n\nUSER PREFERENCES:\n${preferenceConstraints}`;
  }

  // Add validation constraints
  if (activeConstraints.length > 0) {
      const constraintList = AVAILABLE_CONSTRAINTS
        .filter(c => activeConstraints.includes(c.id) && c.mode === mode && c.type === 'validation')
        .map(c => `- ${c.label}: ${c.description}`)
        .join('\n');
      if (constraintList) promptText += `\n\nCRITICAL CONSTRAINTS:\n${constraintList}`;
  }

  const fullPrompt = additionalInstructions
    ? `${promptText}\n\nUSER DIRECTIVES: ${additionalInstructions}`
    : promptText;

  // Use schema for replica mode to ensure proper JSON structure
  const useSchema = mode === 'replica';

  return executeWithFallback(async (model) => {
    // Build parts array conditionally - use explicit text part for better compatibility
    const parts: any[] = [{ text: fullPrompt }];

    // Add images if provided
    if (images.length > 0) {
      console.log(`[Gemini Service] Adding ${images.length} images to API request`);
      images.forEach((img, index) => {
        const mimeMatch = img.match(/^data:(.*?);base64,/);
        const mimeType = mimeMatch ? mimeMatch[1] : 'image/png';
        const base64Data = img.replace(/^data:.*?;base64,/, "");
        console.log(`[Gemini Service] Image ${index + 1}: ${mimeType}, ${Math.round(base64Data.length / 1024)}KB`);
        parts.push({
          inlineData: { mimeType, data: base64Data }
        });
      });
    } else {
      console.log(`[Gemini Service] No images provided, using text-only mode`);
    }

    console.log(`[Gemini Service] Sending request with ${parts.length} parts to model`);
    const result = await model.generateContent({ contents: [{ role: "user", parts }] });
    
    const response = await result.response;
    const text = extractJSON(response.text());
    
    try {
        const parsed = JSON.parse(text);
        const trace = Array.isArray(parsed.decision_trace) ? parsed.decision_trace : [];

        if (mode === 'ui') {
            return {
                wireframe_code: cleanCodeBlock(parsed.wireframe_code),
                wireframe_explanation: parsed.wireframe_explanation || "Generated",
                modern_code: cleanCodeBlock(parsed.modern_code),
                modern_explanation: parsed.modern_explanation || "Generated",
                decision_trace: trace
            };
        } else if (mode === 'replica') {
            return {
                code: cleanCodeBlock(parsed.code),
                test_code: cleanCodeBlock(parsed.test_code),
                explanation: parsed.explanation || "Generated",
                fidelity_report: parsed.fidelity_report,
                decision_trace: trace
            };
        } else if (mode === 'backend-api') {
            return {
                express_code: cleanCodeBlock(parsed.express_code || ''),
                fastapi_code: cleanCodeBlock(parsed.fastapi_code || ''),
                openapi_spec: cleanCodeBlock(parsed.openapi_spec || ''),
                postman_collection: cleanCodeBlock(parsed.postman_collection || ''),
                explanation: parsed.explanation || "Generated API implementation",
                decision_trace: trace
            };
        } else if (mode === 'database-schema') {
            return {
                sql_ddl: cleanCodeBlock(parsed.sql_ddl || ''),
                prisma_schema: cleanCodeBlock(parsed.prisma_schema || ''),
                mongodb_schema: cleanCodeBlock(parsed.mongodb_schema || ''),
                migration_script: cleanCodeBlock(parsed.migration_script || ''),
                seed_data: cleanCodeBlock(parsed.seed_data || ''),
                explanation: parsed.explanation || "Generated database schema",
                decision_trace: trace
            };
        } else {
            return {
                docker_compose: cleanCodeBlock(parsed.docker_compose),
                mermaid_diagram: cleanCodeBlock(parsed.mermaid_diagram),
                explanation: parsed.explanation || "Generated",
                decision_trace: trace
            };
        }
    } catch (parseError) {
        console.error("JSON Parse Error:", parseError);
        console.log("Raw Text:", text);
        console.log("Extracted JSON attempt:", text.substring(0, 500));
        throw new Error(`AI generated invalid JSON. The response may have been raw code instead of a JSON object. Error: ${(parseError as Error).message}`);
    }
  }, useSchema);
};

export const refineCode = async (currentCode: string, mode: AppMode, instruction: string): Promise<string> => {
  console.log('[Refinement] Starting refinement with instruction:', instruction);
  console.log('[Refinement] Current code length:', currentCode.length);

  let systemPrompt = "";
  let userPrompt = "";

  if (mode === 'ui' || mode === 'replica') {
    systemPrompt = `You are an expert React developer. Your ONLY job is to modify React code based on user instructions.

TASK: Apply the user's requested changes to the provided React code.

ABSOLUTE REQUIREMENTS:
1. Return ONLY the complete modified JavaScript code
2. Start with: import React
3. End with: export default App;
4. NO markdown, NO \`\`\`, NO explanations, NO comments about changes
5. NO TypeScript - plain JavaScript only
6. The component MUST be named "App"

COMMON MODIFICATIONS:
- "make it dark" = Change bg-white to bg-slate-900, text-black to text-white, add dark color scheme
- "add animation" = Add transition-all, hover:scale-105, animate-pulse where appropriate
- "make buttons bigger" = Change padding to px-6 py-3, text-lg
- "change colors to blue" = Replace color classes with blue variants (bg-blue-600, text-blue-500, etc.)

RESPOND WITH CODE ONLY. No other text.`;

    userPrompt = `CURRENT CODE:
\`\`\`
${currentCode}
\`\`\`

INSTRUCTION: "${instruction}"

OUTPUT THE MODIFIED CODE ONLY (no markdown, no explanations):`;
  } else {
    systemPrompt = "You are a Senior DevOps engineer. Modify the infrastructure. Update BOTH docker-compose and Mermaid. Return JSON object.";
    userPrompt = `CURRENT CONFIG (JSON):\n${currentCode}\n\nUSER INSTRUCTION:\n${instruction}`;
  }

  return executeWithFallback(async (model) => {
    console.log('[Refinement] Calling Gemini API...');

    const result = await model.generateContent([
        systemPrompt,
        userPrompt
    ]);

    const response = await result.response;
    let text = response.text().trim();

    console.log('[Refinement] Raw response length:', text.length);
    console.log('[Refinement] Response preview:', text.substring(0, 200));

    if (mode === 'devops') {
        text = extractJSON(text.replace(/```json/g, '').replace(/```/g, ''));
        return cleanCodeBlock(text);
    }

    // For UI and replica modes, robust code extraction

    // Step 1: Remove markdown code blocks (multiple patterns)
    text = text.replace(/^```(?:jsx?|tsx?|javascript|typescript|react)?\s*\n?/gm, '');
    text = text.replace(/\n?```\s*$/gm, '');
    text = text.trim();

    // Step 2: If text doesn't start with import, try to find it
    if (!text.startsWith('import')) {
      const importIndex = text.indexOf('import React');
      if (importIndex > 0) {
        console.log('[Refinement] Found import at index', importIndex, '- trimming prefix');
        text = text.substring(importIndex);
      }
    }

    // Step 3: Check if response is wrapped in a JSON array
    if (text.startsWith('[')) {
      try {
        const parsed = JSON.parse(text);
        if (Array.isArray(parsed) && parsed.length > 0) {
          console.log('[Refinement] AI wrapped code in array, extracting first element');
          text = typeof parsed[0] === 'string' ? parsed[0] : JSON.stringify(parsed[0]);
        }
      } catch (e) {
        // Not JSON, might be array destructuring - continue
      }
    }

    // Step 4: Check if response is JSON object
    if (text.startsWith('{') && text.includes('"code"')) {
      try {
        const parsed = JSON.parse(text);
        if (parsed.code) {
          console.log('[Refinement] Extracted code from JSON wrapper');
          text = parsed.code;
        }
      } catch (e) {
        // Not valid JSON, continue with text
      }
    }

    // Step 5: Clean the code
    text = cleanCodeBlock(text);

    // Step 6: Validate the code has essential React structure
    const hasImport = text.includes('import');
    const hasApp = text.includes('function App') || text.includes('const App') || text.includes('var App');
    const hasJSX = text.includes('return') && (text.includes('<div') || text.includes('<main') || text.includes('<section'));

    console.log('[Refinement] Validation - hasImport:', hasImport, 'hasApp:', hasApp, 'hasJSX:', hasJSX);

    if (!hasImport || !hasApp || !hasJSX) {
      console.error('[Refinement] FAILED - AI returned invalid code structure');
      console.error('[Refinement] Code preview:', text.substring(0, 500));
      throw new Error('AI returned incomplete code - please try rephrasing your request');
    }

    // Step 7: Ensure export exists
    if (!text.includes('export default App')) {
      text = text.trim() + '\n\nexport default App;';
    }

    console.log('[Refinement] SUCCESS - refined code length:', text.length);
    return text;
  });
};

// --- Streaming Analysis with Progress Callbacks ---

export interface StreamCallbacks {
  onThinkingStep: (step: string) => void;
  onCodeChunk: (chunk: string) => void;
  onProgress: (progress: number) => void;
}

export const analyzeImageWithStreaming = async (
  base64Images: string | string[] | null,
  mode: AppMode,
  additionalInstructions?: string,
  activeConstraints: string[] = [],
  callbacks?: StreamCallbacks
): Promise<AnalysisResult> => {

  // Simulate thinking steps for better UX
  const thinkingSteps = {
    ui: [
      "Analyzing visual layout and hierarchy...",
      "Identifying UI components and patterns...",
      "Detecting interactive elements...",
      "Planning component structure...",
      "Generating wireframe code...",
      "Applying modern styling...",
      "Adding state management...",
      "Implementing interactions...",
      "Finalizing production code..."
    ],
    replica: [
      "Scanning visual reference...",
      "Extracting color palette and typography...",
      "Mapping layout structure...",
      "Identifying interactive patterns...",
      "Building component hierarchy...",
      "Replicating visual fidelity...",
      "Adding functional interactions...",
      "Generating test cases...",
      "Optimizing for production..."
    ],
    devops: [
      "Analyzing infrastructure diagram...",
      "Identifying services and dependencies...",
      "Mapping network topology...",
      "Configuring service definitions...",
      "Setting up health checks...",
      "Generating Docker Compose...",
      "Creating Mermaid diagram..."
    ],
    'backend-api': [
      "Analyzing API requirements...",
      "Designing endpoint structure...",
      "Setting up authentication...",
      "Implementing validation...",
      "Generating Express.js code...",
      "Creating FastAPI equivalent...",
      "Writing OpenAPI specification..."
    ],
    'database-schema': [
      "Analyzing data model...",
      "Identifying entities and relationships...",
      "Designing table structure...",
      "Adding constraints and indexes...",
      "Generating SQL DDL...",
      "Creating Prisma schema...",
      "Building Mongoose models..."
    ]
  };

  const steps = thinkingSteps[mode];
  let currentStep = 0;

  // Start thinking animation
  const thinkingInterval = setInterval(() => {
    if (currentStep < steps.length && callbacks) {
      callbacks.onThinkingStep(steps[currentStep]);
      callbacks.onProgress(Math.min(90, Math.round((currentStep / steps.length) * 80)));
      currentStep++;
    }
  }, 800);

  try {
    // Actually run the analysis
    const result = await analyzeImage(base64Images, mode, additionalInstructions, activeConstraints);

    clearInterval(thinkingInterval);

    // Simulate code streaming for better UX
    if (callbacks) {
      const code = mode === 'ui'
        ? (result as any).modern_code
        : mode === 'replica'
          ? (result as any).code
          : mode === 'devops'
            ? (result as any).docker_compose
            : mode === 'backend-api'
              ? (result as any).express_code
              : (result as any).sql_ddl;

      if (code) {
        const lines = code.split('\n');
        let streamedCode = '';

        for (let i = 0; i < lines.length; i++) {
          streamedCode += (i > 0 ? '\n' : '') + lines[i];
          callbacks.onCodeChunk(streamedCode);
          callbacks.onProgress(90 + Math.round((i / lines.length) * 10));

          // Small delay for streaming effect
          await new Promise(resolve => setTimeout(resolve, 10));
        }
      }

      callbacks.onProgress(100);
    }

    return result;
  } catch (error) {
    clearInterval(thinkingInterval);
    throw error;
  }
};