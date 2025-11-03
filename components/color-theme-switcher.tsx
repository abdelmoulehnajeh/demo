"use client"

import * as React from "react"
import { Moon, Sun } from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Button } from "@/components/ui/button"
import { useTheme } from "next-themes"

const THEMES = {
  light: {
    label: "Light",
    icon: Sun,
  },
  dark: {
    label: "Dark",
    icon: Moon,
  },
} as const

type ThemeKey = keyof typeof THEMES

export function ColorThemeSwitcher() {
  const { theme, setTheme } = useTheme()
  const [mounted, setMounted] = React.useState(false)

  React.useEffect(() => {
    setMounted(true)
  }, [])

  if (!mounted) {
    return null
  }

  const currentTheme = theme === "dark" ? "dark" : "light"

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" className="bg-background/40 backdrop-blur border-border/60">
          {currentTheme === "dark" ? <Moon className="w-4 h-4 mr-2" /> : <Sun className="w-4 h-4 mr-2" />}
          Theme
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel>Interface Theme</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuRadioGroup value={currentTheme} onValueChange={(val) => setTheme(val)}>
          {Object.entries(THEMES).map(([key, t]) => {
            const Icon = t.icon
            return (
              <DropdownMenuRadioItem key={key} value={key} className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <Icon className="w-4 h-4" />
                  {t.label}
                </span>
                {key === "light" && (
                  <span className="inline-block w-4 h-4 rounded bg-gradient-to-br from-yellow-200 to-yellow-100" />
                )}
                {key === "dark" && (
                  <span className="inline-block w-4 h-4 rounded bg-gradient-to-br from-slate-700 to-slate-900" />
                )}
              </DropdownMenuRadioItem>
            )
          })}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export default ColorThemeSwitcher
