import type { ReactNode } from "react";

interface ArticleContentRendererProps {
  content: string;
}

/**
 * Merender teks artikel edukasi dengan format ringan (heading ##/###, list - / 1.,
 * garis pemisah ---, paragraf, serta penebalan **teks**) secara aman melalui elemen React
 * tanpa menggunakan dangerouslySetInnerHTML.
 */
function renderInlineFormatting(text: string): ReactNode[] {
  const tokens: ReactNode[] = [];
  const boldRegex = /\*\*([^*]+)\*\*/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null = null;
  let keyIdx = 0;

  while ((match = boldRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(text.slice(lastIndex, match.index));
    }
    tokens.push(
      <strong key={`b-${keyIdx++}`} className="font-bold text-slate-900">
        {match[1]}
      </strong>
    );
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < text.length) {
    tokens.push(text.slice(lastIndex));
  }

  return tokens.length > 0 ? tokens : [text];
}

type Block =
  | { type: "h2"; text: string }
  | { type: "h3"; text: string }
  | { type: "hr" }
  | { type: "ul"; items: string[] }
  | { type: "ol"; items: string[] }
  | { type: "p"; lines: string[] };

function parseBlocks(rawContent: string): Block[] {
  const lines = rawContent.replace(/\r\n/g, "\n").split("\n");
  const blocks: Block[] = [];

  let i = 0;
  while (i < lines.length) {
    const trimmed = lines[i].trim();

    if (!trimmed) {
      i++;
      continue;
    }

    if (/^-{3,}$/.test(trimmed)) {
      blocks.push({ type: "hr" });
      i++;
      continue;
    }

    if (trimmed.startsWith("### ")) {
      blocks.push({ type: "h3", text: trimmed.slice(4).trim() });
      i++;
      continue;
    }

    if (trimmed.startsWith("## ")) {
      blocks.push({ type: "h2", text: trimmed.slice(3).trim() });
      i++;
      continue;
    }

    if (/^[-*•]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*•]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*•]\s+/, ""));
        i++;
      }
      blocks.push({ type: "ul", items });
      continue;
    }

    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ""));
        i++;
      }
      blocks.push({ type: "ol", items });
      continue;
    }

    const paragraphLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== "" &&
      !/^-{3,}$/.test(lines[i].trim()) &&
      !lines[i].trim().startsWith("## ") &&
      !lines[i].trim().startsWith("### ") &&
      !/^[-*•]\s+/.test(lines[i].trim()) &&
      !/^\d+\.\s+/.test(lines[i].trim())
    ) {
      paragraphLines.push(lines[i].trim());
      i++;
    }
    blocks.push({ type: "p", lines: paragraphLines });
  }

  return blocks;
}

export default function ArticleContentRenderer({
  content,
}: ArticleContentRendererProps) {
  const blocks = parseBlocks(content || "");

  if (blocks.length === 0) {
    return (
      <p className="text-slate-500 italic text-sm">
        Belum ada isi konten artikel.
      </p>
    );
  }

  return (
    <div className="space-y-5 text-slate-700 text-[15px] sm:text-base leading-[1.8]">
      {blocks.map((block, index) => {
        switch (block.type) {
          case "h2":
            return (
              <h2
                key={index}
                className="font-display font-bold text-xl sm:text-2xl text-slate-900 tracking-tight pt-4 text-balance"
              >
                {renderInlineFormatting(block.text)}
              </h2>
            );
          case "h3":
            return (
              <h3
                key={index}
                className="font-display font-bold text-lg sm:text-xl text-slate-900 tracking-tight pt-2 text-balance"
              >
                {renderInlineFormatting(block.text)}
              </h3>
            );
          case "hr":
            return <hr key={index} className="border-slate-200 my-6" />;
          case "ul":
            return (
              <ul
                key={index}
                className="space-y-2 pl-5 list-disc marker:text-cmyk-magenta"
              >
                {block.items.map((item, idx) => (
                  <li key={idx} className="pl-1">
                    {renderInlineFormatting(item)}
                  </li>
                ))}
              </ul>
            );
          case "ol":
            return (
              <ol
                key={index}
                className="space-y-2.5 pl-5 list-decimal marker:text-cmyk-magenta marker:font-bold"
              >
                {block.items.map((item, idx) => (
                  <li key={idx} className="pl-1">
                    {renderInlineFormatting(item)}
                  </li>
                ))}
              </ol>
            );
          case "p":
            return (
              <p key={index} className="text-slate-700 leading-[1.8]">
                {block.lines.map((line, lIdx) => (
                  <span key={lIdx}>
                    {lIdx > 0 && <br />}
                    {renderInlineFormatting(line)}
                  </span>
                ))}
              </p>
            );
        }
      })}
    </div>
  );
}
