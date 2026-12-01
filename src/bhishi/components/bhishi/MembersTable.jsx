/* src/components/bhishi/MembersTable.jsx */
import { Badge } from '@/components/ui/Badge.jsx'
import styles from './MembersTable.module.css'

export function MembersTable({ group }) {
  const wonMap = {}
  for (const [monthIdx, memberId] of Object.entries(group.winners || {})) {
    wonMap[memberId] = Number(monthIdx) + 1
  }

  return (
    <div className="card">
      <div className="card-title">
        Group Members
        <span className="card-title-meta">{group.members.length} members</span>
      </div>

      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Member</th>
              <th>Contact</th>
              <th>Status</th>
              <th>Won Month</th>
            </tr>
          </thead>
          <tbody>
            {group.members.map((m) => {
              const wonMonth = wonMap[m.id]
              const isGrpAdmin = m.isAdmin
              return (
                <tr key={m.id}>
                  <td>
                    <div className={styles.nameCell}>
                      <div className="avatar">{m.name.charAt(0).toUpperCase()}</div>
                      <div>
                        <span className={styles.memberName}>{m.name}</span>
                        {isGrpAdmin && <span className={styles.adminPill}>Admin</span>}
                      </div>
                    </div>
                  </td>
                  <td className="text-muted">{m.email}{m.phone && <><br /><span className="text-xs">{m.phone}</span></>}</td>
                  <td>
                    {wonMonth ? (
                      <Badge variant="green">✓ Won</Badge>
                    ) : (
                      <Badge variant="gray">Pending</Badge>
                    )}
                  </td>
                  <td className={wonMonth ? 'font-semi text-success' : 'text-muted'}>
                    {wonMonth ? `Month ${wonMonth}` : '—'}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

