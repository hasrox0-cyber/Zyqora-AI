import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Check, Copy } from 'lucide-react';

function CodeBlock({
  className,
  children,
}: {
  className?: string;
  children?: React.ReactNode;
}) {
  const [copied, setCopied] = useState(false);
  const match = /language-(\w+)/.exec(className || '');
  const codeString = String(children || '').replace(/\n$/, '');

  const handleCopy = async () => {
    await navigator.clipboard.writeText(codeString);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  if (!match && !codeString.includes('\n')) {
    return (
      <code className="px-1.5 py-0.5 rounded bg-white/10 text-[#00D9FF] font-mono text-[13px]">
        {children}
      </code>
    );
  }

  return (
    <div className="my-3 rounded-xl overflow-hidden border border-white/10 bg-[#050511]">
      <div className="flex items-center justify-between px-4 py-2 border-b border-white/10 bg-[#080817] text-xs text-[#A1A1AA]">
        <span className="font-mono uppercase tracking-wider">{match ? match[1] : 'code'}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 text-xs text-[#A1A1AA] hover:text-white transition-colors cursor-pointer"
          aria-label="Copy code block"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-[#00D9FF]" /> : <Copy className="w-3.5 h-3.5" />}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
      <pre className="p-4 overflow-x-auto text-[13px] leading-relaxed font-mono text-zinc-100">
        <code>{codeString}</code>
      </pre>
    </div>
  );
}

export function MarkdownRenderer({ content }: { content: string }) {
  return (
    <div className="prose prose-invert max-w-none text-[15px] leading-[1.65] text-zinc-100 space-y-3">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          code: ({ className, children }) => (
            <CodeBlock className={className}>{children}</CodeBlock>
          ),
          h1: ({ children }) => (
            <h1 className="font-display text-xl font-semibold text-white mt-4 mb-2">{children}</h1>
          ),
          h2: ({ children }) => (
            <h2 className="font-display text-lg font-semibold text-white mt-4 mb-2">{children}</h2>
          ),
          h3: ({ children }) => (
            <h3 className="font-display text-base font-semibold text-white mt-3 mb-1">{children}</h3>
          ),
          p: ({ children }) => <p className="text-zinc-200 leading-relaxed">{children}</p>,
          ul: ({ children }) => <ul className="list-disc pl-5 space-y-1.5 text-zinc-200">{children}</ul>,
          ol: ({ children }) => <ol className="list-decimal pl-5 space-y-1.5 text-zinc-200">{children}</ol>,
          a: ({ href, children }) => {
            const safeHref = href && (href.startsWith('https://') || href.startsWith('http://')) ? href : '#';
            return (
              <a
                href={safeHref}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#00D9FF] underline underline-offset-2 hover:text-white"
              >
                {children}
              </a>
            );
          },
          table: ({ children }) => (
            <div className="overflow-x-auto my-3 border border-white/10 rounded-lg">
              <table className="w-full text-left text-sm border-collapse">{children}</table>
            </div>
          ),
          th: ({ children }) => (
            <th className="px-3 py-2 bg-[#080817] border-b border-white/10 font-semibold text-white">{children}</th>
          ),
          td: ({ children }) => (
            <td className="px-3 py-2 border-b border-white/5 text-zinc-300">{children}</td>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
