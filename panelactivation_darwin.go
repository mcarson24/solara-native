//go:build darwin && !ios && !server

package main

/*
#cgo CFLAGS: -x objective-c
#cgo LDFLAGS: -framework Cocoa
#import <Cocoa/Cocoa.h>

static bool solaraApplicationIsActive(void) {
	return [NSApp isActive];
}

static void solaraActivateApplication(void) {
	[NSApp activateIgnoringOtherApps:YES];
}

static bool solaraPanelIsVisible(void *handle) {
	return [(NSWindow *)handle isVisible];
}

static void solaraSetPanelOpacity(void *handle, double opacity) {
	[(NSWindow *)handle setAlphaValue:opacity];
}
*/
import "C"

import "github.com/wailsapp/wails/v3/pkg/application"

// Both functions must be called on the AppKit main thread.
func isApplicationActive() bool {
	return bool(C.solaraApplicationIsActive())
}

func activateApplication() {
	C.solaraActivateApplication()
}

// Query whether the window is ordered in, not its asynchronously updated occlusion.
func isPanelVisible(panel application.Window) bool {
	return bool(C.solaraPanelIsVisible(panel.NativeWindow()))
}

func setPanelOpacity(panel application.Window, opacity float64) {
	C.solaraSetPanelOpacity(panel.NativeWindow(), C.double(opacity))
}
