import { CloseOutlined } from '@ant-design/icons';
import { Spin, Tabs, type TabsProps } from 'antd';
import { useEffect, useMemo, useRef, useState } from 'react';
import { FormDrawer } from '@/components/FormDrawer';
import { PERMISSION_CODES } from '@/domain/permission/permissionKeys';
import { useHasPermission } from '@/domain/permission/useHasPermission';
import { PERSON_STATUS } from '@/domain/personnel/status';
import type { PersonnelDetailRecord } from '@/domain/personnel/types';
import { PersonnelAdvanceRecordsPanel } from '@/pages/personnel/components/PersonnelAdvanceRecordsPanel';
import { PersonnelChangeStatusPanel } from '@/pages/personnel/components/PersonnelChangeStatusPanel';
import { PersonnelDetailContent } from '@/pages/personnel/components/PersonnelDetailContent';
import { PersonnelHistoryWorkHoursPanel } from '@/pages/personnel/components/PersonnelHistoryWorkHoursPanel';
import { PersonnelStatusRecordsPanel } from '@/pages/personnel/components/PersonnelStatusRecordsPanel';

export type PersonnelDetailTabKey = 'detail' | 'advanceRecords' | 'historyWorkHours' | 'statusRecords' | 'changeStatus';

interface PersonnelDetailDrawerProps {
  defaultTab?: PersonnelDetailTabKey;
  loading?: boolean;
  open: boolean;
  // 使用入口人员 ID 区分切换人员与同一人员异步刷新。
  recordId: string | null;
  record?: PersonnelDetailRecord | null;
  onCancel: () => void;
  // 状态变更成功后通知外层列表重新拉取真实数据。
  onStatusChangeSuccess?: () => void | Promise<void>;
}

function TabPlaceholder({ text }: { text: string }) {
  return (
    <div className="rounded-[8px] border border-dashed border-[#d8deea] bg-[#fafbff] px-6 py-10 text-sm leading-[22px] text-[#818999]">
      {text}
    </div>
  );
}

function canShowHistoryWorkHoursTab(record?: PersonnelDetailRecord | null) {
  // 历史工时只在已入职、已离职阶段展示，其它状态即使有旧缓存也不开放入口。
  return record?.status === PERSON_STATUS.onboarded || record?.status === PERSON_STATUS.resigned;
}

function canShowChangeStatusTab(record?: PersonnelDetailRecord | null) {
  // 放弃入职和已离职是终态，不展示更改状态入口。
  return Boolean(record) && record?.status !== PERSON_STATUS.abandoned && record?.status !== PERSON_STATUS.resigned;
}

