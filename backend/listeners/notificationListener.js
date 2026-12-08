const parcelEvents = require('../events/parcelEvents');

parcelEvents.on('parcel-booked', ({ trackingId, destinationCity, customerEmail }) => {
  try {
    console.log(
      `[NOTIFY] start [${new Date().toISOString()}] Sending SMS/email to ${customerEmail} for ${trackingId} (${destinationCity})`
    );

    setTimeout(() => {
      try {
        console.log(
          `[NOTIFY] done [${new Date().toISOString()}] Notification delivered to ${customerEmail} for ${trackingId}`
        );
      } catch (err) {
        console.error('[NOTIFY] error during delivery:', err.message);
      }
    }, 2000);
  } catch (err) {
    console.error('[NOTIFY] listener error:', err.message);
  }
});

parcelEvents.on('error', (err) => {
  console.error('[NOTIFY] emitter error:', err.message);
});
