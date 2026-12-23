import { useState } from "react";
import { adminUsersApi } from "../../api/adminApi";
import { AsyncState } from "../../components/ui/AsyncState";
import { Alert } from "../../components/ui/Alert";
import { Button } from "../../components/ui/Button";
import { ROLE_LABELS } from "../../components/admin/roles";
import { useAdminAuth } from "../../context/AdminAuthContext";
import { useApi } from "../../hooks/useApi";
import type { AdminUser } from "../../types/admin";
import { formatDateTime } from "../../utils/format";
import { NewStaffForm } from "./NewStaffForm";
import { StaffEditor } from "./StaffEditor";
import "./UsersPage.css";

export function UsersPage() {
  const { user: me } = useAdminAuth();
  const { data: users, loading, error, reload } = useApi(() => adminUsersApi.list(), []);
  const [editing, setEditing] = useState<AdminUser | null>(null);
  const [adding, setAdding] = useState(false);
  const [notice, setNotice] = useState("");

  function done(message: string) {
    setEditing(null);
    setAdding(false);
    setNotice(message);
    reload();
  }

  return (
    <>
      <header className="admin-page-header">
        <div>
          <h1>Staff accounts</h1>
          <p>Who can sign in to this portal, and what each person may do.</p>
        </div>
        {!adding && (
          <Button onClick={() => { setAdding(true); setEditing(null); setNotice(""); }}>Add staff member</Button>
        )}
      </header>

      {notice && (
        <div className="staff-notice">
          <Alert variant="success">{notice}</Alert>
        </div>
      )}

      {adding && <NewStaffForm onDone={done} onCancel={() => setAdding(false)} />}
      {editing && (
        <StaffEditor key={editing.id} user={editing} isSelf={editing.id === me?.id} onDone={done}
          onCancel={() => setEditing(null)} />
      )}

      <AsyncState loading={loading && !users} error={error} onRetry={reload} />

      {users && (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Username</th>
                <th>Role</th>
                <th>Status</th>
                <th>Last change</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td>
                    <strong>{u.full_name}</strong>
                    {u.id === me?.id && <span className="muted"> (you)</span>}
                  </td>
                  <td>{u.username}</td>
                  <td>
                    <span className={`role-badge role-${u.role}`}>{ROLE_LABELS[u.role]}</span>
                  </td>
                  <td>
                    <span className={`status-pill ${u.active ? "on" : "off"}`}>{u.active ? "Active" : "Disabled"}</span>
                  </td>
                  <td className="muted">{formatDateTime(u.updated_at)}</td>
                  <td>
                    <div className="row-actions">
                      <Button variant="ghost" onClick={() => { setEditing(u); setAdding(false); setNotice(""); }}>
                        Edit
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
