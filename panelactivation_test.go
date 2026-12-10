package main

import "testing"

type panelActivationFixture struct {
	controller  panelActivationController
	active      bool
	visible     bool
	activations int
	shows       int
	hides       int
}

func newPanelActivationFixture() *panelActivationFixture {
	f := &panelActivationFixture{}
	f.controller = panelActivationController{
		isVisible: func() bool { return f.visible },
		isActive:  func() bool { return f.active },
		activate:  func() { f.activations++ },
		show:      func() { f.shows++; f.visible = true },
		hide:      func() { f.hides++; f.visible = false },
	}
	return f
}

func TestPanelWaitsForActivation(t *testing.T) {
	f := newPanelActivationFixture()
	f.controller.toggle()
	if !f.controller.pending || f.shows != 0 || f.activations != 1 {
		t.Fatal("opening must request activation without showing an inactive panel")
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

func TestPanelOpensImmediatelyWhenAlreadyActive(t *testing.T) {
	f := newPanelActivationFixture()
	f.active = true
	f.controller.toggle()
	if f.shows != 1 || f.controller.pending {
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
