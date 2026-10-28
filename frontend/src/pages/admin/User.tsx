import React, { useEffect, useRef, useState } from 'react';
import {
  type ActionType,
  ModalForm,
  type ProColumns,
  ProFormSelect,
  ProFormSwitch,
  ProFormText,
  ProTable,
} from '@ant-design/pro-components';
import { Button, message, Space, Tag } from 'antd';
import { EditOutlined, PlusOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import {
  callCreateUser,
  callFetchRoles,
  callFetchUsers,
  callUpdateUser,
} from '../../config/api';
import { ALL_PERMISSIONS } from '../../config/constants';
import { Access } from '../../components/share/Access';

const roleColors: Record<string, string> = {
  ADMIN: 'magenta',
  STAFF: 'blue',
  CUSTOMER: 'green',
};

export const UserPage: React.FC = () => {
  const actionRef = useRef<ActionType>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [currentRecord, setCurrentRecord] = useState<IUser | null>(null);
  const [roles, setRoles] = useState<IRole[]>([]);

  useEffect(() => {
    const fetchRoleList = async () => {
      try {
        const res = await callFetchRoles({ current: 1, pageSize: 100 });
        if (res?.data?.result) {
          setRoles(res.data.result);
        }
      } catch {
        // ignore
      }
    };
    fetchRoleList();
  }, []);

  const roleOptions = roles.map((r) => ({
    label: r.name,
    value: r.id,
  }));

  const columns: ProColumns<IUser>[] = [
    {
      title: 'ID',
      dataIndex: 'id',
      width: 60,
      hideInSearch: true,
    },
    {
      title: 'Họ và tên',
      dataIndex: 'name',
    },
    {
      title: 'Email',
      dataIndex: 'email',
    },
    {
      title: 'Vai trò',
      dataIndex: 'roleId',
      valueType: 'select',
      valueEnum: roles.reduce(
        (acc, r) => {
          acc[r.id] = { text: r.name };
          return acc;
        },
        {} as Record<number, { text: string }>,
      ),
      render: (_, record) => {
        const roleName = record.role?.name || 'Chưa có';
        return <Tag color={roleColors[roleName] || 'default'}>{roleName}</Tag>;
      },
    },
    {
      title: 'Trạng thái',
      dataIndex: 'isActive',
      hideInSearch: true,
      render: (_, record) => (
        <Tag color={record.isActive ? 'green' : 'red'}>
          {record.isActive ? 'Đang hoạt động' : 'Đã khóa'}
        </Tag>
      ),
    },
    {
      title: 'Ngày tạo',
      dataIndex: 'createdAt',
      hideInSearch: true,
      render: (_, record) =>
        record.createdAt
          ? dayjs(record.createdAt).format('DD/MM/YYYY HH:mm')
          : '-',
    },
    {
      title: 'Hành động',
      valueType: 'option',
      width: 100,
      render: (_, record) => (
        <Space>
          <Access permission={ALL_PERMISSIONS.USERS.UPDATE} hideChildren>
            <Button
              type="text"
              icon={<EditOutlined />}
              onClick={() => {
                setCurrentRecord(record);
                setModalOpen(true);
              }}
            >
              Sửa
            </Button>
          </Access>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <ProTable<IUser>
        headerTitle="Danh sách người dùng"
        actionRef={actionRef}
        rowKey="id"
        columns={columns}
        toolBarRender={() => [
          <Access
            key="create"
            permission={ALL_PERMISSIONS.USERS.CREATE}
            hideChildren
          >
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => {
                setCurrentRecord(null);
                setModalOpen(true);
              }}
            >
              Thêm mới
            </Button>
          </Access>,
        ]}
        request={async (params) => {
          const query: any = {
            current: params.current,
            pageSize: params.pageSize,
          };
          if (params.name) query.name = params.name;
          if (params.email) query.email = params.email;
          if (params.roleId) query.roleId = Number(params.roleId);

          const res = await callFetchUsers(query);
          return {
            data: res.data?.result || [],
            total: res.data?.meta?.total || 0,
            success: true,
          };
        }}
        pagination={{ defaultPageSize: 10, showSizeChanger: true }}
      />

      <ModalForm
        title={currentRecord ? 'Cập nhật người dùng' : 'Tạo mới người dùng'}
        open={modalOpen}
        onOpenChange={(open) => {
          setModalOpen(open);
          if (!open) setCurrentRecord(null);
        }}
        initialValues={
          currentRecord
            ? {
                name: currentRecord.name,
                email: currentRecord.email,
                roleId: currentRecord.roleId,
                isActive: currentRecord.isActive,
              }
            : { isActive: true }
        }
        modalProps={{ destroyOnClose: true, maskClosable: false }}
        onFinish={async (values) => {
          try {
            if (currentRecord) {
              await callUpdateUser(currentRecord.id, {
                name: values.name,
                roleId: values.roleId,
                isActive: values.isActive,
              });
              message.success('Cập nhật người dùng thành công');
            } else {
              await callCreateUser({
                name: values.name,
                email: values.email,
                password: values.password,
                roleId: values.roleId,
              });
              message.success('Tạo mới người dùng thành công');
            }
            actionRef.current?.reload();
            return true;
          } catch (error: any) {
            message.error(error?.message || 'Có lỗi xảy ra, vui lòng thử lại');
            return false;
          }
        }}
      >
        <ProFormText
          name="name"
          label="Họ và tên"
          placeholder="Nhập họ và tên"
          rules={[{ required: true, message: 'Vui lòng nhập họ và tên' }]}
        />

        <ProFormText
          name="email"
          label="Email"
          placeholder="example@gmail.com"
          disabled={Boolean(currentRecord)}
          rules={[
            { required: true, message: 'Vui lòng nhập email' },
            { type: 'email', message: 'Email không đúng định dạng' },
          ]}
        />

        {!currentRecord && (
          <ProFormText.Password
            name="password"
            label="Mật khẩu"
            placeholder="Tối thiểu 6 ký tự"
            rules={[
              { required: true, message: 'Vui lòng nhập mật khẩu' },
              { min: 6, message: 'Mật khẩu tối thiểu 6 ký tự' },
            ]}
          />
        )}

        <ProFormSelect
          name="roleId"
          label="Vai trò"
          placeholder="Chọn vai trò"
          options={roleOptions}
          rules={[{ required: true, message: 'Vui lòng chọn vai trò' }]}
        />

        {currentRecord && (
          <ProFormSwitch name="isActive" label="Trạng thái hoạt động" />
        )}
      </ModalForm>
    </div>
  );
};
