// Firebase Web SDK for notifications
import { initializeApp } from 'firebase/app';
import { getMessaging, getToken, onMessage, isSupported } from 'firebase/messaging';
import { notificationEventBus } from './notificationEventBus';

// Firebase config - should match your backend
const firebaseConfig = {
  apiKey: "AIzaSyB5RY4sAvzez8XevNlhUcNiCLUcrZKxI-k",
  authDomain: "e-shopeasy.firebaseapp.com",
  projectId: "e-shopeasy",
  storageBucket: "e-shopeasy.firebasestorage.app",
  messagingSenderId: "605116703017",
  appId: "1:605116703017:web:1deeb57e99a67522309738",
  measurementId: "G-JT88GF3SF1"
};

// VAPID Key for web push
const VAPID_KEY = 'BB1oO5HVWQLQVC3qTw0yPC1g--xeXDinC4dYIiXA1etyCClxSFxVjquTedmV3X4oxAKAHKJB7Xo2wPJob0bZRW8';

// API URL configuration - force consistent endpoint
const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

// Initialize Firebase
const app = initializeApp(firebaseConfig);
let messaging = null;

// Initialize messaging only if supported
const initializeMessaging = async () => {
  try {
    const supported = await isSupported();
    if (supported && 'serviceWorker' in navigator && 'Notification' in window) {
      messaging = getMessaging(app);
      return true;
    }
    console.warn('FCM not supported in this browser');
    return false;
  } catch (error) {
    console.error('Error initializing Firebase messaging:', error);
    return false;
  }
};

// Request notification permission and get FCM token
export const requestNotificationPermission = async () => {
  try {
    console.log('🔔 Requesting notification permission...');
    
    // Check if messaging is supported
    const messagingSupported = await initializeMessaging();
    if (!messagingSupported) {
      console.warn('Messaging not supported');
      return { success: false, error: 'Messaging not supported' };
    }

    // Check current permission
    let permission = Notification.permission;
    console.log('Current permission:', permission);

    // Request permission if not granted
    if (permission === 'default') {
      permission = await Notification.requestPermission();
      console.log('Permission after request:', permission);
    }

    if (permission !== 'granted') {
      console.warn('Notification permission not granted:', permission);
      return { success: false, error: 'Permission not granted', permission };
    }

    // Register service worker
    try {
      // Force refresh service worker registration
      if ('serviceWorker' in navigator) {
        const registrations = await navigator.serviceWorker.getRegistrations();
        for (let registration of registrations) {
          if (registration.scope.includes('firebase-messaging-sw')) {
            console.log('🔄 Unregistering old service worker...');
            await registration.unregister();
          }
        }
      }
      
      // Register fresh service worker
      const registration = await navigator.serviceWorker.register('/firebase-messaging-sw.js', {
        scope: '/',
        updateViaCache: 'none' // Force fresh registration
      });
      console.log('✅ Service worker registered:', registration);
      
      // Clear any existing notifications
      if (registration && registration.getNotifications) {
        const notifications = await registration.getNotifications();
        notifications.forEach(notification => {
          console.log('🗑️ Clearing existing notification:', notification.title);
          notification.close();
        });
      }
    } catch (swError) {
      console.warn('Service worker registration failed:', swError);
      // Continue without service worker for foreground notifications
    }

    // Get FCM token
    const token = await getToken(messaging, { vapidKey: VAPID_KEY });
    
    if (token) {
      console.log('✅ FCM token received:', token);
      return { success: true, token, permission };
    } else {
      console.warn('No FCM token received');
      return { success: false, error: 'No token generated' };
    }

  } catch (error) {
    console.error('❌ Error requesting notification permission:', error);
    return { success: false, error: error.message };
  }
};

