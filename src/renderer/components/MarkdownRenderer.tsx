import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';

interface MarkdownRendererProps {
  content: string;
  className?: string;
}

export const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({ content, className = '' }) => {
  return (
    <div className={`markdown-content ${className}`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[rehypeKatex]}
      components={{
        code({ node, inline, className, children, ...props }: any) {
          const match = /language-(\w+)/.exec(className || '');
          return !inline && match ? (
            <div className="relative group my-4">
              <div className="absolute right-2 top-2 opacity-0 group-hover:opacity-100 transition-opacity bg-white/10 rounded px-2 py-1 text-[10px] text-white/50 pointer-events-none">
                {match[1].toUpperCase()}
              </div>
              <SyntaxHighlighter
                {...props}
                style={vscDarkPlus}
                language={match[1]}
                PreTag="div"
                className="rounded-lg !bg-black/40 !p-4 border border-white/5 text-[12px] font-mono"
              >
                {String(children).replace(/\n$/, '')}
              </SyntaxHighlighter>
            </div>
          ) : (
            <code {...props} className="bg-white/10 rounded px-1.5 py-0.5 font-mono text-blue-300">
              {children}
            </code>
          );
        },
        // Link styling
        a: ({ node, ...props }) => <a {...props} className="text-blue-400 hover:text-blue-300 underline underline-offset-4 transition-colors" target="_blank" rel="noopener noreferrer" />,
        
        // Table styling
        table: ({ node, ...props }) => <div className="overflow-x-auto my-4"><table {...props} className="w-full border-collapse border border-white/10 text-[11px]" /></div>,
        th: ({ node, ...props }) => <th {...props} className="border border-white/10 p-2 bg-white/5 font-semibold text-left" />,
        td: ({ node, ...props }) => <td {...props} className="border border-white/10 p-2" />,
        
        // Typography
        h1: ({ node, ...props }) => <h1 {...props} className="text-lg font-bold mt-6 mb-2 text-white/90" />,
        h2: ({ node, ...props }) => <h2 {...props} className="text-base font-bold mt-5 mb-2 text-white/90" />,
        h3: ({ node, ...props }) => <h3 {...props} className="text-sm font-bold mt-4 mb-1 text-white/90" />,
        p: ({ node, ...props }) => <p {...props} className="mb-3 last:mb-0 leading-relaxed" />,
        ul: ({ node, ...props }) => <ul {...props} className="list-disc list-inside mb-3 space-y-1" />,
        ol: ({ node, ...props }) => <ol {...props} className="list-decimal list-inside mb-3 space-y-1" />,
        blockquote: ({ node, ...props }) => <blockquote {...props} className="border-l-2 border-blue-500/50 pl-4 my-4 italic text-white/60 bg-white/5 py-2 rounded-r" />,
      }}
    >
      {content}
      </ReactMarkdown>
    </div>
  );
};
