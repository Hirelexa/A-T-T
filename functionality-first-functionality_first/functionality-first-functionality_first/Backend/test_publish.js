(async () => {
  const base = 'http://localhost:4000';
  const testUser = { name: 'CI Test', email: 'test+ci@local.test', password: 'password123' };
  const trip = { basics: { title: 'CI Test Trip', destination: 'Testland' }, packages: [], days: [], checkout: {} };

  try {
    console.log('Signing up...');
    let r = await fetch(base + '/api/signup', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(testUser),
    });
    console.log('Signup status', r.status);
    let setCookie = r.headers.get('set-cookie');
    if (!setCookie) {
      console.log('No set-cookie from signup, trying signin...');
      r = await fetch(base + '/api/signin', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email: testUser.email, password: testUser.password }),
      });
      console.log('Signin status', r.status);
      setCookie = r.headers.get('set-cookie');
    }

    if (!setCookie) {
      console.error('Failed to obtain auth cookie from signup/signin');
      const text = await r.text();
      console.error('Body:', text);
      process.exit(1);
    }

    const cookie = setCookie.split(';')[0];
    console.log('Using cookie:', cookie);

    console.log('Posting trip...');
    const p = await fetch(base + '/api/trips', {
      method: 'POST',
      headers: { 'content-type': 'application/json', cookie },
      body: JSON.stringify(trip),
    });
    console.log('Trips POST status', p.status);
    const body = await p.text();
    console.log('Response body:', body);
  } catch (err) {
    console.error('Error during test:', err);
    process.exit(1);
  }
})();
