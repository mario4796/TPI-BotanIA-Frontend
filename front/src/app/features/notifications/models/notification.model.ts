export interface AppNotification {
  id: string;
  title: string;
  body: string;
  createdAt: string;
  read: boolean;
  route: string;
  icon: string;
  actionLabel?: string;
}