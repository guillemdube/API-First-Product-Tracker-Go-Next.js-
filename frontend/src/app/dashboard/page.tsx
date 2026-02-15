"use client";

import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/lib/auth-context";
import {
  listProducts,
  listActivities,
  createProduct,
  deleteProduct,
  type DashboardProduct,
  type Activity,
  type ProductStatus,
} from "@/lib/api";
import ProductCard from "@/components/product-card";
import ActivityFeed from "@/components/activity-feed";
import CreateProductModal from "@/components/create-product-modal";

const STATUS_FILTERS: { label: string; value: ProductStatus | "all" }[] = [
  { label: "All", value: "all" },
  { label: "Idea", value: "idea" },
  { label: "Building", value: "building" },
  { label: "Launched", value: "launched" },
  { label: "Archived", value: "archived" },
];

export default function DashboardPage() {
  const { token } = useAuth();
  const [products, setProducts] = useState<DashboardProduct[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [statusFilter, setStatusFilter] = useState<ProductStatus | "all">("all");
  const [showCreate, setShowCreate] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    if (!token) return;
    try {
      const status = statusFilter === "all" ? undefined : statusFilter;
      const [prods, acts] = await Promise.all([
        listProducts(token, status),
        listActivities(token, 20),
      ]);
      setProducts(prods);
      setActivities(acts);
    } catch {
      // silently handle
    } finally {
      setLoading(false);
    }
  }, [token, statusFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleCreate(name: string, description: string) {
    if (!token) return;
    await createProduct(token, name, description);
    setShowCreate(false);
    loadData();
  }

  async function handleDelete(id: string) {
    if (!token) return;
    if (!confirm("Delete this product and all its milestones?")) return;
    await deleteProduct(token, id);
    loadData();
  }

  if (loading) {
    return <div className="text-center text-gray-500 py-12">Loading...</div>;
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {products.length} product{products.length !== 1 ? "s" : ""} tracked
          </p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="inline-flex items-center gap-2 bg-gradient-to-r from-indigo-600 to-indigo-500 text-white rounded-xl px-5 py-2.5 text-sm font-semibold hover:from-indigo-700 hover:to-indigo-600 shadow-md shadow-indigo-200 hover:shadow-lg hover:shadow-indigo-200 active:scale-[0.98]"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
          </svg>
          New Product
        </button>
      </div>

      {/* Status filter tabs */}
      <div className="flex gap-1 mb-8 bg-slate-100/80 rounded-xl p-1 w-fit border border-slate-200/50">
        {STATUS_FILTERS.map((f) => (
          <button
            key={f.value}
            onClick={() => setStatusFilter(f.value)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              statusFilter === f.value
                ? "bg-white text-slate-900 shadow-sm ring-1 ring-slate-200/50"
                : "text-slate-500 hover:text-slate-700 hover:bg-white/50"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Products grid */}
        <div className="lg:col-span-2">
          {products.length === 0 ? (
            <div className="card p-16 text-center">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-slate-100 mb-4">
                <svg className="w-8 h-8 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                </svg>
              </div>
              <p className="text-slate-500 mb-1 font-medium">No products yet</p>
              <p className="text-slate-400 text-sm mb-5">Start tracking your first product idea</p>
              <button
                onClick={() => setShowCreate(true)}
                className="text-indigo-600 hover:text-indigo-700 text-sm font-semibold"
              >
                + Create your first product
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {products.map((p) => (
                <ProductCard key={p.id} product={p} onDelete={handleDelete} />
              ))}
            </div>
          )}
        </div>

        {/* Activity sidebar */}
        <div>
          <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-3">
            Recent Activity
          </h2>
          <ActivityFeed activities={activities} />
        </div>
      </div>

      {showCreate && (
        <CreateProductModal
          onClose={() => setShowCreate(false)}
          onCreate={handleCreate}
        />
      )}
    </div>
  );
}
