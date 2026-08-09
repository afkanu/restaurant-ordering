// netlify/functions/place-order.js
const fs = require('fs');
const path = require('path');

const ORDERS_FILE = path.join(__dirname, '..', '..', 'orders.json');

function readOrders() {
  try {
    if (fs.existsSync(ORDERS_FILE)) {
      return JSON.parse(fs.readFileSync(ORDERS_FILE, 'utf8'));
    }
  } catch {}
  return [];
}

function writeOrders(orders) {
  fs.writeFileSync(ORDERS_FILE, JSON.stringify(orders, null, 2));
}

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  try {
    const order = JSON.parse(event.body);
    
    // Validate required fields
    if (!order.id || !order.tableId || !order.customerName || !order.items || !order.total) {
      return { statusCode: 400, body: JSON.stringify({ error: 'Missing required fields' }) };
    }

    const orders = readOrders();
    orders.unshift(order); // Add to beginning
    writeOrders(orders);

    // In production: send notification email/SMS, notify kitchen, etc.
    console.log('New order placed:', order.id);

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ success: true, orderId: order.id })
    };
  } catch (err) {
    return { statusCode: 500, body: JSON.stringify({ error: err.message }) };
  }
};