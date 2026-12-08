import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from '../api';
import { useAuth } from '../context/AuthContext';

const NEXT_STATUS = {
  booked: 'in-transit',
  'in-transit': 'out-for-delivery',
  'out-for-delivery': 'delivered',
};

export default function AgentPanel() {
  const [parcels, setParcels] = useState([]);
  const [hubs, setHubs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const { logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    async function loadAgentData() {
      setLoading(true);
      setError('');
      try {
        const [parcelsRes, hubsRes] = await Promise.all([
          apiRequest('/parcels'),
          apiRequest('/hubs'),
        ]);
        setParcels(parcelsRes.data || []);
        setHubs(hubsRes.data || []);
      } catch (err) {
        if (err.status === 401) {
          logout();
          navigate('/login');
          return;
        }
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    loadAgentData();
  }, [logout, navigate]);

  async function handleAdvanceStatus(parcelId, nextStatus) {
    setError('');
    try {
      const res = await apiRequest(`/parcels/${parcelId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      setParcels((prev) => prev.map((p) => (p._id === parcelId ? res.data : p)));
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/login');
        return;
      }
      setError(err.message);
    }
  }

  async function handleToggleHub(hub) {
    setError('');
    try {
      const res = await apiRequest(`/hubs/${hub._id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isOperational: !hub.isOperational }),
      });
      setHubs((prev) => prev.map((h) => (h._id === hub._id ? res.data : h)));
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/login');
        return;
      }
      setError(err.message);
    }
  }

  return (
    <div className="container">
      <h2>Agent Panel</h2>
      {loading && <p>Loading agent dashboard...</p>}
      {error && <div className="alert alert-error">{error}</div>}

      <div className="card">
        <h3>Manage Parcels</h3>
        <table className="table">
          <thead>
            <tr>
              <th>Tracking ID</th>
              <th>Origin Hub</th>
              <th>Destination</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {parcels.map((parcel) => {
              const next = NEXT_STATUS[parcel.status];
              return (
                <tr key={parcel._id}>
                  <td>{parcel.trackingId}</td>
                  <td>{parcel.originHubId?.code || '-'}</td>
                  <td>{parcel.destinationCity}</td>
                  <td>
                    <span className={`badge badge-${parcel.status}`}>{parcel.status}</span>
                  </td>
                  <td>
                    {next ? (
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => handleAdvanceStatus(parcel._id, next)}
                      >
                        Mark {next}
                      </button>
                    ) : (
                      <span>No action</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="card">
        <h3>Manage Hubs</h3>
        <table className="table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Code</th>
              <th>City</th>
              <th>Operational</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {hubs.map((hub) => (
              <tr key={hub._id}>
                <td>{hub.name}</td>
                <td>{hub.code}</td>
                <td>{hub.city}</td>
                <td>{hub.isOperational ? 'Yes' : 'No'}</td>
                <td>
                  <button
                    type="button"
                    className="btn btn-sm btn-secondary"
                    onClick={() => handleToggleHub(hub)}
                  >
                    {hub.isOperational ? 'Disable' : 'Enable'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
