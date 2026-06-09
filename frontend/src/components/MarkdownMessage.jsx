import ReactMarkdown from "react-markdown";
import rehypeKatex from "rehype-katex";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";

export default function MarkdownMessage({ content }) {
  return (
    <ReactMarkdown
      rehypePlugins={[rehypeKatex]}
      remarkPlugins={[remarkGfm, remarkMath]}
      skipHtml
      components={{
        a: ({ href, children, ...props }) => (
          <a href={href} rel="noreferrer" target="_blank" {...props}>
            {children}
          </a>
        ),
        code: ({ className, children, ...props }) => (
          <code className={className} {...props}>
            {children}
          </code>
        )
      }}
    >
      {content}
    </ReactMarkdown>
  );
}
