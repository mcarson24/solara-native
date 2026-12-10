//go:build !darwin || ios || server

package main

// Other platforms retain immediate tray-window presentation.
func isApplicationActive() bool {
	return true
}

func activateApplication() {}
