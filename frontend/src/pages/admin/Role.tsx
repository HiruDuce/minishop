import React, { useEffect, useRef, useState } from 'react';
import {
  type ActionType,
  DrawerForm,
  type ProColumns,
  ProFormSwitch,
  ProFormText,
  ProTable,
} from '@ant-design/pro-components';
import { Button, Card, Checkbox, Col, message, Popconfirm, Row, Space, Tag } from 'antd';
import { DeleteOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import {
  callCreateRole,
  callDeleteRole,
  callFetchPermissions,
  callFetchRoleById,
  callFetchRoles,
  callUpdateRole,
} from '../../config/api';
import { ALL_PERMISSIONS } from '../../config/constants';
import { Access } from '../../components/share/Access';

export const RolePage: React.FC = () => {
  const actionRef = useRef<ActionType>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [currentRecord, setCurrentRecord] = useState<IRole | null>(null);
  const [allPermissions, setAllPermissions] = useState<IPermission[]>([]);
  const [selectedPermissionIds, setSelectedPermissionIds] = useState<number[]>([]);

  useEffect(() => {
    const fetchPerms = async () => {
      try {
        const res = await callFetchPermissions({ current: 1, pageSize: 100 });
        if (res?.data?.result) {
          setAllPermissions(res.data.result);
        }
      } catch {
        // ignore
      }
    };
    fetchPerms();
  }, []);

  const handleOpenDrawer = async (record: IRole | null) => {
    setCurrentRecord(record);
    if (record?.id) {
      try {
        const res = await callFetchRoleById(record.id);
        const permIds = res?.data?.permissions?.map((p) => p.id) || [];
        setSelectedPermissionIds(permIds);
      } catch {
        setSelectedPermissionIds([]);
      }
    } else {
      setSelectedPermissionIds([]);
    }
    setDrawerOpen(true);
  };

  const handleDelete = async (id: number) => {
    try {
      await callDeleteRole(id);
      message.success('Xóa vai trò thành công');
      actionRef.current?.reload();
    } catch (error: any) {
      message.error(error?.message || 'Xóa vai trò thất bại');
    }
  };

  // Group permissions by module
  const permissionsByModule = allPermissions.reduce(
    (acc, p) => {
      if (!acc[p.module]) {
        acc[p.module] = [];
      }
      acc[p.module].push(p);
      return acc;
    },
    {} as Record<string, IPermission[]>,
  );

  const handleTogglePermission = (id: number, checked: boolean) => {
    if (checked) {
      setSelectedPermissionIds((prev) => [...prev, id]);
    } else {
      setSelectedPermissionIds((prev) => prev.filter((item) => item !== id));
    }
  };

  const handleToggleModule = (moduleName: string, checked: boolean) => {
    const modulePermIds = permissionsByModule[moduleName]?.map((p) => p.id) || [];
    if (checked) {
      setSelectedPermissionIds((prev) => Array.from(new Set([...prev, ...modulePermIds])));
    } else {
      setSelectedPermissionIds((prev) => prev.filter((id) => !modulePermIds.includes(id)));
    }
  };

  const columns: ProColumns<IRole>[] = [
    {
      title: 'ID',
      dataIndex: 'id',
      width: 60,
      hideInSearch: true,
    },
    {
      title: 'Tên vai trò',
      dataIndex: 'name',
    },
    {
      title: 'Mô tả',
      dataIndex: 'description',
      hideInSearch: true,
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
      width: 150,
      render: (_, record) => (
        <Space>
          <Access permission={ALL_PERMISSIONS.ROLES.UPDATE} hideChildren>
            <Button
              type="text"
              icon={<EditOutlined />}
              onClick={() => handleOpenDrawer(record)}
            >
              Sửa
            </Button>
          </Access>
          {record.name !== 'ADMIN' && (
            <Access permission={ALL_PERMISSIONS.ROLES.DELETE} hideChildren>
              <Popconfirm
                title="Xóa vai trò này?"
                onConfirm={() => handleDelete(record.id)}
                okText="Xóa"
                cancelText="Hủy"
              >
                <Button type="text" danger icon={<DeleteOutlined />}>
                  Xóa
                </Button>
              </Popconfirm>
            </Access>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div>
      <ProTable<IRole>
        headerTitle="Danh sách vai trò"
        actionRef={actionRef}
        rowKey="id"
        columns={columns}
        toolBarRender={() => [
          <Access
            key="create"
            permission={ALL_PERMISSIONS.ROLES.CREATE}
            hideChildren
          >
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => handleOpenDrawer(null)}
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

          const res = await callFetchRoles(query);
          return {
            data: res.data?.result || [],
            total: res.data?.meta?.total || 0,
            success: true,
          };
        }}
        pagination={{ defaultPageSize: 10, showSizeChanger: true }}
      />

      <DrawerForm
        title={currentRecord ? 'Cập nhật vai trò' : 'Tạo mới vai trò'}
        open={drawerOpen}
        width={650}
        onOpenChange={(open) => {
          setDrawerOpen(open);
          if (!open) {
            setCurrentRecord(null);
            setSelectedPermissionIds([]);
          }
        }}
        initialValues={
          currentRecord
            ? {
                name: currentRecord.name,
                description: currentRecord.description,
                isActive: currentRecord.isActive,
              }
            : { isActive: true }
        }
        drawerProps={{ destroyOnClose: true, maskClosable: false }}
        onFinish={async (values) => {
          try {
            const payload = {
              name: values.name,
              description: values.description,
              isActive: values.isActive,
              permissionIds: selectedPermissionIds,
            };

            if (currentRecord) {
              await callUpdateRole(currentRecord.id, payload);
              message.success('Cập nhật vai trò thành công');
            } else {
              await callCreateRole(payload);
              message.success('Tạo mới vai trò thành công');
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
          label="Tên vai trò"
          placeholder="VD: QUẢN LÝ KHO"
          disabled={currentRecord?.name === 'ADMIN'}
          rules={[{ required: true, message: 'Vui lòng nhập tên vai trò' }]}
        />

        <ProFormText
          name="description"
          label="Mô tả"
          placeholder="VD: Vai trò quản lý kho sản phẩm"
        />

        <ProFormSwitch
          name="isActive"
          label="Trạng thái hoạt động"
          disabled={currentRecord?.name === 'ADMIN'}
        />

        <div style={{ marginTop: 16 }}>
          <div style={{ fontWeight: 600, marginBottom: 12 }}>
            Phân quyền cho vai trò:
          </div>

          <Space direction="vertical" style={{ width: '100%' }} size="middle">
            {Object.keys(permissionsByModule).map((moduleName) => {
              const modulePerms = permissionsByModule[moduleName];
              const modulePermIds = modulePerms.map((p) => p.id);
              const allChecked = modulePermIds.every((id) =>
                selectedPermissionIds.includes(id),
              );
              const someChecked =
                !allChecked &&
                modulePermIds.some((id) => selectedPermissionIds.includes(id));

              return (
                <Card
                  key={moduleName}
                  size="small"
                  title={
                    <Checkbox
                      checked={allChecked}
                      indeterminate={someChecked}
                      onChange={(e) =>
                        handleToggleModule(moduleName, e.target.checked)
                      }
                    >
                      <strong>Module: {moduleName}</strong>
                    </Checkbox>
                  }
                  style={{ background: '#fafafa' }}
                >
                  <Row gutter={[8, 8]}>
                    {modulePerms.map((p) => (
                      <Col span={12} key={p.id}>
                        <Checkbox
                          checked={selectedPermissionIds.includes(p.id)}
                          onChange={(e) =>
                            handleTogglePermission(p.id, e.target.checked)
                          }
                        >
                          <Tag
                            color={
                              p.method === 'GET'
                                ? 'blue'
                                : p.method === 'POST'
                                  ? 'green'
                                  : p.method === 'PATCH'
                                    ? 'orange'
                                    : 'red'
                            }
                          >
                            {p.method}
                          </Tag>
                          {p.name}
                        </Checkbox>
                      </Col>
                    ))}
                  </Row>
                </Card>
              );
            })}
          </Space>
        </div>
      </DrawerForm>
    </div>
  );
};
