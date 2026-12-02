import { Tag } from 'antd';
import type { CSSProperties } from 'react';
import { PERSON_STATUS } from '@/domain/personnel/status';

type StatusTone = 'success' | 'warning' | 'danger' | 'disabled';

interface StatusPreset {
  tone: StatusTone;
  minWidth?: number;
  height?: number;
  fontSize?: number;
  lineHeight?: number;
  borderRadius?: number;
  paddingX?: number;
  style?: CSSProperties;
}

const toneStyles: Record<StatusTone, CSSProperties> = {
  success: {
    backgroundColor: 'rgba(82,196,26,0.08)',
    borderColor: '#52C41A',
    color: '#52C41A',
  },
  warning: {
    backgroundColor: 'rgba(250,173,20,0.08)',
    borderColor: '#FAAD14',
    color: '#FAAD14',
  },
  danger: {
    backgroundColor: 'rgba(246,81,89,0.08)',
    borderColor: '#F65159',
    color: '#F65159',
  },
  disabled: {
    backgroundColor: 'rgba(153,153,153,0.08)',
    borderColor: '#999999',
    color: '#999999',
  },
};

const taskPendingStyle: CSSProperties = {
  backgroundColor: 'rgba(250,124,20,0.08)',
  borderColor: '#FA7C14',
  color: '#FA7C14',
};

const onboardedStyle: CSSProperties = {
  backgroundColor: 'rgba(59,91,255,0.08)',
  borderColor: '#3B5BFF',
  color: '#3B5BFF',
};

const personnelStatusPresetMap: Record<string, StatusPreset> = {
  [PERSON_STATUS.departed]: {
    tone: 'success',
    style: {
      backgroundColor: 'rgba(82.00000271201134,196.00000351667404,26.000000350177288,0.08)',
      borderColor: 'rgba(82.00000271201134,196.00000351667404,26.000000350177288,1)',
      color: 'rgba(82.00000271201134,196.00000351667404,26.000000350177288,1)',
    },
  },
  [PERSON_STATUS.arrived]: {
    tone: 'success',
    style: {
      backgroundColor: 'rgba(162.00000554323196,88.00000235438347,255,0.08)',
      borderColor: 'rgba(162.00000554323196,88.00000235438347,255,1)',
      color: 'rgba(162.00000554323196,88.00000235438347,255,1)',
    },
  },
  [PERSON_STATUS.medical]: {
    tone: 'warning',
    style: {
      backgroundColor: 'rgba(250.00000029802322,124.00000020861626,20.000000707805157,0.08)',
      borderColor: 'rgba(250.00000029802322,124.00000020861626,20.000000707805157,1)',
      color: 'rgba(250.00000029802322,124.00000020861626,20.000000707805157,1)',
    },
  },
  [PERSON_STATUS.recheck]: {
    tone: 'danger',
    style: {
      backgroundColor: 'rgba(246.0000005364418,81.00000277161598,89.00000229477882,0.08)',
      borderColor: 'rgba(246.0000005364418,81.00000277161598,89.00000229477882,1)',
      color: 'rgba(246.0000005364418,81.00000277161598,89.00000229477882,1)',
    },
  },
  [PERSON_STATUS.interviewed]: {
    tone: 'success',
    style: {
      backgroundColor: 'rgba(24.000000469386578,190.0000038743019,173.00000488758087,0.08)',
      borderColor: 'rgba(24.000000469386578,190.0000038743019,173.00000488758087,1)',
      color: 'rgba(24.000000469386578,190.0000038743019,173.00000488758087,1)',
    },
  },
  [PERSON_STATUS.contracted]: {
    tone: 'success',
    style: {
      backgroundColor: 'rgba(10.000000353902578,177.0000046491623,255,0.08)',
      borderColor: 'rgba(10.000000353902578,177.0000046491623,255,1)',
      color: 'rgba(10.000000353902578,177.0000046491623,255,1)',
    },
  },
  [PERSON_STATUS.onboarded]: {
    tone: 'success',
    style: {
      backgroundColor: 'rgba(59.00000028312206,91.00000217556953,255,0.08)',
      borderColor: 'rgba(59.00000028312206,91.00000217556953,255,1)',
      color: 'rgba(59.00000028312206,91.00000217556953,255,1)',
    },
  },
  [PERSON_STATUS.resigned]: {
    tone: 'disabled',
    style: {
      backgroundColor: 'rgba(153.00000607967377,153.00000607967377,153.00000607967377,0.08)',
      borderColor: 'rgba(153.00000607967377,153.00000607967377,153.00000607967377,1)',
      color: 'rgba(153.00000607967377,153.00000607967377,153.00000607967377,1)',
    },
  },
  [PERSON_STATUS.abandoned]: {
    tone: 'warning',
    style: {
      backgroundColor: 'rgba(250.00000029802322,173.00000488758087,20.000000707805157,0.08)',
      borderColor: 'rgba(250.00000029802322,173.00000488758087,20.000000707805157,1)',
      color: 'rgba(250.00000029802322,173.00000488758087,20.000000707805157,1)',
    },
  },
};

const customPresetMap: Partial<Record<string, StatusPreset>> = {
  核算中: { tone: 'warning', style: taskPendingStyle },
  已完成: { tone: 'success' },
  待激活: { tone: 'warning' },
  启用中: { tone: 'success' },
  已停用: { tone: 'disabled' },
  合作中: { tone: 'success' },
  暂停合作: { tone: 'warning' },
  已进厂: { tone: 'success' },
  待确认: { tone: 'danger' },
  待结算: { tone: 'warning', style: taskPendingStyle },
  已结算: { tone: 'success' },
  导入中: { tone: 'warning', style: taskPendingStyle },
  导入完成: { tone: 'success' },
  导入失败: { tone: 'danger' },
  导出中: { tone: 'warning', style: taskPendingStyle },
  导出完成: { tone: 'success' },
  导出失败: { tone: 'danger' },
  已体检: { tone: 'warning', style: taskPendingStyle },
  已入职: { tone: 'success', style: onboardedStyle },
};

const colorMap: Record<string, string> = {
  待激活: 'gold',
  启用中: 'green',
  已停用: 'default',
  合作中: 'green',
  暂停合作: 'orange',
};

export function StatusTag({ value }: { value: string }) {
  const preset = personnelStatusPresetMap[value] ?? customPresetMap[value];

  if (preset) {
    return (
      <span
        className="inline-flex items-center justify-center border border-solid text-center font-normal"
        style={{
          ...toneStyles[preset.tone],
          ...preset.style,
          paddingLeft: preset.paddingX ?? 8,
          paddingRight: preset.paddingX ?? 8,
          fontSize: preset.fontSize ?? 12,
          lineHeight: `${preset.lineHeight ?? 22}px`,
          borderRadius: preset.borderRadius ?? 4,
          fontWeight: 500,
        }}
      >
        {value}
      </span>
    );
  }

  return <Tag color={colorMap[value] ?? 'default'}>{value}</Tag>;
}
