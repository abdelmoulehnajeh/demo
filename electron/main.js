const { app, BrowserWindow, Menu, ipcMain } = require("electron")
const isDev = require("electron-is-dev")
const path = require("path")
const os = require("os")
const Service = require("node-windows").Service

let mainWindow

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 800,
    minHeight: 600,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, "preload.js"),
    },
    icon: path.join(__dirname, "assets/icon.png"),
  })

  const startUrl = isDev
    ? "http://localhost:3000"
    : `file://${path.join(__dirname, "../.next/standalone/public/index.html")}`

  mainWindow.loadURL(startUrl)

  if (isDev) {
    mainWindow.webContents.openDevTools()
  }

  mainWindow.on("closed", () => {
    mainWindow = null
  })
}

app.on("ready", createWindow)

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit()
  }
})

app.on("activate", () => {
  if (mainWindow === null) {
    createWindow()
  }
})

// IPC handlers for service management
ipcMain.handle("create-service", async () => {
  try {
    const svc = new Service({
      name: "PointeuseService",
      description: "Pointeuse Attendance System Service",
      script: path.join(__dirname, "service.js"),
      nodeOptions: ["--color"],
    })

    svc.on("install", () => {
      svc.start()
    })

    svc.install()
    return { success: true, message: "Service created and started" }
  } catch (error) {
    return { success: false, error: error.message }
  }
})

// Create application menu
const template = [
  {
    label: "File",
    submenu: [
      {
        label: "Exit",
        click: () => {
          app.quit()
        },
      },
    ],
  },
  {
    label: "Help",
    submenu: [
      {
        label: "About",
        click: () => {
          const { dialog } = require("electron")
          dialog.showMessageBox(mainWindow, {
            type: "info",
            title: "About Pointeuse",
            message: "Pointeuse Attendance System v1.0.0",
          })
        },
      },
    ],
  },
]

const menu = Menu.buildFromTemplate(template)
Menu.setApplicationMenu(menu)
