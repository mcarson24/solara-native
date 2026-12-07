package main

import (
	_ "embed"
	"encoding/json"
)

//go:embed milestones.json
var milestoneData []byte

type Milestone struct {
	ID     uint   `json:"id"`
	Type   string `json:"type"`
	Title  string `json:"title"`
	Date   string `json:"date"`
	Info   string `json:"info"`
	Image  string `json:"image"`
	Icon   string `json:"icon"`
	Pinned bool   `json:"pinned"`
}

type MilestonesService struct{}

func NewMilestonesService() *MilestonesService {
	return &MilestonesService{}
}

// Return milestones
func (m *MilestonesService) GetMilestones() ([]Milestone, error) {
	var milestones []Milestone
	if err := json.Unmarshal(milestoneData, &milestones); err != nil {
		return nil, err
	}

	return milestones, nil
}
