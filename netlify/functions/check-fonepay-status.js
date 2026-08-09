// netlify/functions/check-fonepay-status.js
// Check Fonepay Payment Status

// In-memory storage (shared with create-fonepay-payment)
const paymentSessions = new Map();

exports.handler = async (event) => {
  if (event.httpMethod !== 'GET') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  try {
    const paymentId = event.queryStringParameters?.paymentId;
    
    if (!paymentId) {
      return { statusCode: 400, body: JSON.stringify({ error: 'Missing paymentId' }) };
    }
    
    const session = paymentSessions.get(paymentId);
    
    if (!session) {
      return { statusCode: 404, body: JSON.stringify({ error: 'Payment session not found' }) };
    }
    
    // In production, call Fonepay API to check actual status
    // For demo, simulate status progression
    const elapsed = Date.now() - session.createdAt;
    
    let status = session.status;
    if (status === 'PENDING' && elapsed > 10000) {
      // Simulate payment completion after 10 seconds for demo
      status = 'SUCCESS';
      session.status = 'SUCCESS';
    }
    
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        status, 
        paymentId,
        orderId: session.orderId
      })
    };
  } catch (err) {
    return { statusCode: 500, body: JSON.stringify({ error: err.message }) };
  }
};