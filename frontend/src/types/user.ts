export type UserRole = "donor" | "student" | "admin";

export interface User {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  role: UserRole;
  is_active: boolean;
  avatar: string | null;
  student_profile?: StudentProfile | null;
}

export interface StudentProfile {
  id: number;
  user_id: number;
  nim: string;
  university: string;
  faculty: string | null;
  major: string;
  entry_year: number | null;
  campus_email: string | null;
  bank_name: string | null;
  account_holder: string | null;
  verification_status: "pending" | "approved" | "rejected";
  rejection_reason: string | null;
  reviewed_at: string | null;
  user?: Pick<User, "id" | "name" | "email" | "phone" | "role">;
}
