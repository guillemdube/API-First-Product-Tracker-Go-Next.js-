package handler

import (
	"database/sql"
	"encoding/json"
	"fmt"
	"net/http"
	"strings"

	"trackergo/internal/middleware"
	"trackergo/internal/model"
	"trackergo/internal/store"

	"github.com/go-chi/chi/v5"
)

// ProductHandler handles product endpoints.
type ProductHandler struct {
	store *store.Store
}

// NewProductHandler creates a ProductHandler.
func NewProductHandler(s *store.Store) *ProductHandler {
	return &ProductHandler{store: s}
}

// Create handles POST /api/products
func (h *ProductHandler) Create(w http.ResponseWriter, r *http.Request) {
	userID := middleware.GetUserID(r)

	var req model.CreateProductRequest
	if err := DecodeJSON(r, &req); err != nil {
		WriteError(w, http.StatusBadRequest, "invalid request body")
		return
	}

	req.Name = strings.TrimSpace(req.Name)
	if req.Name == "" {
		WriteError(w, http.StatusBadRequest, "name is required")
		return
	}

	product, err := h.store.CreateProduct(userID, req.Name, req.Description)
	if err != nil {
		WriteError(w, http.StatusInternalServerError, "failed to create product")
		return
	}

	// Create activity
	meta, _ := json.Marshal(map[string]string{"name": product.Name})
	h.store.CreateActivity(userID, product.ID, model.ActivityProductCreated, string(meta))

	WriteJSON(w, http.StatusCreated, product)
}

// List handles GET /api/products
func (h *ProductHandler) List(w http.ResponseWriter, r *http.Request) {
	userID := middleware.GetUserID(r)

	var statusFilter *string
	if s := r.URL.Query().Get("status"); s != "" {
		if !model.ValidStatus(s) {
			WriteError(w, http.StatusBadRequest, fmt.Sprintf("invalid status: %s", s))
			return
		}
		statusFilter = &s
	}

	products, err := h.store.ListProducts(userID, statusFilter)
	if err != nil {
		WriteError(w, http.StatusInternalServerError, "failed to list products")
		return
	}

	if products == nil {
		products = []model.DashboardProduct{}
	}

	WriteJSON(w, http.StatusOK, products)
}

// Get handles GET /api/products/{id}
func (h *ProductHandler) Get(w http.ResponseWriter, r *http.Request) {
	userID := middleware.GetUserID(r)
	productID := chi.URLParam(r, "id")

	product, err := h.store.GetProduct(productID, userID)
	if err != nil {
		if err == sql.ErrNoRows {
			WriteError(w, http.StatusNotFound, "product not found")
			return
		}
		WriteError(w, http.StatusInternalServerError, "failed to get product")
		return
	}

	WriteJSON(w, http.StatusOK, product)
}

// UpdateStatus handles PATCH /api/products/{id}/status
func (h *ProductHandler) UpdateStatus(w http.ResponseWriter, r *http.Request) {
	userID := middleware.GetUserID(r)
	productID := chi.URLParam(r, "id")

	var req model.UpdateStatusRequest
	if err := DecodeJSON(r, &req); err != nil {
		WriteError(w, http.StatusBadRequest, "invalid request body")
		return
	}

	if !model.ValidStatus(req.Status) {
		WriteError(w, http.StatusBadRequest, fmt.Sprintf("invalid status: %s", req.Status))
		return
	}

	// Get current product for activity metadata
	oldProduct, err := h.store.GetProduct(productID, userID)
	if err != nil {
		if err == sql.ErrNoRows {
			WriteError(w, http.StatusNotFound, "product not found")
			return
		}
		WriteError(w, http.StatusInternalServerError, "failed to get product")
		return
	}

	product, err := h.store.UpdateProductStatus(productID, userID, model.Status(req.Status))
	if err != nil {
		WriteError(w, http.StatusInternalServerError, "failed to update product status")
		return
	}

	// Create activity
	meta, _ := json.Marshal(map[string]string{
		"from": string(oldProduct.Status),
		"to":   req.Status,
	})
	h.store.CreateActivity(userID, productID, model.ActivityStatusChanged, string(meta))

	WriteJSON(w, http.StatusOK, product)
}

// Delete handles DELETE /api/products/{id}
func (h *ProductHandler) Delete(w http.ResponseWriter, r *http.Request) {
	userID := middleware.GetUserID(r)
	productID := chi.URLParam(r, "id")

	// Get product name for activity
	product, err := h.store.GetProduct(productID, userID)
	if err != nil {
		if err == sql.ErrNoRows {
			WriteError(w, http.StatusNotFound, "product not found")
			return
		}
		WriteError(w, http.StatusInternalServerError, "failed to get product")
		return
	}

	if err := h.store.DeleteProduct(productID, userID); err != nil {
		WriteError(w, http.StatusInternalServerError, "failed to delete product")
		return
	}

	// Create activity
	meta, _ := json.Marshal(map[string]string{"name": product.Name})
	h.store.CreateActivity(userID, productID, model.ActivityProductDeleted, string(meta))

	w.WriteHeader(http.StatusNoContent)
}