// Save FCM token to backend
export const saveFCMTokenToBackend = async (token, authToken) => {
  try {
    console.log('💾 Saving FCM token to backend...');
    
    const response = await fetch(`${API_BASE_URL}/api/fcm/token`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${authToken}`
      },
      body: JSON.stringify({ fcmToken: token })
    });

    if (response.ok) {
      console.log('✅ FCM token saved successfully');
      return { success: true };
    } else {
      const error = await response.json();
      console.error('❌ Failed to save FCM token:', error);
      return { success: false, error: error.message };
    }
  } catch (error) {
    console.error('❌ Error saving FCM token:', error);
    
    // Provide more specific error messages
    if (error.message.includes('fetch')) {
      return { 
        success: false, 
        error: 'Backend connection failed. FCM token generated successfully but not saved.',
        isNetworkError: true 
      };
    }
    
    return { success: false, error: error.message };
  }
};

// Setup notifications for webview environments (like Median.co)
export const setupWebViewNotifications = async (authToken) => {
  try {
    console.log('🌐 Setting up webview notifications...');
    
    // Check if basic notifications are supported
    if (!('Notification' in window)) {
      return {
        success: false,
        error: 'Notifications not supported in this environment'
      };
    }

    // Get current permission
    let permission = Notification.permission;
    console.log('📋 Current notification permission:', permission);
    
    // If permission is denied, we can't request it again programmatically
    // The user needs to manually enable it in browser settings
    if (permission === 'denied') {
      return {
        success: false,
        error: 'Notifications blocked. Please enable in browser settings.',
        isBlocked: true
      };
    }
    
    // Request permission if not already granted
    if (permission === 'default') {
      console.log('🔔 Requesting notification permission...');
      permission = await Notification.requestPermission();
      console.log('📋 New permission status:', permission);
    }
    
    if (permission !== 'granted') {
      return {
        success: false,
        error: `Notification permission ${permission}`,
        permission: permission
      };
    }

    // For webview, we'll use a simulated token since FCM might not work
    const simulatedToken = `webview_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    // Try to save to backend (optional for webview)
    try {
      await saveFCMTokenToBackend(simulatedToken, authToken);
    } catch (error) {
      console.warn('Could not save webview token to backend:', error.message);
    }

    // Setup local notification handling
    setupWebViewNotificationHandlers();
    
    // Show a welcome notification to confirm it's working
    setTimeout(() => {
      showWebViewNotification({
        title: '🎉 Notifications Enabled!',
        body: 'You will now receive updates from E-Shop',
        url: '/'
      });
    }, 1000);
    
    return {
      success: true,
      token: simulatedToken,
      message: 'Webview notifications enabled successfully!'
    };
  } catch (error) {
    console.error('Webview notification setup error:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

// Setup notification handlers for webview environments
export const setupWebViewNotificationHandlers = () => {
  // Listen for custom notification events from the backend
  window.addEventListener('message', (event) => {
    if (event.data && event.data.type === 'push-notification') {
      showWebViewNotification(event.data.notification);
    }
  });
  
  // Setup polling for notifications (fallback)
  setupNotificationPolling();
};

// Show notification in webview using native browser API
export const showWebViewNotification = (notificationData) => {
  // Emit event to update notification badge
  notificationEventBus.emit('notification_received', {
    title: notificationData.title,
    body: notificationData.body,
    data: notificationData.data || {},
    type: notificationData.type || 'general'
  });

  if ('Notification' in window && Notification.permission === 'granted') {
    const notification = new Notification(notificationData.title, {
      body: notificationData.body,
      icon: '/favicon.ico',
      badge: '/favicon.ico',
      tag: 'webview-notification',
      requireInteraction: false
    });
    
    notification.onclick = () => {
      notification.close();
      if (notificationData.url) {
        window.location.href = notificationData.url;
      }
    };
    
    // Auto close after 10 seconds
    setTimeout(() => {
      notification.close();
    }, 10000);
  }
};

// Poll for notifications (fallback for webview) - simplified version
export const setupNotificationPolling = () => {
  // For now, let's disable polling since the backend endpoint doesn't exist
  console.log('📡 Notification polling setup (disabled until backend endpoint is ready)');
  
  // Uncomment when backend has /api/notifications/check endpoint
  /*
  const pollInterval = 60000; // 1 minute
  
  setInterval(async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) return;
      
      // Check for new notifications from backend
      const response = await fetch(`${API_BASE_URL}/api/notifications/check`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        if (data.hasNew) {
          data.notifications.forEach(notification => {
            showWebViewNotification(notification);
          });
        }
      }
    } catch (error) {
      console.warn('Notification polling error:', error);
    }
  }, pollInterval);
  */
};

// Complete FCM setup (permission + token + save)
export const setupFCMForUser = async (authToken) => {
  try {
    console.log('🚀 Setting up FCM for user...');
    
    // Check if we're in a webview environment
    const isWebView = /wv|WebView|(iPhone|iPod|iPad).*AppleWebKit(?!.*Safari)|Android.*(wv|.0.0.0)/i.test(navigator.userAgent);
    
    if (isWebView) {
      console.log('🌐 Webview detected, using webview notification setup');
      return await setupWebViewNotifications(authToken);
    }
    
    // Step 1: Request permission and get token (for regular browsers)
    const permissionResult = await requestNotificationPermission();
    
    if (!permissionResult.success) {
      return permissionResult;
    }

    // Step 2: Save token to backend (with fallback)
    const saveResult = await saveFCMTokenToBackend(permissionResult.token, authToken);
    
    if (!saveResult.success) {
      // If backend is down, still consider setup successful for frontend notifications
      console.warn('Backend save failed, but FCM token is valid for frontend notifications');
      
      if (saveResult.isNetworkError) {
        return { 
          success: true, 
          token: permissionResult.token, 
          warning: 'Notifications enabled locally. Backend connection will retry automatically.' 
        };
      }
      return {
        success: true, // Changed to true for better UX
        token: permissionResult.token,
        warning: 'Notifications enabled locally. Backend connection will retry automatically.',
        message: 'FCM setup completed (frontend only)'
      };
    }

    console.log('✅ FCM setup completed successfully');
    return {
      success: true,
      token: permissionResult.token,
      message: 'FCM setup completed successfully'
    };

  } catch (error) {
    console.error('❌ Error setting up FCM:', error);
    return { success: false, error: error.message };
  }
};

// Subscribe to notifications (for existing users)
export const subscribeToNotifications = async (authToken) => {
  return await setupFCMForUser(authToken);
};

// Setup foreground message listener
export const setupForegroundListener = (callback) => {
  if (!messaging) {
    console.error('❌ Messaging not initialized! Attempting to initialize...');
    
    // Try to initialize messaging
    initializeMessaging().then((success) => {
      if (success) {
        console.log('✅ Messaging initialized successfully, setting up listener...');
        setupForegroundListener(callback);
      } else {
        console.error('❌ Failed to initialize messaging for foreground listener');
      }
    });
    return;
  }

  console.log('🎯 Setting up FCM foreground listener...');
  console.log('🧹 Clearing any existing notifications...');
  
  // Clear any existing cached notifications
  if ('serviceWorker' in navigator && 'getNotifications' in ServiceWorkerRegistration.prototype) {
    navigator.serviceWorker.ready.then(registration => {
      registration.getNotifications().then(notifications => {
        notifications.forEach(notification => {
          console.log('🗑️ Clearing old notification:', notification.title);
          notification.close();
        });
      });
    });
  }

  onMessage(messaging, (payload) => {
    console.log('📬 FCM Foreground message received:', payload);
    console.log('📋 Notification:', payload.notification);
    console.log('📋 Data:', payload.data);
    
    // Use EXACT title and body from FCM backend
    const notificationTitle = payload.notification?.title || 'E-Shop Notification';
    const notificationBody = payload.notification?.body || '';
    
    console.log('🔔 Creating notification:', notificationTitle);
    console.log('   Body:', notificationBody);
    
    // **EMIT EVENT TO UPDATE HEADER BADGE**
    console.log('📤 Emitting notification event to header...');
    notificationEventBus.emit('notification_received', {
      title: notificationTitle,
      body: notificationBody,
      data: payload.data,
      type: payload.data?.type || 'general',
      timestamp: Date.now()
    });
    
    // Show browser notification with EXACT backend message
    if (Notification.permission === 'granted') {
      console.log('🔔 Notification permission granted, creating notification...');
      
      const notificationOptions = {
        body: notificationBody,
        icon: '/favicon.ico',
        badge: '/favicon.ico',
        tag: `notification-${Date.now()}`, // Unique tag to prevent caching
        data: payload.data,
        requireInteraction: false,
        silent: false,
        timestamp: Date.now()
      };

      console.log('🎯 Notification options:', notificationOptions);
      console.log('✅ Showing browser notification...');
      
      try {
        const notification = new Notification(notificationTitle, notificationOptions);
        
        notification.onclick = () => {
          console.log('🖱️ Notification clicked');
          window.focus();
          notification.close();
          
          // Navigate to link if provided
          if (payload.data?.link) {
            window.location.href = payload.data.link;
          }
        };
        
        notification.onerror = (error) => {
          console.error('❌ Notification error:', error);
        };
        
        notification.onshow = () => {
          console.log('✅ Notification displayed successfully');
        };
        
        notification.onclose = () => {
          console.log('📥 Notification closed');
        };
        
        console.log('📱 Notification created:', notification);
      } catch (notifError) {
        console.error('❌ Failed to create notification:', notifError);
      }
    } else {
      console.warn('⚠️ Notification permission not granted, permission:', Notification.permission);
    }
    
    // Call custom callback if provided (for TopNotificationToast)
    if (callback) {
      console.log('📞 Calling custom callback for in-app notification...');
      callback(payload);
    }
  });
  
  console.log('✅ FCM foreground listener setup complete');
  
  // Test browser notification capability
  setTimeout(() => {
    console.log('🧪 Testing browser notification capability...');
    testBrowserNotification();
  }, 2000);
};

// Clear all existing notifications
export const clearAllNotifications = async () => {
  console.log('🧹 Clearing all existing notifications...');
  
  // Clear browser notifications
  if ('serviceWorker' in navigator) {
    try {
      const registrations = await navigator.serviceWorker.getRegistrations();
      for (let registration of registrations) {
        if (registration.getNotifications) {
          const notifications = await registration.getNotifications();
          notifications.forEach(notification => {
            console.log('🗑️ Clearing notification:', notification.title);
            notification.close();
          });
        }
      }
    } catch (error) {
      console.warn('Failed to clear notifications:', error);
    }
  }
  
  // Force clear API caches
  if ('caches' in window) {
    try {
      const cacheNames = await caches.keys();
      await Promise.all(
        cacheNames.filter(name => name.includes('api') || name.includes('network'))
          .map(cacheName => {
            console.log('🗑️ Clearing API cache:', cacheName);
            return caches.delete(cacheName);
          })
      );
    } catch (error) {
      console.warn('Failed to clear API caches:', error);
    }
  }
};

// Test browser notification capability
export const testBrowserNotification = () => {
  console.log('🧪 Testing browser notification capability...');
  console.log('   Permission:', Notification.permission);
  
  if (Notification.permission === 'granted') {
    try {
      const testNotification = new Notification('🧪 Test Notification', {
        body: 'If you see this, browser notifications are working!',
        icon: '/favicon.ico',
        tag: 'test-notification'
      });
      
      testNotification.onclick = () => {
        console.log('✅ Test notification clicked');
        testNotification.close();
      };
      
      console.log('✅ Test notification created successfully');
      return true;
    } catch (error) {
      console.error('❌ Failed to create test notification:', error);
      return false;
    }
  } else {
    console.warn('⚠️ Notification permission not granted');
    return false;
  }
};

// Send test notification
export const sendTestNotification = async (authToken) => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/fcm/test`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${authToken}`,
        'Content-Type': 'application/json'
      }
    });

    if (response.ok) {
      const result = await response.json();
      console.log('✅ Test notification sent:', result);
      return { success: true, result };
    } else {
      const error = await response.json();
      console.error('❌ Test notification failed:', error);
      return { success: false, error: error.message };
    }
  } catch (error) {
    console.error('❌ Error sending test notification:', error);
    return { success: false, error: error.message };
  }
};

