package main

import (
	"encoding/json"
	"reflect"
	"testing"
	"time"
)

func TestGetMilestonesPreservesDefinitions(t *testing.T) {
	var expected []Milestone
	if err := json.Unmarshal(milestoneData, &expected); err != nil {
		t.Fatal(err)
	}

	fractionDates := map[uint]string{
		2:  "2027-02-03T12:00:00-05:00",
		16: "2026-12-29T21:36:00-05:00",
		17: "2027-01-07T19:12:00-05:00",
		18: "2027-01-12T06:00:00-05:00",
		19: "2027-01-16T16:48:00-05:00",
		20: "2027-01-19T16:00:00-05:00",
		21: "2027-01-25T14:24:00-05:00",
		22: "2027-02-12T09:36:00-05:00",
		23: "2027-02-18T08:00:00-05:00",
		24: "2027-02-21T07:12:00-05:00",
		25: "2027-02-25T18:00:00-05:00",
		26: "2027-03-02T04:48:00-05:00",
		27: "2027-03-11T02:24:00-05:00",
	}
	for i := range expected {
		if expected[i].Type != "fraction" {
			continue
		}
		if expected[i].Date != "" {
			t.Fatalf("fraction milestone %d still has a fixed date", expected[i].ID)
		}
		date, ok := fractionDates[expected[i].ID]
		if !ok {
			t.Fatalf("missing expected fraction date for milestone %d", expected[i].ID)
		}
		expected[i].Date = date
	}

	milestones, err := NewMilestonesService().GetMilestones()
	if err != nil {
		t.Fatal(err)
	}

	if !reflect.DeepEqual(milestones, expected) {
		t.Fatalf("unexpected resolved milestones:\ngot:  %#v\nwant: %#v", milestones, expected)
	}
}

func TestResolveWinterFractionCalendarDates(t *testing.T) {
	tests := []struct {
		name        string
		numerator   int
		denominator int
		timezone    string
		want        string
	}{
		{"halfway", 1, 2, "America/New_York", "2027-02-03T12:00:00-05:00"},
		{"third", 1, 3, "America/New_York", "2027-01-19T16:00:00-05:00"},
		{"before DST", 9, 10, "America/New_York", "2027-03-11T02:24:00-05:00"},
		{"after DST", 19, 20, "America/New_York", "2027-03-15T13:12:00-04:00"},
		{"near winter end", 99, 100, "America/New_York", "2027-03-19T02:38:24-04:00"},
		{"different timezone", 1, 2, "Europe/London", "2027-02-03T12:00:00Z"},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			location, err := time.LoadLocation(tt.timezone)
			if err != nil {
				t.Fatal(err)
			}
			definition := milestoneDefinition{
				Type: "fraction",
				Rule: &milestoneRule{
					Kind:        "winter_fraction",
					Numerator:   tt.numerator,
					Denominator: tt.denominator,
				},
			}
			got, err := definition.resolveDate(location)
			if err != nil {
				t.Fatal(err)
			}
			if got != tt.want {
				t.Fatalf("got %q, want %q", got, tt.want)
			}
		})
	}
}

func TestResolveDateRejectsInvalidRules(t *testing.T) {
	tests := []struct {
		name       string
		definition milestoneDefinition
	}{
		{"missing rule", milestoneDefinition{Type: "fraction"}},
		{"fixed fraction date", milestoneDefinition{Type: "fraction", Date: "2027-02-03T12:00:00"}},
		{"both date and rule", milestoneDefinition{
			Type: "fraction",
			Date: "2027-02-03T12:00:00",
			Rule: &milestoneRule{Kind: "winter_fraction", Numerator: 1, Denominator: 2},
		}},
		{"unknown rule", milestoneDefinition{
			Type: "fraction", Rule: &milestoneRule{Kind: "unknown", Numerator: 1, Denominator: 2},
		}},
		{"wrong milestone type", milestoneDefinition{
			Type: "event", Rule: &milestoneRule{Kind: "winter_fraction", Numerator: 1, Denominator: 2},
		}},
		{"zero denominator", milestoneDefinition{
			Type: "fraction", Rule: &milestoneRule{Kind: "winter_fraction", Numerator: 1},
		}},
		{"negative denominator", milestoneDefinition{
			Type: "fraction", Rule: &milestoneRule{Kind: "winter_fraction", Numerator: 1, Denominator: -2},
		}},
		{"zero numerator", milestoneDefinition{
			Type: "fraction", Rule: &milestoneRule{Kind: "winter_fraction", Denominator: 2},
		}},
		{"negative numerator", milestoneDefinition{
			Type: "fraction", Rule: &milestoneRule{Kind: "winter_fraction", Numerator: -1, Denominator: 2},
		}},
		{"whole winter", milestoneDefinition{
			Type: "fraction", Rule: &milestoneRule{Kind: "winter_fraction", Numerator: 2, Denominator: 2},
		}},
		{"beyond winter", milestoneDefinition{
			Type: "fraction", Rule: &milestoneRule{Kind: "winter_fraction", Numerator: 3, Denominator: 2},
		}},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			if _, err := tt.definition.resolveDate(time.UTC); err == nil {
				t.Fatal("expected invalid definition to return an error")
			}
		})
	}
}

func TestGetMilestonesOutsideProjectDirectory(t *testing.T) {
	t.Chdir(t.TempDir())

	milestones, err := NewMilestonesService().GetMilestones()
	if err != nil {
		t.Fatal(err)
	}
	if len(milestones) == 0 {
		t.Fatal("expected embedded milestones")
	}
	for _, milestone := range milestones {
		if milestone.Type != "event" && milestone.Type != "fraction" {
			t.Errorf("milestone %d has invalid type %q", milestone.ID, milestone.Type)
		}
		layout := "2006-01-02T15:04:05"
		if milestone.Type == "fraction" {
			layout = time.RFC3339
		}
		if _, err := time.Parse(layout, milestone.Date); err != nil {
			t.Errorf("milestone %d has invalid date %q: %v", milestone.ID, milestone.Date, err)
		}
	}
}
