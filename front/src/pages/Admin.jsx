
import { useEffect, useState } from "react";

import {
  Users,
  ShieldAlert,
  RefreshCw,
  Ban,
  CheckCircle
} from "lucide-react";

import { api } from "../context/AuthContext";

function Admin() {

  const [users, setUsers] = useState([]);
  const [reports, setReports] = useState([]);

  const [activeTab, setActiveTab] = useState("users");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchData = async () => {

    try {

      setLoading(true);
      setError("");

      const [userResponse, reportResponse] = await Promise.all([
        api.get("/api/admin/users"),
        api.get("/api/admin/reports")
      ]);

      setUsers(userResponse.data);
      setReports(reportResponse.data);

    } catch (err) {

      setError(
        err.response?.data?.message || "Unable to load admin data"
      );

    } finally {

      setLoading(false);

    }

  };

  useEffect(() => {
    fetchData();
  }, []);

  const toggleBan = async (id) => {

    try {

      await api.patch(`/api/admin/users/${id}/ban`);

      fetchData();

    } catch (err) {

      window.alert(
        err.response?.data?.message || "Action failed"
      );

    }

  };

  const updateReport = async (id, status) => {

    try {

      await api.patch(`/api/admin/reports/${id}`, {
        status
      });

      fetchData();

    } catch (err) {

      window.alert(
        err.response?.data?.message || "Unable to update report"
      );

    }

  };

  return (

    <div className="admin-page">

      <div className="admin-heading">

        <div>
          <span className="admin-label">ADMIN PANEL</span>
          <h1>Dashboard</h1>
          <p>Manage users and safety reports.</p>
        </div>

        <button className="refresh-btn" onClick={fetchData}>
          <RefreshCw size={17} /> Refresh
        </button>

      </div>

      <div className="admin-stats">

        <div className="admin-stat-card">
          <Users size={25} />
          <div>
            <h3>{users.length}</h3>
            <p>Total Users</p>
          </div>
        </div>

        <div className="admin-stat-card">
          <ShieldAlert size={25} />
          <div>
            <h3>{reports.length}</h3>
            <p>Total Reports</p>
          </div>
        </div>

        <div className="admin-stat-card">
          <Ban size={25} />
          <div>
            <h3>{users.filter(user => user.isBanned).length}</h3>
            <p>Banned Users</p>
          </div>
        </div>

        <div className="admin-stat-card">
          <CheckCircle size={25} />
          <div>
            <h3>
              {reports.filter(report => report.status === "resolved").length}
            </h3>
            <p>Resolved Reports</p>
          </div>
        </div>

      </div>

      <div className="admin-panel">

        <div className="admin-tabs">

          <button
            className={activeTab === "users" ? "selected-tab" : ""}
            onClick={() => setActiveTab("users")}
          >
            <Users size={17} /> Users
          </button>

          <button
            className={activeTab === "reports" ? "selected-tab" : ""}
            onClick={() => setActiveTab("reports")}
          >
            <ShieldAlert size={17} /> Reports
          </button>

        </div>

        {error && <p className="error-message">{error}</p>}

        {loading ? (
          <p className="admin-loading">Loading dashboard...</p>
        ) : (

          <div className="admin-table-wrapper">

            {activeTab === "users" ? (

              <table className="admin-table">

                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Country</th>
                    <th>Role</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>

                  {users.map(user => (

                    <tr key={user._id}>

                      <td>{user.name}</td>
                      <td>{user.email}</td>
                      <td>{user.country}</td>
                      <td>{user.role}</td>

                      <td>
                        <span className={
                          user.isBanned ? "banned-status" : "active-status"
                        }>
                          {user.isBanned ? "Banned" : "Active"}
                        </span>
                      </td>

                      <td>

                        {user.role !== "admin" && (
                          <button
                            className="table-action-btn"
                            onClick={() => toggleBan(user._id)}
                          >
                            {user.isBanned ? "Unban" : "Ban"}
                          </button>
                        )}

                      </td>

                    </tr>

                  ))}

                </tbody>

              </table>

            ) : (

              <table className="admin-table">

                <thead>
                  <tr>
                    <th>Reporter</th>
                    <th>Reported User</th>
                    <th>Reason</th>
                    <th>Status</th>
                    <th>Update</th>
                  </tr>
                </thead>

                <tbody>

                  {reports.map(report => (

                    <tr key={report._id}>

                      <td>{report.reporter?.name || "Unknown"}</td>

                      <td>{report.reportedUser?.name || "Unknown"}</td>

                      <td>{report.reason}</td>

                      <td>{report.status}</td>

                      <td>

                        <select
                          value={report.status}
                          onChange={(e) =>
                            updateReport(report._id, e.target.value)
                          }
                        >
                          <option value="pending">Pending</option>
                          <option value="reviewed">Reviewed</option>
                          <option value="resolved">Resolved</option>
                        </select>

                      </td>

                    </tr>

                  ))}

                </tbody>

              </table>

            )}

            {(
              activeTab === "users" ? users.length : reports.length
            ) === 0 && (
              <p className="empty-admin">No records found.</p>
            )}

          </div>

        )}

      </div>

    </div>

  );

}

export default Admin;
