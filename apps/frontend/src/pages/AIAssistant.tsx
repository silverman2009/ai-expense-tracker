import { useState, useRef, useEffect } from 'react';
import { chatWithAI } from '../lib/api';
import { MarkdownMessage } from '../components/MarkdownMessage';
import { Sparkles, Send, User, Bot, Loader2, Trash2 } from 'lucide-react';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

export default function AIAssistant() {
  const [messages, setMessages] = useState<Message[]>([
    { id: 'welcome', role: 'assistant', content: 'سلام! من دستیار هوشمند مدیریت هزینه شما هستم. می‌توانم به شما در ثبت هزینه‌ها، تحلیل بودجه، و برنامه‌ریزی مالی کمک کنم. چه کمکی می‌توانم بکنم؟', timestamp: new Date() },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  async function handleSend() {
    if (!input.trim() || sending) return;
    const userMsg: Message = { id: Date.now().toString(), role: 'user', content: input.trim(), timestamp: new Date() };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setSending(true);
    try {
      // Build history: last 10 messages (5 user + 5 assistant pairs), skip welcome message
      const history = messages
        .filter((m) => m.id !== 'welcome')
        .slice(-10)
        .map((m) => ({ role: m.role, content: m.content }));
      const res = await chatWithAI(userMsg.content, history);
      const responseText =
        res.data?.responseMessage ??
        res.data?.message ??
        res.responseMessage ??
        res.message ??
        res.response ??
        'پاسخی دریافت نشد.';
      const aiMsg: Message = { id: (Date.now() + 1).toString(), role: 'assistant', content: responseText, timestamp: new Date() };
      setMessages((prev) => [...prev, aiMsg]);
    } catch (err) {
      const errorMsg: Message = { id: (Date.now() + 1).toString(), role: 'assistant', content: 'متأسفانه در ارتباط با هوش مصنوعی خطایی رخ داد. لطفاً دوباره تلاش کنید.', timestamp: new Date() };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setSending(false);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)]" dir="rtl">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">دستیار هوشمند</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">گفتگو با هوش مصنوعی برای مدیریت مالی</p>
        </div>
        <button
          onClick={() => setMessages([messages[0]])}
          className="flex items-center gap-2 rounded-lg bg-slate-100 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 transition-colors"
        >
          <Trash2 className="h-4 w-4" />
          پاک کردن گفتگو
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto space-y-4 mb-4 pr-2">
        {messages.map((msg) => (
          <div key={msg.id} className={`flex gap-3 ${msg.role === 'user' ? 'flex-row' : 'flex-row-reverse'}`}>
            <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${msg.role === 'user' ? 'bg-violet-600 dark:bg-violet-500' : 'bg-emerald-600 dark:bg-emerald-500'}`}>
              {msg.role === 'user' ? <User className="h-4 w-4 text-white" /> : <Bot className="h-4 w-4 text-white" />}
            </div>
            <div className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${msg.role === 'user' ? 'bg-violet-600 text-white rounded-bl-sm' : 'bg-slate-100 text-slate-800 dark:bg-slate-700 dark:text-slate-100 rounded-br-sm'}`}>
              {msg.role === 'assistant' ? (
                <MarkdownMessage content={msg.content} />
              ) : (
                <p className="whitespace-pre-wrap">{msg.content}</p>
              )}
              <span className={`mt-1 block text-xs ${msg.role === 'user' ? 'text-violet-200' : 'text-slate-400 dark:text-slate-500'}`}>
                {msg.timestamp.toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
          </div>
        ))}
        {sending && (
          <div className="flex gap-3 flex-row-reverse">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-600 dark:bg-emerald-500">
              <Loader2 className="h-4 w-4 text-white animate-spin" />
            </div>
            <div className="max-w-[80%] rounded-2xl rounded-br-sm bg-slate-100 dark:bg-slate-700 px-4 py-3 text-sm text-slate-500 dark:text-slate-400">
              در حال فکر کردن...
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="rounded-2xl bg-white p-4 shadow-sm border border-slate-100 dark:bg-slate-800 dark:border-slate-700">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-100 dark:bg-violet-900/30">
            <Sparkles className="h-5 w-5 text-violet-600 dark:text-violet-400" />
          </div>
          <input
            type="text"
            value={input}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="پیام خود را بنویسید..."
            disabled={sending}
            className="flex-1 rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 dark:bg-slate-700 dark:border-slate-600 dark:text-white dark:focus:border-violet-400 dark:focus:ring-violet-400/20 transition-colors"
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || sending}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-600 text-white hover:bg-violet-700 disabled:opacity-40 disabled:hover:bg-violet-600 dark:bg-violet-500 dark:hover:bg-violet-600 transition-colors"
          >
            <Send className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
