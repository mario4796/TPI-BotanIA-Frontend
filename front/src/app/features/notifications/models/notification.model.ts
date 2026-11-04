export interface AppNotification {
  id: string;
  title: string;
  body: string;
  priority: 'normal' | 'urgent';
  icon: string;
  targetId: string | null;
  sourceType: string;
  sourceId: string;
  createdAt: string;
  isRead: boolean;
  route: string;
  actionLabel: string | null;
  plantName: string | null;
  imageUrl: string | null;
}
