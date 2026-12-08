import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from '../api';
import { useAuth } from '../context/AuthContext';
import ParcelCard from '../components/ParcelCard';

const STATUS_FILTERS = ['all', 'booked', 'in-transit', 'out-for-delivery', 'delivered', 'cancelled'];

export default function MyParcelsPage() {
  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('all');

  const { logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    async function fetchMyParcels() {
      setLoading(true);
      setError('');
      try {
        const res = await apiRequest('/parcels/my');
        setParcels(res.data || []);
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
    fetchMyParcels();
  }, [logout, navigate]);

  async function handleCancel(parcelId) {
    setError('');
    try {
      const res = await apiRequest(`/parcels/${parcelId}/cancel`, {
        method: 'PATCH',
      });
      setParcels((prev) =>
        prev.map((item) => (item._id === parcelId ? res.data : item))
      );
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/login');
        return;
      }
      setError(err.message);
    }
  }

  const filteredParcels =
    selectedStatus === 'all'
      ? parcels
      : parcels.filter((p) => p.status === selectedStatus);

  return (
    <div className="container">
      <h2>My Parcels</h2>

      <div className="filter-bar">
        {STATUS_FILTERS.map((status) => (
          <button
            key={status}
            type="button"
            className={`filter-btn ${selectedStatus === status ? 'active' : ''}`}
            onClick={() => setSelectedStatus(status)}
          >
            {status}
          </button>
        ))}
      </div>

      {loading && <p>Loading parcels...</p>}
      {error && <div className="alert alert-error">{error}</div>}

      {!loading && !error && filteredParcels.length === 0 && (
        <div className="card">No parcels found for this filter.</div>
      )}

      <div className="parcel-grid">
        {filteredParcels.map((parcel) => (
          <ParcelCard
            key={parcel._id}
            trackingId={parcel.trackingId}
            destinationCity={parcel.destinationCity}
            weightKg={parcel.weightKg}
            serviceType={parcel.serviceType}
            status={parcel.status}
            charge={parcel.charge}
            onCancel={() => handleCancel(parcel._id)}
          />
        ))}
      </div>
    </div>
  );
}
