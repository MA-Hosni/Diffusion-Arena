import * as React from "react"
import {
  Sailboat,
  Images,
  Command,
  Frame,
  Banana,
  Map,
  PieChart,
  MessageSquarePlus,
  MessageSquare,
} from "lucide-react"

import { NavMain } from "./nav-main"
import { NavProjects } from "./nav-projects"
import { NavUser } from "./nav-user"
import { TeamSwitcher } from "./team-switcher"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarRail,
} from "./ui/sidebar"

// This is sample data.
const data = {
  user: {
    name: "Mohamed Ali Hosni",
    email: "mohamedalihosni@gmail.com",
    avatar: "/avatars/shadcn.jpg",
  },
  teams: [
    {
      name: "Nano Banana",
      logo: Banana,
      plan: "Google",
    },
    {
      name: "Midjourney",
      logo: Sailboat,
      plan: "Startup",
    },
    {
      name: "DALL-E",
      logo: Command,
      plan: "OpenAI",
    },
  ],
  navMain: [
    {
      title: "New Chat",
      url: "#",
      icon: MessageSquarePlus,
    },
    {
      title: "Library",
      url: "#",
      icon: Images,
    },
  ],
  projects: [
    {
      name: "Design Engineering",
      url: "#",
      icon: Frame,
    },
    {
      name: "Sales & Marketing",
      url: "#",
      icon: PieChart,
    },
    {
      name: "Travel",
      url: "#",
      icon: Map,
    },
  ],
}

interface AppSidebarProps extends React.ComponentProps<typeof Sidebar> {
  onNewChat: () => void;
  onLibrary: () => void;
  chats: { id: string; title: string }[];
  currentChatId: string | null;
  onSelectChat: (id: string) => void;
}

export function AppSidebar({ onNewChat, onLibrary, chats, currentChatId, onSelectChat, ...props }: AppSidebarProps) {
  const navMain = [
    {
      title: "New Chat",
      url: "#",
      icon: MessageSquarePlus,
      onClick: onNewChat,
    },
    {
      title: "Library",
      url: "#",
      icon: Images,
      onClick: onLibrary,
    },
  ];

  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader>
        <TeamSwitcher teams={data.teams} />
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={navMain} />
        <NavProjects projects={chats.map(chat => ({
          name: chat.title,
          url: "#",
          icon: MessageSquare,
          isActive: chat.id === currentChatId,
          onClick: () => onSelectChat(chat.id)
        }))} />
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={data.user} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
