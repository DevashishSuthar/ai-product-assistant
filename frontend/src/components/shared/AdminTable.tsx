import type { ReactNode } from 'react'

export const AdminTable = ({ children }: { children: ReactNode }) => (
  <table className="w-full border-collapse">
    {children}
  </table>
)

export const Th = ({ children, className }: { children?: ReactNode; className?: string }) => (
  <th className={`px-3 py-2.5 text-left text-2xs font-semibold text-ink-fade border-b border-graphite whitespace-nowrap ${className ?? ''}`}>
    {children}
  </th>
)

export const Tr = ({ children, onClick, className }: { children: ReactNode; onClick?: () => void; className?: string }) => (
  <tr
    className={`group rule-dashed border-b border-line even:bg-white/[0.02] ${onClick ? 'cursor-pointer hover:bg-white/[0.04]' : ''} ${className ?? ''}`}
    onClick={onClick}
  >
    {children}
  </tr>
)

export const Td = ({
  children,
  className,
  colSpan,
}: {
  children?: ReactNode
  className?: string
  colSpan?: number
}) => (
  <td
    colSpan={colSpan}
    className={`px-3 py-2.5 text-[12px] text-ink-fade align-middle group-last:border-b-0 ${className ?? ''}`}
  >
    {children}
  </td>
)
