// API client for TrackerGo backend

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

interface RequestOptions {
  method?: string;
  body?: unknown;
  token?: string;
}

export interface ApiError {
  error: string;
}

async function request<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  if (opts.token) {
    headers["Authorization"] = `Bearer ${opts.token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    method: opts.method || "GET",
    headers,
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });

  if (!res.ok) {
    const err: ApiError = await res.json().catch(() => ({ error: "Unknown error" }));
    throw new Error(err.error || `HTTP ${res.status}`);
  }

  if (res.status === 204) return {} as T;
  return res.json();
}

// --- Types ---

export type ProductStatus = "idea" | "building" | "launched" | "archived";

export interface User {
  id: string;
  email: string;
  created_at: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface Product {
  id: string;
  user_id: string;
  name: string;
  description: string;
  status: ProductStatus;
  created_at: string;
  updated_at: string;
}

export interface DashboardProduct extends Product {
  total_milestones: number;
  completed_milestones: number;
}

export interface Milestone {
  id: string;
  product_id: string;
  title: string;
  due_date?: string;
  completed: boolean;
  created_at: string;
}

export interface Activity {
  id: string;
  user_id: string;
  product_id: string;
  type: string;
  metadata: string;
  created_at: string;
}

// --- Auth ---

export function register(email: string, password: string) {
  return request<AuthResponse>("/api/auth/register", {
    method: "POST",
    body: { email, password },
  });
}

export function login(email: string, password: string) {
  return request<AuthResponse>("/api/auth/login", {
    method: "POST",
    body: { email, password },
  });
}

// --- Products ---

export function listProducts(token: string, status?: ProductStatus) {
  const query = status ? `?status=${status}` : "";
  return request<DashboardProduct[]>(`/api/products${query}`, { token });
}

export function getProduct(token: string, id: string) {
  return request<Product>(`/api/products/${id}`, { token });
}

export function createProduct(token: string, name: string, description: string) {
  return request<Product>("/api/products", {
    method: "POST",
    body: { name, description },
    token,
  });
}

export function updateProductStatus(token: string, id: string, status: ProductStatus) {
  return request<Product>(`/api/products/${id}/status`, {
    method: "PATCH",
    body: { status },
    token,
  });
}

export function deleteProduct(token: string, id: string) {
  return request<void>(`/api/products/${id}`, {
    method: "DELETE",
    token,
  });
}

// --- Milestones ---

export function listMilestones(token: string, productId: string) {
  return request<Milestone[]>(`/api/products/${productId}/milestones`, { token });
}

export function createMilestone(token: string, productId: string, title: string, dueDate?: string) {
  return request<Milestone>(`/api/products/${productId}/milestones`, {
    method: "POST",
    body: { title, due_date: dueDate || undefined },
    token,
  });
}

export function completeMilestone(token: string, productId: string, milestoneId: string) {
  return request<Milestone>(`/api/products/${productId}/milestones/${milestoneId}/complete`, {
    method: "PATCH",
    token,
  });
}

// --- Activity ---

export function listActivities(token: string, limit?: number) {
  const query = limit ? `?limit=${limit}` : "";
  return request<Activity[]>(`/api/activity${query}`, { token });
}
