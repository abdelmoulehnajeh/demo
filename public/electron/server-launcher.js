const { spawn } = require("child_process")
const path = require("path")

const projectRoot = path.join(__dirname, "..", "..")

const nextProcess = spawn("npm", ["start"], {
  cwd: projectRoot,
  stdio: ["ignore", "pipe", "pipe"],
  shell: true,
  detached: true,
})

nextProcess.unref()

nextProcess.stdout.on("data", (data) => {
  console.log("[Next.js]", data.toString())
})

nextProcess.stderr.on("data", (data) => {
  console.error("[Next.js Error]", data.toString())
})

console.log("Pointeuse Next.js server started")
process.exit(0)
