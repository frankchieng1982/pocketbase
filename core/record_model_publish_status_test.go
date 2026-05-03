package core_test

import (
	"testing"
	"time"

	"github.com/pocketbase/pocketbase/core"
	"github.com/pocketbase/pocketbase/tools/types"
)

func TestRecordPublishStatusMethods(t *testing.T) {
	t.Parallel()

	baseCollection := core.NewBaseCollection("test_base")
	baseCollection.Fields.Add(&core.DateField{Name: "publishAt"})

	authCollection := core.NewAuthCollection("test_auth")
	authCollection.Fields.Add(&core.DateField{Name: "publishAt"})

	baseCollectionWithoutField := core.NewBaseCollection("test_without_field")

	now := types.NowDateTime()
	futureTime := types.NowDateTime().Add(24 * time.Hour)
	pastTime := types.NowDateTime().Add(-24 * time.Hour)

	scenarios := []struct {
		name              string
		collection        *core.Collection
		publishAt         types.DateTime
		expectedDraft     bool
		expectedScheduled bool
		expectedPublished bool
		expectedStatus    string
	}{
		{
			name:              "base collection - publishAt empty (draft)",
			collection:        baseCollection,
			publishAt:         types.DateTime{},
			expectedDraft:     true,
			expectedScheduled: false,
			expectedPublished: false,
			expectedStatus:    "draft",
		},
		{
			name:              "base collection - publishAt in future (scheduled)",
			collection:        baseCollection,
			publishAt:         futureTime,
			expectedDraft:     false,
			expectedScheduled: true,
			expectedPublished: false,
			expectedStatus:    "scheduled",
		},
		{
			name:              "base collection - publishAt now (published)",
			collection:        baseCollection,
			publishAt:         now,
			expectedDraft:     false,
			expectedScheduled: false,
			expectedPublished: true,
			expectedStatus:    "published",
		},
		{
			name:              "base collection - publishAt in past (published)",
			collection:        baseCollection,
			publishAt:         pastTime,
			expectedDraft:     false,
			expectedScheduled: false,
			expectedPublished: true,
			expectedStatus:    "published",
		},
		{
			name:              "base collection without publishAt field",
			collection:        baseCollectionWithoutField,
			publishAt:         types.DateTime{},
			expectedDraft:     false,
			expectedScheduled: false,
			expectedPublished: true,
			expectedStatus:    "",
		},
		{
			name:              "auth collection with publishAt field (no publish capability)",
			collection:        authCollection,
			publishAt:         types.DateTime{},
			expectedDraft:     false,
			expectedScheduled: false,
			expectedPublished: true,
			expectedStatus:    "",
		},
	}

	for _, s := range scenarios {
		t.Run(s.name, func(t *testing.T) {
			t.Parallel()

			record := core.NewRecord(s.collection)
			record.SetPublishAt(s.publishAt)

			if record.IsDraft() != s.expectedDraft {
				t.Errorf("Expected IsDraft %v, got %v", s.expectedDraft, record.IsDraft())
			}

			if record.IsScheduled() != s.expectedScheduled {
				t.Errorf("Expected IsScheduled %v, got %v", s.expectedScheduled, record.IsScheduled())
			}

			if record.IsPublished() != s.expectedPublished {
				t.Errorf("Expected IsPublished %v, got %v", s.expectedPublished, record.IsPublished())
			}

			if record.PublishStatus() != s.expectedStatus {
				t.Errorf("Expected PublishStatus %q, got %q", s.expectedStatus, record.PublishStatus())
			}
		})
	}
}
