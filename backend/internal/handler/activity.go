package handler

import (
	"net/http"
	"strconv"

	"trackergo/internal/middleware"
	"trackergo/internal/model"
	"trackergo/internal/store"
)

// ActivityHandler handles activity feed endpoints.
type ActivityHandler struct {
	store *store.Store
}

// NewActivityHandler creates an ActivityHandler.
func NewActivityHandler(s *store.Store) *ActivityHandler {
	return &ActivityHandler{store: s}
}

// List handles GET /api/activity
func (h *ActivityHandler) List(w http.ResponseWriter, r *http.Request) {
	userID := middleware.GetUserID(r)

	limit := 50
	if l := r.URL.Query().Get("limit"); l != "" {
		if parsed, err := strconv.Atoi(l); err == nil && parsed > 0 && parsed <= 200 {
			limit = parsed
		}
	}

	activities, err := h.store.ListActivities(userID, limit)
	if err != nil {
		WriteError(w, http.StatusInternalServerError, "failed to list activities")
		return
	}

	if activities == nil {
		activities = []model.Activity{}
	}

	WriteJSON(w, http.StatusOK, activities)
}
