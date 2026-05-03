package apis_test

import (
	"bytes"
	"net/http"
	"testing"
	"time"

	"github.com/pocketbase/pocketbase/core"
	"github.com/pocketbase/pocketbase/tests"
	"github.com/pocketbase/pocketbase/tools/types"
)

const testAdminToken = "eyJhbGciOiJIUzI1NiJ9.eyJpZCI6InN5d2JoZWNuaDQ2cmhtMCIsInR5cGUiOiJhdXRoIiwiY29sbGVjdGlvbklkIjoicGJjXzMxNDI2MzU4MjMiLCJleHAiOjI1MjQ2MDQ0NjEsInJlZnJlc2hhYmxlIjp0cnVlfQ.UXgO3j-0BumcugrFjbd7j0M4MQvbrLggLlcu_YNGjoY"

func createPublishTestApp(t testing.TB) *tests.TestApp {
	app, err := tests.NewTestApp()
	if err != nil {
		t.Fatal(err)
	}

	publishCollection := core.NewBaseCollection("publish_test")
	publishCollection.ListRule = ptr("")
	publishCollection.ViewRule = ptr("")
	publishCollection.UpdateRule = ptr("")
	publishCollection.DeleteRule = ptr("")
	publishCollection.Fields.Add(&core.TextField{Name: "title"})
	publishCollection.Fields.Add(&core.DateField{Name: "publishAt"})

	err = app.Save(publishCollection)
	if err != nil {
		t.Fatal(err)
	}

	now := types.NowDateTime()
	futureTime := types.NowDateTime().Add(24 * time.Hour)
	pastTime := types.NowDateTime().Add(-24 * time.Hour)

	records := []struct {
		id        string
		title     string
		publishAt types.DateTime
	}{
		{"draft001draft001", "Draft Record", types.DateTime{}},
		{"sched001sched001", "Scheduled Record", futureTime},
		{"pub001pub001pub1", "Published Record (now)", now},
		{"pub002pub002pub2", "Published Record (past)", pastTime},
	}

	for _, r := range records {
		record := core.NewRecord(publishCollection)
		record.Id = r.id
		record.Set("title", r.title)
		record.Set("publishAt", r.publishAt)

		err = app.Save(record)
		if err != nil {
			t.Fatal(err)
		}
	}

	noPublishCollection := core.NewBaseCollection("no_publish_test")
	noPublishCollection.ListRule = ptr("")
	noPublishCollection.ViewRule = ptr("")
	noPublishCollection.Fields.Add(&core.TextField{Name: "title"})

	err = app.Save(noPublishCollection)
	if err != nil {
		t.Fatal(err)
	}

	noPublishRecord := core.NewRecord(noPublishCollection)
	noPublishRecord.Id = "nopub001nopub001"
	noPublishRecord.Set("title", "No Publish Field")
	err = app.Save(noPublishRecord)
	if err != nil {
		t.Fatal(err)
	}

	return app
}

func ptr[T any](v T) *T {
	return &v
}

func TestPublishStatusListFilter(t *testing.T) {
	t.Parallel()

	scenarios := []tests.ApiScenario{
		{
			Name:            "unauthenticated list - only published records visible",
			Method:          http.MethodGet,
			URL:             "/api/collections/publish_test/records",
			ExpectedStatus:  200,
			ExpectedContent: []string{
				`"id":"pub001pub001pub1"`,
				`"id":"pub002pub002pub2"`,
			},
			NotExpectedContent: []string{
				`"id":"draft001draft001"`,
				`"id":"sched001sched001"`,
			},
			TestAppFactory: createPublishTestApp,
		},
		{
			Name:   "admin list - all records visible",
			Method: http.MethodGet,
			URL:    "/api/collections/publish_test/records",
			Headers: map[string]string{
				"Authorization": testAdminToken,
			},
			ExpectedStatus: 200,
			ExpectedContent: []string{
				`"id":"draft001draft001"`,
				`"id":"sched001sched001"`,
				`"id":"pub001pub001pub1"`,
				`"id":"pub002pub002pub2"`,
			},
			TestAppFactory: createPublishTestApp,
		},
		{
			Name:            "unauthenticated list - no publishAt field, all visible",
			Method:          http.MethodGet,
			URL:             "/api/collections/no_publish_test/records",
			ExpectedStatus:  200,
			ExpectedContent: []string{`"id":"nopub001nopub001"`},
			TestAppFactory:  createPublishTestApp,
		},
	}

	for _, s := range scenarios {
		s.Test(t)
	}
}

func TestPublishStatusViewFilter(t *testing.T) {
	t.Parallel()

	scenarios := []tests.ApiScenario{
		{
			Name:               "unauthenticated view draft record - 404",
			Method:             http.MethodGet,
			URL:                "/api/collections/publish_test/records/draft001draft001",
			ExpectedStatus:     404,
			NotExpectedContent: []string{`"id":"draft001draft001"`},
			TestAppFactory:     createPublishTestApp,
		},
		{
			Name:               "unauthenticated view scheduled record - 404",
			Method:             http.MethodGet,
			URL:                "/api/collections/publish_test/records/sched001sched001",
			ExpectedStatus:     404,
			NotExpectedContent: []string{`"id":"sched001sched001"`},
			TestAppFactory:     createPublishTestApp,
		},
		{
			Name:           "unauthenticated view published record - 200",
			Method:         http.MethodGet,
			URL:            "/api/collections/publish_test/records/pub001pub001pub1",
			ExpectedStatus: 200,
			ExpectedContent: []string{
				`"id":"pub001pub001pub1"`,
			},
			TestAppFactory: createPublishTestApp,
		},
		{
			Name:   "admin view draft record - 200",
			Method: http.MethodGet,
			URL:    "/api/collections/publish_test/records/draft001draft001",
			Headers: map[string]string{
				"Authorization": testAdminToken,
			},
			ExpectedStatus: 200,
			ExpectedContent: []string{
				`"id":"draft001draft001"`,
			},
			TestAppFactory: createPublishTestApp,
		},
		{
			Name:   "admin view scheduled record - 200",
			Method: http.MethodGet,
			URL:    "/api/collections/publish_test/records/sched001sched001",
			Headers: map[string]string{
				"Authorization": testAdminToken,
			},
			ExpectedStatus: 200,
			ExpectedContent: []string{
				`"id":"sched001sched001"`,
			},
			TestAppFactory: createPublishTestApp,
		},
	}

	for _, s := range scenarios {
		s.Test(t)
	}
}

func TestPublishStatusUpdateNotFiltered(t *testing.T) {
	t.Parallel()

	scenarios := []tests.ApiScenario{
		{
			Name:           "update draft record should work (no publish filter on update)",
			Method:         http.MethodPatch,
			URL:            "/api/collections/publish_test/records/draft001draft001",
			Body:           bytes.NewBufferString(`{"title":"Updated Draft"}`),
			ExpectedStatus: 200,
			ExpectedContent: []string{
				`"id":"draft001draft001"`,
				`"title":"Updated Draft"`,
			},
			TestAppFactory: createPublishTestApp,
		},
	}

	for _, s := range scenarios {
		s.Test(t)
	}
}
