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
*/
import "C"

// Both functions must be called on the AppKit main thread.
func isApplicationActive() bool {
	return bool(C.solaraApplicationIsActive())
}

func activateApplication() {
	C.solaraActivateApplication()
}
