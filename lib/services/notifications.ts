import { collection, doc, getDocs, query, updateDoc, where, writeBatch, type WriteBatch } from 'firebase/firestore'
import { firestore } from '@/lib/firebase'
import type { AppNotification } from '@/lib/types'

/** Adds a notification write to an existing batch so it commits atomically with the related change. */
export function queueNotification(
  batch: WriteBatch,
  data: Pick<AppNotification, 'userId' | 'title' | 'message' | 'type'> & { link?: string | null },
) {
  const ref = doc(collection(firestore(), 'notifications'))
  const notification: AppNotification = {
    notificationId: ref.id,
    userId: data.userId,
    title: data.title,
    message: data.message,
    type: data.type,
    link: data.link ?? null,
    read: false,
    createdAt: Date.now(),
  }
  batch.set(ref, notification)
}

export async function listMyNotifications(userId: string): Promise<AppNotification[]> {
  const snap = await getDocs(query(collection(firestore(), 'notifications'), where('userId', '==', userId)))
  return snap.docs.map((d) => d.data() as AppNotification).sort((a, b) => b.createdAt - a.createdAt)
}

export function markNotificationRead(notificationId: string) {
  return updateDoc(doc(firestore(), 'notifications', notificationId), { read: true })
}

export async function markAllNotificationsRead(notifications: AppNotification[]) {
  const unread = notifications.filter((n) => !n.read)
  if (unread.length === 0) return
  const batch = writeBatch(firestore())
  for (const n of unread) batch.update(doc(firestore(), 'notifications', n.notificationId), { read: true })
  await batch.commit()
}
