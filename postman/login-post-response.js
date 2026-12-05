// Paste into the "Post-response" (Tests) tab of the Login requests.

// --- Login as rider ---
pm.test('Status is 200', () => pm.response.to.have.status(200));
pm.test('Returns a token', () => pm.expect(pm.response.json().token).to.be.a('string'));
pm.collectionVariables.set('riderToken', pm.response.json().token);

// --- Login as admin (second request; use this line instead) ---
// pm.collectionVariables.set('adminToken', pm.response.json().token);


// Register (success):         pm.test('Status is 201', () => pm.response.to.have.status(201));
// Register same email again:  pm.test('Status is 409', () => pm.response.to.have.status(409));
// Login wrong password:       pm.test('Status is 401', () => pm.response.to.have.status(401));
// GET /api/users/me no token: pm.test('Status is 401', () => pm.response.to.have.status(401));
// Rider on admin route:       pm.test('Status is 403', () => pm.response.to.have.status(403));
