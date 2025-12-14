import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { notificationEventBus } from '../services/notificationEventBus';
import {
  AppBar,
  Toolbar,
  Typography,
  IconButton,
  Badge,
  TextField,
  Box,
  InputAdornment,
  Menu,
  MenuItem,
  Avatar,
  Button,
} from '@mui/material';
import {
  Search,
  ShoppingCart,
  AccountCircle,
  ArrowBack,
  Person,
  Notifications,
} from '@mui/icons-material';
import { useCart } from '../contexts/CartContext';
import { useAuth } from '../contexts/AuthContext';
import './Header.css';

const Header = ({
  showCart = true,
  onBackPress,
  showBack = false,
}) => {
  const { getCartCount } = useCart();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const cartCount = getCartCount();
  const [anchorEl, setAnchorEl] = useState(null);
  const [notificationAnchorEl, setNotificationAnchorEl] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [notifications, setNotifications] = useState([]);

  // Listen for incoming notifications
  useEffect(() => {
    // Load notifications from localStorage on mount
    const loadNotifications = () => {
      try {
        const stored = localStorage.getItem('app_notifications');
        if (stored) {
          const parsed = JSON.parse(stored);
          setNotifications(parsed);
        }
      } catch (error) {
        console.error('Error loading notifications:', error);
      }
    };

    loadNotifications();

    // Subscribe to notification events
    console.log('🎯 Header: Registering notification listener...');
    const handleNewNotification = (notification) => {
      console.log('🔔 Header received notification:', notification);
      
      const newNotification = {
        id: Date.now(),
        title: notification.title || 'New Notification',
        body: notification.body || '',
        createdAt: new Date().toISOString(),
        isRead: false,
        ...notification
      };

      console.log('📝 Adding notification to list:', newNotification);

      setNotifications(prev => {
        const updated = [newNotification, ...prev].slice(0, 50); // Keep only last 50
        localStorage.setItem('app_notifications', JSON.stringify(updated));
        console.log('✅ Notifications updated. Total:', updated.length);
        return updated;
      });
    };

    // Listen for notification events
    notificationEventBus.on('notification_received', handleNewNotification);
    console.log('✅ Header: Notification listener registered');

    return () => {
      console.log('🔌 Header: Unregistering notification listener');
      notificationEventBus.off('notification_received', handleNewNotification);
    };
  }, []);

  const handleProfileMenuOpen = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleProfileMenuClose = () => {
    setAnchorEl(null);
  };

  const handleNotificationMenuOpen = (event) => {
    setNotificationAnchorEl(event.currentTarget);
  };

  const handleNotificationMenuClose = () => {
    setNotificationAnchorEl(null);
  };

  const markNotificationAsRead = (notificationId) => {
    setNotifications(prev => {
      const updated = prev.map(n => 
        n.id === notificationId ? { ...n, isRead: true } : n
      );
      localStorage.setItem('app_notifications', JSON.stringify(updated));
      return updated;
    });
  };

  const markAllAsRead = () => {
    setNotifications(prev => {
      const updated = prev.map(n => ({ ...n, isRead: true }));
      localStorage.setItem('app_notifications', JSON.stringify(updated));
      return updated;
    });
    handleNotificationMenuClose();
  };

  const unreadCount = notifications.filter(n => !n.isRead).length;

  const handleLogout = async () => {
    await logout();
    handleProfileMenuClose();
    navigate('/login');
  };

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      // Navigate to search results page with query parameter
      navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
      setSearchQuery(''); // Clear search field after search
    }
  };

  return (
    <AppBar position="sticky" className="header">
      <Toolbar className="toolbar">
        {showBack && (
          <IconButton
            edge="start"
            color="inherit"
            onClick={onBackPress}
            sx={{ mr: 2 }}
          >
            <ArrowBack />
          </IconButton>
        )}

        {/* Logo Section */}
        <Box 
          className="logo-container" 
          onClick={() => navigate('/')}
          sx={{ cursor: 'pointer', display: 'flex', flexDirection: 'column', mr: 4 }}
        >
          <Typography variant="h5" className="logo-title">
            E-Shop
          </Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
            <Typography className="explore-text">
              Explore
            </Typography>
            <Typography className="plus-text">
              Plus
            </Typography>
          </Box>
        </Box>

        {/* Spacer */}
        <Box sx={{ flexGrow: 1 }} />

        {/* Search Bar - Hidden for Admin */}
        {user?.role !== 'admin' && (
          <Box className="search-container">
            <form onSubmit={handleSearch} style={{ width: '100%' }}>
              <TextField
                fullWidth
                variant="outlined"
                placeholder="Search for products, brands and more..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyPress={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleSearch(e);
                  }
                }}
                size="small"
                InputProps={{
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton type="submit" edge="end" sx={{ color: '#2874f0' }}>
                        <Search />
                      </IconButton>
                    </InputAdornment>
                  ),
                  sx: {
                    backgroundColor: 'white',
                    borderRadius: 1,
                    '& .MuiOutlinedInput-notchedOutline': {
                      border: 'none',
                    },
                    '&:hover .MuiOutlinedInput-notchedOutline': {
                      border: 'none',
                    },
                    '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
                      border: 'none',
                    },
                  },
                }}
              />
            </form>
          </Box>
        )}

        <Box sx={{ flexGrow: 1 }} />

        {/* Right Section - Login/Profile & Cart */}
        <Box className="header-icons">
          {user ? (
            <>
              {/* Notifications Icon */}
              <IconButton 
                color="inherit" 
                onClick={handleNotificationMenuOpen}
                sx={{ mr: 1 }}
              >
                <Badge badgeContent={unreadCount} color="error">
                  <Notifications sx={{ fontSize: 28 }} />
                </Badge>
              </IconButton>

              <Menu
                anchorEl={notificationAnchorEl}
                open={Boolean(notificationAnchorEl)}
                onClose={handleNotificationMenuClose}
                anchorOrigin={{
                  vertical: 'bottom',
                  horizontal: 'right',
                }}
                transformOrigin={{
                  vertical: 'top',
                  horizontal: 'right',
                }}
                PaperProps={{
                  sx: {
                    width: 380,
                    maxHeight: 500,
                    overflow: 'auto',
                  }
                }}
              >
                <Box sx={{ p: 2, borderBottom: '1px solid #e0e0e0' }}>
                  <Typography variant="h6" fontWeight="bold">
                    Notifications
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {unreadCount} unread
                  </Typography>
                </Box>

                {notifications.length === 0 ? (
                  <Box sx={{ p: 4, textAlign: 'center' }}>
                    <Notifications sx={{ fontSize: 48, color: '#ccc', mb: 1 }} />
                    <Typography color="text.secondary">
                      No notifications yet
                    </Typography>
                  </Box>
                ) : (
                  notifications.map((notification) => (
                    <MenuItem
                      key={notification.id}
                      onClick={() => {
                        markNotificationAsRead(notification.id);
                        handleNotificationMenuClose();
                      }}
                      sx={{
                        flexDirection: 'column',
                        alignItems: 'flex-start',
                        borderBottom: '1px solid #f0f0f0',
                        backgroundColor: !notification.isRead ? '#f8f9ff' : 'transparent',
                        '&:hover': {
                          backgroundColor: !notification.isRead ? '#eff1ff' : '#f5f5f5',
                        },
                        py: 1.5,
                        px: 2,
                      }}
                    >
                      <Typography variant="subtitle2" fontWeight="bold" sx={{ mb: 0.5 }}>
                        {notification.title}
                      </Typography>
                      <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>
                        {notification.body}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {new Date(notification.createdAt).toLocaleString()}
                      </Typography>
                    </MenuItem>
                  ))
                )}

                <Box sx={{ p: 2, borderTop: '1px solid #e0e0e0', textAlign: 'center' }}>
                  <Button
                    size="small"
                    onClick={() => {
                      handleNotificationMenuClose();
                      // Navigate to all notifications page
                    }}
                    sx={{ textTransform: 'none', color: '#2874f0' }}
                  >
                    View All Notifications
                  </Button>
                </Box>
              </Menu>

              <IconButton color="inherit" onClick={handleProfileMenuOpen}>
                {user?.avatar ? (
                  <Avatar src={user.avatar} sx={{ width: 32, height: 32 }} />
                ) : (
                  <AccountCircle sx={{ fontSize: 28 }} />
                )}
              </IconButton>

              <Menu
                anchorEl={anchorEl}
                open={Boolean(anchorEl)}
                onClose={handleProfileMenuClose}
                anchorOrigin={{
                  vertical: 'bottom',
                  horizontal: 'right',
                }}
                transformOrigin={{
                  vertical: 'top',
                  horizontal: 'right',
                }}
              >
                {user?.role === 'admin' ? (
                  // Admin menu - only Dashboard and Logout
                  <>
                    <MenuItem 
                      onClick={() => { navigate('/admin'); handleProfileMenuClose(); }}
                      sx={{ 
                        backgroundColor: '#f0f7ff', 
                        color: '#2874f0',
                        fontWeight: 'bold',
                        borderBottom: '1px solid #e0e0e0',
                        '&:hover': {
                          backgroundColor: '#e3f2fd'
                        }
                      }}
                    >
                      🎯 Admin Dashboard
                    </MenuItem>
                    <MenuItem onClick={handleLogout}>Logout</MenuItem>
                  </>
                ) : (
                  // Regular user menu
                  <>
                    <MenuItem onClick={() => { navigate('/profile'); handleProfileMenuClose(); }}>
                      Profile
                    </MenuItem>
                    <MenuItem onClick={() => { navigate('/orders'); handleProfileMenuClose(); }}>
                      My Orders
                    </MenuItem>
                    <MenuItem onClick={() => { navigate('/wishlist'); handleProfileMenuClose(); }}>
                      Wishlist
                    </MenuItem>
                    <MenuItem onClick={handleLogout}>Logout</MenuItem>
                  </>
                )}
              </Menu>
            </>
          ) : (
            <Box sx={{ display: 'flex', gap: 2 }}>
              <Button 
                variant="contained" 
                onClick={() => navigate('/login')}
                startIcon={<Person />}
                sx={{ 
                  backgroundColor: 'white',
                  color: '#2874f0',
                  fontWeight: 'bold',
                  textTransform: 'none',
                  px: 3,
                  borderRadius: 1,
                  '&:hover': {
                    backgroundColor: '#f0f0f0',
                  },
                }}
              >
                Login
              </Button>
              <Button 
                variant="contained" 
                onClick={() => navigate('/login')}
                sx={{ 
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  color: 'white',
                  fontWeight: 'bold',
                  textTransform: 'none',
                  px: 3,
                  borderRadius: 1,
                  '&:hover': {
                    background: 'linear-gradient(135deg, #5568d3 0%, #63408b 100%)',
                  },
                }}
              >
                🎯 Admin Login
              </Button>
            </Box>
          )}

          {showCart && user?.role !== 'admin' && (
            <IconButton 
              color="inherit" 
              onClick={() => navigate('/cart')}
              sx={{ ml: 2 }}
            >
              <Badge badgeContent={cartCount} color="error">
                <ShoppingCart sx={{ fontSize: 28 }} />
              </Badge>
            </IconButton>
          )}
        </Box>
      </Toolbar>
    </AppBar>
  );
};

export default Header;
