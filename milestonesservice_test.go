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

	milestones, err := NewMilestonesService().GetMilestones()
	if err != nil {
		t.Fatal(err)
	}

	if !reflect.DeepEqual(milestones, expected) {
		t.Fatalf("milestones changed during conversion:\ngot:  %#v\nwant: %#v", milestones, expected)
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
		if _, err := time.Parse("2006-01-02T15:04:05", milestone.Date); err != nil {
			t.Errorf("milestone %d has invalid date %q: %v", milestone.ID, milestone.Date, err)
		}
	}
}
