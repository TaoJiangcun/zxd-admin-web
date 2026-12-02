import { cloneElement, type ReactElement, type SVGProps } from 'react';
import Icons from './Icons';

export type EnterpriseIconName = 'company' | 'editor' | 'account' | 'phone';

const enterpriseIcons: Record<EnterpriseIconName, ReactElement<SVGProps<SVGSVGElement>>> = {
  company: Icons.createCompany,
  editor: Icons.createEditor,
  account: Icons.createAccount,
  phone: Icons.createPhone,
};

export function EnterpriseFieldIcon({ active, name }: { active: boolean; name: EnterpriseIconName }) {
  return cloneElement(enterpriseIcons[name], {
    'aria-hidden': true,
    className: active ? 'text-[#424BE3]' : 'text-[#616365]',
    focusable: 'false',
    height: 22,
    width: 22,
  });
}

export function EnterpriseDropIcon() {
  return cloneElement(Icons.topDrop, {
    'aria-hidden': true,
    className: 'text-[#495366]',
    focusable: 'false',
    height: 6.25,
    width: 10,
  });
}
