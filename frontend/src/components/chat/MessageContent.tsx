import ReactMarkdown, { type Components } from 'react-markdown'
import remarkGfm from 'remark-gfm'

// react-markdown only understands plain CommonMark. Tables are a GitHub-Flavored Markdown
// extension, so without remark-gfm the model's "| a | b |" rows render as raw pipe text.
const components: Components = {
  // Wide tables scroll inside the bubble instead of stretching the whole chat column
  table: ({ children }) => (
    <div className="md-table">
      <table>{children}</table>
    </div>
  ),
}

const MessageContent = ({ content }: { content: string }) => (
  <div className="md text-sm text-mist leading-[1.6]">
    <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
      {content}
    </ReactMarkdown>
  </div>
)

export default MessageContent;