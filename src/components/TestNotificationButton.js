import React from 'react';
import { Button, Box, Typography } from '@mui/material';
import { NotificationsActive } from '@mui/icons-material';
import { notificationEventBus } from '../services/notificationEventBus';

const TestNotificationButton = () => {
  const testNotifications = [
    {
      title: '🎉 Welcome Offer!',
      body: 'Get 50% off on your first purchase. Limited time offer!',
      type: 'promotional'
    },
    {
      title: '📦 Order Shipped',
      body: 'Your order #12345 has been shipped and will arrive in 2-3 days.',
      type: 'order'
    },
    {
      title: '💰 Flash Sale Alert',
      body: 'Don\'t miss our flash sale! Up to 70% off on electronics.',
      type: 'promotional'
    },
    {
      title: '✅ Payment Successful',
      body: 'Your payment of ₹2,499 was processed successfully.',
      type: 'account'
    },
    {
      title: '🆕 New Arrivals',
      body: 'Check out the latest collection of smartphones and accessories!',
      type: 'general'
    }
  ];

  const sendTestNotification = () => {
    const notification = testNotifications[Math.floor(Math.random() * testNotifications.length)];
    
    console.log('🧪 Sending test notification:', notification);
    
    // Emit to header notification system
    notificationEventBus.emit('notification_received', {
      ...notification,
      timestamp: Date.now()
    });

    // Also show browser notification if permission granted
    if (Notification.permission === 'granted') {
      new Notification(notification.title, {
        body: notification.body,
        icon: '/favicon.ico',
        badge: '/favicon.ico',
        tag: `test-${Date.now()}`,
      });
    }
  };

  const sendMultipleNotifications = () => {
    console.log('🧪 Sending 3 test notifications...');
    
    testNotifications.slice(0, 3).forEach((notification, index) => {
      setTimeout(() => {
        notificationEventBus.emit('notification_received', {
          ...notification,
          timestamp: Date.now()
        });

        if (Notification.permission === 'granted') {
          new Notification(notification.title, {
            body: notification.body,
            icon: '/favicon.ico',
            badge: '/favicon.ico',
            tag: `test-${Date.now()}-${index}`,
          });
        }
      }, index * 1000);
    });
  };

  return (
    <Box sx={{ p: 2, border: '1px solid #ddd', borderRadius: 1, mb: 2 }}>
      <Typography variant="h6" gutterBottom>
        Test Notifications
      </Typography>
      
      <Typography variant="body2" color="text.secondary" gutterBottom>
        Test the notification system without backend
      </Typography>

      <Box sx={{ display: 'flex', gap: 1, mt: 2 }}>
        <Button
          variant="contained"
          color="primary"
          startIcon={<NotificationsActive />}
          onClick={sendTestNotification}
          size="small"
        >
          Send 1 Test
        </Button>

        <Button
          variant="outlined"
          color="secondary"
          startIcon={<NotificationsActive />}
          onClick={sendMultipleNotifications}
          size="small"
        >
          Send 3 Tests
        </Button>
      </Box>
    </Box>
  );
};

export default TestNotificationButton;
