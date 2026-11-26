import type { ReactNode } from 'react'

export const AdminTable = ({ children }: { children: ReactNode }) => (
  <table className="w-full border-collapse">
    {children}
  </table>
)

export const Th = ({ children, className }: { children?: ReactNode; className?: string }) => (
  <th className={`px-4 py-2.5 text-left text-[11px] font-semibold tracking-[0.05em] uppercase text-text-secondary border-b border-border-default whitespace-nowrap ${className ?? ''}`}>
    {children}
  </th>
)

export const Tr = ({ children, onClick, className }: { children: ReactNode; onClick?: () => void; className?: string }) => (
  <tr
    className={`group ${onClick ? 'cursor-pointer' : ''} ${className ?? ''}`}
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
    className={`px-4 py-3 text-[13px] text-text-secondary border-b border-border-subtle align-middle group-hover:bg-surface-hover group-last:border-b-0 ${className ?? ''}`}
  >
    {children}
  </td>
)
