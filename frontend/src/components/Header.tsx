import { Sun } from "lucide-react"

export const Header = () => (
  <header className="h-[76px] px-5 sm:px-8 sm:my-8 flex items-center justify-between bg-solara-surface/40">
    <a
      href="#"
      className="flex items-center gap-3 font-heading text-2xl font-extrabold tracking-tight"
    >
      <Sun className="w-9 h-9 text-solara-accent" />
      solara
    </a>
  </header>
)
