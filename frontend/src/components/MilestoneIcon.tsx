import {
  ClockExclamationPoint,
  Heart,
  Leaf,
  type LucideIcon,
  RotateCwClock,
  Sprout,
  Sun,
  Sunrise,
  Sunset,
  ThermometerSnowflake,
  Trees,
} from "lucide-react"

const icons: Record<string, LucideIcon> = {
  ClockExclamationPoint,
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
