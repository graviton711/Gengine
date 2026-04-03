const fetch = require('node-fetch'); // Ensure it works in all node environments

async function test() {
  try {
    const res = await fetch('https://gemini-multiple-key.vercel.app/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer graviton711'
      },
      body: JSON.stringify({
        model: 'gemma-3-27b-it',
        messages: [{ role: 'user', content: 'Say hello' }]
      })
    });
    const text = await res.text();
    console.log('STATUS:', res.status);
    console.log('RESPONSE:', text);
  } catch (e) {
    console.log('ERROR:', e.message);
  }
}
test();
