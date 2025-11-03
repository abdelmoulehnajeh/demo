export const ZKTECO_DEVICES = [
  {
    id: "device1",
    ip: process.env.ZKTECO_DEVICE_IP_1 || "192.168.1.201",
    port: Number.parseInt(process.env.ZKTECO_DEVICE_PORT_1 || "4370"),
    name: "Main Device",
  },
  {
    id: "device2",
    ip: process.env.ZKTECO_DEVICE_IP_2 || "192.168.1.203",
    port: Number.parseInt(process.env.ZKTECO_DEVICE_PORT_2 || "4370"),
    name: "Secondary Device",
  },
  {
    id: "device3",
    ip: process.env.ZKTECO_DEVICE_IP_3 || "192.168.1.204",
    port: Number.parseInt(process.env.ZKTECO_DEVICE_PORT_3 || "4370"),
    name: "Tertiary Device",
  },
]

export const DEVICE_TIMEOUT = 30000
export const DEVICE_INPORT = 5200
