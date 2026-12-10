//go:build !darwin || ios || server

package main

import "github.com/wailsapp/wails/v3/pkg/application"

// Other platforms retain immediate tray-window presentation.
func isApplicationActive() bool {
	return true
}

func activateApplication() {}

func isPanelVisible(panel application.Window) bool {
	return panel.IsVisible()
}

func setPanelOpacity(panel application.Window, opacity float64) {}
