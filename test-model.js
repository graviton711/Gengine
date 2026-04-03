const fetch = require('node-fetch');

async function testModel() {
  console.log('--- TESTING: gemini-3.1-flash-lite-preview ---');
  try {
    const res = await fetch('https://gemini-multiple-key.vercel.app/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer graviton711'
      },
      body: JSON.stringify({
        model: 'gemini-3.1-flash-lite-preview',
        messages: [{ role: 'user', content: 'Say something specific' }]
      })
    });

    const status = res.status;
    const data = await res.json();

    if (status === 200) {
      console.log('STATUS: SUCCESS (200)');
      console.log('RESPONSE:', data.choices[0].message.content);
    } else {
      console.log('STATUS: FAILED (' + status + ')');
      console.log('ERROR:', data);
    }
  } catch (e) {
    console.log('FATAL_ERROR:', e.message);
  }
}

testModel();
