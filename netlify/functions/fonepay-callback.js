// netlify/functions/fonepay-callback.js
// Fonepay Payment Callback Handler

const fs = require('fs');
const path = require('path');

const ORDERS_FILE = path.join(__dirname, '..', '..', 'orders.json');
const paymentSessions = new Map();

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
    // Fonepay sends callback with payment status
    const body = JSON.parse(event.body);
    
    const { orderId, status, transactionId, amount } = body;
    
    // Update session
    const session = paymentSessions.get(orderId);
    if (session) {
      session.status = status;
    }
    
    // Find and update order
    const orders = readOrders();
    const orderIndex = orders.findIndex(o => o.id === session?.orderId);
    
    if (orderIndex !== -1) {
      orders[orderIndex].paymentStatus = status === 'SUCCESS' ? 'paid' : 'failed';
      orders[orderIndex].transactionCode = transactionId;
      orders[orderIndex].paidAt = new Date().toISOString();
      if (status === 'SUCCESS') {
        orders[orderIndex].status = 'confirmed';
      }
      writeOrders(orders);
    }
    
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ success: true })
    };
  } catch (err) {
    console.error('Fonepay callback error:', err);
    return { statusCode: 500, body: JSON.stringify({ error: err.message }) };
  }
};