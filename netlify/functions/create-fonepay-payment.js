// netlify/functions/create-fonepay-payment.js
// Fonepay Payment Integration
// Documentation: https://developer.fonepay.com/

const crypto = require('crypto');

// In-memory storage for payment sessions (use Redis/database in production)
const paymentSessions = new Map();

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  try {
    const { order, config } = JSON.parse(event.body);
    
    const merchantId = config.merchantId || process.env.FONEPAY_MERCHANT_ID || 'YOUR_MERCHANT_ID';
    const secretKey = config.secretKey || process.env.FONEPAY_SECRET_KEY || 'YOUR_SECRET_KEY';
    const appId = config.appId || process.env.FONEPAY_APP_ID || 'YOUR_APP_ID';
    
    const amount = order.total;
    const orderId = order.id;
    const paymentId = 'FP_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    
    // Fonepay QR generation (simplified - use actual API in production)
    // Test environment: https://merchantapi.fonepay.com
    // Production: https://merchantapi.fonepay.com
    
    const payload = {
      merchantId,
      appId,
      orderId: paymentId,
      amount: amount,
      currency: 'NPR',
      description: `Order ${orderId}`,
      callbackUrl: `${process.env.SITE_URL || 'https://yoursite.netlify.app'}/.netlify/functions/fonepay-callback`,
      redirectUrl: `${process.env.SITE_URL || 'https://yoursite.netlify.app'}/?payment=completed&order=${orderId}`
    };
    
    // Generate signature for Fonepay
    const signString = `${merchantId}${paymentId}${amount}NPR${secretKey}`;
    const signature = crypto.createHash('sha256').update(signString).digest('hex');
    
    // Store session for status polling
    paymentSessions.set(paymentId, {
      orderId,
      status: 'PENDING',
      amount,
      createdAt: Date.now()
    });
    
    // Clean up old sessions (older than 30 minutes)
    const now = Date.now();
    for (const [key, session] of paymentSessions.entries()) {
      if (now - session.createdAt > 30 * 60 * 1000) {
        paymentSessions.delete(key);
      }
    }
    
    // Generate QR code data (Fonepay format)
    const qrData = JSON.stringify({
      merchantId,
      orderId: paymentId,
      amount,
      currency: 'NPR'
    });
    
    // QR code image URL (using a QR code service)
    const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(qrData)}`;
    
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        success: true, 
        paymentId, 
        qrCode: qrCodeUrl,
        deeplink: `fonepay://pay?merchantId=${merchantId}&orderId=${paymentId}&amount=${amount}`
      })
    };
  } catch (err) {
    console.error('Fonepay payment error:', err);
    return { statusCode: 500, body: JSON.stringify({ error: err.message }) };
  }
};