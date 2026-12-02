# 职小哆ERP Web 项目上下文

## 范围与需求基准

- 本仓库负责 PC 管理后台；[需求文档](需求文档.md) 为业务基准，[README](README.md) 提供启动、构建和部署说明；小程序使用独立工程，仅保留业务参考。
- 修改前按需阅读对应模块，核对字段、状态、权限、金额、导入导出、账单、OCR 和命名。需求未覆盖、矛盾、命中待确认项或与接口/设计/实现不符时，先报告并确认，不自行补造规则。
- 用户可见文案逐字来自已核验设计或用户明确确认的内容；蓝湖设计稿通过 Lanhu MCP 获取，不以浏览器替代对稿，不可用时先说明。
- 用户点名接口时，先核对方法、路径、路径参数、query、body、返回值及业务说明；示例类型、历史代码或相似接口不能替代契约，禁止猜测字段。
- 本文件合并原项目规则、代理规则和技术方案，删除重复检查清单及代理专属配置。需求审查报告对应模块、偏差、缺失、待确认项与结论，问题注明路径和行号。

## 技术栈与分层

- React 18、TypeScript strict、Vite 5、Ant Design 5、TailwindCSS、zustand、axios、React Router 6；版本以根目录 package.json 为准。
- src/api 按模块封装接口，统一请求位于 src/api/request.ts；页面不直接调用 axios。统一处理认证、企业头、错误及登录失效，当前请求超时 30 秒。
- src/domain 存业务类型、人员状态机、权限和金额逻辑，src/constants 存枚举及模板地址，src/utils 存共享校验等工具；不将业务规则散落到页面。
- src/pages 按业务域组织，src/components 放通用组件，src/router 管路由守卫。src/stores 仅放用户、token、当前企业和权限等跨页面状态，临时查询及弹窗状态留在页面或 hooks。
- 企业切换更新企业、清理相关缓存并刷新数据；统一携带 X-Enterprise-Id。返回结构和映射以接口文档及现有封装为准，不采用旧方案的假设字段及权限编码。
- 新增页面同步检查路由、菜单、权限、接口和 Mock；真实接口对接完成时移除其 VITE_USE_MOCK 分支及 Mock 调用。

## 组件与样式

- Antd 承担表格、表单、弹窗、上传等复杂交互；TailwindCSS 承担页面及非通用组件的布局、间距、尺寸和颜色；共享组件样式可集中维护。
- 第三方内部结构覆盖通过语义化根类名集中写入 src/styles/global.less；禁止 JSX 中使用 [&_.ant-*] 等任意后代选择器，不新增页面专属全局 CSS/LESS。
- 动态 className 统一用 classnames，不自建 cx 或 filter(Boolean).join(' ')。
- 优先复用 TableX、ImportModal、ExportButton、ConfirmModal、StatusTag 等现有组件；旧技术方案的组件清单是设计参考，不代表全部已实现。
- 联系方式/联系电话复用 src/utils/validators.ts，以新增企业联系电话校验为基准，不在页面自写正则。必填、长度、枚举按各需求模块，不套用旧方案通用示例。
- 按钮高 32px、内边距 9px 16px。主色背景 linear-gradient(135deg, #3A43E1 0%, #8D97F8 100%), #3B5BFF，圆角 6px；默认白底、1px solid #EDEFF4 边框、圆角 4px。
- 主色用 PrimaryButton 或 CommonButton variant="primary"；默认用 DefaultButton 或 CommonButton variant="default"。复用 src/components/PrimaryButton/index.tsx 和 global.less 中 --zxd-button-* 变量。
- 2026-11-16 源码核对：页面样式采用 TailwindCSS，Less 用于共享样式和第三方覆盖，当前无 CSS Modules 文件；Excel 由后端 EasyExcel 解析，前端仅提交上传后的 fileUrl，不使用 xlsx 做前端预览。

## 权限与业务边界

- 功能权限控制菜单、路由和按钮，数据范围由后端按企业及 dataScope 过滤；PC 与移动端权限独立，后端执行最终权限校验。
- 所有 Antd Table/TableX 操作按钮使用 PermissionButton。无权限不渲染，有权限但状态不允许时保留禁用态。TableX 通过 actionPermissions 声明权限，由组件按实际内容自适应宽度，页面不补占位样式。
- 权限编码复用已确认需求或 src/domain/permission/permissionKeys.ts；细粒度权限未定义时仅可暂用已有模块级权限并报告，不自行发明编码。
- 人员共 9 种状态（编码 1～9），前后端一致；仅已发车至已签合同的 6 种状态允许放弃入职，已入职仅转已离职，已离职及放弃入职为终态。状态配置集中在 src/domain/personnel，流转前统一校验身份证重复和政策完整性。
- 待激活账号首次成功登录后由后端自动启用，已停用账号禁止登录；工厂所在地按省、市、区县三级选择，前后端区划树均隐藏街道，保存接口仅校验编码存在。
- 渠道账单为待确认（1）→待结算（2）→已结算（3），业务仅允许待确认时编辑、删除。后端编辑接口缺少原状态校验并会重置为待确认，属于已定位但尚未修复的实现偏差，详见需求文档模块 10，不能当作允许跨状态编辑的规则。
- 金额展示元、计算及接口优先分；薪资权威计算、垫付增减及先进先出扣回由后端校验并保证事务一致，前端重算仅服务展示。
- 导入导出走后台异步任务，前端仅上传、下载模板/结果、展示任务及失败明细，不解析 Excel。身份证/银行卡 OCR 与比对、业务校验以后端结果为准。

## 协作与交付

- 任务使用 A/B/M/C/D/V 标记，默认中文沟通，记忆文件用 UTF-8；任务和检查设置明确超时，超时停止等待并报告。
- 开始前读取根目录 agent_memory/context.md、progress.md、bugs.md（存在时）；纯读不创建或修改记忆。C 写 context.md，A/M 写 progress.md，B 将已确认且需跟踪的代码缺陷写入 bugs.md。
- 本文件是 docs 下的合并上下文，不替代根目录 agent_memory 任务记录；不记录临时失败、环境异常或未经确认的业务结论。
- 只做请求范围内最小改动，先读 exports、直接调用者与共享工具，保留用户已有修改，不顺带重构。
- 新增方法写中文作用注释；修改代码说明业务意图、判断、映射或边界；含义明确的类型字段补中文注释，不猜测未知字段。
- 未经明确要求不运行 typecheck 或 tsc --noEmit；npm run build 含类型检查，不能作为绕过限制的入口。
- 交付说明改动、对应需求模块、偏差/假设及实际检查结果，明确未运行、失败、超时及跳过项；重要步骤汇报已完成、已验证和剩余事项。
