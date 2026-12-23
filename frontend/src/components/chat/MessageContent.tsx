import { memo } from 'react'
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

interface MessageContentProps {
  content: string
  /** Adds a blinking caret after the last character while the answer is still being written. */
  streaming?: boolean
}

const MessageContent = memo(({ content, streaming = false }: MessageContentProps) => (
  <div className={`md text-sm text-mist leading-[1.6] ${streaming ? 'streaming-caret' : ''}`}>
    <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
      {content}
    </ReactMarkdown>
  </div>
))

MessageContent.displayName = 'MessageContent'

export default MessageContent;