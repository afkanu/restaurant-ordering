// netlify/functions/save-menu-item.js
const fs = require('fs');
const path = require('path');

const DATA_FILE = path.join(__dirname, '..', '..', 'public', 'data.json');

function readData() {
  try {
    return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  } catch {}
  return { menu: [], categories: [] };
}

function writeData(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  try {
    const { id, item } = JSON.parse(event.body);
    const data = readData();
    
    if (id) {
      // Update existing
      const index = data.menu.findIndex(m => m.id === id);
      if (index === -1) {
        return { statusCode: 404, body: JSON.stringify({ error: 'Item not found' }) };
      }
      data.menu[index] = { ...data.menu[index], ...item, id };
    } else {
      // Create new
      const newItem = { 
        ...item, 
        id: 'item_' + Date.now().toString(36) + Math.random().toString(36).substr(2, 5) 
      };
      data.menu.push(newItem);
    }
    
    writeData(data);
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ success: true })
    };
  } catch (err) {
    return { statusCode: 500, body: JSON.stringify({ error: err.message }) };
  }
};