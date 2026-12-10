import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
// Light build + only the common languages registered, instead of the full
// Prism bundle (all ~290 languages). Unknown languages render plain.
import { Light as SyntaxHighlighter } from 'react-syntax-highlighter';
import javascript from 'react-syntax-highlighter/dist/esm/languages/prism/javascript';
import typescript from 'react-syntax-highlighter/dist/esm/languages/prism/typescript';
import jsx from 'react-syntax-highlighter/dist/esm/languages/prism/jsx';
import tsx from 'react-syntax-highlighter/dist/esm/languages/prism/tsx';
import python from 'react-syntax-highlighter/dist/esm/languages/prism/python';
import bash from 'react-syntax-highlighter/dist/esm/languages/prism/bash';
import json from 'react-syntax-highlighter/dist/esm/languages/prism/json';
import css from 'react-syntax-highlighter/dist/esm/languages/prism/css';
import markup from 'react-syntax-highlighter/dist/esm/languages/prism/markup';

SyntaxHighlighter.registerLanguage('javascript', javascript);
SyntaxHighlighter.registerLanguage('js', javascript);
SyntaxHighlighter.registerLanguage('typescript', typescript);
SyntaxHighlighter.registerLanguage('ts', typescript);
SyntaxHighlighter.registerLanguage('jsx', jsx);
SyntaxHighlighter.registerLanguage('tsx', tsx);
SyntaxHighlighter.registerLanguage('python', python);
SyntaxHighlighter.registerLanguage('bash', bash);
SyntaxHighlighter.registerLanguage('json', json);
SyntaxHighlighter.registerLanguage('css', css);
SyntaxHighlighter.registerLanguage('markup', markup);
import { vscDarkPlus, prism } from 'react-syntax-highlighter/dist/esm/styles/prism';

interface MarkdownRendererProps {
  content: string;
  className?: string;
  theme?: 'light' | 'dark';
}

export const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({ content, className = '', theme = 'dark' }) => {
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
                style={theme === 'light' ? prism : vscDarkPlus}
                language={match[1]}
                PreTag="div"
                className={`rounded-lg !p-4 border text-[12px] font-mono ${theme === 'light' ? '!bg-black/[0.03] border-black/5' : '!bg-black/40 border-white/5'}`}
              >
                {String(children).replace(/\n$/, '')}
              </SyntaxHighlighter>
            </div>
          ) : (
            <code {...props} className="bg-neural-cyan/10 rounded px-1.5 py-0.5 font-mono text-neural-cyan">
              {children}
            </code>
          );
        },
        // Link styling
        a: ({ node, ...props }) => <a {...props} className="text-blue-400 hover:text-blue-300 underline underline-offset-4 transition-colors" target="_blank" rel="noopener noreferrer" />,
        
        // Table styling
        table: ({ node, ...props }) => <div className="overflow-x-auto my-4"><table {...props} className="w-full border-collapse border text-[11px]" style={{ borderColor: 'var(--header-border)' }} /></div>,
        th: ({ node, ...props }) => <th {...props} className="p-2 font-semibold text-left border" style={{ borderColor: 'var(--header-border)', backgroundColor: 'var(--bubble-gengine-bg)' }} />,
        td: ({ node, ...props }) => <td {...props} className="p-2 border" style={{ borderColor: 'var(--header-border)' }} />,
        
        // Typography
        h1: ({ node, ...props }) => <h1 {...props} className="text-xl font-extrabold mt-8 mb-4 tracking-tight" />,
        h2: ({ node, ...props }) => <h2 {...props} className="text-lg font-bold mt-7 mb-3 tracking-tight" />,
        h3: ({ node, ...props }) => <h3 {...props} className="text-base font-bold mt-6 mb-2 tracking-tight" />,
        p: ({ node, ...props }) => <p {...props} className="mb-5 last:mb-0 leading-[1.8] opacity-80" />,
        ul: ({ node, ...props }) => <ul {...props} className="list-disc list-inside mb-5 space-y-2 opacity-80" />,
        ol: ({ node, ...props }) => <ol {...props} className="list-decimal list-inside mb-5 space-y-2 opacity-80" />,
        blockquote: ({ node, ...props }) => <blockquote {...props} className="border-l-4 border-neural-cyan/30 pl-6 my-8 italic py-1 opacity-70 quote-text" />,
      }}
    >
      {content}
      </ReactMarkdown>
    </div>
  );
};
