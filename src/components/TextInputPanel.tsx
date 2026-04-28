import React from 'react';
import { AppMode } from '../types';
import { FileText } from 'lucide-react';

interface TextInputPanelProps {
  value: string;
  onChange: (value: string) => void;
  mode: AppMode;
  disabled?: boolean;
}

export const TextInputPanel: React.FC<TextInputPanelProps> = ({
  value,
  onChange,
  mode,
  disabled
}) => {
  const placeholders: Record<AppMode, string> = {
    ui: "Describe your website design (e.g., 'A modern dashboard with a sidebar navigation, top header with user profile, and a main content area with data cards showing metrics...')",
    devops: "Describe your infrastructure (e.g., 'A microservices architecture with an Nginx load balancer, 3 Node.js API servers, a PostgreSQL database, and a Redis cache...')",
    replica: "Describe the web to replicate (e.g., 'A product listing page with grid layout, filter sidebar, search bar at top, and product cards with images...')",
    'backend-api': "Describe your API (e.g., 'A REST API for a blog with endpoints for posts, comments, users. Support CRUD operations, authentication via JWT...')",
    'database-schema': "Describe your data model (e.g., 'An e-commerce database with users, products, orders, and order items. Users can have multiple orders...')"
  };

  return (
    <div className="space-y-2 glass p-4 rounded-2xl border border-white/10">
      <div className="flex items-center justify-between">
        <label className="text-xs font-bold text-white flex items-center gap-2">
          <FileText size={14} className="text-primary-400" />
          Text Description
        </label>
        <span className="text-[10px] text-slate-500 font-mono">
          {value.length} chars
        </span>
      </div>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholders[mode]}
        disabled={disabled}
        rows={4}
        className="w-full bg-slate-950/50 border border-white/10 rounded-xl p-3 text-sm text-slate-200 outline-none resize-none focus:ring-2 focus:ring-primary-500/30 transition-all placeholder:text-slate-700 leading-relaxed"
      />
      {value.length > 0 && value.length < 50 && (
        <p className="text-xs text-amber-500 flex items-center gap-2">
          <span className="w-1.5 h-1.5 bg-amber-500 rounded-full animate-pulse"></span>
          Tip: Provide more details (at least 50 characters) for better results
        </p>
      )}
    </div>
  );
};
