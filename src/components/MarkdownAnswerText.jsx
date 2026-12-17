import { parseMarkdownBlocks } from '../utils/chatMessage';

function renderInlineTokens(tokens, keyPrefix) {
  return tokens.map((token, idx) => {
    const key = `${keyPrefix}-${idx}`;
    if (token.type === 'bold') {
      return (
        <strong key={key} className="font-semibold text-ink">
          {token.text}
        </strong>
      );
    }
    if (token.type === 'italic') {
      return (
        <em key={key} className="italic">
          {token.text}
        </em>
      );
    }
    if (token.type === 'code') {
      return (
        <code
          key={key}
          className="rounded bg-page px-1 py-0.5 font-mono text-[12px] text-ink"
        >
          {token.text}
        </code>
      );
    }
    if (token.type === 'link') {
      return (
        <a
          key={key}
          href={token.href}
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-primary-strong underline underline-offset-2 break-all hover:decoration-2"
        >
          {token.text}
        </a>
      );
    }
    return <span key={key}>{token.text}</span>;
  });
}

/**
 * Merender teks jawaban chatbot berformat Markdown ringan (**tebal**, *miring*, daftar, tautan aman)
 * tanpa HTML mentah (aman dari XSS). Dipakai bersama oleh widget publik dan /admin/chatbot.
 */
export default function MarkdownAnswerText({
  content,
  className = '',
  maxWidthClass = 'max-w-[70ch]',
  testId,
}) {
  const blocks = parseMarkdownBlocks(content);
  if (blocks.length === 0) {
    return (
      <p
        data-testid={testId}
        className={`${maxWidthClass} whitespace-pre-wrap ${className}`.trim()}
      >
        {content}
      </p>
    );
  }

  return (
    <div
      data-testid={testId}
      className={`${maxWidthClass} space-y-1.5 ${className}`.trim()}
    >
      {blocks.map((block, idx) => {
        const key = `blk-${idx}`;
        if (block.type === 'heading') {
          return (
            <p key={key} className="font-semibold text-ink">
              {renderInlineTokens(block.tokens, key)}
            </p>
          );
        }
        if (block.type === 'ul') {
          return (
            <ul key={key} className="list-disc space-y-1 pl-4">
              {block.items.map((itemTokens, itemIdx) => (
                <li key={`${key}-li-${itemIdx}`}>
                  {renderInlineTokens(itemTokens, `${key}-li-${itemIdx}`)}
                </li>
              ))}
            </ul>
          );
        }
        if (block.type === 'ol') {
          return (
            <ol key={key} className="list-decimal space-y-1 pl-4">
              {block.items.map((itemTokens, itemIdx) => (
                <li key={`${key}-li-${itemIdx}`}>
                  {renderInlineTokens(itemTokens, `${key}-li-${itemIdx}`)}
                </li>
              ))}
            </ol>
          );
        }
        return <p key={key}>{renderInlineTokens(block.tokens, key)}</p>;
      })}
    </div>
  );
}
