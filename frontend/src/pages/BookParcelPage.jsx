import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from '../api';
import { useAuth } from '../context/AuthContext';

export default function BookParcelPage() {
  const [hubs, setHubs] = useState([]);
  const [originHubId, setOriginHubId] = useState('');
  const [destinationCity, setDestinationCity] = useState('');
  const [weightKg, setWeightKg] = useState('1');
  const [serviceType, setServiceType] = useState('standard');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [bookedTrackingId, setBookedTrackingId] = useState('');

  const { logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    async function loadHubs() {
      try {
        const res = await apiRequest('/hubs');
        setHubs(res.data || []);
        const firstOperational = (res.data || []).find((h) => h.isOperational);
        if (firstOperational) {
          setOriginHubId(firstOperational._id);
        }
      } catch (err) {
        setError(err.message);
      }
    }
    loadHubs();
  }, []);

  const numericWeight = Number(weightKg) > 0 ? Number(weightKg) : 0;
  const baseCharge = 50 + 20 * numericWeight;
  const estimatedCharge = Math.round(serviceType === 'express' ? baseCharge * 1.5 : baseCharge);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setBookedTrackingId('');
    setSubmitting(true);

    try {
      const res = await apiRequest('/parcels', {
        method: 'POST',
        body: JSON.stringify({
          originHubId,
          destinationCity,
          weightKg: Number(weightKg),
          serviceType,
        }),
      });

      setBookedTrackingId(res.data.trackingId);
      setDestinationCity('');
      setWeightKg('1');
      setServiceType('standard');
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/login');
        return;
      }
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="container">
      <div className="card">
        <h2>Book a Parcel</h2>

        {error && <div className="alert alert-error">{error}</div>}
        {bookedTrackingId && (
          <div className="alert alert-success">
            Parcel booked successfully! Your Tracking ID: <strong>{bookedTrackingId}</strong>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="originHub">Origin Hub</label>
            <select
              id="originHub"
              value={originHubId}
              onChange={(e) => setOriginHubId(e.target.value)}
              required
            >
              <option value="">-- Select Origin Hub --</option>
              {hubs.map((hub) => (
                <option key={hub._id} value={hub._id}>
                  {hub.name} ({hub.code}) - {hub.city} {hub.isOperational ? '' : '[Non-Operational]'}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="destinationCity">Destination City</label>
            <input
              id="destinationCity"
              type="text"
              placeholder="e.g. Mumbai"
              value={destinationCity}
              onChange={(e) => setDestinationCity(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="weightKg">Weight (kg)</label>
            <input
              id="weightKg"
              type="number"
              step="0.1"
              min="0.1"
              max="50"
              value={weightKg}
              onChange={(e) => setWeightKg(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="serviceType">Service Type</label>
            <select
              id="serviceType"
              value={serviceType}
              onChange={(e) => setServiceType(e.target.value)}
            >
              <option value="standard">Standard</option>
              <option value="express">Express (1.5x)</option>
            </select>
          </div>

          <div className="estimate-box">
            Estimated Charge: ₹{estimatedCharge}
          </div>

          <button type="submit" className="btn" disabled={submitting}>
            {submitting ? 'Booking...' : 'Book Parcel'}
          </button>
        </form>
      </div>
    </div>
  );
}
