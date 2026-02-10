'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { copyToClipboard } from '@/lib/clipboard'
import {
  Loader2, Send, Search, Settings, Menu, Copy, Check,
  ChevronDown, ChevronUp, ArrowRight, ExternalLink,
  Info, AlertCircle, RefreshCw, FileText, Download
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Input } from '@/components/ui/input'

// ============================================================
// Constants
// ============================================================
const AGENT_ID = '698ac7805c8f132495d57967'
const AGENT_NAME = 'Sales Analytics Assistant'

// ============================================================
// Types
// ============================================================
interface AgentResponseData {
  key_insights?: string
  trends?: string
  recommendations?: string
  forecast?: string
  metrics_referenced?: string
}

interface AgentResult {
  summary?: string
  data?: AgentResponseData
}

interface AgentResponse {
  status?: string
  result?: AgentResult | string
  metadata?: {
    agent_name?: string
    timestamp?: string
  }
}

interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: string
  parsed?: AgentResponse
}

// ============================================================
// Sample data
// ============================================================
const SAMPLE_MESSAGES: ChatMessage[] = [
  {
    id: 'sample-1',
    role: 'user',
    content: 'Analyze our Q4 sales performance. We had $2.4M in revenue, 340 deals closed, average deal size of $7,058, win rate of 34%, and pipeline velocity of 45 days. Compare this to Q3 where we had $1.9M revenue, 290 deals, $6,552 average deal size, 31% win rate, and 52 day pipeline velocity.',
    timestamp: '14:28',
    parsed: undefined
  },
  {
    id: 'sample-2',
    role: 'assistant',
    content: 'The Q4 sales performance showed significant improvements across key metrics compared to Q3.',
    timestamp: '14:30',
    parsed: {
      status: 'success',
      result: {
        summary: 'The Q4 sales performance showed significant improvements across key metrics compared to Q3.',
        data: {
          key_insights: 'Revenue increased by $500K (26.3%), with 50 more deals closed, and the average deal size increased by $506 (7.7%). The win rate improved by 3 percentage points to 34%. Pipeline velocity decreased by 7 days, indicating a quicker sales cycle.',
          trends: 'From Q3 to Q4, revenue grew by 26.3%, while the number of deals increased by 17.2%. The average deal size improved by 7.7%, and the win rate also increased to 34% from 31%. The pipeline velocity accelerated, reducing the time to close from 52 days to 45 days.',
          recommendations: 'To build on this success, focus on maintaining the shorter pipeline velocity and continue improving the win rate. Analyze what contributed to the increase in deal size and replicate those strategies. Consider optimizing resource allocation to prioritize higher-value opportunities reflected in the increased average deal size.',
          forecast: 'If the current growth trends continue, you can project approximately a 23% revenue increase in Q1, potentially reaching around $2.95M, assuming similar market conditions and sales strategies.',
          metrics_referenced: 'Revenue, number of deals, average deal size, win rate, pipeline velocity'
        }
      },
      metadata: {
        agent_name: 'Sales Analytics Assistant',
        timestamp: '2023-10-25T14:30:00Z'
      }
    }
  },
  {
    id: 'sample-3',
    role: 'user',
    content: 'Show pipeline conversion rates by stage.',
    timestamp: '14:35',
    parsed: undefined
  },
  {
    id: 'sample-4',
    role: 'assistant',
    content: 'Pipeline conversion analysis reveals several optimization opportunities.',
    timestamp: '14:36',
    parsed: {
      status: 'success',
      result: {
        summary: 'Pipeline conversion analysis reveals several optimization opportunities across your sales funnel stages.',
        data: {
          key_insights: 'Lead to MQL conversion sits at 42%, which is above industry average. MQL to SQL conversion is 28%, slightly below the 30% benchmark. SQL to Opportunity conversion is strong at 65%. Opportunity to Close conversion at 34% matches your overall win rate.',
          trends: 'The biggest drop-off occurs at the MQL to SQL stage, suggesting qualification criteria may need refinement. Close rates have been trending upward over the last 3 quarters, from 29% to 34%.',
          recommendations: 'Implement stricter MQL scoring to improve SQL conversion. Focus sales enablement on the SQL to Opportunity stage. Review and optimize demo-to-proposal workflows to reduce friction.',
          forecast: 'Improving MQL to SQL conversion by just 5% could yield an additional $180K in quarterly revenue based on current pipeline volumes.',
          metrics_referenced: 'Lead conversion, MQL rate, SQL rate, opportunity conversion, win rate, pipeline stages'
        }
      },
      metadata: {
        agent_name: 'Sales Analytics Assistant',
        timestamp: '2023-10-25T14:36:00Z'
      }
    }
  }
]

