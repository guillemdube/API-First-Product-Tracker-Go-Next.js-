"use client";

import Link from "next/link";
import type { DashboardProduct } from "@/lib/api";
import StatusBadge from "./status-badge";

interface Props {
  product: DashboardProduct;
  onDelete: (id: string) => void;
}

export default function ProductCard({ product, onDelete }: Props) {
  const progress =
    product.total_milestones > 0
      ? Math.round((product.completed_milestones / product.total_milestones) * 100)
      : 0;

  return (
    <div className="card p-5 group relative overflow-hidden">
      {/* Subtle top accent */}
      <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 opacity-0 group-hover:opacity-100 transition-opacity" />

      <div className="flex items-start justify-between mb-3">
        <Link
          href={`/dashboard/product/${product.id}`}
          className="text-base font-semibold text-slate-900 hover:text-indigo-600 transition-colors leading-snug"
        >
          {product.name}
        </Link>
        <StatusBadge status={product.status} />
      </div>

      {product.description && (
        <p className="text-sm text-slate-500 mb-4 line-clamp-2 leading-relaxed">
          {product.description}
        </p>
      )}

      {/* Milestone progress */}
      {product.total_milestones > 0 && (
        <div className="mb-3">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="text-slate-500 font-medium">
              {product.completed_milestones} of {product.total_milestones} milestones
            </span>
            <span className="text-slate-400">{progress}%</span>
          </div>
          <div className="w-full bg-slate-100 rounded-full h-1.5">
            <div
              className="bg-gradient-to-r from-indigo-500 to-purple-500 h-1.5 rounded-full transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}

      {product.total_milestones === 0 && (
        <p className="text-xs text-slate-400 mb-3">No milestones yet</p>
      )}

      <div className="flex items-center justify-between pt-3 border-t border-slate-100">
        <Link
          href={`/dashboard/product/${product.id}`}
          className="text-xs text-indigo-600 font-medium hover:text-indigo-700"
        >
          View details &rarr;
        </Link>
        <button
          onClick={(e) => {
            e.preventDefault();
            onDelete(product.id);
          }}
          className="opacity-0 group-hover:opacity-100 text-xs text-red-400 hover:text-red-600 transition-all font-medium"
        >
          Delete
        </button>
      </div>
    </div>
  );
}
