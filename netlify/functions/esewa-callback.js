// netlify/functions/esewa-callback.js
// eSewa Payment Callback Handler

const crypto = require('crypto');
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
  // eSewa sends POST with encoded data
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  try {
    // eSewa sends data as application/x-www-form-urlencoded
    const params = new URLSearchParams(event.body);
    const data = Object.fromEntries(params);
    
    // The response is encoded in 'data' field (base64 encoded JSON)
    if (!data.data) {
      return { statusCode: 400, body: 'Invalid callback data' };
    }
    
    const decoded = JSON.parse(Buffer.from(data.data, 'base64').toString());
    
    const { 
      transaction_uuid: orderId, 
      status, 
      total_amount: amount,
      transaction_code: transactionCode 
    } = decoded;
    
    // Verify signature
    const secretKey = process.env.ESEWA_SECRET_KEY || 'YOUR_SECRET_KEY';
    const signedData = `transaction_code=${transactionCode},status=${status},total_amount=${amount},transaction_uuid=${orderId},product_code=${decoded.product_code}`;
    const expectedSignature = crypto.createHmac('sha256', secretKey).update(signedData).digest('base64');
    
    if (data.signature !== expectedSignature) {
      console.error('eSewa signature verification failed');
      return { statusCode: 400, body: 'Invalid signature' };
    }
    
    // Update order status
    const orders = readOrders();
    const orderIndex = orders.findIndex(o => o.id === orderId);
    
    if (orderIndex !== -1) {
      orders[orderIndex].paymentStatus = status === 'COMPLETE' ? 'paid' : 'failed';
      orders[orderIndex].transactionCode = transactionCode;
      orders[orderIndex].paidAt = new Date().toISOString();
      if (status === 'COMPLETE') {
        orders[orderIndex].status = 'confirmed';
      }
      writeOrders(orders);
    }
    
    // Redirect to frontend with status
    const redirectUrl = status === 'COMPLETE' 
      ? `/?payment=success&order=${orderId}`
      : `/?payment=failed&order=${orderId}`;
    
    return {
      statusCode: 302,
      headers: { Location: redirectUrl }
    };
  } catch (err) {
    console.error('eSewa callback error:', err);
    return { statusCode: 500, body: 'Callback processing failed' };
  }
};