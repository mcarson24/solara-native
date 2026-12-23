package main

// Leave room for the tray offset and a little clearance above the screen edge.
func panelHeightForContent(contentHeight, workAreaHeight int) int {
	maxHeight := 720
	if workAreaHeight > 0 {
		maxHeight = max(1, workAreaHeight-32)
	}
	return min(max(1, contentHeight), maxHeight)
}
