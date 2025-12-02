// Get API base URL from environment or use default
const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

export const testNetworkConnection = async () => {
  console.log('🔍 Testing network connectivity...');
  
  const tests = [
    {
      name: 'Backend Health Check',
      url: `${API_BASE_URL}/api/admin/system/health`,
      method: 'GET'
    },
    {
      name: 'Basic Backend Connection',
      url: API_BASE_URL,
      method: 'GET'
    },
    {
      name: 'Auth Endpoint Availability',
      url: `${API_BASE_URL}/api/auth/login`,
      method: 'OPTIONS'
    }
  ];

  const results = [];

  for (const test of tests) {
    try {
      console.log(`🧪 Testing: ${test.name}`);
      
      const response = await fetch(test.url, {
        method: test.method,
        headers: {
          'Content-Type': 'application/json',
        },
        // Add a shorter timeout for testing
        signal: AbortSignal.timeout(5000)
      });

      const result = {
        name: test.name,
        url: test.url,
        status: response.status,
        ok: response.ok,
        success: true
      };

      console.log(`✅ ${test.name}: ${response.status} ${response.statusText}`);
      results.push(result);
      
    } catch (error) {
      const result = {
        name: test.name,
        url: test.url,
        success: false,
        error: error.message
      };

      console.error(`❌ ${test.name}: ${error.message}`);
      results.push(result);
    }
  }

  console.log('📋 Network Test Results:', results);
  return results;
};

export const testLoginEndpoint = async (email = 'test@test.com', password = 'test123') => {
  console.log('🔐 Testing login endpoint specifically...');
  
  try {
    const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email, password }),
      signal: AbortSignal.timeout(10000)
    });

    const data = await response.json();
    
    console.log('📡 Login endpoint response:', {
      status: response.status,
      ok: response.ok,
      data: data
    });

    return {
      success: response.ok,
      status: response.status,
      data: data
    };
    
  } catch (error) {
    console.error('❌ Login endpoint test failed:', error.message);
    return {
      success: false,
      error: error.message
    };
  }
};