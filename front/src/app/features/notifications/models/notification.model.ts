export interface AppNotification {
  id: string;
  title: string;
  body: string;
  priority: 'normal' | 'urgent';
  icon: string;
  targetId: string | null;
  sourceType: string;
  createdAt: string;
  plantName?: string; // Viene del backend
  imageUrl?: string;  // Viene del backend
}