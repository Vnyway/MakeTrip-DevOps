const app = require('./app');
const { port, nodeEnv } = require('./config/env');

app.listen(port, '0.0.0.0', () => {
  console.log(`MakeTrip API is running on port ${port} (${nodeEnv})`);
});
