import React, { useRef, useState } from 'react';
import {
  type ActionType,
  ModalForm,
  type ProColumns,
  ProFormSelect,
  ProFormText,
  ProTable,
} from '@ant-design/pro-components';
import { Button, message, Popconfirm, Space, Tag } from 'antd';
import { DeleteOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import {
  callCreatePermission,
  callDeletePermission,
  callFetchPermissions,
  callUpdatePermission,
} from '../../config/api';
import { ALL_PERMISSIONS } from '../../config/constants';
import { Access } from '../../components/share/Access';

const methodColors: Record<string, string> = {
  GET: 'blue',
  POST: 'green',
  PATCH: 'orange',
  DELETE: 'red',
};

export const PermissionPage: React.FC = () => {
  const actionRef = useRef<ActionType>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [currentRecord, setCurrentRecord] = useState<IPermission | null>(null);

  const handleDelete = async (id: number) => {
    try {
      await callDeletePermission(id);
      message.success('Xóa quyền hạn thành công');
      actionRef.current?.reload();
    } catch (error: any) {
      message.error(error?.message || 'Xóa quyền hạn thất bại');
    }
  };

  const columns: ProColumns<IPermission>[] = [
    {
      title: 'ID',
      dataIndex: 'id',
      width: 60,
      hideInSearch: true,
    },
    {
      title: 'Tên quyền',
      dataIndex: 'name',
    },
    {
      title: 'API Path',
      dataIndex: 'apiPath',
    },
    {
      title: 'Phương thức',
      dataIndex: 'method',
      valueType: 'select',
      valueEnum: {
        GET: { text: 'GET' },
        POST: { text: 'POST' },
        PATCH: { text: 'PATCH' },
        DELETE: { text: 'DELETE' },
      },
      render: (_, record) => (
        <Tag color={methodColors[record.method] || 'default'}>
          {record.method}
        </Tag>
      ),
    },
    {
      title: 'Module',
      dataIndex: 'module',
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
      width: 150,
      render: (_, record) => (
        <Space>
          <Access permission={ALL_PERMISSIONS.PERMISSIONS.UPDATE} hideChildren>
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
          <Access permission={ALL_PERMISSIONS.PERMISSIONS.DELETE} hideChildren>
            <Popconfirm
              title="Xóa quyền hạn này?"
              onConfirm={() => handleDelete(record.id)}
              okText="Xóa"
              cancelText="Hủy"
            >
              <Button type="text" danger icon={<DeleteOutlined />}>
                Xóa
              </Button>
            </Popconfirm>
          </Access>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <ProTable<IPermission>
        headerTitle="Danh sách quyền hạn"
        actionRef={actionRef}
        rowKey="id"
        columns={columns}
        toolBarRender={() => [
          <Access
            key="create"
            permission={ALL_PERMISSIONS.PERMISSIONS.CREATE}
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
          if (params.apiPath) query.apiPath = params.apiPath;
          if (params.method) query.method = params.method;
          if (params.module) query.module = params.module;

          const res = await callFetchPermissions(query);
          return {
            data: res.data?.result || [],
            total: res.data?.meta?.total || 0,
            success: true,
          };
        }}
        pagination={{ defaultPageSize: 10, showSizeChanger: true }}
      />

      <ModalForm
        title={currentRecord ? 'Cập nhật quyền hạn' : 'Tạo mới quyền hạn'}
        open={modalOpen}
        onOpenChange={(open) => {
          setModalOpen(open);
          if (!open) setCurrentRecord(null);
        }}
        initialValues={currentRecord ?? { method: 'GET' }}
        modalProps={{ destroyOnClose: true, maskClosable: false }}
        onFinish={async (values) => {
          try {
            if (currentRecord) {
              await callUpdatePermission(currentRecord.id, values);
              message.success('Cập nhật quyền hạn thành công');
            } else {
              await callCreatePermission(values);
              message.success('Tạo mới quyền hạn thành công');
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
          label="Tên quyền"
          placeholder="Nhập tên quyền (VD: Danh sách sản phẩm)"
          rules={[{ required: true, message: 'Vui lòng nhập tên quyền' }]}
        />
        <ProFormSelect
          name="method"
          label="Phương thức"
          options={[
            { label: 'GET', value: 'GET' },
            { label: 'POST', value: 'POST' },
            { label: 'PATCH', value: 'PATCH' },
            { label: 'DELETE', value: 'DELETE' },
          ]}
          rules={[{ required: true, message: 'Vui lòng chọn phương thức' }]}
        />
        <ProFormText
          name="apiPath"
          label="API Path"
          placeholder="VD: /api/v1/products"
          rules={[
            { required: true, message: 'Vui lòng nhập API path' },
            {
              pattern: /^\/api\/v1\//,
              message: 'API path phải bắt đầu bằng /api/v1/',
            },
          ]}
        />
        <ProFormText
          name="module"
          label="Module"
          placeholder="VD: PRODUCTS"
          rules={[{ required: true, message: 'Vui lòng nhập module' }]}
        />
      </ModalForm>
    </div>
  );
};
