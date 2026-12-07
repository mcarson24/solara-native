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
	Appearance string `json:"appearance"`
}

type SettingsService struct {
	path	string
	mu 		sync.Mutex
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
	settings := Settings{Appearance: appearance}

	if err := s.save(settings); err != nil {
		return err
	}
		
	application.Get().Event.Emit("settings:changed", settings)
	return nil
}

func (s *SettingsService) save(settings Settings) error {
	s.mu.Lock()
	defer s.mu.Unlock()

	data, err := json.MarshalIndent(settings, "", "  ")
	if err != nil {
		return err
	}

	if err := os.MkdirAll(filepath.Dir(s.path), 0700); err != nil {
		return err
	}

	return os.WriteFile(s.path, data, 0600)
}