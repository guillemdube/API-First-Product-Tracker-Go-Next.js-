package store

import (
	"database/sql"
	"time"

	"trackergo/internal/model"

	"github.com/google/uuid"
)

// Store wraps database access.
type Store struct {
	db *sql.DB
}

// New creates a new Store.
func New(db *sql.DB) *Store {
	return &Store{db: db}
}

// ---- Users ----

func (s *Store) CreateUser(email, passwordHash string) (*model.User, error) {
	u := &model.User{
		ID:           uuid.New().String(),
		Email:        email,
		PasswordHash: passwordHash,
		CreatedAt:    time.Now().UTC(),
	}
	_, err := s.db.Exec(
		"INSERT INTO users (id, email, password_hash, created_at) VALUES (?, ?, ?, ?)",
		u.ID, u.Email, u.PasswordHash, u.CreatedAt,
	)
	if err != nil {
		return nil, err
	}
	return u, nil
}

func (s *Store) GetUserByEmail(email string) (*model.User, error) {
	u := &model.User{}
	err := s.db.QueryRow(
		"SELECT id, email, password_hash, created_at FROM users WHERE email = ?", email,
	).Scan(&u.ID, &u.Email, &u.PasswordHash, &u.CreatedAt)
	if err != nil {
		return nil, err
	}
	return u, nil
}

// ---- Products ----

func (s *Store) CreateProduct(userID, name, description string) (*model.Product, error) {
	now := time.Now().UTC()
	p := &model.Product{
		ID:          uuid.New().String(),
		UserID:      userID,
		Name:        name,
		Description: description,
		Status:      model.StatusIdea,
		CreatedAt:   now,
		UpdatedAt:   now,
	}
	_, err := s.db.Exec(
		"INSERT INTO products (id, user_id, name, description, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
		p.ID, p.UserID, p.Name, p.Description, p.Status, p.CreatedAt, p.UpdatedAt,
	)
	if err != nil {
		return nil, err
	}
	return p, nil
}

