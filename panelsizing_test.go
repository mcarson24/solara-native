package main

import "testing"

func TestPanelHeightForContent(t *testing.T) {
	for _, tt := range []struct {
		name       string
		content    int
		workArea   int
		wantHeight int
	}{
		{"collapsed", 440, 900, 440},
		{"expanded", 610, 900, 610},
		{"screen cap", 1000, 800, 768},
		{"small screen", 600, 500, 468},
		{"no screen yet", 1000, 0, 720},
		{"invalid content", 0, 900, 1},
		{"tiny work area", 600, 20, 1},
	} {
		t.Run(tt.name, func(t *testing.T) {
			if got := panelHeightForContent(tt.content, tt.workArea); got != tt.wantHeight {
				t.Errorf("panel height = %d, want %d", got, tt.wantHeight)
			}
		})
	}
}
