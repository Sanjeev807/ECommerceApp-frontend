import axios from 'axios';
import {storage} from '../utils/storage';
import { Capacitor } from '@capacitor/core';

// Get API URL from environment variable or fallback based on platform
const getAPIUrl = () => {
  // First check if API_URL is set in environment variables
  if (process.env.REACT_APP_API_URL) {
    return process.env.REACT_APP_API_URL;
  }
  
  // Fallback for different platforms
  if (Capacitor.getPlatform() === 'android') {
    // For Android emulator, use 10.0.2.2 to access host machine
    // For physical device, you'll need your computer's IP address
    return 'http://10.0.2.2:5000';
  } else if (Capacitor.getPlatform() === 'ios') {
    // For iOS simulator
    return 'http://localhost:5000';
  } else {
    // Web browser
    return 'http://localhost:5000';
  }
};

const API_URL = getAPIUrl();

// Log the API URL being used for debugging
console.log('🌐 API URL configured:', API_URL);
console.log('🔧 Environment API URL:', process.env.REACT_APP_API_URL);
console.log('📱 Platform:', Capacitor.getPlatform());

// Clear any old endpoint references from localStorage
const clearOldEndpoints = () => {
  const oldEndpointKeys = ['api_url', 'backend_url', 'server_url'];
  oldEndpointKeys.forEach(key => localStorage.removeItem(key));
};

clearOldEndpoints();

const api = axios.create({
  baseURL: API_URL,
  timeout: 15000, // Increase timeout
  headers: {
    'Content-Type': 'application/json',
  },
});

// Test API connection on startup
const testAPIConnection = async () => {
  try {
    const response = await axios.get(`${API_URL}/health`, { timeout: 5000 });
    console.log('✅ Backend API connection successful:', response.data);
    return true;
  } catch (error) {
    console.error('❌ Backend API connection failed:', error.message);
    console.log(`🔍 Please ensure backend server is running on ${API_URL}`);
    return false;
  }
};

// Test connection immediately
testAPIConnection();

// Add cache-busting to prevent old endpoint calls
api.interceptors.request.use(
  config => {
    // Add timestamp to GET requests to prevent caching
    if (config.method === 'get') {
      config.params = {
        ...config.params,
        _t: Date.now()
      };
    }
    return config;
  },
  error => Promise.reject(error)
);

// Request interceptor to add auth token
api.interceptors.request.use(
  config => {
    console.log(`📤 API Request: ${config.method?.toUpperCase()} ${config.url}`);
    
    // Get token synchronously from localStorage
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    
    // Add timestamp to prevent caching
    if (config.method === 'get') {
      config.params = {
        ...config.params,
        _t: Date.now()
      };
    }
    
    return config;
  },
  error => {
    console.error('❌ Request interceptor error:', error);
    return Promise.reject(error);
  },
);

// Response interceptor for error handling
api.interceptors.response.use(
  response => {
    console.log(`✅ API Response: ${response.status} ${response.config.method?.toUpperCase()} ${response.config.url}`);
    return response;
  },
  error => {
    if (error.response) {
      // Server responded with error status
      console.error(`❌ API Error: ${error.response.status} - ${error.response.data?.message || error.message}`);
      console.error('Error details:', error.response.data);
      
      // Handle 401 Unauthorized - token expired
      if (error.response.status === 401) {
        console.log('🔑 Token expired, clearing auth data');
        localStorage.removeItem('token');
        localStorage.removeItem('user');
      }
    } else if (error.request) {
      // Request made but no response
      console.error('❌ Network Error - No response from server');
      console.error('Request details:', error.request);
      console.log(`🔍 Check if backend server is running on ${API_URL}`);
    } else {
      console.error('❌ Request Error:', error.message);
    }
    return Promise.reject(error);
  },
);

// Auth APIs
export const authAPI = {
  login: credentials => api.post('/api/auth/login', credentials),
  register: userData => api.post('/api/auth/register', userData),
  logout: () => api.post('/api/auth/logout'),
  getProfile: () => api.get('/api/auth/profile'),
};

// Products APIs
export const productsAPI = {
  getAllProducts: () => api.get('/api/products'),
  getProductById: id => api.get(`/api/products/${id}`),
  searchProducts: query => api.get(`/api/products?search=${query}`),
  getProductsByCategory: category =>
    api.get(`/api/products/category/${category}`),
};

// Cart APIs
export const cartAPI = {
  getCart: () => api.get('/api/cart'),
  addToCart: data => api.post('/api/cart/add', data),
  updateCartItem: (itemId, quantity) =>
    api.put(`/api/cart/update/${itemId}`, {quantity}),
  removeFromCart: itemId => api.delete(`/api/cart/remove/${itemId}`),
  clearCart: () => api.delete('/api/cart/clear'),
};

// Orders APIs
export const ordersAPI = {
  createOrder: orderData => api.post('/api/orders/create', orderData),
  getOrders: () => api.get('/api/orders'),
  getOrderById: id => api.get(`/api/orders/${id}`),
};

// Notifications APIs
export const notificationsAPI = {
  sendNotification: data => api.post('/api/notifications/send', data),
  getNotifications: () => api.get('/api/notifications'),
};

// Admin APIs
export const adminAPI = {
  getStats: () => api.get('/api/admin/stats'),
  getUsers: (params) => api.get('/api/admin/users', { params }),
  getProducts: (params) => api.get('/api/admin/products', { params }),
  getOrders: () => api.get('/api/admin/orders'),
  updateOrderStatus: (orderId, status) => api.put(`/api/admin/orders/${orderId}/status`, { status }),
  getNotificationStats: () => api.get('/api/admin/notifications/stats'),
  getRecentNotifications: (limit = 20) => api.get(`/api/admin/notifications/recent?limit=${limit}`),
  sendBroadcast: (data) => api.post('/api/admin/notifications/broadcast', data),
  sendOffer: (data) => api.post('/api/admin/notifications/offer', data),
  sendTestNotification: (data) => api.post('/api/admin/notifications/test', data),
  getSystemHealth: () => api.get('/api/admin/system/health'),
};

export default api;
