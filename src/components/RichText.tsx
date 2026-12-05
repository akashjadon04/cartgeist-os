'use client';

import React from 'react';

function renderInline(line: string) {
  const tokens = line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return tokens.map((tok, i) => {
    if (tok.startsWith('**') && tok.endsWith('**')) {
      return (
        <strong key={i} className="font-semibold text-text-lm dark:text-text">
          {tok.slice(2, -2)}
        </strong>
      );
    }
    if (tok.startsWith('`') && tok.endsWith('`')) {
      return (
        <code
          key={i}
          className="inline px-1 py-0.5 rounded bg-bg-lm dark:bg-bg-light border border-border-lm dark:border-border font-mono text-[11.5px] text-text-lm dark:text-text break-words"
        >
          {tok.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={i}>{tok}</React.Fragment>;
  });
}

export function RichText({ content }: { content: string }) {
  const lines = content.split('\n');
  return (
    <div className="space-y-1.5 text-[13.5px] leading-relaxed text-text-muted-lm dark:text-text-muted">
      {lines.map((raw, idx) => {
        const line = raw.trimEnd();
        if (!line.trim()) {
          return <div key={idx} className="h-1" />;
        }
        if (line.startsWith('### ')) {
          return (
            <h4 key={idx} className="text-sm font-semibold text-text-lm dark:text-text pt-1">
              {renderInline(line.slice(4))}
            </h4>
          );
        }
        if (line.startsWith('- ')) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[#0056D2] dark:bg-primary shrink-0" />
              <div className="flex-1 min-w-0 break-words">{renderInline(line.slice(2))}</div>
            </div>
          );
        }
        return (
          <p key={idx} className="break-words">
            {renderInline(line)}
          </p>
        );
      })}
    </div>
  );
}
