"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import {
  getProduct,
  updateProductStatus,
  listMilestones,
  createMilestone,
  completeMilestone,
  listActivities,
  type Product,
  type Milestone,
  type Activity,
  type ProductStatus,
} from "@/lib/api";
import StatusBadge from "@/components/status-badge";
import ActivityFeed from "@/components/activity-feed";

const STATUSES: ProductStatus[] = ["idea", "building", "launched", "archived"];

export default function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { token } = useAuth();
  const router = useRouter();

  const [product, setProduct] = useState<Product | null>(null);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [newMilestone, setNewMilestone] = useState("");
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    if (!token || !id) return;
    try {
      const [prod, ms, acts] = await Promise.all([
        getProduct(token, id),
        listMilestones(token, id),
        listActivities(token, 30),
      ]);
      setProduct(prod);
      setMilestones(ms);
      // Filter activities for this product
      setActivities(acts.filter((a) => a.product_id === id));
    } catch {
      router.push("/dashboard");
    } finally {
      setLoading(false);
    }
  }, [token, id, router]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleStatusChange(status: ProductStatus) {
    if (!token || !id) return;
    await updateProductStatus(token, id, status);
    loadData();
  }

  async function handleAddMilestone() {
    if (!token || !id || !newMilestone.trim()) return;
    await createMilestone(token, id, newMilestone.trim());
    setNewMilestone("");
    loadData();
  }

  async function handleCompleteMilestone(milestoneId: string) {
    if (!token || !id) return;
    await completeMilestone(token, id, milestoneId);
    loadData();
  }

  if (loading || !product) {
    return <div className="text-center text-gray-500 py-12">Loading...</div>;
  }

  const completedCount = milestones.filter((m) => m.completed).length;

  return (
    <div>
      <button
        onClick={() => router.push("/dashboard")}
        className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-700 mb-6 font-medium group"
      >
        <svg className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
        Back to dashboard
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Product header */}
          <div className="card p-6">
            <div className="flex items-start justify-between mb-3">
              <h1 className="text-2xl font-bold text-slate-900">{product.name}</h1>
              <StatusBadge status={product.status} />
            </div>
            {product.description && (
              <p className="text-slate-600 leading-relaxed mb-5">{product.description}</p>
            )}

            {/* Status change buttons */}
            <div className="flex gap-2 flex-wrap">
              {STATUSES.map((s) => (
                <button
                  key={s}
                  onClick={() => handleStatusChange(s)}
                  disabled={s === product.status}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
                    s === product.status
                      ? "bg-slate-100 text-slate-400 cursor-not-allowed ring-1 ring-inset ring-slate-200"
                      : "bg-slate-100 text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 hover:ring-1 hover:ring-indigo-200 active:scale-[0.97]"
                  }`}
                >
                  {s === product.status ? `Current: ${s}` : `Move to ${s}`}
                </button>
              ))}
            </div>
          </div>

          {/* Milestones */}
          <div className="card p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-indigo-100 flex items-center justify-center">
                  <svg className="w-4 h-4 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                  </svg>
                </div>
                <h2 className="text-lg font-bold text-slate-900">Milestones</h2>
              </div>
              <span className="text-sm text-slate-500 font-medium bg-slate-100 px-2.5 py-1 rounded-lg">
                {completedCount}/{milestones.length}
              </span>
            </div>

            {/* Progress bar */}
            {milestones.length > 0 && (
              <div className="mb-5">
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="text-slate-500">Progress</span>
                  <span className="font-semibold text-slate-700">
                    {Math.round((completedCount / milestones.length) * 100)}%
                  </span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-2">
                  <div
                    className="bg-gradient-to-r from-indigo-500 to-emerald-500 h-2 rounded-full transition-all duration-500"
                    style={{
                      width: `${(completedCount / milestones.length) * 100}%`,
                    }}
                  />
                </div>
              </div>
            )}

            {/* Add milestone form */}
            <div className="flex gap-2 mb-5">
              <input
                type="text"
                value={newMilestone}
                onChange={(e) => setNewMilestone(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleAddMilestone()}
                placeholder="Add a milestone..."
                className="flex-1 rounded-xl border border-slate-200 bg-slate-50/50 px-4 py-2.5 text-sm placeholder:text-slate-400"
              />
              <button
                onClick={handleAddMilestone}
                disabled={!newMilestone.trim()}
                className="bg-gradient-to-r from-indigo-600 to-indigo-500 text-white rounded-xl px-5 py-2.5 text-sm font-semibold hover:from-indigo-700 hover:to-indigo-600 disabled:opacity-40 shadow-sm active:scale-[0.97]"
              >
                Add
              </button>
            </div>

            {/* Milestone list */}
            <div className="space-y-1">
              {milestones.length === 0 ? (
                <div className="text-center py-8">
                  <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-slate-100 mb-3">
                    <svg className="w-6 h-6 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                    </svg>
                  </div>
                  <p className="text-slate-400 text-sm">No milestones yet — add one above</p>
                </div>
              ) : (
                milestones.map((m) => (
                  <div
                    key={m.id}
                    className={`flex items-center gap-3 px-3 py-3 rounded-xl transition-colors ${
                      m.completed ? "bg-emerald-50/50" : "hover:bg-slate-50"
                    }`}
                  >
                    <button
                      onClick={() => !m.completed && handleCompleteMilestone(m.id)}
                      disabled={m.completed}
                      className={`w-5 h-5 rounded-md border-2 flex items-center justify-center flex-shrink-0 transition-all ${
                        m.completed
                          ? "bg-emerald-500 border-emerald-500 text-white shadow-sm shadow-emerald-200"
                          : "border-slate-300 hover:border-indigo-400 hover:bg-indigo-50"
                      }`}
                    >
                      {m.completed && (
                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                        </svg>
                      )}
                    </button>
                    <span
                      className={`text-sm flex-1 ${
                        m.completed ? "line-through text-slate-400" : "text-slate-800 font-medium"
                      }`}
                    >
                      {m.title}
                    </span>
                    {m.due_date && (
                      <span className="text-[11px] text-slate-400 bg-slate-100 px-2 py-0.5 rounded-md font-medium">
                        {new Date(m.due_date).toLocaleDateString()}
                      </span>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Activity sidebar */}
        <div>
          <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-3">
            Product Activity
          </h2>
          <ActivityFeed activities={activities} />
        </div>
      </div>
    </div>
  );
}
