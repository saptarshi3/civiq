import { NotificationType, Role } from "@prisma/client";
import { prisma } from "../config/prisma.js";
import { emitToRole, emitToUser } from "../realtime.js";
import { sendEmail } from "./email.service.js";

type NotifyInput = {
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  href?: string;
  email?: string;
};

export async function notifyUser(input: NotifyInput) {
  const notification = await prisma.notification.create({
    data: {
      userId: input.userId,
      type: input.type,
      title: input.title,
      body: input.body,
      href: input.href
    }
  });
  emitToUser(input.userId, "notification:new", notification);
  if (input.email) await sendEmail({ to: input.email, subject: input.title, text: input.body });
  return notification;
}

export async function notifyRole(role: Role, input: Omit<NotifyInput, "userId">) {
  const users = await prisma.user.findMany({ where: { role, isActive: true } });
  const notifications = await prisma.notification.createMany({
    data: users.map(user => ({
      userId: user.id,
      type: input.type,
      title: input.title,
      body: input.body,
      href: input.href
    }))
  });
  emitToRole(role, "notification:new", input);
  return notifications;
}
