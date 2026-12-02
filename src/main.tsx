import ReactDOM from 'react-dom/client';
import { ConfigProvider } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import dayjs from 'dayjs';
import 'dayjs/locale/zh-cn';
import App from './App';
import './styles/global.less';

dayjs.locale('zh-cn');

// 开发环境下框架严格模式会重复执行挂载副作用，这里去掉它以避免登录初始化请求触发两次。
ReactDOM.createRoot(document.getElementById('root')!).render(
  <ConfigProvider
    locale={zhCN}
    theme={{
      token: {
        colorPrimary: '#1677ff',
        borderRadius: 6,
        controlHeight: 36,
        fontSize: 14,
      },
      components: {
        Input: {
          activeBorderColor: '#8d97f8',
          activeShadow: '0 0 0 4px rgba(98, 114, 255, 0.08)',
        },
        InputNumber: {
          activeBorderColor: '#8d97f8',
          activeShadow: '0 0 0 4px rgba(98, 114, 255, 0.08)',
        },
        Popover: {
          innerPadding: 24,
          innerContentPadding: 0,
        } as any,
      },
    }}
  >
    <App />
  </ConfigProvider>,
);
