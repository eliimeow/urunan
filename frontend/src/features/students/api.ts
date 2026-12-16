import { api } from "@/lib/api-client";
import { toFormData } from "@/lib/form-data";
import type { StudentProfile } from "@/types";

export interface StudentProfileInput {
  nim: string;
  university: string;
  faculty: string;
  major: string;
  entry_year: string;
  campus_email: string;
  bank_name: string;
  account_number: string;
  account_holder: string;
  ktm: File | null;
  selfie: File | null;
}

export const getStudentProfile = () =>
  api.get<{ profile: StudentProfile | null }>("/api/student/profile").then((res) => res.profile);

export const submitStudentProfile = (input: StudentProfileInput) =>
  api.post("/api/student/profile", toFormData({ ...input }));
