package router

import (
	"net/http"

	"trackergo/internal/handler"
	"trackergo/internal/middleware"
	"trackergo/internal/store"

	"github.com/go-chi/chi/v5"
	chimw "github.com/go-chi/chi/v5/middleware"
	"github.com/go-chi/cors"
)

// New creates a configured chi router with all routes.
func New(s *store.Store, jwtSecret string) http.Handler {
	r := chi.NewRouter()

	// Global middleware
	r.Use(chimw.Logger)
	r.Use(chimw.Recoverer)
	r.Use(chimw.RealIP)
	r.Use(cors.Handler(cors.Options{
		AllowedOrigins:   []string{"http://localhost:3000"},
		AllowedMethods:   []string{"GET", "POST", "PATCH", "DELETE", "OPTIONS"},
		AllowedHeaders:   []string{"Accept", "Authorization", "Content-Type"},
		ExposedHeaders:   []string{"Link"},
		AllowCredentials: true,
		MaxAge:           300,
	}))

	// Handlers
	authH := handler.NewAuthHandler(s, jwtSecret)
	productH := handler.NewProductHandler(s)
	milestoneH := handler.NewMilestoneHandler(s)
	activityH := handler.NewActivityHandler(s)

	// Health check
	r.Get("/api/health", func(w http.ResponseWriter, r *http.Request) {
		handler.WriteJSON(w, http.StatusOK, map[string]string{"status": "ok"})
	})

	// Public routes
	r.Post("/api/auth/register", authH.Register)
	r.Post("/api/auth/login", authH.Login)

	// Protected routes
	r.Group(func(r chi.Router) {
		r.Use(middleware.Auth(jwtSecret))

		// Products
		r.Post("/api/products", productH.Create)
		r.Get("/api/products", productH.List)
		r.Get("/api/products/{id}", productH.Get)
		r.Patch("/api/products/{id}/status", productH.UpdateStatus)
		r.Delete("/api/products/{id}", productH.Delete)

		// Milestones
		r.Post("/api/products/{id}/milestones", milestoneH.Create)
		r.Get("/api/products/{id}/milestones", milestoneH.List)
		r.Patch("/api/products/{id}/milestones/{milestoneId}/complete", milestoneH.Complete)

		// Activity feed
		r.Get("/api/activity", activityH.List)
	})

	return r
}
