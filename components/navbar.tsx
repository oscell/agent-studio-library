"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { ChatCircleDots, House, MagnifyingGlass } from "@phosphor-icons/react"

import { cn } from "@/lib/utils"
import {
  NavigationMenu,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  navigationMenuTriggerStyle,
} from "@/components/ui/navigation-menu"

const navItems = [
  { href: "/", label: "Home", icon: House },
  { href: "/chat", label: "Sidepanel Chat", icon: ChatCircleDots },
  { href: "/search", label: "Search with AI", icon: MagnifyingGlass },
]

export function Navbar() {
  const pathname = usePathname()

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="flex h-12 items-center px-4">
        <Link href="/" className="mr-6 text-sm font-semibold">
          Agent Studio Library
        </Link>
        <NavigationMenu>
          <NavigationMenuList>
            {navItems.map((item) => (
              <NavigationMenuItem key={item.href}>
                <NavigationMenuLink
                  asChild
                  className={cn(
                    navigationMenuTriggerStyle(),
                    pathname === item.href && "bg-muted"
                  )}
                >
                  <Link href={item.href}>
                    <item.icon className="size-4" />
                    {item.label}
                  </Link>
                </NavigationMenuLink>
              </NavigationMenuItem>
            ))}
          </NavigationMenuList>
        </NavigationMenu>
      </div>
    </header>
  )
}
