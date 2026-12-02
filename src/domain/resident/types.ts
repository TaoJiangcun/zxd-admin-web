export interface ResidentListItem {
  /* 驻场记录 ID。 */
  id: string;
  /* 账号 ID；编辑驻场时用于回显“驻场姓名”下拉选项。 */
  accountId: string;
  /* 所属工厂 ID。 */
  factoryId: string;
  /* 驻场姓名。 */
  name: string;
  /* 联系方式。 */
  contactPhone: string;
  /* 身份证号。 */
  idCard: string;
  /* 所属工厂名称。 */
  factoryName: string;
  /* 创建人展示文案。 */
  createdBy: string;
  /* 创建时间。 */
  createdAt: string;
}
