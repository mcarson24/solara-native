package main

import "testing"

type panelActivationFixture struct {
	controller  panelActivationController
	active      bool
	visible     bool
	prepared    bool
	prepares    int
	activations int
	shows       int
	hides       int
}

func newPanelActivationFixture() *panelActivationFixture {
	f := &panelActivationFixture{}
	f.controller = panelActivationController{
		isVisible: func() bool { return f.visible },
		isActive:  func() bool { return f.active },
		prepare: func() {
			f.prepared = true
			f.visible = true
			f.prepares++
		},
		activate: func() { f.activations++ },
		show:     func() { f.shows++; f.visible = true; f.prepared = false },
		hide:     func() { f.hides++; f.visible = false; f.prepared = false },
	}
	return f
}

func TestPanelWaitsForActivation(t *testing.T) {
	f := newPanelActivationFixture()
	f.controller.toggle()
	if !f.controller.pending || f.shows != 0 || f.activations != 1 {
		t.Fatal("opening must request activation without showing an inactive panel")
	}
	if !f.prepared || f.prepares != 1 {
		t.Fatal("an inactive app needs an invisible key-window candidate before activation")
	}

	f.active = true
	f.controller.didBecomeActive()
	if f.controller.pending || f.shows != 1 || !f.visible {
		t.Fatal("activation must show the pending panel")
	}
	f.controller.didBecomeActive()
	if f.shows != 1 {
		t.Fatal("duplicate activation must not show the panel again")
	}
}

func TestPanelReopensAfterOutsideDismissalWithoutOtherWindows(t *testing.T) {
	f := newPanelActivationFixture()
	// Model activation with every other window minimized: the panel must be
	// ordered in (but not revealed) before the activation request can complete.
	f.controller.activate = func() {
		f.activations++
		if f.prepared && f.visible {
			f.active = true
		}
	}

	for opening := 1; opening <= 3; opening++ {
		f.controller.toggle()
		if f.controller.pending || !f.visible || f.prepared || f.shows != opening {
			t.Fatalf("opening %d failed after outside dismissal: %+v", opening, f)
		}

		// Wails hides the panel after an outside click; macOS deactivates the app.
		f.visible = false
		f.active = false
		f.controller.cancel()
	}
}

func TestPanelCanReopenAfterCancellingStagedActivation(t *testing.T) {
	f := newPanelActivationFixture()
	f.controller.toggle()
	f.controller.cancel()
	f.controller.toggle()
	if !f.controller.pending || !f.prepared || f.activations != 2 {
		t.Fatal("a cancelled activation must not block the next opening")
	}
	f.active = true
	f.controller.didBecomeActive()
	if f.shows != 1 || f.prepared || !f.visible {
		t.Fatal("the next activation must reveal the newly staged panel")
	}
}

func TestPanelOpensImmediatelyWhenAlreadyActive(t *testing.T) {
	f := newPanelActivationFixture()
	f.active = true
	f.controller.toggle()
	if f.shows != 1 || f.controller.pending || f.prepares != 0 {
		t.Fatal("an active application must not wait for another activation event")
	}

	f.controller.toggle()
	if f.hides != 1 || f.visible || f.activations != 1 {
		t.Fatal("a second click must hide the visible panel without activating again")
	}
}

func TestPanelHandlesSynchronousActivation(t *testing.T) {
	f := newPanelActivationFixture()
	f.controller.activate = func() {
		f.active = true
		f.controller.didBecomeActive()
	}
	f.controller.toggle()
	if f.shows != 1 || f.controller.pending {
		t.Fatal("synchronous activation must show the panel exactly once")
	}
}

func TestPanelCancelsPendingOpening(t *testing.T) {
	for _, secondClick := range []bool{false, true} {
		t.Run(map[bool]string{false: "dismiss", true: "second click"}[secondClick], func(t *testing.T) {
			f := newPanelActivationFixture()
			f.controller.toggle()
			if secondClick {
				f.controller.toggle()
			} else {
				f.controller.cancel()
			}

			f.active = true
			f.controller.didBecomeActive()
			if f.shows != 0 || f.controller.pending {
				t.Fatal("late activation must not reopen a cancelled panel")
			}
			if f.visible || f.prepared || f.hides != 1 {
				t.Fatal("cancellation must remove the invisible staged window")
			}
		})
	}
}

func TestPanelIgnoresStaleActivationWhileInactive(t *testing.T) {
	f := newPanelActivationFixture()
	f.controller.toggle()
	f.controller.didBecomeActive()
	if f.shows != 0 || !f.controller.pending {
		t.Fatal("a queued event must not show the panel when the app is no longer active")
	}
}
