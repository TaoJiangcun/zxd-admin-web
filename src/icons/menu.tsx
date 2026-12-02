import { cloneElement, type ReactElement, type SVGProps } from 'react';
import Icons from './Icons';

interface MenuGlyphProps {
  active?: boolean;
  className?: string;
}

type IconElement = ReactElement<SVGProps<SVGSVGElement>>;

interface MenuAssetIconProps extends MenuGlyphProps {
  activeIcon?: IconElement;
  height?: number;
  icon: IconElement;
  width?: number;
}

function MenuAssetIcon({ active = false, activeIcon, className, height = 16, icon, width = 16 }: MenuAssetIconProps) {
  return cloneElement(active ? activeIcon ?? icon : icon, {
    'aria-hidden': true,
    className,
    focusable: 'false',
    height,
    width,
  });
}

export function MenuEnterpriseIcon(props: MenuGlyphProps) {
  return <MenuAssetIcon {...props} icon={Icons.navManager} activeIcon={Icons.navManagerSel} />;
}

export function MenuAccountIcon(props: MenuGlyphProps) {
  return <MenuAssetIcon {...props} icon={Icons.navAccountNorm} activeIcon={Icons.navAccountSel} />;
}

export function MenuPersonnelIcon(props: MenuGlyphProps) {
  return <MenuAssetIcon {...props} icon={Icons.navPersonnelNorm} activeIcon={Icons.navPersonnelSel} />;
}

export function MenuPermissionIcon(props: MenuGlyphProps) {
  return <MenuAssetIcon {...props} icon={Icons.navPermissionNorm} activeIcon={Icons.navPermissionSel} />;
}

export function MenuFactoryIcon(props: MenuGlyphProps) {
  return <MenuAssetIcon {...props} icon={Icons.navFactoryNorm} activeIcon={Icons.navFactorySel} />;
}

export function MenuChannelIcon(props: MenuGlyphProps) {
  return <MenuAssetIcon {...props} icon={Icons.navChannelNorm} activeIcon={Icons.navChannelSel} />;
}

export function MenuResidentIcon(props: MenuGlyphProps) {
  return <MenuAssetIcon {...props} icon={Icons.navPresenceNorm} activeIcon={Icons.navPresenceSel} />;
}

export function MenuAdvanceIcon(props: MenuGlyphProps) {
  return <MenuAssetIcon {...props} icon={Icons.navFundsNorm} activeIcon={Icons.navFundsSel} />;
}

export function MenuBillIcon(props: MenuGlyphProps) {
  return <MenuAssetIcon {...props} icon={Icons.navBillNorm} activeIcon={Icons.navBillSel} />;
}

export function MenuImportIcon(props: MenuGlyphProps) {
  return <MenuAssetIcon {...props} icon={Icons.navInput} activeIcon={Icons.navInputSel} />;
}

export function MenuExportIcon(props: MenuGlyphProps) {
  return <MenuAssetIcon {...props} icon={Icons.navOutput} activeIcon={Icons.navOutputSel} />;
}
