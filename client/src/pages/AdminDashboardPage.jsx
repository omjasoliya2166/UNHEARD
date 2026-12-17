import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { apiRequest } from '../services/api.js';
import { Shield, AlertCircle, CheckCircle2 } from 'lucide-react';

export default function AdminDashboardPage() {
  const { actor, login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');

  const [tab, setTab] = useState('overview'); // overview | reports | users | guidelines
  const [dashboard, setDashboard] = useState(null);
  const [reports, setReports] = useState([]);
  const [users, setUsers] = useState([]);
  const [guidelinesTitle, setGuidelinesTitle] = useState('');
  const [guidelinesText, setGuidelinesText] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  const isAdmin = actor?.type === 'user' && actor?.role === 'admin';

  const loadAdminData = useCallback(async () => {
    if (!isAdmin) return;
    try {
      const [dashRes, repRes, usrRes, guideRes] = await Promise.all([
        apiRequest('/admin/dashboard'),
        apiRequest('/reports'),
        apiRequest('/admin/users'),
        apiRequest('/admin/guidelines'),
      ]);
      setDashboard(dashRes);
      setReports(repRes.reports || []);
      setUsers(usrRes.users || []);
      setGuidelinesTitle(guideRes.guidelines?.title || '');
      setGuidelinesText((guideRes.guidelines?.items || []).join('\n'));
    } catch {
      // handled
    }
  }, [isAdmin]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  const handleAdminLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    try {
      const loggedIn = await login(email, password);
      if (loggedIn.role !== 'admin') {
        setLoginError('This account does not have administrator privileges.');
      }
    } catch (err) {
      setLoginError(err.message || 'Admin login failed');
    }
  };

  const handleUpdateReportStatus = async (reportId, status) => {
    await apiRequest(`/reports/${reportId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    setStatusMsg(`Report marked ${status}.`);
    loadAdminData();
  };

  const handleUpdateUserStatus = async (userId, status) => {
    await apiRequest(`/admin/users/${userId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    setStatusMsg(`User status updated to ${status}.`);
    loadAdminData();
  };

  const handleSaveGuidelines = async (e) => {
    e.preventDefault();
    const items = guidelinesText
      .split('\n')
      .map((s) => s.trim())
      .filter((s) => s.length >= 5);
    await apiRequest('/admin/guidelines', {
      method: 'PUT',
      body: JSON.stringify({ title: guidelinesTitle, items }),
    });
    setStatusMsg('Community guidelines updated.');
    loadAdminData();
  };

  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-md px-6 py-16">
        <div className="editorial-card p-8">
          <div className="flex items-center gap-2 text-[#C66A45]">
            <Shield className="h-4 w-4" />
            <span className="text-xs font-semibold uppercase tracking-wider">
              Protected Administration
            </span>
          </div>
          <h1 className="mt-2 font-editorial text-3xl text-[#242424]">
            Admin Sign In
          </h1>
          <p className="mt-1 text-xs text-[#77736C]">
            Server-side role verification is enforced on all moderation endpoints.
          </p>

          <form onSubmit={handleAdminLogin} className="mt-5 space-y-4">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Admin Email"
              className="w-full rounded border editorial-border bg-[#F7F5F0] px-3 py-2 text-sm"
            />
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              className="w-full rounded border editorial-border bg-[#F7F5F0] px-3 py-2 text-sm"
            />
            {loginError && (
              <div className="flex items-center gap-2 text-xs text-[#C66A45]">
                <AlertCircle className="h-4 w-4" />
                <span>{loginError}</span>
              </div>
            )}
            <button
              type="submit"
              className="w-full rounded bg-[#222321] py-2.5 text-sm font-medium text-white hover:bg-[#C66A45] cursor-pointer"
            >
              Sign In as Admin
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b editorial-border pb-5">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.16em] text-[#C66A45]">
            Moderation &amp; Safety
          </p>
          <h1 className="mt-1 font-editorial text-4xl text-[#242424]">
            UNHEARD Admin Dashboard
          </h1>
        </div>
        <button
          onClick={loadAdminData}
          className="rounded border editorial-border bg-white px-4 py-2 text-xs font-medium text-[#242424] hover:bg-[#ECE8DF] cursor-pointer"
        >
          Refresh Data
        </button>
      </div>

      {statusMsg && (
        <div className="mt-4 flex items-center gap-2 rounded bg-emerald-50 p-3 text-xs text-emerald-800">
          <CheckCircle2 className="h-4 w-4" />
          <span>{statusMsg}</span>
        </div>
      )}

      {/* Tabs */}
      <div className="mt-6 flex gap-6 border-b editorial-border text-sm">
        {[
          { id: 'overview', label: 'Overview & Rooms' },
          { id: 'reports', label: `Reports (${reports.length})` },
          { id: 'users', label: `Users (${users.length})` },
          { id: 'guidelines', label: 'Community Guidelines' },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`pb-3 font-medium cursor-pointer ${
              tab === t.id
                ? 'border-b-2 border-[#C66A45] text-[#242424]'
                : 'text-[#77736C] hover:text-[#242424]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Overview */}
      {tab === 'overview' && dashboard && (
        <div className="mt-8 space-y-8">
          <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
            {[
              { label: 'Registered Users', val: dashboard.metrics.totalUsers },
              { label: 'Active Guests', val: dashboard.metrics.activeAnonymousSessions },
              { label: 'Active Rooms', val: dashboard.metrics.activeRoomsCount },
              { label: 'Total Rooms', val: dashboard.metrics.totalRoomsCount },
              { label: 'Pending Reports', val: dashboard.metrics.pendingReportsCount },
            ].map((m) => (
              <div key={m.label} className="editorial-card p-5">
                <p className="text-xs text-[#77736C]">{m.label}</p>
                <p className="mt-1 font-editorial text-3xl text-[#242424]">{m.val}</p>
              </div>
            ))}
          </div>

          <div className="editorial-card p-6">
            <h2 className="font-editorial text-2xl text-[#242424] mb-4">
              Active Room Metadata (No Audio Stored)
            </h2>
            {dashboard.activeRooms.length === 0 ? (
              <p className="text-sm text-[#77736C]">No active rooms right now.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b editorial-border text-[#77736C]">
                    <tr>
                      <th className="py-2 pr-4">Room ID</th>
                      <th className="py-2 pr-4">Type</th>
                      <th className="py-2 pr-4">Topic</th>
                      <th className="py-2 pr-4">Status</th>
                      <th className="py-2">Participants</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dashboard.activeRooms.map((r) => (
                      <tr key={r.roomId} className="border-b editorial-border">
                        <td className="py-2.5 pr-4 font-mono">{r.roomId}</td>
                        <td className="py-2.5 pr-4 capitalize">{r.roomType}</td>
                        <td className="py-2.5 pr-4">{r.topic}</td>
                        <td className="py-2.5 pr-4 capitalize">{r.status}</td>
                        <td className="py-2.5">{r.participants?.length || 0}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Reports */}
      {tab === 'reports' && (
        <div className="mt-8 editorial-card p-6 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b editorial-border text-[#77736C]">
              <tr>
                <th className="py-2 pr-4">Reason</th>
                <th className="py-2 pr-4">Room</th>
                <th className="py-2 pr-4">Reported Actor</th>
                <th className="py-2 pr-4">Description</th>
                <th className="py-2 pr-4">Status</th>
                <th className="py-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {reports.map((rep) => (
                <tr key={rep._id} className="border-b editorial-border">
                  <td className="py-3 pr-4 font-medium">{rep.reason}</td>
                  <td className="py-3 pr-4 font-mono">{rep.roomId}</td>
                  <td className="py-3 pr-4 font-mono">{rep.reportedSessionId}</td>
                  <td className="py-3 pr-4 max-w-xs text-[#77736C]">{rep.description || '—'}</td>
                  <td className="py-3 pr-4 capitalize">{rep.status}</td>
                  <td className="py-3 flex gap-2">
                    <button
                      onClick={() => handleUpdateReportStatus(rep._id, 'resolved')}
                      className="rounded border editorial-border px-2.5 py-1 hover:bg-[#ECE8DF] cursor-pointer"
                    >
                      Resolve
                    </button>
                    <button
                      onClick={() => handleUpdateReportStatus(rep._id, 'dismissed')}
                      className="rounded border editorial-border px-2.5 py-1 text-[#77736C] hover:bg-[#ECE8DF] cursor-pointer"
                    >
                      Dismiss
                    </button>
                  </td>
                </tr>
              ))}
              {reports.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-[#77736C]">
                    No reports submitted.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Users */}
      {tab === 'users' && (
        <div className="mt-8 editorial-card p-6 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b editorial-border text-[#77736C]">
              <tr>
                <th className="py-2 pr-4">Username</th>
                <th className="py-2 pr-4">Email</th>
                <th className="py-2 pr-4">Alias</th>
                <th className="py-2 pr-4">Status</th>
                <th className="py-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u._id} className="border-b editorial-border">
                  <td className="py-3 pr-4 font-medium">{u.username}</td>
                  <td className="py-3 pr-4">{u.email}</td>
                  <td className="py-3 pr-4">{u.preferences?.anonymousName || '—'}</td>
                  <td className="py-3 pr-4 capitalize">{u.status}</td>
                  <td className="py-3 flex gap-2">
                    {u.status !== 'active' && (
                      <button
                        onClick={() => handleUpdateUserStatus(u._id, 'active')}
                        className="rounded border editorial-border px-2.5 py-1 hover:bg-[#ECE8DF] cursor-pointer"
                      >
                        Activate
                      </button>
                    )}
                    {u.status !== 'suspended' && (
                      <button
                        onClick={() => handleUpdateUserStatus(u._id, 'suspended')}
                        className="rounded border editorial-border px-2.5 py-1 hover:bg-[#ECE8DF] cursor-pointer"
                      >
                        Suspend
                      </button>
                    )}
                    {u.status !== 'banned' && (
                      <button
                        onClick={() => handleUpdateUserStatus(u._id, 'banned')}
                        className="rounded border border-[#C66A45] px-2.5 py-1 text-[#C66A45] hover:bg-[#C66A45] hover:text-white cursor-pointer"
                      >
                        Ban
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Guidelines */}
      {tab === 'guidelines' && (
        <form onSubmit={handleSaveGuidelines} className="mt-8 editorial-card p-6 space-y-4">
          <h2 className="font-editorial text-2xl text-[#242424]">
            Manage Community Guidelines
          </h2>
          <div>
            <label className="block text-xs font-medium mb-1">Title</label>
            <input
              type="text"
              value={guidelinesTitle}
              onChange={(e) => setGuidelinesTitle(e.target.value)}
              className="w-full rounded border editorial-border bg-[#F7F5F0] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">
              Guidelines (one item per line)
            </label>
            <textarea
              rows={7}
              value={guidelinesText}
              onChange={(e) => setGuidelinesText(e.target.value)}
              className="w-full rounded border editorial-border bg-[#F7F5F0] px-3 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            className="rounded bg-[#222321] px-5 py-2.5 text-xs font-medium text-white hover:bg-[#C66A45] cursor-pointer"
          >
            Save Guidelines
          </button>
        </form>
      )}
    </div>
  );
}
