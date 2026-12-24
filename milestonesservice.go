package main

import (
	_ "embed"
	"encoding/json"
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
	ID    uint   `json:"id"`
	Type  string `json:"type"`
	Title string `json:"title"`
	Date  string `json:"date"`
	Info  string `json:"info"`
	Image string `json:"image"`
	Icon  string `json:"icon"`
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

	var milestones []Milestone
	for _, definition := range definitions {
		milestones = append(milestones, Milestone{
			ID:    definition.ID,
			Type:  definition.Type,
			Title: definition.Title,
			Date:  definition.Date,
			Info:  definition.Info,
			Image: definition.Image,
			Icon:  definition.Icon,
		})
	}

	return milestones, nil
}
