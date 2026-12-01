package main

import (
	"encoding/json"
	"os"
)

type Milestone struct {
	ID 		uint 	`json:"id"`
	Title 	string 	`json:"title"`
	Date 	string 	`json:"date"`
	Info 	string 	`json:"info"`
	Image 	string 	`json:"image"`
	Icon 	string 	`json:"icon"`
	Pinned 	bool 	`json:"pinned"`
}

type MilestonesService struct{}

func NewMilestonesService() *MilestonesService {
	return &MilestonesService{}
}

// Return milestones
func (m *MilestonesService) GetMilestones() ([]Milestone, error) {
	data, err := os.ReadFile("milestones.json")

	if err != nil {
		return nil, err
	}

	var milestones []Milestone
	if err := json.Unmarshal(data, &milestones); err != nil {
		return nil, err
	}

	return milestones, nil
}