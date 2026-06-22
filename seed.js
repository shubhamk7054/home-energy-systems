require('dotenv').config();
const mongoose = require('mongoose');
const EnergyReading = require('./models/EnergyReading');
const Device = require('./models/Device');
const User = require('./models/User');

async function seed() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('Connected to MongoDB');

  // Clear existing data
  await EnergyReading.deleteMany({});
  await Device.deleteMany({});
  console.log('Cleared existing data');

  // Create demo user if not exists
  let user = await User.findOne({ email: 'demo@energy.com' });
  if (!user) {
    user = await User.create({
      name: 'Demo User',
      email: 'demo@energy.com',
      password: 'demo1234'
    });
    console.log('Created demo user: demo@energy.com / demo1234');
  }

  // Create devices
  const devices = await Device.insertMany([
    { name: 'Solar Panels', type: 'solar_panel', location: 'Roof', ratedWatts: 5000, user: user._id },
    { name: 'Home Battery', type: 'battery', location: 'Garage', ratedWatts: 10000, user: user._id },
    { name: 'Main Meter', type: 'meter', location: 'Entry', user: user._id },
    { name: 'Air Conditioner', type: 'appliance', location: 'Living Room', ratedWatts: 2000, user: user._id },
    { name: 'EV Charger', type: 'appliance', location: 'Garage', ratedWatts: 7400, user: user._id }
  ]);
  console.log(`Created ${devices.length} devices`);

  // Generate 30 days of hourly readings
  const readings = [];
  const now = new Date();
  const sources = ['solar', 'grid', 'battery'];

  for (let day = 30; day >= 0; day--) {
    for (let hour = 0; hour < 24; hour++) {
      const date = new Date(now);
      date.setDate(date.getDate() - day);
      date.setHours(hour, Math.floor(Math.random() * 60), 0, 0);

      // Realistic usage patterns: low at night, high midday
      const baseUsage = hour >= 6 && hour <= 22
        ? 800 + Math.sin((hour - 6) * Math.PI / 16) * 1500
        : 200;
      const watts = Math.max(50, baseUsage + (Math.random() - 0.5) * 400);

      // Solar peaks midday
      const solarGeneration = (hour >= 8 && hour <= 18)
        ? Math.max(0, 2000 * Math.sin((hour - 8) * Math.PI / 10) + (Math.random() - 0.5) * 300)
        : 0;

      const source = solarGeneration > watts ? 'solar' : (Math.random() > 0.3 ? 'grid' : 'battery');
      const batteryLevel = 40 + Math.random() * 60;

      readings.push({
        watts: Math.round(watts),
        source,
        batteryLevel: Math.round(batteryLevel),
        solarGeneration: Math.round(solarGeneration),
        gridConsumption: source === 'grid' ? Math.round(watts) : 0,
        timestamp: date
      });
    }
  }

  await EnergyReading.insertMany(readings);
  console.log(`Inserted ${readings.length} energy readings`);
  console.log('\nSeed complete! Run: npm start');
  process.exit(0);
}

seed().catch(err => { console.error(err); process.exit(1); });