export function PersonnelDetailDrawer({
  defaultTab = 'detail',
  loading = false,
  open,
  recordId,
  record,
  onCancel,
  onStatusChangeSuccess,
}: PersonnelDetailDrawerProps) {
  const [activeTab, setActiveTab] = useState<PersonnelDetailTabKey>('detail');
  // 记录本次打开的人员，数据刷新不应重新应用入口默认页签。
  const tabEntryRef = useRef<{ open: boolean; recordId: string | null; defaultTab: PersonnelDetailTabKey }>({
    open: false,
    recordId: null,
    defaultTab,
  });
  const canViewDetail = useHasPermission(PERMISSION_CODES.personnel.detail);
  const canViewAdvanceRecords = useHasPermission(PERMISSION_CODES.personnel.advancePage);
  const canViewHistoryWorkHours = useHasPermission(PERMISSION_CODES.personnel.workHours);
  const canChangeStatus = useHasPermission(PERMISSION_CODES.personnel.changeStatus);
  const tabItems = useMemo<TabsProps['items']>(() => {
    const nextItems: TabsProps['items'] = [];

    // 人员详情子页签使用后端明确的独立权限，没有权限时不展示入口，也不会渲染对应内容。
    if (canViewDetail) {
      nextItems.push({ key: 'detail', label: '人员详情' });
    }

    if (canViewAdvanceRecords) {
      nextItems.push({ key: 'advanceRecords', label: '垫付记录' });
    }

    if (canViewHistoryWorkHours && canShowHistoryWorkHoursTab(record)) {
      nextItems.push({ key: 'historyWorkHours', label: '历史工时' });
    }

    nextItems.push({ key: 'statusRecords', label: '状态记录' });

    if (canChangeStatus && canShowChangeStatusTab(record)) {
      nextItems.push({ key: 'changeStatus', label: '更改状态' });
    }

    return nextItems;
  }, [canChangeStatus, canViewAdvanceRecords, canViewDetail, canViewHistoryWorkHours, record]);

  const visibleTabKeys = useMemo(
    () => new Set((tabItems ?? []).map((item) => String(item.key))),
    [tabItems],
  );
  const fallbackTab = (tabItems?.[0]?.key as PersonnelDetailTabKey | undefined) ?? 'detail';
  // 权限动态变化时当前渲染立即回退，避免等待副作用执行期间短暂展示受限页签内容。
  const visibleActiveTab = visibleTabKeys.has(activeTab) ? activeTab : fallbackTab;

  useEffect(() => {
    const previousEntry = tabEntryRef.current;
    if (open && (!previousEntry.open || recordId !== previousEntry.recordId || defaultTab !== previousEntry.defaultTab)) {
      // 仅打开抽屉、切换人员或入口时初始化；同一人员刷新保留手动选中的页签。
      setActiveTab(visibleTabKeys.has(defaultTab) ? defaultTab : fallbackTab);
    }
    tabEntryRef.current = { open, recordId, defaultTab };
  }, [defaultTab, fallbackTab, open, recordId, visibleTabKeys]);

  useEffect(() => {
    if (open && record && !visibleTabKeys.has(activeTab)) {
      // 权限或人员状态变化后当前页签不再可见时，立即收敛到第一个有效页签。
      setActiveTab(fallbackTab);
    }
  }, [activeTab, fallbackTab, open, record, visibleTabKeys]);

  const tabPlaceholderTextMap: Record<
    Exclude<PersonnelDetailTabKey, 'detail' | 'changeStatus'>,
    string
  > = {
    advanceRecords: '垫付记录内容后续接入。',
    historyWorkHours: '历史工时内容后续接入。',
    statusRecords: '状态记录内容后续接入。',
  };

  return (
    <FormDrawer
      bodyClassName="pb-6"
      className="zxd-personnel-detail-drawer"
      header={
        <div className="px-6 pt-6">
          <div className="flex items-start gap-6" style={{
            borderBottom: '1px solid #EEEEEE'
          }}>
            <Tabs
              activeKey={visibleActiveTab}
              className="zxd-personnel-detail-tabs min-w-0 flex-1"
              items={tabItems}
              onChange={(key) => setActiveTab(key as PersonnelDetailTabKey)}
            />
            <button className="zxd-form-drawer-close mt-[2px] shrink-0" type="button" onClick={onCancel}>
              <CloseOutlined />
            </button>
          </div>
        </div>
      }
      hideFooter
      open={open}
      width={682}
      onCancel={onCancel}
    >
        {record ? (
          visibleActiveTab === 'detail' ? (
            <PersonnelDetailContent record={record} />
          ) : visibleActiveTab === 'advanceRecords' ? (
            <PersonnelAdvanceRecordsPanel key={record.id} record={record} />
          ) : visibleActiveTab === 'historyWorkHours' ? (
            <PersonnelHistoryWorkHoursPanel key={record.id} record={record} />
          ) : visibleActiveTab === 'statusRecords' ? (
            <PersonnelStatusRecordsPanel key={record.id} record={record} />
          ) : visibleActiveTab === 'changeStatus' ? (
            <PersonnelChangeStatusPanel
              key={record.id}
              record={record}
              onCancel={onCancel}
              onSuccess={onStatusChangeSuccess}
            />
          ) : (
            <TabPlaceholder text={tabPlaceholderTextMap[visibleActiveTab]} />
          )
        ) : null}
    </FormDrawer>
  );
}
