package model

import "time"

// Status represents the current state of a product.
type Status string

const (
	StatusIdea     Status = "idea"
	StatusBuilding Status = "building"
	StatusLaunched Status = "launched"
	StatusArchived Status = "archived"
)

func ValidStatus(s string) bool {
	switch Status(s) {
	case StatusIdea, StatusBuilding, StatusLaunched, StatusArchived:
		return true
	}
	return false
}

// ActivityType represents the type of activity event.
type ActivityType string

const (
	ActivityProductCreated     ActivityType = "product_created"
	ActivityStatusChanged      ActivityType = "status_changed"
	ActivityMilestoneAdded     ActivityType = "milestone_added"
	ActivityMilestoneCompleted ActivityType = "milestone_completed"
	ActivityProductDeleted     ActivityType = "product_deleted"
)

// User represents an authenticated user.
type User struct {
	ID           string    `json:"id"`
	Email        string    `json:"email"`
	PasswordHash string    `json:"-"`
	CreatedAt    time.Time `json:"created_at"`
}

// Product represents a project / startup idea.
type Product struct {
	ID          string    `json:"id"`
	UserID      string    `json:"user_id"`
	Name        string    `json:"name"`
	Description string    `json:"description"`
	Status      Status    `json:"status"`
	CreatedAt   time.Time `json:"created_at"`
	UpdatedAt   time.Time `json:"updated_at"`
}

// Milestone represents a milestone within a product.
type Milestone struct {
	ID        string     `json:"id"`
	ProductID string     `json:"product_id"`
	Title     string     `json:"title"`
	DueDate   *time.Time `json:"due_date,omitempty"`
	Completed bool       `json:"completed"`
	CreatedAt time.Time  `json:"created_at"`
}

// Activity represents an activity event in the feed.
type Activity struct {
	ID        string       `json:"id"`
	UserID    string       `json:"user_id"`
	ProductID string       `json:"product_id"`
	Type      ActivityType `json:"type"`
	Metadata  string       `json:"metadata"` // JSON string
	CreatedAt time.Time    `json:"created_at"`
}

// --- Request / Response DTOs ---

type RegisterRequest struct {
	Email    string `json:"email"`
	Password string `json:"password"`
}

type LoginRequest struct {
	Email    string `json:"email"`
	Password string `json:"password"`
}

type AuthResponse struct {
	Token string `json:"token"`
	User  User   `json:"user"`
}

type CreateProductRequest struct {
	Name        string `json:"name"`
	Description string `json:"description"`
}

type UpdateStatusRequest struct {
	Status string `json:"status"`
}

type CreateMilestoneRequest struct {
	Title   string     `json:"title"`
	DueDate *time.Time `json:"due_date,omitempty"`
}

type ErrorResponse struct {
	Error string `json:"error"`
}

// DashboardProduct extends Product with milestone stats.
type DashboardProduct struct {
	Product
	TotalMilestones     int `json:"total_milestones"`
	CompletedMilestones int `json:"completed_milestones"`
}
