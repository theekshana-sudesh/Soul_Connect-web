// Entry point that loads environment variables and starts the HTTP server.

require('dotenv').config();
const app = require('./app');

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`SoulConnect backend listening on http://localhost:${PORT}`);
});
