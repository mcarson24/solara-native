import { Navigation } from "./Navigation"
import { Sun } from "lucide-react"

export const Header = () => (
  <header className="h-[76px] px-5 lg:px-[5%] flex items-center justify-between">
    <a
      href="#"
      className="flex items-center gap-3 font-heading text-2xl font-extrabold tracking-tight"
    >
      <Sun className="w-9 h-9 text-solara-accent" />
      solara
    </a>

    <Navigation></Navigation>

    <div className="flex items-center gap-3">
      {/* <button className="bg-solara-accent hover:bg-amber-300 text-neutral-900 font-bold text-sm px-4 py-2.5 rounded-lg transition">
        + Add Milestone
      </button> */}

      {/* <button className="w-10 h-10 rounded-full bg-solara-surface border border-solara-border text-sm font-bold hover:bg-solara-hover transition">
        JD
      </button> */}
    </div>
  </header>
)
