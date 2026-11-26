import ReactMarkdown from 'react-markdown'

const MessageContent = ({ content }: { content: string }) => {
  return (
    <div className="prose prose-sm prose-invert max-w-none text-text-secondary leading-relaxed [&_p]:my-0.75 [&_p]:text-sm [&_strong]:text-text-primary [&_strong]:font-semibold [&_em]:text-text-secondary [&_ul]:pl-4 [&_ol]:pl-4 [&_li]:my-0.5 [&_li]:text-sm [&_code]:bg-surface-elevated [&_code]:px-1 [&_code]:py-0.5 [&_code]:rounded [&_code]:text-xs">
      <ReactMarkdown>{content}</ReactMarkdown>
    </div>
  )
}

export default MessageContent
