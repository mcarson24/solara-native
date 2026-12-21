package main

import (
	"os"
	"path/filepath"
	"sync"
	"testing"
)

func testSettingsService(t *testing.T) *SettingsService {
	t.Helper()
	return &SettingsService{path: filepath.Join(t.TempDir(), "solara", "settings.json")}
}

func TestSettingsDefaults(t *testing.T) {
	service := testSettingsService(t)
	settings, err := service.GetSettings()
	if err != nil {
		t.Fatal(err)
	}
	if settings.Appearance != "system" {
		t.Fatalf("unexpected defaults: %+v", settings)
	}
}

func TestSettingsPersistAcrossRestart(t *testing.T) {
	service := testSettingsService(t)
	if err := service.SetAppearance("dark"); err != nil {
		t.Fatal(err)
	}
	if err := service.SetAppearance("light"); err != nil {
		t.Fatal(err)
	}
	reopened := &SettingsService{path: service.path}
	settings, err := reopened.GetSettings()
	if err != nil {
		t.Fatal(err)
	}
	if settings.Appearance != "light" {
		t.Fatalf("preferences were not preserved: %+v", settings)
	}
	info, err := os.Stat(service.path)
	if err != nil {
		t.Fatal(err)
	}
	if info.Mode().Perm() != 0600 {
		t.Fatalf("unexpected settings permissions: %v", info.Mode())
	}
}

func TestSettingsConcurrentAppearanceUpdates(t *testing.T) {
	service := testSettingsService(t)
	var wg sync.WaitGroup
	for range 10 {
		wg.Go(func() {
			if err := service.SetAppearance("dark"); err != nil {
				t.Error(err)
			}
		})
	}
	wg.Wait()
	settings, err := service.GetSettings()
	if err != nil {
		t.Fatal(err)
	}
	if settings.Appearance != "dark" {
		t.Fatalf("concurrent update lost preferences: %+v", settings)
	}
}

func TestSettingsInvalidFileIsNotOverwritten(t *testing.T) {
	service := testSettingsService(t)
	if err := os.MkdirAll(filepath.Dir(service.path), 0700); err != nil {
		t.Fatal(err)
	}
	for _, contents := range []string{`not json`, `{"appearance":"invalid"}`} {
		if err := os.WriteFile(service.path, []byte(contents), 0600); err != nil {
			t.Fatal(err)
		}
		if err := service.SetAppearance("dark"); err == nil {
			t.Fatal("expected a settings read error")
		}
		data, err := os.ReadFile(service.path)
		if err != nil || string(data) != contents {
			t.Fatalf("invalid settings were overwritten: %s, %v", data, err)
		}
	}
}
