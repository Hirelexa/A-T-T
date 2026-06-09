(async () => {
  const base = 'http://localhost:4000';
  const user = { name: 'API Test', email: 'test+api@local.test', password: 'password123' };
  try {
    // signup/signin
    await fetch(base + '/api/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(user) });
    const signin = await fetch(base + '/api/signin', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: user.email, password: user.password }) });
    const sc = signin.headers.get('set-cookie') || '';
    const cookie = sc.split(';')[0];
    console.log('cookie:', cookie);

    // create trip
    const create = await fetch(base + '/api/trips', { method: 'POST', headers: { 'content-type': 'application/json', cookie }, body: JSON.stringify({ basics: { title: 'Endpoint Test', destination: 'Nowhere' } }) });
    console.log('create status', create.status);
    const created = await create.json();
    console.log('created id', created.trip?._id);
    const id = created.trip?._id;

    // list trips
    const list = await fetch(base + '/api/trips', { headers: { cookie } });
    console.log('list status', list.status);
    console.log(await list.json());

    // get trip
    const get = await fetch(base + '/api/trips/' + id, { headers: { cookie } });
    console.log('get status', get.status);
    console.log(await get.json());

    // update trip
    const upd = await fetch(base + '/api/trips/' + id, { method: 'PUT', headers: { 'content-type': 'application/json', cookie }, body: JSON.stringify({ basics: { title: 'Updated Title', destination: 'Nowhere' } }) });
    console.log('update status', upd.status);
    console.log(await upd.json());

    // delete
    const del = await fetch(base + '/api/trips/' + id, { method: 'DELETE', headers: { cookie } });
    console.log('delete status', del.status);
    console.log(await del.json());
  } catch (err) {
    console.error(err);
  }
})();
