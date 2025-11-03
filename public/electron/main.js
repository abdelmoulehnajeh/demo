const { app, BrowserWindow, Menu } = require("electron")
const path = require("path")
const { spawn } = require("child_process")
const isDev = require("electron-is-dev")

let mainWindow
let nextServerProcess

const createWindow = () => {
  mainWindow = new BrowserWindow({
    width: 1600,
    height: 900,
    minWidth: 1200,
    minHeight: 800,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      enableRemoteModule: false,
      nodeIntegration: false,
    },
  })

  mainWindow.loadURL("http://localhost:3000")

  if (isDev) {
    mainWindow.webContents.openDevTools()
  }

  mainWindow.on("closed", () => {
    mainWindow = null
    if (nextServerProcess) {
      nextServerProcess.kill()
    }
  })
}

const startNextServer = () => {
  return new Promise((resolve) => {
    nextServerProcess = spawn("npm", ["start"], {
      cwd: path.join(__dirname, "..", ".."),
      stdio: "inherit",
      shell: true,
    })

    nextServerProcess.on("error", (err) => {
      console.error("Failed to start Next.js server:", err)
      resolve()
    })

    setTimeout(resolve, 5000)
  })
}

app.on("ready", async () => {
  await startNextServer()
  createWindow()
})

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    if (nextServerProcess) nextServerProcess.kill()
    app.quit()
  }
})

app.on("activate", () => {
  if (mainWindow === null) {
    createWindow()
  }
})

const createMenu = () => {
  const template = [
    {
      label: "File",
      submenu: [
        {
          label: "Exit",
          accelerator: "CmdOrCtrl+Q",
          click: () => {
            if (nextServerProcess) nextServerProcess.kill()
            app.quit()
          },
        },
      ],
    },
    {
      label: "View",
      submenu: [{ role: "reload" }, { role: "forceReload" }, { type: "separator" }, { role: "toggleDevTools" }],
    },
  ]

  Menu.setApplicationMenu(Menu.buildFromTemplate(template))
}

app.on("ready", createMenu)
