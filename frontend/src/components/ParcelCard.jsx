export default function ParcelCard({
  trackingId,
  destinationCity,
  weightKg,
  serviceType,
  status,
  charge,
  onCancel,
}) {
  return (
    <div className="card">
      <div className="parcel-header">
        <span className="tracking-id">
          {trackingId}
          {serviceType === 'express' && <span className="tag-express">EXPRESS</span>}
        </span>
        <span className={`badge badge-${status}`}>{status}</span>
      </div>

      <div className="parcel-details">
        <p><strong>Destination:</strong> {destinationCity}</p>
        <p><strong>Weight:</strong> {weightKg} kg</p>
        <p><strong>Service:</strong> {serviceType}</p>
        <p><strong>Charge:</strong> ₹{charge}</p>
      </div>

      {status === 'booked' && onCancel && (
        <button type="button" className="btn btn-sm btn-danger" onClick={onCancel}>
          Cancel Parcel
        </button>
      )}
    </div>
  );
}
