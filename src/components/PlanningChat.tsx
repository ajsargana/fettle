import React, { useState, useRef, useEffect } from 'react';
import { X, Send, Loader2, Lightbulb, Sparkles, CheckCircle2 } from 'lucide-react';
import { AppMode, PlanMessage } from '../types';

interface PlanningChatProps {
  isOpen: boolean;
  onClose: () => void;
  mode: AppMode;
  onApplyPlan: (plan: string) => void;
}

export const PlanningChat: React.FC<PlanningChatProps> = ({
  isOpen,
  onClose,
  mode,
  onApplyPlan
}) => {
  const [messages, setMessages] = useState<PlanMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [generatedPlan, setGeneratedPlan] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const modeLabels: Record<AppMode, string> = {
    ui: 'UI Interface',
    devops: 'Infrastructure',
    replica: 'Web Replica',
    'backend-api': 'Backend API',
    'database-schema': 'Database Schema'
  };

  const placeholders: Record<AppMode, string> = {
    ui: "Describe what you want to build... e.g., 'A dashboard with sidebar, charts, and user management'",
    devops: "Describe your infrastructure... e.g., 'Microservices with load balancer, database, and cache'",
    replica: "Describe the UI to clone... e.g., 'Airbnb homepage with search, categories, and listings'",
    'backend-api': "Describe your API... e.g., 'E-commerce API with products, orders, and auth'",
    'database-schema': "Describe your data model... e.g., 'Social media app with users, posts, and comments'"
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && messages.length === 0) {
      setMessages([{
        role: 'ai',
        content: `Hi! I'm here to help you plan your ${modeLabels[mode]}. Tell me what you want to build, and I'll help you think through the requirements, structure, and features before we generate any code.\n\nWhat would you like to create?`
      }]);
    }
  }, [isOpen, mode]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMessage }]);
    setIsLoading(true);

    try {
      // Simulate AI response - in production, this would call Gemini API
      await new Promise(resolve => setTimeout(resolve, 1500));

      const planningPrompts: Record<AppMode, string[]> = {
        ui: [
          "What's the main purpose of this interface?",
          "Who are the target users?",
          "What are the key sections/pages needed?",
          "Any specific interactions (search, filters, forms)?",
          "Color scheme or design style preference?"
        ],
        devops: [
          "What services do you need?",
          "Any specific databases or caches?",
          "Do you need load balancing?",
          "What about monitoring/logging?",
          "Any specific networking requirements?"
        ],
        replica: [
          "What website/app are you replicating?",
          "Which specific page or section?",
          "What interactions should be functional?",
          "Any modifications from the original?",
          "Mobile responsive needed?"
        ],
        'backend-api': [
          "What resources/entities does your API manage?",
          "Do you need authentication?",
          "What operations (CRUD) are needed?",
          "Any third-party integrations?",
          "Rate limiting or caching needs?"
        ],
        'database-schema': [
          "What are the main entities?",
          "What are the relationships between them?",
          "Any specific field requirements?",
          "Do you need audit fields (timestamps)?",
          "Any unique constraints or indexes?"
        ]
      };

      // Generate a contextual response based on conversation
      let aiResponse = '';

      if (messages.length <= 2) {
        // First response - ask clarifying questions
        const questions = planningPrompts[mode].slice(0, 3).map(q => `- ${q}`).join('\n');
        aiResponse = `Great idea! Let me help you plan this out.\n\nBefore we start, a few questions:\n${questions}\n\nFeel free to answer any or all of these, or just tell me more about what you have in mind.`;
      } else if (messages.length <= 4) {
        // Second response - start forming a plan
        aiResponse = `I'm getting a clearer picture now. Based on what you've told me, here's what I'm thinking:\n\n**Components/Structure:**\n- Main layout with header and content area\n- Key interactive elements based on your needs\n- Responsive design for all screens\n\n**Features:**\n- Core functionality as described\n- Proper state management\n- Clean, maintainable code\n\nWould you like to add anything else, or should I generate a detailed plan?`;
      } else {
        // Generate final plan
        const plan = generatePlan(mode, messages);
        setGeneratedPlan(plan);
        aiResponse = `Here's your detailed plan:\n\n${plan}\n\nClick "Apply Plan" to use this as instructions for code generation, or continue chatting to refine it.`;
      }

      setMessages(prev => [...prev, { role: 'ai', content: aiResponse }]);
    } catch (error) {
      setMessages(prev => [...prev, {
        role: 'ai',
        content: 'Sorry, I encountered an error. Please try again.'
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const generatePlan = (mode: AppMode, messages: PlanMessage[]): string => {
    // Extract user messages to form the plan
    const userInputs = messages.filter(m => m.role === 'user').map(m => m.content).join('\n');

    const planTemplates: Record<AppMode, string> = {
      ui: `**UI Plan Summary**

Based on our discussion, here's the implementation plan:

**Layout Structure:**
- Responsive layout with mobile-first approach
- Header with navigation and user actions
- Main content area with specified sections
- Footer with links and info

**Key Features:**
- Interactive elements with proper state management
- Search/filter functionality where needed
- Form handling with validation
- Loading states and error handling

**Design:**
- Modern, clean aesthetic
- Consistent spacing and typography
- Accessible color contrast
- Smooth transitions and hover states

**Technical Requirements:**
- React with hooks (useState, useMemo, useCallback)
- Tailwind CSS for styling
- Lucide icons
- Fully functional interactions`,

      devops: `**Infrastructure Plan Summary**

**Services:**
- Application services as discussed
- Database layer
- Caching if needed
- Load balancer configuration

**Networking:**
- Internal network for service communication
- External access points defined
- Security groups and ports

**Configuration:**
- Environment variables
- Health checks
- Volume mounts for persistence
- Logging configuration`,

      replica: `**Replica Plan Summary**

**Target:** Based on your description

**Sections to Replicate:**
- Header/Navigation
- Main content area
- Interactive elements
- Footer

**Interactions:**
- Search functionality
- Category/Tab filters
- Like/Save buttons
- Form inputs
- Dropdown menus

**Fidelity:**
- Pixel-perfect layout matching
- Responsive breakpoints
- Color and typography matching
- All visible interactions functional`,

      'backend-api': `**API Plan Summary**

**Endpoints:**
- CRUD operations for main resources
- Authentication endpoints if needed
- Utility endpoints

**Features:**
- Input validation on all endpoints
- Proper error handling and status codes
- Authentication/Authorization
- Rate limiting considerations

**Documentation:**
- OpenAPI/Swagger spec
- Example requests/responses`,

      'database-schema': `**Database Plan Summary**

**Tables/Collections:**
- Main entities identified
- Junction tables for many-to-many
- Audit fields on all tables

**Relationships:**
- Foreign keys defined
- Indexes on key fields
- Cascade rules

**Constraints:**
- Primary keys
- Unique constraints
- Not null requirements
- Check constraints where needed`
    };

    return planTemplates[mode] + `\n\n**Your Requirements:**\n${userInputs}`;
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleApplyPlan = () => {
    if (generatedPlan) {
      onApplyPlan(generatedPlan);
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="w-full max-w-2xl h-[600px] bg-slate-900 rounded-2xl border border-white/10 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10 bg-slate-950/50">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-amber-500/10">
              <Lightbulb size={18} className="text-amber-400" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">Plan Your {modeLabels[mode]}</h3>
              <p className="text-[10px] text-slate-500">Discuss before building</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-white/5 rounded-lg transition-colors"
          >
            <X size={18} className="text-slate-400" />
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((msg, idx) => (
            <div
              key={idx}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] px-4 py-3 rounded-2xl text-sm whitespace-pre-wrap ${
                  msg.role === 'user'
                    ? 'bg-sky-600 text-white rounded-br-sm'
                    : 'bg-slate-800 text-slate-200 rounded-bl-sm border border-white/5'
                }`}
              >
                {msg.content}
              </div>
            </div>
          ))}
          {isLoading && (
            <div className="flex justify-start">
              <div className="bg-slate-800 text-slate-400 px-4 py-3 rounded-2xl rounded-bl-sm border border-white/5 flex items-center gap-2">
                <Loader2 size={14} className="animate-spin" />
                <span className="text-sm">Thinking...</span>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Apply Plan Button */}
        {generatedPlan && (
          <div className="px-4 pb-2">
            <button
              onClick={handleApplyPlan}
              className="w-full py-3 bg-gradient-to-r from-amber-500 to-orange-500 text-white rounded-xl font-bold text-sm flex items-center justify-center gap-2 hover:opacity-90 transition-opacity"
            >
              <CheckCircle2 size={16} />
              Apply Plan & Generate
            </button>
          </div>
        )}

        {/* Input */}
        <div className="p-4 border-t border-white/10 bg-slate-950/50">
          <div className="flex gap-2">
            <textarea
              ref={inputRef}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={placeholders[mode]}
              rows={2}
              className="flex-1 bg-slate-800 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder:text-slate-500 resize-none focus:outline-none focus:ring-2 focus:ring-sky-500/30"
            />
            <button
              onClick={handleSend}
              disabled={!input.trim() || isLoading}
              className="px-4 bg-sky-600 hover:bg-sky-500 disabled:bg-slate-700 disabled:text-slate-500 text-white rounded-xl transition-colors flex items-center justify-center"
            >
              <Send size={18} />
            </button>
          </div>
          <p className="text-[10px] text-slate-600 mt-2 text-center">
            Press Enter to send, Shift+Enter for new line
          </p>
        </div>
      </div>
    </div>
  );
};
