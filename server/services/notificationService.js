const Notification = require('../models/Notification');

/**
 * Creates and sends a real-time notification to a user.
 * @param {Object} io - Socket.io instance
 * @param {Object} data - Notification data { recipient, sender, type, title, message, link }
 */
const createNotification = async (io, data) => {
  try {
    const notification = new Notification(data);
    await notification.save();

    if (io) {
      // Emit to the user's private room
      io.to(`user_${data.recipient}`).emit('new_notification', notification);
    }
    
    return notification;
  } catch (error) {
    console.error('Error creating notification:', error);
  }
};

/**
 * Creates and sends a real-time notification to all users of a specific role.
 * @param {Object} io - Socket.io instance
 * @param {Array<string>} roles - Array of user roles (e.g. ['Support', 'Admin'])
 * @param {Object} data - Notification template data { sender, type, title, message, link }
 */
const createNotificationForRole = async (io, roles, data) => {
  try {
    const User = require('../models/User');
    const targetUsers = await User.find({ role: { $in: roles } });
    
    for (const user of targetUsers) {
      await createNotification(io, {
        ...data,
        recipient: user._id
      });
    }
  } catch (error) {
    console.error('Error creating role-based notifications:', error);
  }
};

module.exports = { createNotification, createNotificationForRole };
