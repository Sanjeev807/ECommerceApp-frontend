import React, { useState } from 'react';
import { Button, Alert, Box, Typography } from '@mui/material';
import { Notifications, NotificationsOff } from '@mui/icons-material';
import { requestNotificationPermission } from '../services/notificationService';

const NotificationPermissionButton = () => {
  const [permission, setPermission] = useState(Notification.permission);
  const [fcmToken, setFcmToken] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleEnableNotifications = async () => {
    setLoading(true);
    setError(null);

    try {
      console.log('🔔 Manual notification request...');
      const result = await requestNotificationPermission();
      
      console.log('📊 Result:', result);
      
      if (result.success && result.token) {
        setFcmToken(result.token);
        setPermission('granted');
        console.log('✅ Success! Token:', result.token.substring(0, 30) + '...');
      } else {
        setError(result.error || 'Failed to get FCM token');
        setPermission(result.permission || Notification.permission);
      }
    } catch (err) {
      console.error('❌ Error:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ p: 2, border: '1px solid #ddd', borderRadius: 1, mb: 2 }}>
      <Typography variant="h6" gutterBottom>
        Notification Permission Test
      </Typography>
      
      <Typography variant="body2" color="text.secondary" gutterBottom>
        Current Permission: <strong>{permission}</strong>
      </Typography>

      {fcmToken && (
        <Alert severity="success" sx={{ mb: 2 }}>
          FCM Token Received!
          <br />
          <code style={{ fontSize: '10px', wordBreak: 'break-all' }}>
            {fcmToken}
          </code>
        </Alert>
      )}

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <Button
        variant="contained"
        color={permission === 'granted' ? 'success' : 'primary'}
        startIcon={permission === 'granted' ? <Notifications /> : <NotificationsOff />}
        onClick={handleEnableNotifications}
        disabled={loading}
        fullWidth
      >
        {loading ? 'Requesting...' : permission === 'granted' ? 'Refresh Token' : 'Enable Notifications'}
      </Button>

      {permission === 'denied' && (
        <Alert severity="warning" sx={{ mt: 2 }}>
          <strong>Permission Denied!</strong>
          <br />
          To enable notifications:
          <br />
          1. Click the 🔒 icon in the address bar
          <br />
          2. Go to Site Settings → Notifications
          <br />
          3. Select "Allow"
          <br />
          4. Refresh this page
        </Alert>
      )}
    </Box>
  );
};

export default NotificationPermissionButton;
