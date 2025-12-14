import {storage} from '../utils/storage';
import {authAPI} from './api';
import {requestNotificationPermission} from './notificationService';

export const authService = {
  async login(email, password) {
    try {
      console.log('🔐 Starting login process...');
      console.log('📧 Email:', email);
      console.log('🎯 API endpoint: Using configured API URL');
      
      // Get FCM token before logging in
      let fcmToken = null;
      try {
        console.log('🔔 Requesting FCM token...');
        const fcmResult = await requestNotificationPermission();
        console.log('📊 FCM result:', fcmResult);
        
        if (fcmResult.success && fcmResult.token) {
          fcmToken = fcmResult.token;
          console.log('📱 FCM token obtained for login:', fcmToken.substring(0, 20) + '...');
        } else {
          console.warn('⚠️ FCM token request failed:', fcmResult.error);
          console.warn('Permission status:', fcmResult.permission);
        }
      } catch (fcmError) {
        console.error('❌ FCM token error:', fcmError);
        console.log('⚠️ Continuing login without FCM token');
      }

      console.log('📤 Sending login request to backend...');
      console.log('📦 Login payload:', { email, hasFcmToken: !!fcmToken });
      const response = await authAPI.login({email, password, fcmToken});
      console.log('✅ Backend response received:', response.data);
      
      const data = response.data;
      
      // Backend returns: { _id, name, email, phone, role, token }
      const token = data.token;
      const user = {
        _id: data._id,
        name: data.name,
        email: data.email,
        phone: data.phone,
        role: data.role
      };

      // Save token and user data
      await storage.saveToken(token);
      await storage.saveUserData(user);

      return {success: true, user, token};
    } catch (error) {
      console.error('❌ Login error details:', error);
      console.error('❌ Error response:', error.response?.data);
      console.error('❌ Error status:', error.response?.status);
      console.error('❌ Error message:', error.message);
      
      return {
        success: false,
        message: error.response?.data?.message || error.message || 'Login failed - please check if backend server is running',
      };
    }
  },

  async register(userData) {
    try {
      // Get FCM token before registering
      let fcmToken = null;
      try {
        const fcmResult = await requestNotificationPermission();
        if (fcmResult.success && fcmResult.token) {
          fcmToken = fcmResult.token;
        }
      } catch (fcmError) {
        console.log('FCM token not available, registering without it');
      }

      const response = await authAPI.register({...userData, fcmToken});
      const data = response.data;
      
      // Backend returns: { _id, name, email, phone, role, token }
      const token = data.token;
      const user = {
        _id: data._id,
        name: data.name,
        email: data.email,
        phone: data.phone,
        role: data.role
      };

      // Save token and user data directly to localStorage
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(user));

      return {success: true, user, token};
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || 'Registration failed',
      };
    }
  },

  async logout() {
    try {
      // Call backend logout endpoint to send notifications
      const token = localStorage.getItem('token');
      if (token) {
        try {
          await authAPI.logout();
          console.log('✅ Backend logout called - notifications sent');
        } catch (backendError) {
          console.warn('Backend logout failed, proceeding with local logout:', backendError.message);
        }
      }
      
      // Clear local storage directly
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      localStorage.removeItem('cart');
      return {success: true};
    } catch (error) {
      return {success: false, message: 'Logout failed'};
    }
  },

  async getCurrentUser() {
    try {
      const token = localStorage.getItem('token');
      if (!token) return null;

      const userDataString = localStorage.getItem('user');
      return userDataString ? JSON.parse(userDataString) : null;
    } catch (error) {
      console.error('Error getting current user:', error);
      return null;
    }
  },

  async isAuthenticated() {
    const token = localStorage.getItem('token');
    return !!token;
  },
};
