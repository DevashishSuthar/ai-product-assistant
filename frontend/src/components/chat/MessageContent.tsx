import ReactMarkdown from 'react-markdown'

const MessageContent = ({ content }: { content: string }) => (
  <div className="md text-sm text-mist leading-[1.6]">
    <ReactMarkdown>{content}</ReactMarkdown>
  </div>
)

export default MessageContent
