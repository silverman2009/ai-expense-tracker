import { useEffect, useMemo, useState } from 'react';
import {
  Key, Server, TestTube, CheckCircle, AlertCircle, Globe, Moon, Sun,
  Save, Search, ChevronDown, Loader2,
} from 'lucide-react';

interface ModelOption { id: string; name: string; provider: string; }

export default function SettingsPage() {
  const [cfg, setCfg] = useState({ provider: 'openai', apiKey: '', model: 'gpt-4o-mini', baseUrl: 'https://api.openai.com/v1', temperature: '0.7' });
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; msg: string } | null>(null);
  const [tab, setTab] = useState<'ai' | 'appearance'>('ai');
  const [models, setModels] = useState<ModelOption[]>([]);
  const [loadingModels, setLoadingModels] = useState(false);
  const [fetchErr, setFetchErr] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(false);
  const [saved, setSaved] = useState(false);
  const [isDark, setIsDark] = useState(() => document.documentElement.classList.contains('dark'));

  useEffect(() => {
    // Load from API first, fallback to localStorage
    fetch('/api/ai/config')
      .then(r => r.json())
      .then(d => {
        if (d.success && d.data) {
          setCfg({
            provider: d.data.provider || 'openai',
            apiKey: '', // API key is masked, user must re-enter
            model: d.data.model || 'gpt-4o-mini',
            baseUrl: d.data.baseUrl || 'https://api.openai.com/v1',
            temperature: d.data.temperature || '0.7',
          });
        } else {
          try {
            const s = localStorage.getItem('ai-config');
            if (s) setCfg(p => ({ ...p, ...JSON.parse(s) }));
          } catch {}
        }
      })
      .catch(() => {
        try {
          const s = localStorage.getItem('ai-config');
          if (s) setCfg(p => ({ ...p, ...JSON.parse(s) }));
        } catch {}
      });
  }, []);

  const handleSave = async () => {
    const payload = {
      provider: cfg.provider as any,
      apiKey: cfg.apiKey,
      model: cfg.model,
      baseUrl: cfg.baseUrl,
      temperature: cfg.temperature,
      isActive: true,
    };
    try {
      const r = await fetch('/api/ai/config',
          { method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload) 
          });
      const d = await r.json();
      if (d.success) {
        localStorage.setItem('ai-config', JSON.stringify(cfg));
        setSaved(true);
        setTimeout(() => setSaved(false), 2000);
      } else {
        alert(d.error || 'خطا در ذخیره تنظیمات');
      }
    } catch {
      alert('خطا در ارتباط با سرور برای ذخیره تنظیمات');
    }
  };

  const testConn = async () => {
    setTesting(true); setTestResult(null);
    try {
      const r = await fetch('/api/ai/test-connection', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cfg) });
      const d = await r.json();
      setTestResult({ ok: d.success, msg: d.message || (d.success ? 'تست موفق' : 'خطا') });
    } catch { setTestResult({ ok: false, msg: 'خطا در ارتباط' }); }
    finally { setTesting(false); }
  };

  const fetchModels = async () => {
    if (!cfg.baseUrl || !cfg.apiKey) { setFetchErr('ابتدا آدرس و کلید API را وارد کنید.'); return; }
    setLoadingModels(true); setFetchErr(null); setModels([]);
    try {
      const r = await fetch('/api/ai/models', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cfg) });
      const d = await r.json();
      if (d.success && Array.isArray(d.data)) { setModels(d.data); if (!d.data.length) setFetchErr('مدلی یافت نشد.'); }
      else setFetchErr(d.error || 'خطا در دریافت مدل‌ها');
    } catch { setFetchErr('خطا در ارتباط'); }
    finally { setLoadingModels(false); }
  };

  const filtered = useMemo(() => {
    if (!search.trim()) return models;
    const q = search.trim().toLowerCase();
    return models.filter(m => m.id.toLowerCase().includes(q) || m.name.toLowerCase().includes(q));
  }, [models, search]);

  const select = (id: string) => { setCfg(p => ({ ...p, model: id })); setOpen(false); setSearch(''); };

  const toggleDark = () => { const dark = document.documentElement.classList.toggle('dark'); localStorage.setItem('theme', dark ? 'dark' : 'light'); setIsDark(dark); };

  useEffect(() => { const h = (e: MouseEvent) => { if (!(e.target as HTMLElement).closest('.dd')) setOpen(false); }; window.addEventListener('click', h); return () => window.removeEventListener('click', h); }, []);

  return (
    <div className="space-y-6" dir="rtl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">تنظیمات</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">پیکربندی دستیار هوشمند و ظاهر</p>
      </div>
      <div className="rounded-2xl bg-white shadow-sm dark:bg-slate-800 border border-slate-100 dark:border-slate-700">
        <div className="flex border-b border-slate-100 dark:border-slate-700">
          <button onClick={() => setTab('ai')} className={`flex items-center gap-2 px-6 py-4 text-sm font-medium transition-colors relative ${tab === 'ai' ? 'text-violet-600 dark:text-violet-400' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'}`}>
            <Key className="h-4 w-4" /> هوش مصنوعی {tab === 'ai' && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-violet-600 dark:bg-violet-400" />}
          </button>
          <button onClick={() => setTab('appearance')} className={`flex items-center gap-2 px-6 py-4 text-sm font-medium transition-colors relative ${tab === 'appearance' ? 'text-violet-600 dark:text-violet-400' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'}`}>
            <Globe className="h-4 w-4" /> ظاهر {tab === 'appearance' && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-violet-600 dark:bg-violet-400" />}
          </button>
        </div>

        <div className="p-6">
          {tab === 'ai' ? (
            <div className="space-y-6 max-w-xl">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">ارائه‌دهنده</label>
                <select value={cfg.provider} onChange={e => {
                  const provider = e.target.value;
                  const defaults: Record<string, { baseUrl: string; model: string }> = {
                    openai: { baseUrl: 'https://api.openai.com/v1', model: 'gpt-4o-mini' },
                    'openai-compatible': { baseUrl: 'https://api.openai.com/v1', model: 'gpt-4o-mini' },
                    openrouter: { baseUrl: 'https://openrouter.ai/api/v1', model: 'openai/gpt-4o-mini' },
                    anthropic: { baseUrl: 'https://api.anthropic.com/v1', model: 'claude-3-5-sonnet-20241022' },
                    google: { baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai', model: 'gemini-2.0-flash' },
                    mistral: { baseUrl: 'https://api.mistral.ai/v1', model: 'mistral-small-latest' },
                  };
                  setCfg({ ...cfg, provider, baseUrl: defaults[provider]?.baseUrl ?? cfg.baseUrl, model: defaults[provider]?.model ?? cfg.model });
                }} className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm dark:bg-slate-700 dark:border-slate-600 dark:text-white">
                  <option value="openai">OpenAI</option>
                  <option value="openai-compatible">OpenAI Compatible</option>
                  <option value="openrouter">OpenRouter</option>
                  <option value="anthropic">Anthropic</option>
                  <option value="google">Google (Gemini)</option>
                  <option value="mistral">Mistral</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">کلید API</label>
                <input type="password" value={cfg.apiKey} onChange={e => setCfg({ ...cfg, apiKey: e.target.value })} className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm dark:bg-slate-700 dark:border-slate-600 dark:text-white" placeholder="sk-..." />
<p className="mt-1 text-xs text-slate-500 dark:text-slate-400">کلید API به صورت امن در دیتابیس ذخیره می‌شود.</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">آدرس پایه</label>
                <div className="relative"><Server className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" /><input type="text" value={cfg.baseUrl} onChange={e => setCfg({ ...cfg, baseUrl: e.target.value })} className="w-full rounded-xl border border-slate-200 pr-10 px-4 py-2.5 text-sm dark:bg-slate-700 dark:border-slate-600 dark:text-white" placeholder="https://api.openai.com/v1" /></div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">دما</label>
                <input type="number" min="0" max="2" step="0.1" value={cfg.temperature} onChange={e => setCfg({ ...cfg, temperature: e.target.value })} className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm dark:bg-slate-700 dark:border-slate-600 dark:text-white" />
              </div>

              <div className="dd relative">
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">نام مدل</label>
                <div className="flex gap-2">
                  <button type="button" onClick={(e) => { e.stopPropagation(); setOpen(p => !p); setSearch(''); }} className="flex-1 flex items-center justify-between rounded-xl border border-slate-200 px-4 py-2.5 text-sm dark:bg-slate-700 dark:border-slate-600 dark:text-white bg-white text-right">
                    <span className={cfg.model ? 'text-slate-900 dark:text-white' : 'text-slate-400'}>{cfg.model || 'مدل را انتخاب کنید...'}</span><ChevronDown className="h-4 w-4 text-slate-400" />
                  </button>
                  <button type="button" onClick={fetchModels} disabled={loadingModels || !cfg.baseUrl || !cfg.apiKey} className="flex items-center gap-2 rounded-xl bg-slate-100 dark:bg-slate-700 px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600 disabled:opacity-50 transition-colors">
                    {loadingModels ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />} دریافت مدل‌ها
                  </button>
                </div>
                {open && (
                  <div className="absolute z-50 mt-2 w-full rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 shadow-lg" onClick={e => e.stopPropagation()} style={{ maxHeight: '320px' }}>
                    <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-700 px-3 py-2 sticky top-0 bg-white dark:bg-slate-800"><Search className="h-4 w-4 text-slate-400" /><input type="text" value={search} onChange={e => setSearch(e.target.value)} placeholder="جستجوی مدل..." className="flex-1 bg-transparent text-sm outline-none dark:text-white placeholder:text-slate-400" /></div>
                    <div className="overflow-y-auto" style={{ maxHeight: '260px' }}>
                      {filtered.length === 0 ? <div className="px-4 py-3 text-sm text-slate-500 dark:text-slate-400">مدلی یافت نشد</div> :
                        filtered.map(m => (
                          <button key={m.id} onClick={() => select(m.id)} className={`w-full text-right px-4 py-2.5 text-sm transition-colors ${cfg.model === m.id ? 'bg-violet-50 text-violet-700 dark:bg-violet-900/30 dark:text-violet-300' : 'hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300'}`}>
                            <span className="font-medium">{m.id}</span>
                          </button>
                        ))
                      }
                    </div>
                  </div>
                )}
                {fetchErr && <p className="mt-2 text-sm text-red-600 dark:text-red-400">{fetchErr}</p>}
              </div>

              {testResult && (
                <div className={`rounded-xl px-4 py-3 text-sm flex items-center gap-3 ${testResult.ok ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-300' : 'bg-red-50 text-red-700 dark:bg-red-900/20 dark:text-red-300'}`}>
                  {testResult.ok ? <CheckCircle className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />}
                  {testResult.msg}
                </div>
              )}

              <div className="flex items-center gap-3 pt-2">
                <button onClick={handleSave} className="flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-violet-700 transition-colors">
                  <Save className="h-4 w-4" /> {saved ? 'ذخیره شد!' : 'ذخیره تنظیمات'}
                </button>
                <button onClick={testConn} disabled={testing} className="flex items-center gap-2 rounded-xl bg-slate-100 dark:bg-slate-700 px-5 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600 disabled:opacity-50 transition-colors">
                  {testing ? <Loader2 className="h-4 w-4 animate-spin" /> : <TestTube className="h-4 w-4" />} تست اتصال
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-6 max-w-xl">
              <div>
                <h3 className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-3">تم</h3>
                <button onClick={toggleDark} className="flex items-center gap-3 rounded-xl border border-slate-200 dark:border-slate-600 px-4 py-3 w-full hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors">
                  <div className="p-2 rounded-lg bg-slate-100 dark:bg-slate-700">
                    {isDark ? <Sun className="h-5 w-5 text-amber-500" /> : <Moon className="h-5 w-5 text-violet-600" />}
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium text-slate-700 dark:text-slate-300">{isDark ? 'حالت روشن' : 'حالت تاریک'}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">برای تغییر کلیک کنید</p>
                  </div>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
