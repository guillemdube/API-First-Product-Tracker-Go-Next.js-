package handler

import (
	"database/sql"
	"encoding/json"
	"net/http"
	"strings"

	"trackergo/internal/middleware"
	"trackergo/internal/model"
	"trackergo/internal/store"

	"github.com/go-chi/chi/v5"
)

// MilestoneHandler handles milestone endpoints.
type MilestoneHandler struct {
	store *store.Store
}

// NewMilestoneHandler creates a MilestoneHandler.
func NewMilestoneHandler(s *store.Store) *MilestoneHandler {
	return &MilestoneHandler{store: s}
}

// Create handles POST /api/products/{id}/milestones
func (h *MilestoneHandler) Create(w http.ResponseWriter, r *http.Request) {
	userID := middleware.GetUserID(r)
	productID := chi.URLParam(r, "id")

	// Verify product ownership
	_, err := h.store.GetProduct(productID, userID)
	if err != nil {
		if err == sql.ErrNoRows {
			WriteError(w, http.StatusNotFound, "product not found")
			return
		}
		WriteError(w, http.StatusInternalServerError, "failed to verify product")
		return
	}

	var req model.CreateMilestoneRequest
	if err := DecodeJSON(r, &req); err != nil {
		WriteError(w, http.StatusBadRequest, "invalid request body")
		return
	}

	req.Title = strings.TrimSpace(req.Title)
	if req.Title == "" {
		WriteError(w, http.StatusBadRequest, "title is required")
		return
	}

	milestone, err := h.store.CreateMilestone(productID, req.Title, req.DueDate)
	if err != nil {
		WriteError(w, http.StatusInternalServerError, "failed to create milestone")
		return
	}

	// Create activity
	meta, _ := json.Marshal(map[string]string{"title": milestone.Title})
	h.store.CreateActivity(userID, productID, model.ActivityMilestoneAdded, string(meta))

	WriteJSON(w, http.StatusCreated, milestone)
}

// List handles GET /api/products/{id}/milestones
func (h *MilestoneHandler) List(w http.ResponseWriter, r *http.Request) {
	userID := middleware.GetUserID(r)
	productID := chi.URLParam(r, "id")

	// Verify product ownership
	_, err := h.store.GetProduct(productID, userID)
	if err != nil {
		if err == sql.ErrNoRows {
			WriteError(w, http.StatusNotFound, "product not found")
			return
		}
		WriteError(w, http.StatusInternalServerError, "failed to verify product")
		return
	}

	milestones, err := h.store.ListMilestones(productID)
	if err != nil {
		WriteError(w, http.StatusInternalServerError, "failed to list milestones")
		return
	}

	if milestones == nil {
		milestones = []model.Milestone{}
	}

	WriteJSON(w, http.StatusOK, milestones)
}

// Complete handles PATCH /api/products/{id}/milestones/{milestoneId}/complete
func (h *MilestoneHandler) Complete(w http.ResponseWriter, r *http.Request) {
	userID := middleware.GetUserID(r)
	productID := chi.URLParam(r, "id")
	milestoneID := chi.URLParam(r, "milestoneId")

	// Verify product ownership
	_, err := h.store.GetProduct(productID, userID)
	if err != nil {
		if err == sql.ErrNoRows {
			WriteError(w, http.StatusNotFound, "product not found")
			return
		}
		WriteError(w, http.StatusInternalServerError, "failed to verify product")
		return
	}

	milestone, err := h.store.CompleteMilestone(milestoneID, productID)
	if err != nil {
		if err == sql.ErrNoRows {
			WriteError(w, http.StatusNotFound, "milestone not found")
			return
		}
		WriteError(w, http.StatusInternalServerError, "failed to complete milestone")
		return
	}

	// Create activity
	meta, _ := json.Marshal(map[string]string{"title": milestone.Title})
	h.store.CreateActivity(userID, productID, model.ActivityMilestoneCompleted, string(meta))

	WriteJSON(w, http.StatusOK, milestone)
}
