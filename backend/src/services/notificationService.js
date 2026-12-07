const { Notification } = require('../models');

async function createNotification({ userId = null, title, message, type = 'INFO', severity = 'INFORMATIVA', eventId = null }) {
  try {
    return await Notification.create({
      userId,
      title,
      message,
      type,
      severity,
      isRead: false,
      eventId
    });
  } catch {
    return null;
  }
}

async function listUserNotifications(userId) {
  return Notification.findAll({
    where: { userId },
    order: [['created_at', 'DESC']],
    limit: 30
  });
}

async function markAsRead(notificationId, userId) {
  const item = await Notification.findOne({ where: { id: Number(notificationId), userId } });
  if (!item) return null;
  item.isRead = true;
  await item.save();
  return item;
}

module.exports = {
  createNotification,
  listUserNotifications,
  markAsRead
};