const SUGGESTED_PROMPTS = [
  'Analyze Q4 revenue performance',
  'Show pipeline conversion rates',
  'Forecast next quarter sales',
  'Compare rep performance metrics',
  'Identify churn risk patterns'
]

// ============================================================
// Sidebar icon components (no react-icons -- using lucide only)
// ============================================================
function IconHome({ active }: { active?: boolean }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={`w-5 h-5 ${active ? 'text-white' : 'text-slate-500'}`}>
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <rect x="14" y="14" width="7" height="7" rx="1" />
    </svg>
  )
}

function IconChat({ active }: { active?: boolean }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={`w-5 h-5 ${active ? 'text-white' : 'text-slate-500'}`}>
      <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" />
    </svg>
  )
}

function IconChart({ active }: { active?: boolean }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={`w-5 h-5 ${active ? 'text-white' : 'text-slate-500'}`}>
      <line x1="18" y1="20" x2="18" y2="10" />
      <line x1="12" y1="20" x2="12" y2="4" />
      <line x1="6" y1="20" x2="6" y2="14" />
    </svg>
  )
}

function IconPipeline({ active }: { active?: boolean }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={`w-5 h-5 ${active ? 'text-white' : 'text-slate-500'}`}>
      <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
    </svg>
  )
}

function IconGear({ active }: { active?: boolean }) {
  return (
    <Settings className={`w-5 h-5 ${active ? 'text-white' : 'text-slate-500'}`} />
  )
}

function TrendArrow({ direction }: { direction: 'up' | 'down' | 'neutral' }) {
  if (direction === 'up') {
    return (
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4 text-emerald-400 inline-block mr-1">
        <path fillRule="evenodd" d="M10 17a.75.75 0 01-.75-.75V5.612L5.29 9.77a.75.75 0 01-1.08-1.04l5.25-5.5a.75.75 0 011.08 0l5.25 5.5a.75.75 0 11-1.08 1.04l-3.96-4.158V16.25A.75.75 0 0110 17z" clipRule="evenodd" />
      </svg>
    )
  }
  if (direction === 'down') {
    return (
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4 text-red-400 inline-block mr-1">
        <path fillRule="evenodd" d="M10 3a.75.75 0 01.75.75v10.638l3.96-4.158a.75.75 0 111.08 1.04l-5.25 5.5a.75.75 0 01-1.08 0l-5.25-5.5a.75.75 0 111.08-1.04l3.96 4.158V3.75A.75.75 0 0110 3z" clipRule="evenodd" />
      </svg>
    )
  }
  return <span className="w-4 h-4 inline-block mr-1 text-slate-500">--</span>
}

// ============================================================
// Parse helpers
// ============================================================
function parseResultObject(raw: AgentResult | string | undefined): AgentResult | null {
  if (!raw) return null
  if (typeof raw === 'string') {
    return { summary: raw, data: undefined }
  }
  return raw
}

function splitSentences(text: string | undefined): string[] {
  if (!text) return []
  return text.split(/(?<=[.!?])\s+/).filter(s => s.trim().length > 0)
}

function parseMetricTags(text: string | undefined): string[] {
  if (!text) return []
  return text.split(',').map(t => t.trim()).filter(t => t.length > 0)
}

