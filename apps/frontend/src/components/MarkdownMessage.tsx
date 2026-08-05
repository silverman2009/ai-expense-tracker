import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type { Components } from 'react-markdown';

const components: Components = {
  p: ({ children }) => <p className="mb-2 last:mb-0 leading-relaxed">{children}</p>,
  strong: ({ children }) => <strong className="font-bold">{children}</strong>,
  em: ({ children }) => <em className="italic">{children}</em>,
  del: ({ children }) => <del className="line-through opacity-70">{children}</del>,
  a: ({ href, children }) => (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="underline underline-offset-2 text-emerald-700 dark:text-emerald-300 hover:opacity-80"
    >
      {children}
    </a>
  ),
  h1: ({ children }) => <h1 className="text-lg font-bold mb-2 mt-3 first:mt-0">{children}</h1>,
  h2: ({ children }) => <h2 className="text-base font-bold mb-2 mt-3 first:mt-0">{children}</h2>,
  h3: ({ children }) => <h3 className="text-sm font-bold mb-1.5 mt-2 first:mt-0">{children}</h3>,
  ul: ({ children }) => <ul className="mb-2 last:mb-0 list-disc pr-5 space-y-1">{children}</ul>,
  ol: ({ children }) => <ol className="mb-2 last:mb-0 list-decimal pr-5 space-y-1">{children}</ol>,
  li: ({ children }) => <li className="leading-relaxed">{children}</li>,
  blockquote: ({ children }) => (
    <blockquote className="mb-2 last:mb-0 border-r-2 border-emerald-500/60 pr-3 text-slate-600 dark:text-slate-300">
      {children}
    </blockquote>
  ),
  hr: () => <hr className="my-3 border-slate-300 dark:border-slate-500" />,
  pre: ({ children }) => (
    <pre className="mb-2 last:mb-0 overflow-x-auto rounded-lg bg-slate-800 text-slate-100 dark:bg-slate-900 px-3 py-2 text-xs leading-relaxed">
      {children}
    </pre>
  ),
  code: ({ className, children }) => {
    const isBlock = Boolean(className);
    if (isBlock) {
      return <code className={className}>{children}</code>;
    }
    return (
      <code className="rounded bg-slate-200/80 dark:bg-slate-600/80 px-1 py-0.5 text-[0.85em] font-mono">
        {children}
      </code>
    );
  },
  table: ({ children }) => (
    <div className="my-2 overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-500">
      <table className="w-full min-w-[12rem] border-collapse text-sm">{children}</table>
    </div>
  ),
  thead: ({ children }) => <thead className="bg-slate-200/70 dark:bg-slate-600/70">{children}</thead>,
  tbody: ({ children }) => <tbody className="divide-y divide-slate-200 dark:divide-slate-500">{children}</tbody>,
  tr: ({ children }) => <tr className="even:bg-slate-50/60 dark:even:bg-slate-600/30">{children}</tr>,
  th: ({ children }) => (
    <th className="px-3 py-2 text-right font-semibold border-b border-slate-200 dark:border-slate-500 whitespace-nowrap">
      {children}
    </th>
  ),
  td: ({ children }) => <td className="px-3 py-2 text-right align-top">{children}</td>,
};

interface MarkdownMessageProps {
  content: string;
  className?: string;
}

export function MarkdownMessage({ content, className }: MarkdownMessageProps) {
  return (
    <div className={className}>
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {content}
      </ReactMarkdown>
    </div>
  );
}
