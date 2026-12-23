package main

import (
	"embed"

	"log"
	"time"

	"github.com/wailsapp/wails/v3/pkg/application"
	"github.com/wailsapp/wails/v3/pkg/events"
)

// Wails uses Go's `embed` package to embed the frontend files into the binary.
// Any files in the frontend/dist folder will be embedded into the binary and
// made available to the frontend.
// See https://pkg.go.dev/embed for more information.

//go:embed all:frontend/dist
var assets embed.FS

//go:embed build/menubar-template.png
var menuBarIcon []byte

func init() {
	// Register a custom event whose associated data type is string.
	// This is not required, but the binding generator will pick up registered events
	// and provide a strongly typed JS/TS API for them.
	application.RegisterEvent[string]("time")
	application.RegisterEvent[Settings]("settings:changed")
	application.RegisterEvent[struct{}]("ui:open-main")
	application.RegisterEvent[struct{}]("ui:open-settings")
	application.RegisterEvent[struct{}]("ui:quit")
	application.RegisterEvent[uint]("ui:focus-milestone")
	application.RegisterEvent[int]("ui:resize-panel")
}

// main function serves as the application's entry point. It initializes the application, creates a window,
// and starts a goroutine that emits a time-based event every second. It subsequently runs the application and
// logs any error that might occur.
func main() {
	settingsService, err := NewSettingsService()
	if err != nil {
		log.Fatal(err)
	}
	// Create a new Wails application by providing the necessary options.
	// Variables 'Name' and 'Description' are for application metadata.
	// 'Assets' configures the asset server with the 'FS' variable pointing to the frontend files.
	// 'Bind' is a list of Go struct instances. The frontend has access to the methods of these instances.
	// 'Mac' options tailor the application when running an macOS.
	app := application.New(application.Options{
		Name:        "solara",
		Description: "Tracking milestones to make winter a little easier",
		Services: []application.Service{
			application.NewService(&MilestonesService{}),
			application.NewService(settingsService),
			application.NewService(&SunTimesService{}),
		},
		Assets: application.AssetOptions{
			Handler: application.AssetFileServerFS(assets),
		},
		Mac: application.MacOptions{
			ApplicationShouldTerminateAfterLastWindowClosed: false,
		},
	})

	tray := app.SystemTray.New()
	tray.SetTemplateIcon(menuBarIcon)
	tray.SetTooltip("Solara")

	panel := app.Window.NewWithOptions(application.WebviewWindowOptions{
		Name:					"menubar",
		Title:					"Solara",
		Width:					360,
		Height:					520,
		URL:					"/#/menubar",
		Frameless: 				true,			
		AlwaysOnTop: 			true,	
		Hidden:					true,
		DisableResize:			true,
		HideOnEscape: 			true,		
		HideOnFocusLost: 		true,	
		Mac: application.MacWindow{
			Backdrop: 				application.MacBackdropLiquidGlass,		
			LiquidGlass: 			application.MacLiquidGlass{
				Style:					application.LiquidGlassStyleAutomatic,
				Material:				application.NSVisualEffectMaterialAppearanceBased,
				CornerRadius: 			12,			
			},
		},
	})	

	panel.RegisterHook(events.Common.WindowClosing, func(event *application.WindowEvent) {
		panel.Hide()
		event.Cancel()
	})
	
	tray.AttachWindow(panel).WindowOffset(5)

	panelContentHeight := 520
	resizePanel := func() {
		workAreaHeight := 0
		if screen, err := panel.GetScreen(); err == nil && screen != nil {
			workAreaHeight = screen.WorkArea.Height
		}
		height := panelHeightForContent(panelContentHeight, workAreaHeight)
		if panel.Height() == height {
			return
		}
		panel.SetSize(360, height)
		// PositionWindow orders the window in on macOS; never call it while hidden.
		if isPanelVisible(panel) {
			if err := tray.PositionWindow(panel, 5); err != nil {
				log.Printf("position resized panel: %v", err)
			}
		}
	}
	app.Event.On("ui:resize-panel", func(event *application.CustomEvent) {
		height, ok := event.Data.(int)
		if event.Sender != "menubar" || !ok || height <= 0 {
			return
		}
		application.InvokeAsync(func() {
			panelContentHeight = height
			resizePanel()
		})
	})

	panelActivation := &panelActivationController{
		isVisible: func() bool { return isPanelVisible(panel) },
		isActive:  isApplicationActive,
		prepare: func() {
			// Give AppKit a key-window candidate even when the main window is minimized.
			setPanelOpacity(panel, 0)
			tray.ShowWindow()
		},
		activate: activateApplication,
		show: func() {
			tray.ShowWindow()
			resizePanel()
			setPanelOpacity(panel, 1)
		},
		hide: func() {
			panel.Hide()
			setPanelOpacity(panel, 1)
		},
	}
	tray.OnClick(func() {
		application.InvokeAsync(panelActivation.toggle)
	})
	panel.OnWindowEvent(events.Common.WindowLostFocus, func(*application.WindowEvent) {
		application.InvokeAsync(func() {
			if !panel.IsFocused() {
				panelActivation.cancel()
			}
		})
	})
	app.Event.OnApplicationEvent(events.Mac.ApplicationDidBecomeActive, func(*application.ApplicationEvent) {
		application.InvokeAsync(panelActivation.didBecomeActive)
	})
	app.Event.OnApplicationEvent(events.Mac.ApplicationDidResignActive, func(*application.ApplicationEvent) {
		application.InvokeAsync(func() {
			if !isApplicationActive() {
				panelActivation.cancel()
			}
		})
	})

	var mainWindow *application.WebviewWindow

	// Create settings window
	openSettings := func() {
		window, exists := app.Window.GetByName("settings")

		if !exists {
			window = app.Window.NewWithOptions(application.WebviewWindowOptions{
				Name:				"settings",
				Title:				"Settings",
				Height:				180,
				Width:				400,
				DisableResize: 		true,
				URL:				"/#/settings",
				Hidden:				true,
			})
		}
			
		if window.IsMinimised() {
			window.UnMinimise()
		}

		// Center the settings window on the main window.
		if mainWindow.IsVisible() && !mainWindow.IsMinimised() {
			x, y := mainWindow.Position()

			window.SetPosition(
				x + (mainWindow.Width() - window.Width()) / 2,
				y + (mainWindow.Height() - window.Height()) / 2,
			)
		} else {
			window.Center()
		}

		window.Show()
		window.Focus()
	}

	menu := application.NewMenu()

	appMenu := menu.AddSubmenu("Solara")
	appMenu.AddRole(application.About)
	appMenu.AddSeparator()

	appMenu.Add("Settings...").
		SetAccelerator("CmdOrCtrl+,").
		OnClick(func(_ *application.Context) {
			openSettings()
		})

	appMenu.AddSeparator()
	appMenu.AddRole(application.ServicesMenu)
	appMenu.AddSeparator()
	appMenu.AddRole(application.Hide)
	appMenu.AddRole(application.HideOthers)
	appMenu.AddRole(application.UnHide)
	appMenu.AddSeparator()
	appMenu.AddRole(application.Quit)

	menu.AddRole(application.FileMenu)
	menu.AddRole(application.EditMenu)
	menu.AddRole(application.ViewMenu)
	menu.AddRole(application.WindowMenu)

	app.Menu.Set(menu)

	// Create a new window with the necessary options.
	// 'Title' is the title of the window.
	// 'Mac' options tailor the window when running on macOS.
	// 'BackgroundColour' is the background colour of the window.
	// 'URL' is the URL that will be loaded into the webview.
	mainWindow = app.Window.NewWithOptions(application.WebviewWindowOptions{
		Title: "Solara",
		// Window sized to the golden ratio (1300 / 800 ≈ 1.618).
		Width:  1300,
		Height: 800,
		Mac: application.MacWindow{
			InvisibleTitleBarHeight: 50,
			Backdrop:                application.MacBackdropTranslucent,
			TitleBar:                application.MacTitleBarHiddenInset,
		},
		BackgroundColour: application.NewRGB(6, 7, 15),
		URL:              "/",
	})

	mainWindow.RegisterHook(events.Common.WindowClosing, func(event *application.WindowEvent) {
		event.Cancel()
		mainWindow.Hide()
	})

	showMainWindow := func() {
		panelActivation.cancel()
		panel.Hide()
			app.Show()
			
			if mainWindow.IsMinimised() {
				mainWindow.UnMinimise()
			}
	
			mainWindow.Show()
			mainWindow.Focus()
	}

	app.Event.On("ui:open-main", func(_ *application.CustomEvent) {
		application.InvokeAsync(showMainWindow)
	})

	app.Event.On("ui:open-settings", func(_ *application.CustomEvent) {
		application.InvokeAsync(func() {
			panelActivation.cancel()
			panel.Hide()
			app.Show()
			openSettings()
		})
	})

	app.Event.On("ui:quit", func(_ *application.CustomEvent) {
		app.Quit()
	})

	// Listen for focus-milesone event, open main window when it is emitted.
	// app.Event.On("ui:focus-milestone", func(_ *application.CustomEvent) {
	// 	application.InvokeAsync(showMainWindow)
	// })

	// Create a goroutine that emits an event containing the current time every second.
	// The frontend can listen to this event and update the UI accordingly.
	go func() {
		for {
			now := time.Now().Format(time.RFC1123)
			app.Event.Emit("time", now)
			time.Sleep(time.Second)
		}
	}()

	// Run the application. This blocks until the application has been exited.
	err = app.Run()

	// If an error occurred while running the application, log it and exit.
	if err != nil {
		log.Fatal(err)
	}
}
