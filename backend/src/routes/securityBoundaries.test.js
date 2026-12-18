const test = require('node:test');
const assert = require('node:assert/strict');
const { mock } = require('node:test');
const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Student = require('../models/Student');
const Wallet = require('../modules/finance/models/Wallet');
const authRoutes = require('./auth');
const studentRoutes = require('./students');
const teacherRoutes = require('./teachers');
const healthRoutes = require('../modules/health/routes/healthRoutes');
const financeRoutes = require('../modules/finance/routes/financeRoutes');

const startApp = () => new Promise(resolve => {
  const app = express();
  app.use(express.json());
  app.use('/auth', authRoutes);
  app.use('/students', studentRoutes);
  app.use('/teachers', teacherRoutes);
  app.use('/health', healthRoutes);
  app.use('/finance', financeRoutes);
  const server = app.listen(0, '127.0.0.1', () => resolve({ server, base: `http://127.0.0.1:${server.address().port}` }));
});

const withServer = fn => async () => {
  const { server, base } = await startApp();
  try { await fn(base); } finally { server.close(); }
};

const mockUser = role => {
  const user = { _id: `${role}-1`, role, isActive: true, email: `${role}@example.test` };
  const verify = mock.method(jwt, 'verify', () => ({ id: user._id }));
  const lookup = mock.method(User, 'findById', () => ({ select: async () => user }));
  return () => { verify.mock.restore(); lookup.mock.restore(); };
};

test('parents cannot download the whole student CSV or alumni directory', withServer(async base => {
  const restore = mockUser('parent');
  try {
    const exportResponse = await fetch(`${base}/students/export/csv`, { headers: { authorization: 'Bearer test' } });
    const alumniResponse = await fetch(`${base}/students/alumni/directory`, { headers: { authorization: 'Bearer test' } });
    assert.equal(exportResponse.status, 403);
    assert.equal(alumniResponse.status, 403);
  } finally { restore(); }
}));

test('only administrators can provision generic, student, and teacher accounts', withServer(async base => {
  const requests = [
    { role: 'headteacher', path: '/auth/', body: { password: 'short' } },
    { role: 'registrar', path: '/students/', body: { password: 'short' } },
    { role: 'director-of-studies', path: '/teachers/', body: { password: 'short' } },
  ];

  for (const request of requests) {
    const restore = mockUser(request.role);
    try {
      const response = await fetch(`${base}${request.path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', authorization: 'Bearer test' },
        body: JSON.stringify(request.body),
      });
      assert.equal(response.status, 403, `${request.role} should not provision accounts through ${request.path}`);
    } finally { restore(); }
  }

  const restoreAdmin = mockUser('admin');
  try {
    const response = await fetch(`${base}/auth/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', authorization: 'Bearer test' },
      body: JSON.stringify({ password: 'short' }),
    });
    assert.equal(response.status, 400, 'admin should pass authorization and reach password validation');
  } finally { restoreAdmin(); }
}));

test('administrators can provision DOS, Head Teacher, Finance Manager, and HOD accounts', withServer(async base => {
  const restoreAdmin = mockUser('admin');
  const findExistingUser = mock.method(User, 'findOne', async () => null);
  const createUser = mock.method(User, 'create', async data => ({ ...data, _id: 'created-user', isActive: true }));
  const roles = ['director-of-studies', 'headteacher', 'bursar', 'hod'];

  try {
    for (const role of roles) {
      const response = await fetch(`${base}/auth/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', authorization: 'Bearer test' },
        body: JSON.stringify({ name: 'Test Account', email: `${role}@example.test`, password: 'SchoolPassword2026', role }),
      });
      assert.equal(response.status, 201, `${role} account should be accepted`);
      assert.equal((await response.json()).role, role);
    }
    assert.equal(createUser.mock.callCount(), roles.length);
  } finally {
    restoreAdmin();
    findExistingUser.mock.restore();
    createUser.mock.restore();
  }
}));

test('teachers cannot list school-wide health records', withServer(async base => {
  const restore = mockUser('teacher');
  try {
    const response = await fetch(`${base}/health/records`, { headers: { authorization: 'Bearer test' } });
    assert.equal(response.status, 403);
  } finally { restore(); }
}));

test('parents cannot create unverified wallet deposits', withServer(async base => {
  const restoreUser = mockUser('parent');
  const studentLookup = mock.method(Student, 'findById', () => ({ select: async () => ({ _id: 'student-1', parentUser: 'parent-1' }) }));
  const walletUpdate = mock.method(Wallet, 'findOneAndUpdate', async () => { throw new Error('must not update wallet'); });
  try {
    const response = await fetch(`${base}/finance/wallets/student-1/transaction`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', authorization: 'Bearer test' },
      body: JSON.stringify({ type: 'deposit', amount: 1000 }),
    });
    assert.equal(response.status, 403);
    assert.equal(walletUpdate.mock.callCount(), 0);
  } finally { restoreUser(); studentLookup.mock.restore(); walletUpdate.mock.restore(); }
}));

test('wallet transactions reject zero amounts before writing', withServer(async base => {
  const restore = mockUser('admin');
  const walletUpdate = mock.method(Wallet, 'findOneAndUpdate', async () => { throw new Error('must not update wallet'); });
  try {
    const response = await fetch(`${base}/finance/wallets/student-1/transaction`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', authorization: 'Bearer test' },
      body: JSON.stringify({ type: 'deposit', amount: 0 }),
    });
    assert.equal(response.status, 400);
    assert.equal(walletUpdate.mock.callCount(), 0);
  } finally { restore(); walletUpdate.mock.restore(); }
}));
