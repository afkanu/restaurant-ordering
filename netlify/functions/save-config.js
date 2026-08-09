// netlify/functions/save-config.js
const fs = require('fs');
const path = require('path');

const DATA_FILE = path.join(__dirname, '..', '..', 'public', 'data.json');

function writeData(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  try {
    const config = JSON.parse(event.body);
    // Validate required structure
    if (!config.restaurant || !config.menu || !config.categories || !config.tables || !config.paymentMethods) {
      return { statusCode: 400, body: JSON.stringify({ error: 'Invalid config structure' }) };
    }
    
    writeData(config);
    
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ success: true })
    };
  } catch (err) {
    return { statusCode: 500, body: JSON.stringify({ error: err.message }) };
  }
};