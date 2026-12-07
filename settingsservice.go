package main

import (
	"encoding/json"
	"fmt"
	"os"
	"path/filepath"
	"sync"

	"github.com/wailsapp/wails/v3/pkg/application"
)

type Settings struct {
	Appearance         string `json:"appearance"`
	PinnedMilestoneIDs []int  `json:"pinnedMilestoneIds"`
}

type SettingsService struct {
	path string
	mu   sync.Mutex
}

func NewSettingsService() (*SettingsService, error) {
	config, err := os.UserConfigDir()
	if err != nil {
		return nil, err
	}

	return &SettingsService{
		path: filepath.Join(config, "solara", "settings.json"),
	}, nil
}

func (s *SettingsService) GetSettings() (Settings, error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	return s.load()
}

func (s *SettingsService) load() (Settings, error) {
	settings := Settings{Appearance: "system"}

	data, err := os.ReadFile(s.path)
	if os.IsNotExist(err) {
		return settings, nil
	}
	if err != nil {
		return Settings{}, err
	}
	if err := json.Unmarshal(data, &settings); err != nil {
		return Settings{}, err
	}
	switch settings.Appearance {
	case "light", "dark", "system":
		return settings, nil
	default:
		return Settings{}, fmt.Errorf("invalid appearance value: %q", settings.Appearance)
	}
}

func (s *SettingsService) SetAppearance(appearance string) error {
	switch appearance {
	case "light", "dark", "system":
		// Handle valid appearances
	default:
		return fmt.Errorf("invalid appearance: %q", appearance)
	}
	return s.update(func(settings *Settings) {
		settings.Appearance = appearance
	})
}

func (s *SettingsService) SetPinnedMilestoneIDs(ids []int) error {
	// A non-nil empty slice distinguishes cleared pins from legacy settings.
	pinnedIDs := make([]int, 0, len(ids))
	seen := make(map[int]bool, len(ids))
	for _, id := range ids {
		if !seen[id] {
			pinnedIDs = append(pinnedIDs, id)
			seen[id] = true
		}
	}
	return s.update(func(settings *Settings) {
		settings.PinnedMilestoneIDs = pinnedIDs
	})
}

func (s *SettingsService) update(change func(*Settings)) error {
	s.mu.Lock()
	defer s.mu.Unlock()

	settings, err := s.load()
	if err != nil {
		return err
	}
	change(&settings)
	if err := s.save(settings); err != nil {
		return err
	}
	if app := application.Get(); app != nil {
		app.Event.Emit("settings:changed", settings)
	}
	return nil
}

func (s *SettingsService) save(settings Settings) error {
	data, err := json.MarshalIndent(settings, "", "  ")
	if err != nil {
		return err
	}

	if err := os.MkdirAll(filepath.Dir(s.path), 0700); err != nil {
		return err
	}

	file, err := os.CreateTemp(filepath.Dir(s.path), ".settings-*")
	if err != nil {
		return err
	}
	defer os.Remove(file.Name())
	if _, err := file.Write(data); err != nil {
		file.Close()
		return err
	}
	if err := file.Close(); err != nil {
		return err
	}
	return os.Rename(file.Name(), s.path)
}
