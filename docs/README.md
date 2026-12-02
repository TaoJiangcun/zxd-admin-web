# 职小哆ERP Web 管理后台

PC 管理端：React 18 + TypeScript + Vite 5 + Ant Design 5 + TailwindCSS + zustand + axios。

## 文档入口

- [项目上下文](agent_memory.context.md)：架构、工程约定、按钮规范及协作规则。
- [需求文档](需求文档.md)：12 个业务模块、字段、状态机及待确认事项；小程序仅作业务参考。

## 本地开发

在项目根目录执行，需安装与依赖兼容的 Node.js（原项目要求 18+）及 npm。

```bash
npm ci
npm run dev
```

开发端口为 5173；开发配置 .env.development 的 VITE_API_BASE_URL=/api/zhixiaoduo/service，生产配置 .env.production 为 /zhixiaoduo/service，两者 VITE_USE_MOCK=false。

vite.config.ts 将 /api 代理至 https://pro.zhixiaoduo.cn/，转发前移除 /api；会访问真实服务，联调前核对环境及账号。

## 构建与预览

```bash
# 仅生成前端产物，输出 dist/
npm exec -- vite build
npm run preview
```

npm run build 会先执行 tsc --noEmit；按项目约定，类型检查仅在用户明确要求时运行。

## 源码导航

- src/api：模块接口及统一 request 封装。
- src/domain、src/constants、src/utils：业务规则、枚举、模板地址、金额与校验。
- src/components、src/hooks：通用组件和复用逻辑。
- src/pages、src/layouts：业务页面及布局。
- src/router、src/stores：路由守卫与跨页面状态；src/mock 保留尚未完成真实对接的 Mock。
- src/styles/global.less：共享样式及第三方覆盖；tailwind.config.cjs 已关闭 preflight。

## 服务器发布

以下为原文保留的 Linux 部署步骤，仅在确认目标服务器及路径后手动执行，本次整理未发布。前提：产物已上传 /tmp/dist，含 index.html 和 assets；站点目录为 /etc/nginx/html，具备备份及写入权限。先备份，复制资源后最后替换入口，保留旧资源供已有页面使用。

```bash
backup="/var/backups/zhixiaoduo-pc-$(date +%Y%m%d-%H%M%S)"

timeout 10s mkdir -p "$backup" &&
timeout 60s cp -a /etc/nginx/html/index.html /etc/nginx/html/assets "$backup/" &&
timeout 60s cp -a /tmp/dist/assets/. /etc/nginx/html/assets/ &&
timeout 10s cp -a /tmp/dist/index.html /etc/nginx/html/index.html &&
printf '替换完成，旧版备份：%s\n' "$backup"
```

任一步骤失败即停止后续步骤并检查原因；备份保留原入口和资源，回退前核对对应版本。
