import React, { useEffect, useRef, useState } from 'react';
import {
  type ActionType,
  DrawerForm,
  type ProColumns,
  ProFormDigit,
  ProFormSelect,
  ProFormSwitch,
  ProFormText,
  ProTable,
} from '@ant-design/pro-components';
import {
  Button,
  Form,
  Image,
  message,
  Popconfirm,
  Space,
  Tag,
  Upload,
  type UploadFile,
} from 'antd';
import { DeleteOutlined, EditOutlined, PlusOutlined, UploadOutlined } from '@ant-design/icons';
import ReactQuill from 'react-quill-new';
import 'react-quill-new/dist/quill.snow.css';
import {
  callCreateProduct,
  callDeleteProduct,
  callFetchCategories,
  callFetchProductsManage,
  callUpdateProduct,
  callUploadFile,
} from '../../config/api';
import { ALL_PERMISSIONS, formatVnd } from '../../config/constants';
import { Access } from '../../components/share/Access';

export const ProductPage: React.FC = () => {
  const actionRef = useRef<ActionType>(null);
  const [form] = Form.useForm();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [currentRecord, setCurrentRecord] = useState<IProduct | null>(null);
  const [categories, setCategories] = useState<ICategory[]>([]);
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [fileList, setFileList] = useState<UploadFile[]>([]);

  useEffect(() => {
    const fetchCats = async () => {
      try {
        const res = await callFetchCategories();
        if (res?.data) {
          setCategories(res.data);
        }
      } catch {
        // ignore
      }
    };
    fetchCats();
  }, []);

  const handleOpenDrawer = (record: IProduct | null) => {
    setCurrentRecord(record);
    if (record) {
      setDescription(record.description || '');
      setImageUrl(record.imageUrl || '');
      if (record.imageUrl) {
        setFileList([
          {
            uid: '-1',
            name: 'image.png',
            status: 'done',
            url: record.imageUrl,
          },
        ]);
      } else {
        setFileList([]);
      }
      form.setFieldsValue({
        name: record.name,
        categoryId: record.categoryId,
        price: record.price,
        stock: record.stock,
        isActive: record.isActive,
      });
    } else {
      setDescription('');
      setImageUrl('');
      setFileList([]);
      form.resetFields();
      form.setFieldsValue({ isActive: true });
    }
    setDrawerOpen(true);
  };

  const handleDelete = async (id: number) => {
    try {
      await callDeleteProduct(id);
      message.success('Xóa sản phẩm thành công');
      actionRef.current?.reload();
    } catch (error: any) {
      message.error(error?.message || 'Xóa sản phẩm thất bại');
    }
  };

  const handleCustomUpload = async ({ file, onSuccess, onError }: any) => {
    try {
      const res = await callUploadFile(file as File, 'product');
      if (res?.data?.url) {
        setImageUrl(res.data.url);
        setFileList([
          {
            uid: '-1',
            name: (file as File).name,
            status: 'done',
            url: res.data.url,
          },
        ]);
        onSuccess(res.data.url);
        message.success('Tải ảnh lên thành công');
      } else {
        onError(new Error('Không có URL trả về'));
        message.error('Tải ảnh lên thất bại');
      }
    } catch (err: any) {
      onError(err);
      message.error(err?.message || 'Tải ảnh lên thất bại');
    }
  };

  const categoryOptions = categories.map((c) => ({
    label: c.name,
    value: c.id,
  }));

  const categoryValueEnum = categories.reduce(
    (acc, c) => {
      acc[c.id] = { text: c.name };
      return acc;
    },
    {} as Record<number, { text: string }>,
  );

  const columns: ProColumns<IProduct>[] = [
    {
      title: 'Ảnh',
      dataIndex: 'imageUrl',
      hideInSearch: true,
      width: 70,
      render: (_, record) => (
        <Image
          src={record.imageUrl}
          width={50}
          height={50}
          style={{ objectFit: 'cover', borderRadius: 4 }}
        />
      ),
    },
    {
      title: 'Tên sản phẩm',
      dataIndex: 'name',
    },
    {
      title: 'Danh mục',
      dataIndex: 'categoryId',
      valueType: 'select',
      valueEnum: categoryValueEnum,
      render: (_, record) => record.category?.name || 'Chưa có',
    },
    {
      title: 'Giá',
      dataIndex: 'price',
      hideInSearch: true,
      render: (_, record) => formatVnd(record.price),
    },
    {
      title: 'Tồn kho',
      dataIndex: 'stock',
      hideInSearch: true,
      render: (_, record) => (
        <Tag color={record.stock === 0 ? 'red' : 'blue'}>{record.stock}</Tag>
      ),
    },
    {
      title: 'Trạng thái',
      dataIndex: 'isActive',
      valueType: 'select',
      valueEnum: {
        true: { text: 'Đang bán', status: 'Success' },
        false: { text: 'Ngừng bán', status: 'Default' },
      },
      render: (_, record) => (
        <Tag color={record.isActive ? 'green' : 'default'}>
          {record.isActive ? 'Đang bán' : 'Ngừng bán'}
        </Tag>
      ),
    },
    {
      title: 'Hành động',
      valueType: 'option',
      width: 150,
      render: (_, record) => (
        <Space>
          <Access permission={ALL_PERMISSIONS.PRODUCTS.UPDATE} hideChildren>
            <Button
              type="text"
              icon={<EditOutlined />}
              onClick={() => handleOpenDrawer(record)}
            >
              Sửa
            </Button>
          </Access>
          <Access permission={ALL_PERMISSIONS.PRODUCTS.DELETE} hideChildren>
            <Popconfirm
              title="Xóa sản phẩm này?"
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
      <ProTable<IProduct>
        headerTitle="Danh sách sản phẩm"
        actionRef={actionRef}
        rowKey="id"
        columns={columns}
        toolBarRender={() => [
          <Access
            key="create"
            permission={ALL_PERMISSIONS.PRODUCTS.CREATE}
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
          if (params.categoryId) query.categoryId = Number(params.categoryId);
          if (params.isActive !== undefined) {
            query.isActive = params.isActive;
          }

          const res = await callFetchProductsManage(query);
          return {
            data: res.data?.result || [],
            total: res.data?.meta?.total || 0,
            success: true,
          };
        }}
        pagination={{ defaultPageSize: 10, showSizeChanger: true }}
      />

      <DrawerForm
        title={currentRecord ? 'Cập nhật sản phẩm' : 'Tạo mới sản phẩm'}
        open={drawerOpen}
        form={form}
        width={700}
        onOpenChange={(open) => {
          setDrawerOpen(open);
          if (!open) {
            setCurrentRecord(null);
            setDescription('');
            setImageUrl('');
            setFileList([]);
          }
        }}
        drawerProps={{ destroyOnClose: true, maskClosable: false }}
        onFinish={async (values) => {
          if (!imageUrl) {
            message.error('Vui lòng tải lên ảnh sản phẩm');
            return false;
          }

          if (!description || !description.trim() || description.trim() === '<p></p>') {
            message.error('Vui lòng nhập mô tả sản phẩm');
            return false;
          }

          try {
            const payload = {
              name: values.name.trim(),
              categoryId: Number(values.categoryId),
              price: Number(values.price),
              stock: Number(values.stock),
              isActive: values.isActive ?? true,
              imageUrl,
              description: description.trim(),
            };

            if (currentRecord) {
              await callUpdateProduct(currentRecord.id, payload);
              message.success('Cập nhật sản phẩm thành công');
            } else {
              await callCreateProduct(payload);
              message.success('Tạo mới sản phẩm thành công');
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
          label="Tên sản phẩm"
          placeholder="Nhập tên sản phẩm"
          rules={[{ required: true, message: 'Vui lòng nhập tên sản phẩm' }]}
        />

        <ProFormSelect
          name="categoryId"
          label="Danh mục"
          placeholder="Chọn danh mục"
          options={categoryOptions}
          rules={[{ required: true, message: 'Vui lòng chọn danh mục' }]}
        />

        <ProFormDigit
          name="price"
          label="Giá sản phẩm (VNĐ)"
          placeholder="VD: 150000"
          min={0}
          max={1_000_000_000}
          fieldProps={{ precision: 0 }}
          rules={[{ required: true, message: 'Vui lòng nhập giá' }]}
        />

        <ProFormDigit
          name="stock"
          label="Số lượng tồn kho"
          placeholder="VD: 50"
          min={0}
          fieldProps={{ precision: 0 }}
          rules={[{ required: true, message: 'Vui lòng nhập tồn kho' }]}
        />

        <ProFormSwitch name="isActive" label="Đang bán" />

        <Form.Item label="Ảnh sản phẩm" required>
          <Upload
            listType="picture-card"
            fileList={fileList}
            customRequest={handleCustomUpload}
            maxCount={1}
            onRemove={() => {
              setImageUrl('');
              setFileList([]);
            }}
          >
            {fileList.length === 0 && (
              <div>
                <UploadOutlined />
                <div style={{ marginTop: 8 }}>Tải ảnh</div>
              </div>
            )}
          </Upload>
        </Form.Item>

        <Form.Item label="Mô tả sản phẩm" required>
          <ReactQuill
            theme="snow"
            value={description}
            onChange={setDescription}
            style={{ height: 200, marginBottom: 50 }}
          />
        </Form.Item>
      </DrawerForm>
    </div>
  );
};
