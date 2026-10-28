import React, { useRef, useState } from 'react';
import {
  type ActionType,
  ModalForm,
  type ProColumns,
  ProFormText,
  ProTable,
} from '@ant-design/pro-components';
import { Button, message, Popconfirm, Space } from 'antd';
import { DeleteOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import {
  callCreateCategory,
  callDeleteCategory,
  callFetchCategories,
  callUpdateCategory,
} from '../../config/api';
import { ALL_PERMISSIONS } from '../../config/constants';
import { Access } from '../../components/share/Access';

export const CategoryPage: React.FC = () => {
  const actionRef = useRef<ActionType>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [currentRecord, setCurrentRecord] = useState<ICategory | null>(null);

  const handleDelete = async (id: number) => {
    try {
      await callDeleteCategory(id);
      message.success('Xóa danh mục thành công');
      actionRef.current?.reload();
    } catch (error: any) {
      message.error(error?.message || 'Xóa danh mục thất bại');
    }
  };

  const columns: ProColumns<ICategory>[] = [
    {
      title: 'ID',
      dataIndex: 'id',
      width: 80,
    },
    {
      title: 'Tên danh mục',
      dataIndex: 'name',
    },
    {
      title: 'Ngày tạo',
      dataIndex: 'createdAt',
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
          <Access permission={ALL_PERMISSIONS.CATEGORIES.UPDATE} hideChildren>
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
          <Access permission={ALL_PERMISSIONS.CATEGORIES.DELETE} hideChildren>
            <Popconfirm
              title="Xóa danh mục này?"
              description="Nếu còn sản phẩm thuộc danh mục, hệ thống sẽ từ chối xóa."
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
      <ProTable<ICategory>
        headerTitle="Danh sách danh mục"
        actionRef={actionRef}
        rowKey="id"
        columns={columns}
        search={false}
        pagination={false}
        toolBarRender={() => [
          <Access
            key="create"
            permission={ALL_PERMISSIONS.CATEGORIES.CREATE}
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
        request={async () => {
          const res = await callFetchCategories();
          return {
            data: res.data || [],
            success: true,
          };
        }}
      />

      <ModalForm
        title={currentRecord ? 'Cập nhật danh mục' : 'Tạo mới danh mục'}
        open={modalOpen}
        onOpenChange={(open) => {
          setModalOpen(open);
          if (!open) setCurrentRecord(null);
        }}
        initialValues={currentRecord ?? {}}
        modalProps={{ destroyOnClose: true, maskClosable: false }}
        onFinish={async (values) => {
          try {
            if (currentRecord) {
              await callUpdateCategory(currentRecord.id, {
                name: values.name.trim(),
              });
              message.success('Cập nhật danh mục thành công');
            } else {
              await callCreateCategory({
                name: values.name.trim(),
              });
              message.success('Tạo mới danh mục thành công');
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
          label="Tên danh mục"
          placeholder="Nhập tên danh mục (VD: Áo sơ mi)"
          rules={[
            { required: true, message: 'Vui lòng nhập tên danh mục' },
            { max: 100, message: 'Tên danh mục tối đa 100 ký tự' },
          ]}
        />
      </ModalForm>
    </div>
  );
};
