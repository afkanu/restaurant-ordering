// netlify/functions/update-order-status.js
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
    const { id, status } = JSON.parse(event.body);
    const validStatuses = ['pending', 'confirmed', 'preparing', 'ready', 'delivered', 'cancelled'];
    
    if (!id || !validStatuses.includes(status)) {
      return { statusCode: 400, body: JSON.stringify({ error: 'Invalid order ID or status' }) };
    }

    const orders = readOrders();
    const index = orders.findIndex(o => o.id === id);
    if (index === -1) {
      return { statusCode: 404, body: JSON.stringify({ error: 'Order not found' }) };
    }

    orders[index].status = status;
    orders[index].updatedAt = new Date().toISOString();
    writeOrders(orders);

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ success: true })
    };
  } catch (err) {
    return { statusCode: 500, body: JSON.stringify({ error: err.message }) };
  }
};