func (s *Store) ListProducts(userID string, status *string) ([]model.DashboardProduct, error) {
	query := `
		SELECT p.id, p.user_id, p.name, p.description, p.status, p.created_at, p.updated_at,
			COUNT(m.id) AS total_milestones,
			COALESCE(SUM(CASE WHEN m.completed = 1 THEN 1 ELSE 0 END), 0) AS completed_milestones
		FROM products p
		LEFT JOIN milestones m ON m.product_id = p.id
		WHERE p.user_id = ?
	`
	args := []interface{}{userID}

	if status != nil && *status != "" {
		query += " AND p.status = ?"
		args = append(args, *status)
	}

	query += " GROUP BY p.id ORDER BY p.updated_at DESC"

	rows, err := s.db.Query(query, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var products []model.DashboardProduct
	for rows.Next() {
		var dp model.DashboardProduct
		if err := rows.Scan(
			&dp.ID, &dp.UserID, &dp.Name, &dp.Description, &dp.Status,
			&dp.CreatedAt, &dp.UpdatedAt,
			&dp.TotalMilestones, &dp.CompletedMilestones,
		); err != nil {
			return nil, err
		}
		products = append(products, dp)
	}
	return products, rows.Err()
}

func (s *Store) GetProduct(id, userID string) (*model.Product, error) {
	p := &model.Product{}
	err := s.db.QueryRow(
		"SELECT id, user_id, name, description, status, created_at, updated_at FROM products WHERE id = ? AND user_id = ?",
		id, userID,
	).Scan(&p.ID, &p.UserID, &p.Name, &p.Description, &p.Status, &p.CreatedAt, &p.UpdatedAt)
	if err != nil {
		return nil, err
	}
	return p, nil
}

func (s *Store) UpdateProductStatus(id, userID string, status model.Status) (*model.Product, error) {
	now := time.Now().UTC()
	res, err := s.db.Exec(
		"UPDATE products SET status = ?, updated_at = ? WHERE id = ? AND user_id = ?",
		status, now, id, userID,
	)
	if err != nil {
		return nil, err
	}
	affected, _ := res.RowsAffected()
	if affected == 0 {
		return nil, sql.ErrNoRows
	}
	return s.GetProduct(id, userID)
}

func (s *Store) DeleteProduct(id, userID string) error {
	res, err := s.db.Exec("DELETE FROM products WHERE id = ? AND user_id = ?", id, userID)
	if err != nil {
		return err
	}
	affected, _ := res.RowsAffected()
	if affected == 0 {
		return sql.ErrNoRows
	}
	return nil
}

// ---- Milestones ----

func (s *Store) CreateMilestone(productID, title string, dueDate *time.Time) (*model.Milestone, error) {
	m := &model.Milestone{
		ID:        uuid.New().String(),
		ProductID: productID,
		Title:     title,
		DueDate:   dueDate,
		Completed: false,
		CreatedAt: time.Now().UTC(),
	}
	_, err := s.db.Exec(
		"INSERT INTO milestones (id, product_id, title, due_date, completed, created_at) VALUES (?, ?, ?, ?, ?, ?)",
		m.ID, m.ProductID, m.Title, m.DueDate, m.Completed, m.CreatedAt,
	)
	if err != nil {
		return nil, err
	}
	return m, nil
}

func (s *Store) ListMilestones(productID string) ([]model.Milestone, error) {
	rows, err := s.db.Query(
		"SELECT id, product_id, title, due_date, completed, created_at FROM milestones WHERE product_id = ? ORDER BY created_at ASC",
		productID,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var milestones []model.Milestone
	for rows.Next() {
		var m model.Milestone
		if err := rows.Scan(&m.ID, &m.ProductID, &m.Title, &m.DueDate, &m.Completed, &m.CreatedAt); err != nil {
			return nil, err
		}
		milestones = append(milestones, m)
	}
	return milestones, rows.Err()
}

func (s *Store) CompleteMilestone(id, productID string) (*model.Milestone, error) {
	res, err := s.db.Exec(
		"UPDATE milestones SET completed = 1 WHERE id = ? AND product_id = ?",
		id, productID,
	)
	if err != nil {
		return nil, err
	}
	affected, _ := res.RowsAffected()
	if affected == 0 {
		return nil, sql.ErrNoRows
	}

	m := &model.Milestone{}
	err = s.db.QueryRow(
		"SELECT id, product_id, title, due_date, completed, created_at FROM milestones WHERE id = ?", id,
	).Scan(&m.ID, &m.ProductID, &m.Title, &m.DueDate, &m.Completed, &m.CreatedAt)
	if err != nil {
		return nil, err
	}
	return m, nil
}

// ---- Activities ----

func (s *Store) CreateActivity(userID, productID string, actType model.ActivityType, metadata string) (*model.Activity, error) {
	a := &model.Activity{
		ID:        uuid.New().String(),
		UserID:    userID,
		ProductID: productID,
		Type:      actType,
		Metadata:  metadata,
		CreatedAt: time.Now().UTC(),
	}
	_, err := s.db.Exec(
		"INSERT INTO activities (id, user_id, product_id, type, metadata, created_at) VALUES (?, ?, ?, ?, ?, ?)",
		a.ID, a.UserID, a.ProductID, a.Type, a.Metadata, a.CreatedAt,
	)
	if err != nil {
		return nil, err
	}
	return a, nil
}

func (s *Store) ListActivities(userID string, limit int) ([]model.Activity, error) {
	if limit <= 0 {
		limit = 50
	}
	rows, err := s.db.Query(
		"SELECT id, user_id, product_id, type, metadata, created_at FROM activities WHERE user_id = ? ORDER BY created_at DESC LIMIT ?",
		userID, limit,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var activities []model.Activity
	for rows.Next() {
		var a model.Activity
		if err := rows.Scan(&a.ID, &a.UserID, &a.ProductID, &a.Type, &a.Metadata, &a.CreatedAt); err != nil {
			return nil, err
		}
		activities = append(activities, a)
	}
	return activities, rows.Err()
}
