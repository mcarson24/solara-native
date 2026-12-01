import {
  Leaf,
  Heart,
  RotateCwClock,
  Sun,
  Sunrise,
  Sunset,
  Sprout,
  Trees,
  ThermometerSnowflake,
  type LucideIcon,
} from "lucide-react"

const icons: Record<string, LucideIcon> = {
  Leaf,
  Heart,
  RotateCwClock,
  Sun,
  Sunrise,
  Sunset,
  Sprout,
  Trees,
  ThermometerSnowflake,
}

type MilestoneIconProps = {
  icon: string
}

export const MilestoneIcon = ({ icon }: MilestoneIconProps) =>
  icons[icon] ?? Trees
