import React, {useEffect} from 'react';
import {BrowserRouter as Router} from 'react-router-dom';
import {AuthProvider} from './contexts/AuthContext';
import {CartProvider} from './contexts/CartContext';
import {TopNotificationProvider} from './contexts/TopNotificationContext';
import AppRoutes from './navigation/AppRoutes';
import {requestNotificationPermission, setupForegroundListener} from './services/notificationService';
import {checkAndClearOutdatedCache} from './utils/appVersion';
import './styles/global.css';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000'; // Use environment API URL

const App = () => {
  useEffect(() => {
    // Clear all caches and force fresh start
    const clearAllCaches = async () => {
      console.log('🧹 Clearing all caches for fresh start...');
      
      // Clear localStorage caches
      const itemsToKeep = ['token', 'user']; // Keep authentication data
      const allKeys = Object.keys(localStorage);
      allKeys.forEach(key => {
        if (!itemsToKeep.includes(key)) {
          localStorage.removeItem(key);
        }
      });
      
      // Clear sessionStorage
      sessionStorage.clear();
      
      // Clear browser caches
      if ('caches' in window) {
        try {
          const cacheNames = await caches.keys();
          await Promise.all(
            cacheNames.map(cacheName => {
              console.log('🗑️ Clearing cache:', cacheName);
              return caches.delete(cacheName);
            })
          );
        } catch (error) {
          console.warn('Cache clearing failed:', error);
        }
      }
      
      // Unregister old service workers
      if ('serviceWorker' in navigator) {
        try {
          const registrations = await navigator.serviceWorker.getRegistrations();
          for (let registration of registrations) {
            if (!registration.scope.includes('firebase-messaging-sw')) {
              console.log('🗑️ Unregistering old service worker:', registration.scope);
              await registration.unregister();
            }
          }
        } catch (error) {
          console.warn('Service worker cleanup failed:', error);
        }
      }
    };
    
    // Auto-setup notifications when app loads (like before)
    const initializeNotifications = async () => {
      console.log('🚀 App started - Setting up automatic notifications...');
      
      // Check version and clear outdated caches
      const cacheCleared = checkAndClearOutdatedCache();
      if (cacheCleared) {
        console.log('🔄 Caches cleared due to version change');
      }
      
      // Clear all caches first
      await clearAllCaches();
      
      // Force consistent API endpoint
      console.log('🎯 Using API endpoint:', API_BASE_URL);
      
      // Clear previous setup flag for fresh initialization
      localStorage.removeItem('app_fcm_setup');
      
      try {
        // Step 1: Request notification permissions
        console.log('🔔 Requesting notification permissions...');
        const permissionResult = await requestNotificationPermission();
        
        if (permissionResult.success) {
          console.log('✅ Notification permission granted with token:', permissionResult.token);
          
          // Mark FCM as setup to avoid duplicate setup in AuthContext
          localStorage.setItem('app_fcm_setup', 'true');
          
          // Step 2: Setup foreground listener for incoming notifications
          setupForegroundListener();
          
          // Step 3: Trigger welcome notifications from backend (like before)
          console.log('📤 Triggering welcome notifications from localhost:5000...');
          await triggerWelcomeNotifications(permissionResult.token);
          
        } else {
          console.warn('⚠️ Notification permission denied or failed:', permissionResult.error);
        }
      } catch (error) {
        console.error('❌ Error initializing notifications:', error);
      }
    };
    
    // Delay slightly to ensure everything is loaded
    setTimeout(initializeNotifications, 1000);
  }, []);
  
  // Function to trigger welcome notifications from backend
  const triggerWelcomeNotifications = async (fcmToken) => {
    try {
      console.log('🎯 Sending welcome notification request to backend...');
      
      const response = await fetch(`${API_BASE_URL}/api/notifications/welcome`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          fcmToken: fcmToken,
          trigger: 'app_start',
          timestamp: new Date().toISOString()
        })
      });
      
      if (response.ok) {
        const result = await response.json();
        console.log('✅ Welcome notifications triggered successfully:', result);
      } else {
        console.warn('⚠️ Backend welcome notification failed:', response.status);
        // Fallback: Show local welcome notification
        showLocalWelcomeNotification();
      }
    } catch (error) {
      console.warn('⚠️ Backend not available, showing local welcome notification:', error.message);
      showLocalWelcomeNotification();
    }
  };
  
  // Fallback local notification if backend is not available
  const showLocalWelcomeNotification = () => {
    if (Notification.permission === 'granted') {
      setTimeout(() => {
        new Notification('🎉 Welcome to E-Shop!', {
          body: 'Discover amazing deals and exclusive offers. Happy shopping!',
          icon: '/favicon.ico',
          tag: 'welcome-notification'
        });
      }, 2000);
    }
  };

  return (
    <TopNotificationProvider>
      <AuthProvider>
        <CartProvider>
          <Router>
            <AppRoutes />
          </Router>
        </CartProvider>
      </AuthProvider>
    </TopNotificationProvider>
  );
};

export default App;
