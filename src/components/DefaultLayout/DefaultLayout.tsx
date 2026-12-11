import { type MouseEvent } from "react"
import { Outlet, useNavigate } from "react-router"
import {
  Button,
  Dialog,
  Menu,
  Page,
  PageHeader,
  Paragraph,
} from "@amsterdam/design-system-react"
import {
  AwardRibbonIcon,
  HouseCanalIcon,
  LogOutIcon,
  QuestionMarkCircleIcon,
  SearchIcon,
  SettingsIcon,
  WiFiIcon,
} from "@amsterdam/design-system-react-icons"
import { useAuth } from "react-oidc-context"

import { usePermissions } from "@/api/hooks"
import { env } from "@/config/env"
import { isAcceptanceOrLocalEnvironment } from "@/config/isAcceptanceOrLocalEnvironment"
import { useOnlineStatus, useRedirectFromState } from "@/hooks"
import { removeAllStoredChanges } from "@/shared/storedChanges"
import {
  APP_PERMISSIONS,
  hasRequiredPermissions,
  type PermissionRequirement,
} from "@/shared/permissions"
import { Footer } from "./Footer"

type MenuItem = {
  href: string
  icon: typeof HouseCanalIcon
  label: string
  requiredPermissions?: PermissionRequirement
  nonProdOnly?: boolean
}

const menuItems: MenuItem[] = [
  {
    href: "/",
    icon: HouseCanalIcon,
    label: "Looplijst",
  },
  {
    href: "/zoeken",
    icon: SearchIcon,
    label: "Zoeken",
  },
  {
    href: "/puntenteller",
    icon: AwardRibbonIcon,
    label: "Puntenteller",
  },
  {
    href: "/team-instellingen",
    icon: SettingsIcon,
    label: "Instellingen",
    requiredPermissions: APP_PERMISSIONS.manageSettings,
  },
  {
    href: "/veelgestelde-vragen",
    icon: QuestionMarkCircleIcon,
    label: "Veelgestelde vragen",
  },
]

export function DefaultLayout() {
  useRedirectFromState()
  const auth = useAuth()
  const navigate = useNavigate()
  const { data: permissions } = usePermissions()
  const isOnline = useOnlineStatus()

  // Unsaved puntentelling input kept on the device mustn't stay behind for the next user.
  const logout = () => {
    removeAllStoredChanges()
    void auth.signoutRedirect()
  }

  const navigateTo = (path: string) => (event: MouseEvent) => {
    event.preventDefault()
    navigate(path)
  }

  const visibleMenuItems = menuItems.filter(
    (item) =>
      (!item.nonProdOnly || isAcceptanceOrLocalEnvironment()) &&
      hasRequiredPermissions(permissions, item.requiredPermissions),
  )

  return (
    <Page withMenu>
      <PageHeader
        brandName={`${env.VITE_APP_TITLE} ${env.VITE_ENVIRONMENT_SHORT}`}
        brandNameShort={`TOP  ${env.VITE_ENVIRONMENT_SHORT}`}
        noMenuButtonOnWideWindow
        className="ams-page__area--header"
        menuItems={
          !isOnline
            ? [
                <PageHeader.MenuLink
                  key="offline"
                  icon={WiFiIcon}
                  href="#"
                  onClick={(event) => {
                    event.preventDefault()
                    Dialog.open("#offline-dialog")
                  }}
                  fixed
                >
                  Offline
                </PageHeader.MenuLink>,
              ]
            : undefined
        }
      >
        <Menu>
          {visibleMenuItems.map((item) => (
            <Menu.Link
              key={item.href}
              href={item.href}
              icon={item.icon}
              onClick={navigateTo(item.href)}
            >
              {item.label}
            </Menu.Link>
          ))}
          <Menu.Link
            href="#"
            icon={LogOutIcon}
            onClick={(e) => {
              e.preventDefault()
              logout()
            }}
          >
            Uitloggen
          </Menu.Link>
        </Menu>
      </PageHeader>

      <Menu className="ams-page__area--menu" inWideWindow>
        {visibleMenuItems.map((item) => (
          <Menu.Link
            key={item.href}
            href={item.href}
            icon={item.icon}
            onClick={navigateTo(item.href)}
          >
            {item.label}
          </Menu.Link>
        ))}
        <Menu.Link
          href="#"
          icon={LogOutIcon}
          onClick={(e) => {
            e.preventDefault()
            logout()
          }}
        >
          Uitloggen
        </Menu.Link>
      </Menu>

      <main className="ams-page__area--body" id="main">
        <Outlet />
      </main>

      <Footer />

      <Dialog
        heading="Offline"
        id="offline-dialog"
        footer={
          <Button variant="secondary" onClick={(e) => Dialog.close(e)}>
            Sluiten
          </Button>
        }
      >
        <Paragraph>
          Je bent momenteel offline. Sommige functionaliteiten zijn mogelijk
          beperkt.
        </Paragraph>
      </Dialog>
    </Page>
  )
}

export default DefaultLayout
