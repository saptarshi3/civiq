export type Role = "CITIZEN" | "OFFICER" | "SUPER_ADMIN";
export type ComplaintStatus = "PENDING" | "ASSIGNED" | "IN_PROGRESS" | "RESOLVED" | "REJECTED";
export type Severity = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
export type Category = "POTHOLE" | "GARBAGE" | "WATER_LEAKAGE" | "BROKEN_STREETLIGHT" | "DRAINAGE" | "OTHER";

export type User = {
  id: string;
  email: string;
  role: Role;
  profile: { fullName: string; ward?: string; department?: Department | null } | null;
};

export type Department = {
  id: string;
  name: string;
  slug: string;
  categories: Category[];
};

export type ComplaintImage = {
  id: string;
  url: string;
  objectKey: string;
};

export type Complaint = {
  id: string;
  referenceCode: string;
  title: string;
  description: string;
  category: Category;
  severity: Severity;
  status: ComplaintStatus;
  latitude: string | number;
  longitude: string | number;
  address?: string | null;
  ward?: string | null;
  duplicateConfidence: number;
  aiMetadata: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
  resolvedAt?: string | null;
  citizen?: User;
  department?: Department | null;
  images: ComplaintImage[];
  updates: Array<{ id: string; remarks: string; status?: ComplaintStatus; createdAt: string; author: User }>;
  assignments: Array<{ id: string; assignedAt: string; endedAt?: string | null; officer: User }>;
};
