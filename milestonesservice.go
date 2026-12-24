package main

import (
	_ "embed"
	"encoding/json"
	"fmt"
	"time"
)

//go:embed milestones.json
var milestoneData []byte

type Milestone struct {
	ID    uint   `json:"id"`
	Type  string `json:"type"`
	Title string `json:"title"`
	Date  string `json:"date"`
	Info  string `json:"info"`
	Image string `json:"image"`
	Icon  string `json:"icon"`
}

type milestoneDefinition struct {
	ID    uint           `json:"id"`
	Type  string         `json:"type"`
	Title string         `json:"title"`
	Date  string         `json:"date"`
	Info  string         `json:"info"`
	Image string         `json:"image"`
	Icon  string         `json:"icon"`
	Rule  *milestoneRule `json:"rule"`
}

type milestoneRule struct {
	Kind        string `json:"kind"`
	Numerator   int    `json:"numerator"`
	Denominator int    `json:"denominator"`
}

func (d milestoneDefinition) resolveDate(location *time.Location) (string, error) {
	if d.Rule == nil {
		if d.Type == "fraction" {
			return "", fmt.Errorf("fraction milestone requires a rule")
		}
		return d.Date, nil
	}
	if d.Date != "" {
		return "", fmt.Errorf("milestone cannot have both a date and a rule")
	}
	if d.Rule.Kind != "winter_fraction" {
		return "", fmt.Errorf("unknown milestone rule: %q", d.Rule.Kind)
	}
	if d.Type != "fraction" {
		return "", fmt.Errorf("winter_fraction rule requires fraction milestone type")
	}
	numerator, denominator := d.Rule.Numerator, d.Rule.Denominator
	if numerator <= 0 || denominator <= 0 || numerator >= denominator {
		return "", fmt.Errorf("winter fraction must be strictly between 0 and 1: %d/%d", numerator, denominator)
	}

	// Use UTC as a calendar-time axis, matching the progress bar's 89-day winter.
	start := time.Date(2026, time.December, 21, 0, 0, 0, 0, time.UTC)
	end := time.Date(2027, time.March, 20, 0, 0, 0, 0, time.UTC)
	fraction := float64(numerator) / float64(denominator)
	offset := time.Duration(float64(end.Sub(start)) * fraction).Round(time.Second)
	calendarDate := start.Add(offset)

	// Interpret the calculated wall-clock time in the location, rather than
	// converting the UTC instant, so DST does not shift calendar fractions.
	date := time.Date(
		calendarDate.Year(), calendarDate.Month(), calendarDate.Day(),
		calendarDate.Hour(), calendarDate.Minute(), calendarDate.Second(), 0,
		location,
	)
	return date.Format(time.RFC3339), nil
}

type MilestonesService struct{}

func NewMilestonesService() *MilestonesService {
	return &MilestonesService{}
}

// Return milestones
func (m *MilestonesService) GetMilestones() ([]Milestone, error) {
	var definitions []milestoneDefinition
	if err := json.Unmarshal(milestoneData, &definitions); err != nil {
		return nil, err
	}

	location, err := time.LoadLocation("America/New_York")
	if err != nil {
		return nil, fmt.Errorf("load milestone timezone: %w", err)
	}

	var milestones []Milestone
	for _, definition := range definitions {
		date, err := definition.resolveDate(location)
		if err != nil {
			return nil, fmt.Errorf("milestone %d: %w", definition.ID, err)
		}
		milestones = append(milestones, Milestone{
			ID:    definition.ID,
			Type:  definition.Type,
			Title: definition.Title,
			Date:  date,
			Info:  definition.Info,
			Image: definition.Image,
			Icon:  definition.Icon,
		})
	}

	return milestones, nil
}
