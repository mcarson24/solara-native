package main

// panelActivationController is used exclusively on the application's main thread.
type panelActivationController struct {
	pending   bool
	isVisible func() bool
	isActive  func() bool
	prepare   func()
	activate  func()
	show      func()
	hide      func()
}

func (p *panelActivationController) toggle() {
	if p.pending {
		p.cancel()
		return
	}
	if p.isVisible() {
		p.hide()
		return
	}

	// Do not expose inactive glass while macOS transfers application activation.
	p.pending = true
	if !p.isActive() {
		p.prepare()
	}
	p.activate()
	// An already-active application will not emit another activation event.
	p.didBecomeActive()
}

func (p *panelActivationController) didBecomeActive() {
	if !p.pending || !p.isActive() {
		return
	}
	p.pending = false
	p.show()
}

func (p *panelActivationController) cancel() {
	if !p.pending {
		return
	}
	p.pending = false
	p.hide()
}
