// netlify/functions/create-esewa-payment.js
// eSewa Payment Integration
// Documentation: https://developer.esewa.com.np/

const crypto = require('crypto');

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  try {
    const { order, config } = JSON.parse(event.body);
    
    const merchantId = config.merchantId || process.env.ESEWA_MERCHANT_ID || 'YOUR_MERCHANT_ID';
    const secretKey = config.secretKey || process.env.ESEWA_SECRET_KEY || 'YOUR_SECRET_KEY';
    
    // eSewa test credentials (replace with yours)
    // Merchant ID: ePay_Test
    // Secret Key: 8gBm/:&EnhH.1/q
    
    const amount = order.total;
    const taxAmount = order.tax;
    const serviceCharge = 0;
    const deliveryCharge = order.delivery;
    const totalAmount = amount; // eSewa expects total including tax/delivery
    
    const transactionUuid = order.id;
    const productCode = merchantId;
    
    // Create signature
    // Format: total_amount,transaction_uuid,product_code
    const signedData = `total_amount=${totalAmount},transaction_uuid=${transactionUuid},product_code=${productCode}`;
    const signature = crypto.createHmac('sha256', secretKey).update(signedData).digest('base64');
    
    // eSewa test URL: https://rc-epay.esewa.com.np/api/epay/main/v2/form
    // Production URL: https://epay.esewa.com.np/api/epay/main/v2/form
    const esewaUrl = process.env.ESEWA_ENV === 'production' 
      ? 'https://epay.esewa.com.np/api/epay/main/v2/form'
      : 'https://rc-epay.esewa.com.np/api/epay/main/v2/form';
    
    const formHtml = `
      <form id="esewaForm" action="${esewaUrl}" method="POST">
        <input type="hidden" name="amount" value="${amount}">
        <input type="hidden" name="tax_amount" value="${taxAmount}">
        <input type="hidden" name="total_amount" value="${totalAmount}">
        <input type="hidden" name="transaction_uuid" value="${transactionUuid}">
        <input type="hidden" name="product_code" value="${productCode}">
        <input type="hidden" name="product_service_charge" value="${serviceCharge}">
        <input type="hidden" name="product_delivery_charge" value="${deliveryCharge}">
        <input type="hidden" name="success_url" value="${process.env.SITE_URL || 'https://yoursite.netlify.app'}/?payment=success&order=${order.id}">
        <input type="hidden" name="failure_url" value="${process.env.SITE_URL || 'https://yoursite.netlify.app'}/?payment=failed&order=${order.id}">
        <input type="hidden" name="signed_field_names" value="total_amount,transaction_uuid,product_code">
        <input type="hidden" name="signature" value="${signature}">
      </form>
      <script>document.getElementById('esewaForm').submit();</script>
    `;
    
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ success: true, formHtml })
    };
  } catch (err) {
    console.error('eSewa payment error:', err);
    return { statusCode: 500, body: JSON.stringify({ error: err.message }) };
  }
};