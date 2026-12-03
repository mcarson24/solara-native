type Apperance = "light" | "dark" | "system"
type ResolvedTheme = "light" | "dark"

const resolve = (appearance: Apperance): ResolvedTheme => {
  if (appearance !== "system") return appearance

  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light"
}

const apply = (appearance: Apperance) => {
  const theme = resolve(appearance)

  document.documentElement.classList.toggle("dark", theme === "dark")
  document.documentElement.style.colorScheme = theme
}
