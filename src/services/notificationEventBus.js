// Global notification event system to avoid circular dependencies




class NotificationEventBus {
  constructor() {
    this.listeners = [];
    this.eventListeners = {}; // For named events
  }

  // Original subscribe method (kept for backwards compatibility)
  subscribe(callback) {
    this.listeners.push(callback);
    return () => {
      this.listeners = this.listeners.filter(listener => listener !== callback);
    };
  }

  // New on/off methods for named events
  on(eventName, callback) {
    if (!this.eventListeners[eventName]) {
      this.eventListeners[eventName] = [];
    }
    this.eventListeners[eventName].push(callback);
  }

  off(eventName, callback) {
    if (this.eventListeners[eventName]) {
      this.eventListeners[eventName] = this.eventListeners[eventName].filter(
        listener => listener !== callback
      );
    }
  }

  // Updated emit to handle both patterns
  emit(typeOrEvent, title, body, options = {}) {
    // If first parameter is an object with eventName, handle as named event
    if (typeof typeOrEvent === 'string' && typeof title === 'object' && !body) {
      // New pattern: emit('eventName', { data })
      const eventName = typeOrEvent;
      const data = title;
      
      if (this.eventListeners[eventName]) {
        this.eventListeners[eventName].forEach(callback => {
          try {
            callback(data);
          } catch (error) {
            console.error(`Error in event listener for ${eventName}:`, error);
          }
        });
      }
      return;
    }

    // Original pattern: emit(type, title, body, options)
    const notification = {
      type: typeOrEvent,
      title,
      body,
      timestamp: Date.now(),
      ...options
    };

    this.listeners.forEach(callback => {
      try {
        callback(notification);
      } catch (error) {
        console.error('Error in notification listener:', error);
      }
    });
  }

  // Helper methods
  showSuccess(title, body, options = {}) {
    this.emit('success', title, body, options);
  }

  showError(title, body, options = {}) {
    this.emit('error', title, body, options);
  }

  showWarning(title, body, options = {}) {
    this.emit('warning', title, body, options);
  }

  showWelcome(title, body, options = {}) {
    this.emit('welcome', title, body, options);
  }

  showOrder(title, body, options = {}) {
    this.emit('order', title, body, options);
  }

  showPromotion(title, body, options = {}) {
    this.emit('promotional', title, body, options);
  }

  showAccount(title, body, options = {}) {
    this.emit('account', title, body, options);
  }

  showWishlist(title, body, options = {}) {
    this.emit('wishlist', title, body, options);
  }

  showEngagement(title, body, options = {}) {
    this.emit('engagement', title, body, options);
  }

  showFCMNotification(payload) {
    const type = payload.data?.type || 'info';
    this.emit(type, 
      payload.notification?.title || 'E-Shop Notification',
      payload.notification?.body || 'You have a new notification',
      payload.data || {}
    );
  }
}

export const notificationEventBus = new NotificationEventBus();
export default notificationEventBus;