const http = require('http');

function req(path, method, headers, body, cb) {
  const opts = { host: 'localhost', port: 3000, path, method,
    headers: { ...headers, ...(body ? { 'Content-Length': Buffer.byteLength(body) } : {}) }
  };
  const t = setTimeout(() => cb('TIMEOUT'), 8000);
  const r = http.request(opts, res => {
    clearTimeout(t); let d = '';
    res.on('data', c => d += c);
    res.on('end', () => cb(null, res.statusCode, d));
  });
  r.on('error', e => { clearTimeout(t); cb(e.message); });
  if (body) r.write(body);
  r.end();
}

const CT = { 'Content-Type': 'application/json' };
console.log('Testing account school scoping...\n');

// Create an account tagged to greenview-primary
const acc = JSON.stringify({
  id: 'acc_gv_teacher_001',
  name: 'Mary Chikowero',
  email: 'mary.chikowero@greenview.edu',
  role: 'Teacher',
  initials: 'MC',
  avatarColor: 'bg-emerald-600 text-white',
  schoolId: 'greenview-primary',
  accountType: 'staff',
  subscriptionPlan: 'standard',
  subscriptionExpiry: '2027-12-31',
  registeredAt: new Date().toISOString()
});

req('/api/accounts', 'POST', { ...CT, 'x-school-id': 'greenview-primary' }, acc, (e, code, body) => {
  if (e) return console.error('Save err:', e);
  const r = JSON.parse(body);
  console.log('1. Save teacher to Greenview:', r.success ? 'OK' : 'FAIL: ' + body);

  // Load as Greenview — should see Mary
  req('/api/load-all', 'GET', { 'x-school-id': 'greenview-primary' }, null, (e2, c2, b2) => {
    if (e2) return console.error('Load err:', e2);
    const d = JSON.parse(b2);
    const hasMary = d.accounts?.some(a => a.name === 'Mary Chikowero');
    console.log('2. Greenview sees Mary:', hasMary ? '✅ YES (correct)' : '❌ NO (scoping broken)');
    console.log('   Greenview accounts:', d.accounts?.length);

    // Load as St Johns — should NOT see Mary
    req('/api/load-all', 'GET', { 'x-school-id': 'stjohns-high' }, null, (e3, c3, b3) => {
      if (e3) return console.error('Load err:', e3);
      const d3 = JSON.parse(b3);
      const hasMary3 = d3.accounts?.some(a => a.name === 'Mary Chikowero');
      console.log('3. St Johns sees Mary:', hasMary3 ? '❌ YES (isolation BROKEN)' : '✅ NO (correctly isolated)');
      console.log('   St Johns accounts:', d3.accounts?.length);

      // Verify the DB viewer shows the correct schoolid
      req('/api/db-view/users?search=Mary', 'GET', { 'x-school-id': 'greenview-primary' }, null, (e4, c4, b4) => {
        if (e4) return console.error('DB view err:', e4);
        const rows = JSON.parse(b4).rows || [];
        if (rows.length > 0) {
          console.log('4. DB row schoolid:', rows[0].schoolid, '==', 'greenview-primary', rows[0].schoolid === 'greenview-primary' ? '✅' : '❌');
          console.log('   DB row name:', rows[0].name);
          console.log('   DB row role:', rows[0].role);
        } else {
          console.log('4. No rows found in DB yet (may need reload)');
        }

        // Cleanup
        req('/api/accounts/acc_gv_teacher_001', 'DELETE', { 'x-school-id': 'greenview-primary' }, null, () => {
          console.log('\n5. Cleanup: test account deleted');
          console.log('\n✅ Account scoping test complete');
        });
      });
    });
  });
});
