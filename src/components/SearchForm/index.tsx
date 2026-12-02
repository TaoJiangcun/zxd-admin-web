import { SearchOutlined } from '@ant-design/icons';
import { Form, Input, Space } from 'antd';
import { DefaultButton, PrimaryButton } from '@/components/PrimaryButton';

export function SearchForm({ onSearch }: { onSearch?: (values: { keyword?: string }) => void }) {
  const [form] = Form.useForm();

  return (
    <Form form={form} layout="inline" onFinish={onSearch}>
      <Form.Item name="keyword">
        <Input allowClear maxLength={100} placeholder="请输入关键词" />
      </Form.Item>
      <Form.Item>
        <Space>
          <PrimaryButton htmlType="submit" icon={<SearchOutlined />}>
            查询
          </PrimaryButton>
          <DefaultButton
            onClick={() => {
              form.resetFields();
              onSearch?.({});
            }}
          >
            重置
          </DefaultButton>
        </Space>
      </Form.Item>
    </Form>
  );
}