function detectTrendDirection(sentence: string): 'up' | 'down' | 'neutral' {
  const lower = sentence.toLowerCase()
  const upWords = ['increase', 'grew', 'improved', 'accelerated', 'higher', 'growth', 'up', 'gain', 'rose', 'rising']
  const downWords = ['decrease', 'declined', 'reduced', 'lower', 'drop', 'fell', 'down', 'shrink', 'loss']
  if (upWords.some(w => lower.includes(w))) return 'up'
  if (downWords.some(w => lower.includes(w))) return 'down'
  return 'neutral'
}

// ============================================================
// IDE Panel Header
// ============================================================
function PanelHeader({ title, icon }: { title: string; icon?: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2 px-4 py-2 bg-slate-800/80 border-b border-slate-700/60 select-none">
      {icon && <span className="text-slate-400">{icon}</span>}
      <span className="text-xs font-medium text-slate-300 uppercase tracking-wider">{title}</span>
    </div>
  )
}

// ============================================================
// Analytics Display Panel
// ============================================================
function AnalyticsPanel({ analysis, isLoading }: { analysis: AgentResponse | null; isLoading: boolean }) {
  const [checkedRecs, setCheckedRecs] = useState<Record<number, boolean>>({})
  const [copiedSection, setCopiedSection] = useState<string | null>(null)

  const handleCopy = useCallback(async (text: string, section: string) => {
    await copyToClipboard(text)
    setCopiedSection(section)
    setTimeout(() => setCopiedSection(null), 2000)
  }, [])

  if (isLoading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-slate-900 gap-4">
        <div className="relative">
          <div className="w-16 h-16 rounded-full border-2 border-indigo-500/30 border-t-indigo-400 animate-spin" />
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-6 h-6 rounded-full bg-indigo-500/20 animate-pulse" />
          </div>
        </div>
        <p className="text-sm text-slate-400 animate-pulse">Analyzing sales data...</p>
        <div className="w-80 space-y-3 mt-4">
          <div className="h-4 bg-slate-800 rounded animate-pulse" />
          <div className="h-4 bg-slate-800 rounded animate-pulse w-5/6" />
          <div className="h-4 bg-slate-800 rounded animate-pulse w-4/6" />
        </div>
      </div>
    )
  }

  if (!analysis) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-slate-900 px-8">
        <div className="text-center max-w-md">
          <div className="flex items-center justify-center gap-2 mb-3">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center">
              <IconChart active />
            </div>
            <h2 className="text-2xl font-bold text-white tracking-tight">SalesIntel</h2>
          </div>
          <p className="text-slate-400 text-sm mb-8">AI-powered sales analytics, right in your workflow</p>
          <div className="grid grid-cols-2 gap-3 mb-8">
            {[
              { label: 'Revenue', value: '--', sub: 'Q4 2024' },
              { label: 'Deals Closed', value: '--', sub: 'This quarter' },
              { label: 'Win Rate', value: '--%', sub: 'Overall' },
              { label: 'Velocity', value: '-- days', sub: 'Avg cycle' },
            ].map((card) => (
              <div key={card.label} className="bg-slate-800/60 border border-slate-700/50 rounded-lg p-4 text-left">
                <p className="text-xs text-slate-500 mb-1">{card.label}</p>
                <p className="text-lg font-semibold text-slate-300">{card.value}</p>
                <p className="text-xs text-slate-600 mt-1">{card.sub}</p>
              </div>
            ))}
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-600 justify-center">
            <Info className="w-3 h-3" />
            <span>Ask a question in the chat to start your analysis</span>
          </div>
        </div>
      </div>
    )
  }

  const resultObj = parseResultObject(analysis?.result)
  const summary = resultObj?.summary ?? ''
  const data = resultObj?.data
  const insightSentences = splitSentences(data?.key_insights)
  const trendSentences = splitSentences(data?.trends)
  const recSentences = splitSentences(data?.recommendations)
  const forecastText = data?.forecast ?? ''
  const metricTags = parseMetricTags(data?.metrics_referenced)

  return (
    <ScrollArea className="flex-1 bg-slate-900">
      <div className="p-4 space-y-3">
        {/* Summary */}
        {summary && (
          <div className="bg-gradient-to-r from-indigo-600/20 via-indigo-500/10 to-slate-900 border border-indigo-500/30 rounded-lg overflow-hidden">
            <div className="flex items-center justify-between px-3 py-1.5 bg-indigo-900/30 border-b border-indigo-500/20">
              <span className="text-xs font-medium text-indigo-300 uppercase tracking-wider">Summary</span>
              <button onClick={() => handleCopy(summary, 'summary')} className="text-slate-500 hover:text-white transition-colors">
                {copiedSection === 'summary' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
            <div className="p-4">
              <p className="text-sm text-slate-200 leading-relaxed">{summary}</p>
            </div>
          </div>
        )}

        {/* Key Insights */}
        {insightSentences.length > 0 && (
          <div className="bg-slate-800/50 border border-slate-700/50 rounded-lg overflow-hidden">
            <div className="flex items-center justify-between px-3 py-1.5 bg-slate-800/80 border-b border-slate-700/40">
              <span className="text-xs font-medium text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5" />
                Key Insights
              </span>
              <button onClick={() => handleCopy(data?.key_insights ?? '', 'insights')} className="text-slate-500 hover:text-white transition-colors">
                {copiedSection === 'insights' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
            <div className="p-4 space-y-2.5">
              {insightSentences.map((sentence, i) => (
                <div key={i} className="flex items-start gap-2.5">
                  <span className="mt-1 w-1.5 h-1.5 rounded-full bg-emerald-400 flex-shrink-0" />
                  <p className="text-sm text-slate-300 leading-relaxed">{sentence}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Trends */}
        {trendSentences.length > 0 && (
          <div className="bg-slate-800/50 border border-slate-700/50 rounded-lg overflow-hidden">
            <div className="flex items-center justify-between px-3 py-1.5 bg-slate-800/80 border-b border-slate-700/40">
              <span className="text-xs font-medium text-sky-400 uppercase tracking-wider flex items-center gap-1.5">
                <IconPipeline active={false} />
                Trends
              </span>
              <button onClick={() => handleCopy(data?.trends ?? '', 'trends')} className="text-slate-500 hover:text-white transition-colors">
                {copiedSection === 'trends' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
            <div className="p-4 space-y-2.5">
              {trendSentences.map((sentence, i) => (
                <div key={i} className="flex items-start gap-2">
                  <TrendArrow direction={detectTrendDirection(sentence)} />
                  <p className="text-sm text-slate-300 leading-relaxed">{sentence}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Recommendations */}
        {recSentences.length > 0 && (
          <div className="bg-slate-800/50 border border-slate-700/50 rounded-lg overflow-hidden">
            <div className="flex items-center justify-between px-3 py-1.5 bg-slate-800/80 border-b border-slate-700/40">
              <span className="text-xs font-medium text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5" />
                Recommendations
              </span>
              <button onClick={() => handleCopy(data?.recommendations ?? '', 'recs')} className="text-slate-500 hover:text-white transition-colors">
                {copiedSection === 'recs' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
            <div className="p-4 space-y-2">
              {recSentences.map((sentence, i) => (
                <label key={i} className="flex items-start gap-3 cursor-pointer group">
                  <div className={`mt-0.5 w-4 h-4 rounded border flex-shrink-0 flex items-center justify-center transition-colors ${checkedRecs[i] ? 'bg-indigo-600 border-indigo-500' : 'border-slate-600 group-hover:border-slate-400'}`} onClick={() => setCheckedRecs(prev => ({ ...prev, [i]: !prev[i] }))}>
                    {checkedRecs[i] && <Check className="w-3 h-3 text-white" />}
                  </div>
                  <p className={`text-sm leading-relaxed transition-colors ${checkedRecs[i] ? 'text-slate-500 line-through' : 'text-slate-300'}`}>{sentence}</p>
                </label>
              ))}
            </div>
          </div>
        )}

        {/* Forecast */}
        {forecastText && (
          <div className="bg-gradient-to-r from-violet-600/15 via-purple-500/10 to-slate-900 border border-violet-500/30 rounded-lg overflow-hidden">
            <div className="flex items-center justify-between px-3 py-1.5 bg-violet-900/20 border-b border-violet-500/20">
              <span className="text-xs font-medium text-violet-300 uppercase tracking-wider flex items-center gap-1.5">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-3.5 h-3.5">
                  <path d="M15.98 1.804a1 1 0 00-1.96 0l-.24 1.192a1 1 0 01-.784.784l-1.192.238a1 1 0 000 1.962l1.192.238a1 1 0 01.784.785l.24 1.192a1 1 0 001.96 0l.24-1.192a1 1 0 01.784-.785l1.192-.238a1 1 0 000-1.962l-1.192-.238a1 1 0 01-.784-.784l-.24-1.192zM5.98 5.804a1 1 0 00-1.96 0l-.24 1.192a1 1 0 01-.784.784l-1.192.238a1 1 0 000 1.962l1.192.238a1 1 0 01.784.785l.24 1.192a1 1 0 001.96 0l.24-1.192a1 1 0 01.784-.785l1.192-.238a1 1 0 000-1.962l-1.192-.238a1 1 0 01-.784-.784l-.24-1.192z" />
                </svg>
                Forecast
              </span>
              <button onClick={() => handleCopy(forecastText, 'forecast')} className="text-slate-500 hover:text-white transition-colors">
                {copiedSection === 'forecast' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
            <div className="p-4">
              <p className="text-sm text-slate-200 leading-relaxed">{forecastText}</p>
            </div>
          </div>
        )}

        {/* Metrics Referenced */}
        {metricTags.length > 0 && (
          <div className="bg-slate-800/30 border border-slate-700/40 rounded-lg overflow-hidden">
            <div className="px-3 py-1.5 bg-slate-800/60 border-b border-slate-700/30">
              <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">Metrics Referenced</span>
            </div>
            <div className="p-3 flex flex-wrap gap-1.5">
              {metricTags.map((tag, i) => (
                <Badge key={i} variant="secondary" className="bg-slate-700/60 text-slate-300 border-slate-600/40 text-xs hover:bg-slate-700">
                  {tag}
                </Badge>
              ))}
            </div>
          </div>
        )}
      </div>
    </ScrollArea>
  )
}

// ============================================================
// Main App
// ============================================================
export default function Home() {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [inputValue, setInputValue] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [sidebarActive, setSidebarActive] = useState('chat')
  const [showSampleData, setShowSampleData] = useState(false)
  const [currentAnalysis, setCurrentAnalysis] = useState<AgentResponse | null>(null)
  const [statusTime, setStatusTime] = useState('')
  const chatEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  // Hydration-safe timestamp
  useEffect(() => {
    const update = () => setStatusTime(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }))
    update()
    const interval = setInterval(update, 60000)
    return () => clearInterval(interval)
  }, [])

  // Auto scroll chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, showSampleData])

  // Active messages
  const displayMessages = showSampleData && messages.length === 0 ? SAMPLE_MESSAGES : messages

  // Sample data toggle effect -- set current analysis when toggling
  useEffect(() => {
    if (showSampleData && messages.length === 0) {
      const lastAssistant = SAMPLE_MESSAGES.filter(m => m.role === 'assistant').pop()
      setCurrentAnalysis(lastAssistant?.parsed ?? null)
    } else if (!showSampleData && messages.length === 0) {
      setCurrentAnalysis(null)
    }
  }, [showSampleData, messages.length])

  const generateId = useCallback(() => {
    return `msg-${Date.now()}-${Math.floor(Math.random() * 10000)}`
  }, [])

  const sendMessage = useCallback(async (text: string) => {
    if (!text.trim() || isLoading) return

    const userMsg: ChatMessage = {
      id: generateId(),
      role: 'user',
      content: text.trim(),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    }

    setMessages(prev => [...prev, userMsg])
    setInputValue('')
    setIsLoading(true)
    setActiveAgentId(AGENT_ID)

    try {
      const result = await callAIAgent(text.trim(), AGENT_ID)

      let parsed: AgentResponse | null = null
      if (result?.success && result?.response) {
        const r = result.response
        parsed = {
          status: r?.status ?? 'success',
          result: r?.result,
          metadata: r?.metadata
        }
      }

      const assistantContent = typeof parsed?.result === 'string'
        ? parsed.result
        : (parsed?.result as AgentResult)?.summary ?? (result?.response?.response ?? 'Analysis complete.')

      const assistantMsg: ChatMessage = {
        id: generateId(),
        role: 'assistant',
        content: assistantContent,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        parsed: parsed ?? undefined,
      }

      setMessages(prev => [...prev, assistantMsg])
      setCurrentAnalysis(parsed)
    } catch {
      const errorMsg: ChatMessage = {
        id: generateId(),
        role: 'assistant',
        content: 'An error occurred while processing your request. Please try again.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      }
      setMessages(prev => [...prev, errorMsg])
    } finally {
      setIsLoading(false)
      setActiveAgentId(null)
    }
  }, [isLoading, generateId])

  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage(inputValue)
    }
  }, [sendMessage, inputValue])

  const sidebarItems = [
    { id: 'dashboard', icon: <IconHome active={sidebarActive === 'dashboard'} />, label: 'Dashboard' },
    { id: 'chat', icon: <IconChat active={sidebarActive === 'chat'} />, label: 'Chat' },
    { id: 'analytics', icon: <IconChart active={sidebarActive === 'analytics'} />, label: 'Analytics' },
    { id: 'pipeline', icon: <IconPipeline active={sidebarActive === 'pipeline'} />, label: 'Pipeline' },
    { id: 'settings', icon: <IconGear active={sidebarActive === 'settings'} />, label: 'Settings' },
  ]

  return (
    <div className="h-screen flex flex-col bg-slate-950 text-slate-100 overflow-hidden select-none">
      {/* Top title bar */}
      <div className="flex items-center justify-between px-4 py-1.5 bg-slate-900 border-b border-slate-800/80 z-10">
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 rounded bg-indigo-600 flex items-center justify-center">
            <IconChart active />
          </div>
          <span className="text-sm font-semibold text-slate-200 tracking-tight">SalesIntel</span>
          <span className="text-xs text-slate-600 ml-2">Sales Analytics Assistant</span>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <Label htmlFor="sample-toggle" className="text-xs text-slate-500 cursor-pointer">Sample Data</Label>
            <Switch id="sample-toggle" checked={showSampleData} onCheckedChange={setShowSampleData} className="data-[state=checked]:bg-indigo-600" />
          </div>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Activity Bar (narrow sidebar) */}
        <div className="w-12 bg-slate-900 border-r border-slate-800/60 flex flex-col items-center py-3 gap-1 flex-shrink-0">
          {sidebarItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setSidebarActive(item.id)}
              className={`w-10 h-10 rounded-lg flex items-center justify-center transition-all duration-150 ${sidebarActive === item.id ? 'bg-slate-800 shadow-sm' : 'hover:bg-slate-800/50'}`}
              title={item.label}
            >
              {item.icon}
            </button>
          ))}

          <div className="flex-1" />

          {/* Agent status dot */}
          <div className="w-10 h-10 flex items-center justify-center" title={AGENT_NAME}>
            <div className={`w-2.5 h-2.5 rounded-full transition-colors ${activeAgentId ? 'bg-amber-400 animate-pulse' : 'bg-emerald-500'}`} />
          </div>
        </div>

        {/* Chat Panel */}
        <div className="w-[420px] flex flex-col bg-slate-900/50 border-r border-slate-800/60 flex-shrink-0">
          <PanelHeader
            title="Sales Analytics Assistant"
            icon={
              <div className="flex items-center gap-1">
                <IconChat active />
                <span className="ml-1 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider bg-indigo-600/30 text-indigo-300 rounded">AI</span>
              </div>
            }
          />

          {/* Messages */}
          <ScrollArea className="flex-1 px-3 py-3">
            {displayMessages.length === 0 && !isLoading ? (
              <div className="flex flex-col items-center justify-center h-full pt-20">
                <div className="w-12 h-12 rounded-xl bg-slate-800 border border-slate-700/50 flex items-center justify-center mb-4">
                  <IconChart active />
                </div>
                <h3 className="text-sm font-medium text-slate-300 mb-1">Ask a sales question</h3>
                <p className="text-xs text-slate-500 text-center mb-6 max-w-[280px]">Get instant AI-powered analysis of your sales performance, pipeline, and forecasts.</p>
                <div className="space-y-2 w-full max-w-[320px]">
                  {SUGGESTED_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      onClick={() => sendMessage(prompt)}
                      className="w-full text-left px-3 py-2.5 rounded-lg bg-slate-800/60 border border-slate-700/40 text-xs text-slate-300 hover:bg-slate-800 hover:border-slate-600 transition-all duration-150 flex items-center gap-2 group"
                    >
                      <ArrowRight className="w-3 h-3 text-slate-600 group-hover:text-indigo-400 transition-colors flex-shrink-0" />
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {displayMessages.map((msg) => (
                  <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[92%] rounded-lg px-3 py-2.5 ${msg.role === 'user' ? 'bg-indigo-600/80 text-white' : 'bg-slate-800/80 border border-slate-700/40 text-slate-200'}`}>
                      <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                      <p className={`text-[10px] mt-1.5 ${msg.role === 'user' ? 'text-indigo-200/60' : 'text-slate-600'}`}>{msg.timestamp}</p>
                    </div>
                  </div>
                ))}

                {isLoading && (
                  <div className="flex justify-start">
                    <div className="bg-slate-800/80 border border-slate-700/40 rounded-lg px-3 py-3 flex items-center gap-2">
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-400" />
                      <span className="text-xs text-slate-400">Analyzing...</span>
                    </div>
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>
            )}
          </ScrollArea>

          {/* Input */}
          <div className="p-3 border-t border-slate-800/60">
            <div className="flex gap-2 items-center">
              <Input
                ref={inputRef}
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask about sales data..."
                disabled={isLoading}
                className="flex-1 bg-slate-800/60 border-slate-700/50 text-sm text-slate-200 placeholder:text-slate-600 focus-visible:ring-indigo-500/50 focus-visible:border-indigo-500/50"
              />
              <Button
                onClick={() => sendMessage(inputValue)}
                disabled={isLoading || !inputValue.trim()}
                size="sm"
                className="bg-indigo-600 hover:bg-indigo-500 text-white px-3 disabled:opacity-40"
              >
                {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              </Button>
            </div>
          </div>
        </div>

        {/* Analytics Display Panel */}
        <div className="flex-1 flex flex-col min-w-0">
          <PanelHeader
            title="Analysis Output"
            icon={<IconChart active />}
          />
          <AnalyticsPanel analysis={currentAnalysis} isLoading={isLoading} />
        </div>
      </div>

      {/* Bottom Status Bar */}
      <div className="flex items-center justify-between px-4 py-1 bg-indigo-700 border-t border-indigo-600/50 text-xs text-indigo-100 flex-shrink-0">
        <div className="flex items-center gap-3">
          <span className="font-medium">SalesIntel</span>
          <Separator orientation="vertical" className="h-3 bg-indigo-500/40" />
          <span className="text-indigo-200/70">{AGENT_NAME}</span>
        </div>
        <div className="flex items-center gap-2">
          <div className={`w-1.5 h-1.5 rounded-full ${activeAgentId ? 'bg-amber-400 animate-pulse' : 'bg-emerald-400'}`} />
          <span className="text-indigo-200/80">{activeAgentId ? 'Processing' : 'Connected'}</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-indigo-200/60">Agent: {AGENT_ID.slice(0, 8)}...</span>
          <Separator orientation="vertical" className="h-3 bg-indigo-500/40" />
          <span className="text-indigo-200/60">{statusTime}</span>
        </div>
      </div>
    </div>
  )
}
