import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth.js';
import { Notification } from '../models/Notification.js';
import { sendResponse, sendError } from '../utils/apiResponse.js';

export const getMyNotifications = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user!._id;
    const notifications = await Notification.find({ userId }).sort({ createdAt: -1 }).limit(50);
    const unreadCount = await Notification.countDocuments({ userId, isRead: false });

    return sendResponse({
      res,
      data: { notifications, unreadCount },
    });
  } catch (error: any) {
    return sendError(res, 'Failed to fetch notifications', 500);
  }
};

export const markAsRead = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user!._id;
    const { id } = req.params;

    if (id === 'all') {
      await Notification.updateMany({ userId, isRead: false }, { isRead: true });
    } else {
      await Notification.findOneAndUpdate({ _id: id, userId }, { isRead: true });
    }

    return sendResponse({ res, message: 'Notification(s) marked as read' });
  } catch (error: any) {
    return sendError(res, 'Failed to update notification', 500);
  }
};