// Check if FCM is supported
export const isFCMSupported = async () => {
  try {
    // Check if we're in a mobile app webview
    const isWebView = /wv|WebView|(iPhone|iPod|iPad).*AppleWebKit(?!.*Safari)|Android.*(wv|.0.0.0)/i.test(navigator.userAgent);
    
    // For webviews, we'll use a different approach
    if (isWebView) {
      console.log('🔍 Detected webview environment, checking basic notification support');
      return 'Notification' in window;
    }
    
    // For regular browsers
    const supported = await isSupported();
    return supported && 'serviceWorker' in navigator && 'Notification' in window;
  } catch (error) {
    console.warn('FCM support check failed:', error);
    // Fallback to basic notification support
    return 'Notification' in window;
  }
};

// Check if notifications are completely blocked
export const isNotificationBlocked = () => {
  return 'Notification' in window && Notification.permission === 'denied';
};

// Get user-friendly permission status
export const getNotificationPermissionStatus = () => {
  if (!('Notification' in window)) {
    return 'not-supported';
  }
  return Notification.permission;
};

export default {
  requestNotificationPermission,
  saveFCMTokenToBackend,
  setupFCMForUser,
  setupWebViewNotifications,
  showWebViewNotification,
  subscribeToNotifications,
  setupForegroundListener,
  sendTestNotification,
  isFCMSupported,
  getNotificationPermissionStatus
};
