// netlify/functions/save-category.js
const fs = require('fs');
const path = require('path');

const DATA_FILE = path.join(__dirname, '..', '..', 'public', 'data.json');

function readData() {
  try {
    return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  } catch {}
  return { categories: [] };
}

function writeData(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  try {
    const { id, category } = JSON.parse(event.body);
    const data = readData();
    
    if (id) {
      const index = data.categories.findIndex(c => c.id === id);
      if (index === -1) {
        return { statusCode: 404, body: JSON.stringify({ error: 'Category not found' }) };
      }
      data.categories[index] = { ...data.categories[index], ...category, id };
    } else {
      const newCategory = { 
        ...category, 
        id: 'cat_' + Date.now().toString(36) 
      };
      data.categories.push(newCategory);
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