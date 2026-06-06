import fs from 'fs';

const testLogin = async (email, password, expectedRole) => {
  try {
    const res = await fetch('http://localhost:5000/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    
    const data = await res.json();
    if (res.ok && data.user && data.user.role === expectedRole) {
      console.log(`✅ Login successful for ${email} as ${expectedRole}`);
    } else {
      console.error(`❌ Login failed for ${email}. Expected ${expectedRole}. Response:`, data);
    }
  } catch (error) {
    console.error(`❌ Error logging in for ${email}:`, error.message);
  }
};

const runTests = async () => {
  console.log("Starting Login Tests...");
  await testLogin('admin@vendorbridge.com', 'Password123!', 'Admin');
  await testLogin('procurement@vendorbridge.com', 'Password123!', 'Procurement Officer');
  await testLogin('manager@vendorbridge.com', 'Password123!', 'Manager');
  await testLogin('vendor1@vendorbridge.com', 'Password123!', 'Vendor');
  console.log("Finished Login Tests.");
};

runTests();
