require('dotenv').config();
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const Hub = require('./models/Hub');
const Customer = require('./models/Customer');

async function seed() {
  try {
    await connectDB();

    const hubs = [
      { name: 'Ahmedabad Central Hub', code: 'AMD', city: 'Ahmedabad', isOperational: true },
      { name: 'Surat Express Hub', code: 'SUR', city: 'Surat', isOperational: true },
      { name: 'Vadodara Depot', code: 'BRC', city: 'Vadodara', isOperational: false },
    ];

    for (const hub of hubs) {
      await Hub.findOneAndUpdate({ code: hub.code }, hub, { upsert: true, new: true });
    }
    console.log('Seeded 3 hubs (including 1 non-operational hub).');

    const agentPassword = await bcrypt.hash('agent123', 10);
    await Customer.findOneAndUpdate(
      { email: 'agent@swiftparcel.com' },
      {
        name: 'SwiftParcel Agent',
        email: 'agent@swiftparcel.com',
        password: agentPassword,
        role: 'agent',
      },
      { upsert: true, new: true }
    );
    console.log('Seeded agent account: agent@swiftparcel.com / agent123');

    const customerPassword = await bcrypt.hash('customer123', 10);
    await Customer.findOneAndUpdate(
      { email: 'customer@swiftparcel.com' },
      {
        name: 'Demo Customer',
        email: 'customer@swiftparcel.com',
        password: customerPassword,
        role: 'customer',
      },
      { upsert: true, new: true }
    );
    console.log('Seeded demo customer: customer@swiftparcel.com / customer123');

    await mongoose.disconnect();
    console.log('Seed complete.');
  } catch (err) {
    console.error('Seed error:', err.message);
    process.exit(1);
  }
}

seed();
