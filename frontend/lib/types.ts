export type Role = "user" | "admin";
export type Status = "open" | "in_progress" | "resolved" | "closed";
export type Priority = "low" | "medium" | "high" | "urgent";
export type Category = "technical" | "billing" | "account" | "feature_request" | "other";

export interface User { id: number; name: string; email: string; role: Role }
export interface Ticket {
  id: number; title: string; description: string; category: Category; priority: Priority; status: Status;
  user_id: number; user_name: string; user_email: string; comment_count: number;
  created_at: string; updated_at: string; resolved_at: string | null;
}
export interface Comment { id: number; body: string; created_at: string; user_id: number; user_name: string; user_role: Role }
export interface Activity { id: number; ticket_id: number | null; event_type: string; message: string; created_at: string }
export interface Notification { id: number; ticket_id: number | null; message: string; is_read: boolean; created_at: string }
export interface Stats {
  total: number; byStatus: Partial<Record<Status, number>>; byPriority: Partial<Record<Priority, number>>;
  daily: { day: string; count: number }[];
}
