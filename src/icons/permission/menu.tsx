import { cloneElement, type ReactElement, type SVGProps } from 'react';
import Icons from '../Icons';
import PermissionIcons from './Icons';

export interface PermissionMenuGlyphProps {
  active?: boolean;
  className?: string;
}

type IconElement = ReactElement<SVGProps<SVGSVGElement>>;

interface PermissionMenuAssetIconProps extends PermissionMenuGlyphProps {
  activeIcon?: IconElement;
  height?: number;
  icon: IconElement;
  width?: number;
}

function PermissionMenuAssetIcon({
  active = false,
  activeIcon,
  className,
  height = 16,
  icon,
  width = 16,
}: PermissionMenuAssetIconProps) {
  return cloneElement(active ? activeIcon ?? icon : icon, {
    'aria-hidden': true,
    className,
    focusable: 'false',
    height,
    width,
  });
}

export function PermissionSystemSuperIcon(props: PermissionMenuGlyphProps) {
  return <PermissionMenuAssetIcon {...props} icon={PermissionIcons.systemSuperNorm} activeIcon={PermissionIcons.systemSuperSel} />;
}

export function PermissionSystemOnsiteIcon(props: PermissionMenuGlyphProps) {
  return <PermissionMenuAssetIcon {...props} icon={PermissionIcons.systemOnsiteNorm} activeIcon={PermissionIcons.systemOnsiteSel} />;
}

export function PermissionSystemChannelIcon(props: PermissionMenuGlyphProps) {
  return <PermissionMenuAssetIcon {...props} icon={PermissionIcons.systemChannelNorm} activeIcon={PermissionIcons.systemChannelSel} />;
}

export function PermissionPersonnelIcon(props: PermissionMenuGlyphProps) {
  return <PermissionMenuAssetIcon {...props} icon={PermissionIcons.superPersonNorm} activeIcon={PermissionIcons.superPersonSel} />;
}

export function PermissionAdvanceIcon(props: PermissionMenuGlyphProps) {
  return <PermissionMenuAssetIcon {...props} icon={PermissionIcons.superMoneyNorm} activeIcon={PermissionIcons.superMoneySel} />;
}

export function PermissionFactoryIcon(props: PermissionMenuGlyphProps) {
  return <PermissionMenuAssetIcon {...props} icon={PermissionIcons.superChangNorm} activeIcon={PermissionIcons.superChangSel} />;
}

export function PermissionChannelIcon(props: PermissionMenuGlyphProps) {
  return <PermissionMenuAssetIcon {...props} icon={PermissionIcons.superManageNorm} activeIcon={PermissionIcons.superManageSel} />;
}

export function PermissionChannelBillIcon(props: PermissionMenuGlyphProps) {
  return <PermissionMenuAssetIcon {...props} icon={PermissionIcons.superQudaoNorm} activeIcon={PermissionIcons.superQudaoSel} />;
}

export function PermissionOnboardCheckIcon(props: PermissionMenuGlyphProps) {
  return <PermissionMenuAssetIcon {...props} icon={PermissionIcons.superDuiNorm} activeIcon={PermissionIcons.superDuiSel} />;
}

export function PermissionSalaryIcon(props: PermissionMenuGlyphProps) {
  return <PermissionMenuAssetIcon {...props} icon={PermissionIcons.superSalariesNorm} activeIcon={PermissionIcons.superSalariesSel} />;
}

export function PermissionAccountIcon(props: PermissionMenuGlyphProps) {
  return <PermissionMenuAssetIcon {...props} icon={PermissionIcons.superNumberNorm} activeIcon={PermissionIcons.superNumberSel} />;
}

export function PermissionPermissionIcon(props: PermissionMenuGlyphProps) {
  return <PermissionMenuAssetIcon {...props} icon={PermissionIcons.superKeyNorm} activeIcon={PermissionIcons.superKeySel} />;
}

export function PermissionResidentIcon(props: PermissionMenuGlyphProps) {
  return <PermissionMenuAssetIcon {...props} icon={PermissionIcons.superOnsitNorm} activeIcon={PermissionIcons.superOnsitSel} />;
}

export function PermissionFactoryCheckIcon(props: PermissionMenuGlyphProps) {
  return <PermissionMenuAssetIcon {...props} icon={PermissionIcons.superFactoryNorm} activeIcon={PermissionIcons.superFactorySel} />;
}

export function PermissionAccountListIcon(props: PermissionMenuGlyphProps) {
  return <PermissionMenuAssetIcon {...props} icon={PermissionIcons.accountListNorm} activeIcon={PermissionIcons.accountListNorm} />;
}

export function PermissionPasswordIcon(props: PermissionMenuGlyphProps) {
  return <PermissionMenuAssetIcon {...props} icon={Icons.navAccountNorm} activeIcon={PermissionIcons.passwordSel} />;
}

export function PermissionImportIcon(props: PermissionMenuGlyphProps) {
  return <PermissionMenuAssetIcon {...props} icon={PermissionIcons.superInputNorm} activeIcon={PermissionIcons.superInputSel} />;
}

export function PermissionExportIcon(props: PermissionMenuGlyphProps) {
  return <PermissionMenuAssetIcon {...props} icon={PermissionIcons.superOutputNorm} activeIcon={PermissionIcons.superOutputSel} />;
}

export function PermissionEnterpriseIcon(props: PermissionMenuGlyphProps) {
  return <PermissionMenuAssetIcon {...props} icon={PermissionIcons.superCompanyNorm} activeIcon={PermissionIcons.superCompanySel} />;
}

export function PermissionAddIcon({ active = false, className }: PermissionMenuGlyphProps) {
  return cloneElement(active ? PermissionIcons.iconAddPurple : PermissionIcons.iconAddGray, {
    'aria-hidden': true,
    className,
    focusable: 'false',
    height: 16,
    width: 16,
  });
}

export function PermissionListArrowIcon({ active = false, className }: PermissionMenuGlyphProps) {
  return cloneElement(active ? PermissionIcons.listArrowDown : PermissionIcons.listArrowUp, {
    'aria-hidden': true,
    className,
    focusable: 'false',
    height: 5,
    width: 8,
  });
}

export function PermissionCheckboxIcon({ active = false, className }: PermissionMenuGlyphProps) {
  return cloneElement(active ? PermissionIcons.checkboxSel : PermissionIcons.checkboxNorm, {
    'aria-hidden': true,
    className,
    focusable: 'false',
    height: 16,
    width: 16,
  });
}
