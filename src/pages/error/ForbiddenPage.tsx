import { Result } from 'antd';
import forbidden403Image from '@/assets/forbidden-403.png';

export function ForbiddenPage() {
  return (
    <div className="flex min-h-[calc(100vh-80px)] items-center justify-center">
      <Result
        icon={
          // 403 无权限页使用设计图定制插画，外层负责在主内容区垂直居中。
          <img alt="无访问权限" className="mx-auto h-[202px] w-[271px]" src={forbidden403Image} />
        }
        subTitle="当前账号没有访问权限"
      />
    </div>
  );
}
